// Live mock screens for the four secure apps.
// Each one only runs while its phone is on screen.

const pad = (n) => String(n).padStart(2, '0');
const fmt = (s) => `${pad((s / 3600) | 0)}:${pad(((s / 60) | 0) % 60)}:${pad(s % 60 | 0)}`;

// A loop clock that only ticks while active
function runner(onTick, period) {
  let raf = 0, start = 0, cycle = -1;
  const loop = (now) => {
    if (!start) start = now;
    const elapsed = (now - start) / 1000;
    const c = Math.floor(elapsed / period);
    const t = elapsed - c * period;
    onTick(t, c !== cycle);
    cycle = c;
    raf = requestAnimationFrame(loop);
  };
  return {
    start() { if (!raf) { start = 0; cycle = -1; raf = requestAnimationFrame(loop); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}

/* ---------------- Q-VPN ---------------- */
function vpn(el) {
  const state = el.querySelector('.vpn-state');
  const timer = el.querySelector('.vpn-timer');
  const dn = el.querySelector('.vpn-dn');
  const up = el.querySelector('.vpn-up');
  let d = 0, u = 0, phase = '';
  const set = (p, label) => {
    if (phase === p) return;
    phase = p;
    el.classList.remove('connecting', 'on');
    if (p !== 'idle') el.classList.add(p);
    state.textContent = label;
  };
  return runner((t) => {
    if (t < 1.4) {
      set('idle', 'Not connected');
      timer.textContent = '00:00:00';
      d = u = 0;
    } else if (t < 3.2) {
      set('connecting', 'Connecting…');
    } else {
      set('on', 'Connected');
      timer.textContent = fmt(Math.floor((t - 3.2) * 7)); // sped-up clock
      d += ((180 + Math.random() * 120) - d) * 0.05;
      u += ((60 + Math.random() * 40) - u) * 0.05;
    }
    dn.textContent = d.toFixed(1);
    up.textContent = u.toFixed(1);
  }, 10);
}

/* ---------------- Q-Collab ---------------- */
function collab(el) {
  const thread = el.querySelector('.collab-thread');
  const callTime = el.querySelector('.call-time');
  const script = [
    { at: 0.4, who: 'Sara', text: 'New build is up for testing' },
    { at: 1.6, who: 'Ali', text: 'Calls feel a lot smoother now' },
    { at: 2.6, typing: true, me: true },
    { at: 3.6, me: true, text: 'Certificate pinning is live too' },
    { at: 4.6, typing: true },
    { at: 5.6, who: 'Sara', text: 'Nice. Quick video call?' },
  ];
  let fired = 0;
  const add = (item) => {
    thread.querySelector('.typing')?.remove();
    const m = document.createElement('div');
    if (item.typing) {
      m.className = 'msg typing' + (item.me ? ' me' : '');
      m.innerHTML = '<i></i><i></i><i></i>';
    } else {
      m.className = 'msg' + (item.me ? ' me' : '');
      m.innerHTML = (item.who ? `<small>${item.who}</small>` : '') + item.text;
    }
    thread.appendChild(m);
    window.gsap?.from(m, { y: 14, opacity: 0, scale: 0.92, transformOrigin: item.me ? '100% 100%' : '0 100%', duration: 0.45, ease: 'back.out(1.8)' });
  };
  return runner((t, newCycle) => {
    if (newCycle) { thread.innerHTML = ''; fired = 0; el.classList.remove('in-call'); }
    while (fired < script.length && t >= script[fired].at) add(script[fired++]);
    if (t >= 6.8) el.classList.add('in-call');
    if (t >= 6.8 && t < 8) callTime.textContent = 'Connecting…';
    else if (t >= 8) callTime.textContent = fmt(Math.floor((t - 8) * 3)).slice(3);
    if (t >= 12.2) el.classList.remove('in-call');
  }, 13.2);
}

/* ---------------- Q-Courier ---------------- */
function mail(el) {
  const list = el.querySelector('.mail-list');
  const rows = [
    { av: 'FN', c: 'av-b', from: 'Finance', time: '9:12', sub: 'Signed invoices for March', u: true },
    { av: 'HR', c: 'av-a', from: 'People team', time: '8:47', sub: 'Updated leave policy' },
    { av: 'IT', c: 'av-b', from: 'IT security', time: 'Mon', sub: 'Device certificates renewed', u: true },
    { av: 'PM', c: 'av-a', from: 'Product', time: 'Mon', sub: 'Release notes, v2.4' },
    { av: 'OP', c: 'av-b', from: 'Operations', time: 'Sun', sub: 'Weekly status report' },
  ];
  const html = (r, extra = '') => `
    <li class="mail-row${r.u ? ' unread' : ''}${extra}">
      <span class="avatar ${r.c}">${r.av}</span>
      <b>${r.from}</b><time>${r.time}</time>
      <p>${r.sub}</p>
      ${extra ? '<span class="smime">Signed &amp; encrypted</span>' : ''}
    </li>`;
  let added = false;
  return runner((t, newCycle) => {
    if (newCycle) {
      added = false;
      list.innerHTML = rows.map((r) => html(r)).join('');
      window.gsap?.from(list.children, { x: 30, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'power3.out' });
    }
    if (!added && t > 2.4) {
      added = true;
      list.insertAdjacentHTML('afterbegin', html({ av: 'CL', c: 'av-a', from: 'Client legal', time: 'now', sub: 'Contract draft, please review', u: true }, ' new'));
      const n = list.firstElementChild;
      window.gsap?.from(n, { height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0, duration: 0.6, ease: 'power3.out' });
      window.gsap?.from(n.querySelector('.smime'), { scale: 0, duration: 0.5, delay: 0.5, ease: 'back.out(2.5)' });
    }
  }, 8);
}

/* ---------------- QPaisa ---------------- */
function trade(el) {
  const canvas = el.querySelector('.trade-chart');
  const ctx = canvas.getContext('2d');
  const priceEl = el.querySelector('.trade-price');
  const chgEl = el.querySelector('.trade-chg');
  const asks = el.querySelector('.asks');
  const bids = el.querySelector('.bids');
  const open = 67420;
  const pts = [];
  let p = open;
  for (let i = 0; i < 64; i++) { p += (Math.random() - 0.47) * 40; pts.push(p); }

  const mkRows = (box) => {
    box.innerHTML = Array.from({ length: 6 }, () => '<div class="book-row"><i></i><span></span><span></span></div>').join('');
    return [...box.children];
  };
  const askRows = mkRows(asks), bidRows = mkRows(bids);

  function draw() {
    const w = canvas.offsetWidth, h = canvas.offsetHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const min = Math.min(...pts) - 20, max = Math.max(...pts) + 20;
    const X = (i) => (i / (pts.length - 1)) * w;
    const Y = (v) => h - ((v - min) / (max - min)) * (h - 10) - 5;
    // grid
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    for (let g = 1; g < 4; g++) { ctx.beginPath(); ctx.moveTo(0, (h / 4) * g); ctx.lineTo(w, (h / 4) * g); ctx.stroke(); }
    // area
    const up = pts[pts.length - 1] >= open;
    const col = up ? '127,240,193' : '255,125,140';
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgba(${col},.32)`); grad.addColorStop(1, `rgba(${col},0)`);
    ctx.beginPath(); ctx.moveTo(0, h);
    pts.forEach((v, i) => ctx.lineTo(X(i), Y(v)));
    ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath();
    pts.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
    ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    // live dot
    const lx = X(pts.length - 1), ly = Y(pts[pts.length - 1]);
    ctx.fillStyle = `rgba(${col},.25)`; ctx.beginPath(); ctx.arc(lx - 3, ly, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgb(${col})`; ctx.beginPath(); ctx.arc(lx - 3, ly, 3.5, 0, Math.PI * 2); ctx.fill();
    // dashed price line
    ctx.setLineDash([3, 4]); ctx.strokeStyle = `rgba(${col},.5)`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke(); ctx.setLineDash([]);
  }

  function book(price) {
    askRows.forEach((r, i) => {
      r.children[0].style.width = 15 + Math.random() * 80 + '%';
      r.children[1].textContent = (price + (6 - i) * 2.5).toFixed(1);
      r.children[2].textContent = (Math.random() * 1.8).toFixed(3);
    });
    bidRows.forEach((r, i) => {
      r.children[0].style.width = 15 + Math.random() * 80 + '%';
      r.children[1].textContent = (price - (i + 1) * 2.5).toFixed(1);
      r.children[2].textContent = (Math.random() * 1.8).toFixed(3);
    });
  }

  let lastStep = 0, prev = pts[pts.length - 1];
  const r = runner((t) => {
    const now = performance.now();
    if (now - lastStep > 450) {
      lastStep = now;
      let v = pts[pts.length - 1] + (Math.random() - 0.48) * 45;
      v += (open - v) * 0.01;
      pts.push(v); pts.shift();
      priceEl.textContent = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      priceEl.classList.toggle('up', v >= prev); priceEl.classList.toggle('down', v < prev);
      prev = v;
      const pct = ((v - open) / open) * 100;
      chgEl.textContent = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
      chgEl.classList.toggle('neg', pct < 0);
      book(v);
      draw();
    }
  }, 1000);
  draw(); book(prev);
  return r;
}

const builders = { vpn, collab, mail, trade };

export function initPhones({ reduced = false } = {}) {
  const screens = document.querySelectorAll('[data-phone]');
  const controllers = new Map();
  screens.forEach((el) => {
    const make = builders[el.dataset.phone];
    if (make) controllers.set(el, make(el));
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const c = controllers.get(e.target);
      if (!c) return;
      e.isIntersecting ? c.start() : c.stop();
    });
  }, { threshold: 0.35 });
  controllers.forEach((_, el) => io.observe(el));

  // With reduced motion, run each screen briefly so it shows a finished state, then hold it.
  if (reduced) {
    controllers.forEach((c) => { c.start(); setTimeout(() => c.stop(), 7000); });
    io.disconnect();
  }
}
