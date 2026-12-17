// Hero background: a slowly turning 3D lattice (the structure behind
// post-quantum cryptography), with packets travelling along its edges and
// nodes that light up and link to the pointer.

export function initLattice(canvas, { reduced = false } = {}) {
  const ctx = canvas.getContext('2d');
  const ICE = [139, 233, 255];
  const LILAC = [195, 177, 255];

  // Skewed basis vectors: a lattice, not a plain grid
  const B1 = [1, 0.16, 0.05];
  const B2 = [0.34, 1, -0.08];
  const B3 = [0.1, -0.22, 1];
  const NI = 6, NJ = 5, NK = 3;

  const nodes = [];
  const idx = new Map();
  for (let i = -NI; i <= NI; i++)
    for (let j = -NJ; j <= NJ; j++)
      for (let k = -NK; k <= NK; k++) {
        idx.set(`${i},${j},${k}`, nodes.length);
        nodes.push({
          x: i * B1[0] + j * B2[0] + k * B3[0],
          y: i * B1[1] + j * B2[1] + k * B3[1],
          z: i * B1[2] + j * B2[2] + k * B3[2],
          sx: 0, sy: 0, d: 0, s: 0, glow: 0,
          adj: [],
        });
      }

  const edges = [];
  for (let i = -NI; i <= NI; i++)
    for (let j = -NJ; j <= NJ; j++)
      for (let k = -NK; k <= NK; k++) {
        const a = idx.get(`${i},${j},${k}`);
        for (const [di, dj, dk] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
          const b = idx.get(`${i + di},${j + dj},${k + dk}`);
          if (b === undefined) continue;
          const e = edges.length;
          edges.push([a, b]);
          nodes[a].adj.push([e, b]);
          nodes[b].adj.push([e, a]);
        }
      }

  // packets that hop from node to node
  const packets = Array.from({ length: 14 }, () => spawnPacket());
  function spawnPacket() {
    const from = (Math.random() * nodes.length) | 0;
    const [e, to] = nodes[from].adj[(Math.random() * nodes[from].adj.length) | 0];
    return { from, to, e, t: Math.random(), speed: 0.006 + Math.random() * 0.01, hue: Math.random() < 0.7 ? ICE : LILAC };
  }

  let w = 0, h = 0, dpr = 1, unit = 60, cx = 0, cy = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = canvas.offsetWidth; h = canvas.offsetHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = w > 960;
    unit = Math.max(26, Math.min(w, h * 1.4) / (wide ? 19 : 13));
    cx = wide ? w * 0.66 : w * 0.5;
    cy = wide ? h * 0.46 : h * 0.24;
  }
  resize();
  window.addEventListener('resize', resize);

  const mouse = { x: -9999, y: -9999, nx: 0, ny: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (ev) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ev.clientX - r.left;
    mouse.y = ev.clientY - r.top;
    mouse.tx = (ev.clientX / window.innerWidth - 0.5);
    mouse.ty = (ev.clientY / window.innerHeight - 0.5);
  }, { passive: true });
  window.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

  let running = true, raf = 0, last = performance.now(), time = 0;
  const io = new IntersectionObserver(([entry]) => {
    const vis = entry.isIntersecting;
    if (vis && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    running = vis;
  });
  io.observe(canvas);

  function project(ay, ax) {
    const cyA = Math.cos(ay), syA = Math.sin(ay), cxA = Math.cos(ax), sxA = Math.sin(ax);
    const cam = 15;
    const f = 12;
    for (const n of nodes) {
      // rotate around Y then X
      let x = n.x * cyA + n.z * syA;
      let z = -n.x * syA + n.z * cyA;
      let y = n.y * cxA - z * sxA;
      z = n.y * sxA + z * cxA;
      const depth = z + cam;
      const s = f / depth;
      n.sx = cx + x * s * unit * 0.95;
      n.sy = cy + y * s * unit * 0.95;
      n.s = s;
      n.d = Math.max(0, Math.min(1, (cam + 6 - depth) / 12)); // 1 = near
    }
  }

  function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(64, now - last); last = now;
    time += dt;

    mouse.nx += (mouse.tx - mouse.nx) * 0.04;
    mouse.ny += (mouse.ty - mouse.ny) * 0.04;
    const ay = time * 0.00007 + mouse.nx * 0.7 + 0.5;
    const ax = -0.42 + mouse.ny * 0.35 + Math.sin(time * 0.00021) * 0.06;
    project(ay, ax);

    ctx.clearRect(0, 0, w, h);

    // pointer influence on nodes
    const R = 150;
    for (const n of nodes) {
      const dx = n.sx - mouse.x, dy = n.sy - mouse.y;
      const near = dx * dx + dy * dy < R * R ? 1 - Math.sqrt(dx * dx + dy * dy) / R : 0;
      n.glow += (near - n.glow) * 0.12;
    }

    // edges, bucketed by alpha for fewer state changes
    const buckets = [[], [], [], []];
    for (const [a, b] of edges) {
      const d = (nodes[a].d + nodes[b].d) * 0.5;
      buckets[Math.min(3, (d * 4) | 0)].push(a, b);
    }
    ctx.lineWidth = 1;
    buckets.forEach((list, bi) => {
      ctx.strokeStyle = rgba(ICE, 0.05 + bi * 0.08);
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 2) {
        const A = nodes[list[i]], Bn = nodes[list[i + 1]];
        ctx.moveTo(A.sx, A.sy); ctx.lineTo(Bn.sx, Bn.sy);
      }
      ctx.stroke();
    });

    // links to pointer
    for (const n of nodes) {
      if (n.glow > 0.05) {
        ctx.strokeStyle = rgba(ICE, n.glow * 0.45);
        ctx.beginPath(); ctx.moveTo(n.sx, n.sy); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }

    // nodes
    for (const n of nodes) {
      const r = (0.8 + n.d * 1.6) * (1 + n.glow * 1.6);
      ctx.fillStyle = n.glow > 0.05 ? rgba(ICE, 0.5 + n.glow * 0.5) : rgba(ICE, 0.12 + n.d * 0.5);
      ctx.beginPath(); ctx.arc(n.sx, n.sy, r, 0, Math.PI * 2); ctx.fill();
    }

    // packets
    if (!reduced) {
      for (let p of packets) {
        p.t += p.speed * (dt / 16);
        if (p.t >= 1) {
          // hop on to a neighbouring edge
          const opts = nodes[p.to].adj.filter(([, nb]) => nb !== p.from);
          const [e, nb] = opts[(Math.random() * opts.length) | 0] || nodes[p.to].adj[0];
          p.from = p.to; p.to = nb; p.e = e; p.t = 0;
        }
        const A = nodes[p.from], Bn = nodes[p.to];
        const x = A.sx + (Bn.sx - A.sx) * p.t, y = A.sy + (Bn.sy - A.sy) * p.t;
        const d = (A.d + Bn.d) / 2;
        // trail
        ctx.strokeStyle = rgba(p.hue, 0.15 + d * 0.5);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(A.sx, A.sy); ctx.lineTo(x, y); ctx.stroke();
        const g = ctx.createRadialGradient(x, y, 0, x, y, 10 + d * 8);
        g.addColorStop(0, rgba(p.hue, 0.9));
        g.addColorStop(1, rgba(p.hue, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, 10 + d * 8, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (!reduced) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // with reduced motion: draw once, redraw on resize/pointer
  if (reduced) {
    window.addEventListener('resize', () => requestAnimationFrame(frame));
  }

  return { destroy() { cancelAnimationFrame(raf); io.disconnect(); } };
}
