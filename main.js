const { gsap, ScrollTrigger, Lenis } = window;
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');
gsap.registerPlugin(ScrollTrigger);

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (location.hostname === 'localhost') window.__lenis = lenis;
}
const go = (sel) => {
  const el = document.querySelector(sel);
  if (!el) return;
  lenis ? lenis.scrollTo(el, { duration: 1.3 }) : el.scrollIntoView({ behavior: 'smooth' });
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href') === '#main') return;
  e.preventDefault();
  go(a.getAttribute('href'));
});

/* ---------------- intro: blur-in ---------------- */
if (reduced) {
  document.querySelectorAll('.blur-in').forEach((el) => (el.style.cssText = 'opacity:1;filter:none;transform:none'));
} else {
  gsap.to('.blur-in', { opacity: 1, filter: 'blur(0px)', y: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out', delay: 0.15 });
  gsap.from('.top', { opacity: 0, y: -16, duration: 1, delay: 0.6, ease: 'expo.out' });
  gsap.from('.dock', { opacity: 0, y: 40, duration: 1.1, delay: 0.9, ease: 'expo.out' });
}

/* ---------------- aurora follows the pointer a little ---------------- */
if (!reduced && matchMedia('(pointer: fine)').matches) {
  const aurora = document.querySelector('.aurora');
  const ax = gsap.quickTo(aurora, 'x', { duration: 2.5, ease: 'power2.out' });
  const ay = gsap.quickTo(aurora, 'y', { duration: 2.5, ease: 'power2.out' });
  addEventListener('pointermove', (e) => {
    ax((e.clientX / innerWidth - 0.5) * 60);
    ay((e.clientY / innerHeight - 0.5) * 60);
  }, { passive: true });
}

/* ---------------- ask box ---------------- */
const EMAIL = 'fahadhaider04@gmail.com';
const ANSWERS = {
  shipped: {
    text: "Three secure apps I built natively for Android and iOS, all live on the App Store and Google Play: Q-VPN, a post-quantum enterprise VPN; Q-Collab, team chat with WebRTC audio and video calls; and Q-Courier, encrypted business mail. I also built the trading screens for QPaisa, the dashboards and Stripe payments for Trade Heroes, dashboards for Callmai, and Flutter apps like Telefanz and Canyur.",
    actions: [['See the work', '#work']],
  },
  security: {
    text: "Security is most of my current job. I've added certificate pinning and fingerprint sign-in, S/MIME email encryption and signing, and certificate-based device enrolment for a VPN. On the backend I handle API security, validation and error handling.",
    actions: [['See Q-VPN and Q-Collab', '#work']],
  },
  stack: {
    text: "On the web: React, Next.js and Tailwind CSS. Backend: Node.js, Express, PostgreSQL and MySQL. Native mobile: Swift for iOS, Java and XML for Android. Cross-platform: Flutter, Dart, React Native and Cordova. Plus WebRTC, IMAP and SMTP, S/MIME and Stripe.",
    actions: [['See the full stack', '#stack']],
  },
  experience: {
    text: "Three years. Since February 2026 I've been a junior security engineer at a company that builds secure communication software. Before that I spent two years as a full stack developer at two software companies. I have a BS in Computer Science from NUML.",
    actions: [['See my experience', '#path']],
  },
  available: {
    text: `Yes. I'm taking on freelance web and mobile projects: secure apps, dashboards, marketplaces and cross-platform builds. The quickest way to reach me is ${EMAIL}.`,
    actions: [['Email me', `mailto:${EMAIL}`], ['Copy email', 'copy']],
  },
  location: {
    text: "I'm based in Islamabad, Pakistan, and I work remotely with teams and clients anywhere.",
    actions: [['Email me', `mailto:${EMAIL}`]],
  },
  fallback: {
    text: "I don't have an answer written for that one. Try asking about my apps, my stack, security, my experience or whether I'm available, or just email me.",
    actions: [['Email me', `mailto:${EMAIL}`]],
  },
};
const MATCH = [
  ['available', /hire|freelance|availab|work with|contact|email|rate|price|cost|project/i],
  ['security', /secur|encrypt|pinn|s\/?mime|vpn|quantum|privacy|safe/i],
  ['stack', /stack|tech|language|framework|react|node|flutter|swift|java|tool|skill/i],
  ['experience', /experience|year|job|work(ed)?\b|career|company|education|degree|background|cv|resume/i],
  ['location', /where|based|location|city|country|remote|time ?zone/i],
  ['shipped', /ship|built|build|app|project|portfolio|made|work/i],
];
const LABELS = {
  shipped: 'What have you shipped?', security: 'How do you secure apps?', stack: "What's your stack?", available: 'Can I hire you?',
};

const ask = document.querySelector('.ask');
const log = document.querySelector('.ask-log');
const form = document.querySelector('.ask-form');
const input = document.querySelector('.ask-input');
let busy = false;

function classify(q) {
  for (const [key, re] of MATCH) if (re.test(q)) return key;
  return 'fallback';
}

function scrollLog() { log.scrollTop = log.scrollHeight; }

async function answer(question, key) {
  if (busy) return;
  busy = true;
  log.classList.add('has-items');
  const q = document.createElement('div');
  q.className = 'q';
  q.textContent = question;
  log.appendChild(q);
  if (!reduced) gsap.from(q, { opacity: 0, y: 10, scale: 0.96, transformOrigin: '100% 100%', duration: 0.4, ease: 'back.out(2)' });

  const a = document.createElement('div');
  a.className = 'a';
  a.innerHTML = '<span class="a-avatar" aria-hidden="true">FH</span><div class="a-text"><span class="thinking"><span class="thinking-text">Thinking</span></span></div>';
  log.appendChild(a);
  scrollLog();
  ask.classList.add('is-thinking');

  const data = ANSWERS[key];
  const body = a.querySelector('.a-text');
  await new Promise((r) => setTimeout(r, reduced ? 0 : 650 + Math.random() * 400));

  // stream the answer word by word
  const p = document.createElement('p');
  body.innerHTML = '';
  body.appendChild(p);
  const words = data.text.split(' ');
  if (reduced) {
    p.textContent = data.text;
  } else {
    const caret = document.createElement('span');
    caret.className = 'cursor-caret';
    for (let i = 0; i < words.length; i++) {
      p.textContent = words.slice(0, i + 1).join(' ');
      p.appendChild(caret);
      if (i % 3 === 0) scrollLog();
      await new Promise((r) => setTimeout(r, 22 + Math.random() * 28));
    }
    caret.remove();
  }

  if (data.actions?.length) {
    const acts = document.createElement('div');
    acts.className = 'a-actions';
    data.actions.forEach(([label, href]) => {
      let el;
      if (href === 'copy') {
        el = document.createElement('button');
        el.type = 'button';
        el.addEventListener('click', () => copyEmail());
      } else {
        el = document.createElement('a');
        el.href = href;
      }
      el.textContent = label;
      acts.appendChild(el);
    });
    body.appendChild(acts);
    if (!reduced) gsap.from(acts.children, { opacity: 0, y: 6, stagger: 0.06, duration: 0.4, ease: 'power2.out' });
  }
  ask.classList.remove('is-thinking');
  scrollLog();
  busy = false;
}

document.querySelectorAll('.ask-chips button').forEach((b) => {
  b.addEventListener('click', () => answer(LABELS[b.dataset.q] || b.textContent, b.dataset.q));
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (!q || busy) return;
  input.value = '';
  answer(q, classify(q));
});

// Placeholder cycles through example questions
const examples = ['Ask about my apps, stack or availability', 'Try: which apps are on the App Store?', 'Try: do you know WebRTC?', 'Try: are you open to freelance work?'];
let ex = 0;
if (!reduced) setInterval(() => {
  if (document.activeElement === input || input.value) return;
  ex = (ex + 1) % examples.length;
  input.placeholder = examples[ex];
}, 3800);

/* ---------------- copy email + toast ---------------- */
const toast = document.querySelector('.toast');
let tt;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('is-on');
  clearTimeout(tt);
  tt = setTimeout(() => toast.classList.remove('is-on'), 2000);
}
async function copyEmail() {
  try { await navigator.clipboard.writeText(EMAIL); showToast('Email copied'); }
  catch { location.href = `mailto:${EMAIL}`; }
}
document.querySelector('.copy').addEventListener('click', copyEmail);

/* ---------------- bento: reveal, tilt, spotlight ---------------- */
if (!reduced) {
  ScrollTrigger.batch('.tile', {
    start: 'top 88%',
    onEnter: (els) => gsap.from(els, { opacity: 0, y: 50, scale: 0.96, filter: 'blur(8px)', duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'filter' }),
    once: true,
  });
}
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
document.querySelectorAll('.tile').forEach((tile) => {
  tile.addEventListener('pointermove', (e) => {
    const r = tile.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    tile.style.setProperty('--mx', x + 'px');
    tile.style.setProperty('--my', y + 'px');
    if (fine && !reduced) {
      gsap.to(tile, { rotateY: ((x / r.width) - 0.5) * 6, rotateX: -((y / r.height) - 0.5) * 6, transformPerspective: 900, duration: 0.5, ease: 'power2.out' });
    }
  });
  tile.addEventListener('pointerleave', () => {
    if (fine && !reduced) gsap.to(tile, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
  });
});

/* ---------------- tile visuals ---------------- */
// Run a visual only while its tile is on screen
function whenVisible(el, start, stop) {
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(el);
}

// VPN: toggle connecting / connected
{
  const vis = document.querySelector('.vis-vpn');
  const label = vis.querySelector('.vpn-label');
  let timer;
  const cycle = () => {
    vis.classList.add('off'); label.textContent = 'Connecting…';
    timer = setTimeout(() => {
      vis.classList.remove('off'); label.textContent = 'Connected, quantum-safe';
      timer = setTimeout(cycle, 5200);
    }, 1600);
  };
  if (reduced) { label.textContent = 'Connected, quantum-safe'; }
  else whenVisible(vis, () => { clearTimeout(timer); cycle(); }, () => clearTimeout(timer));
}

// Dashboard bars
{
  const bars = document.querySelectorAll('.bars i');
  const shuffle = () => bars.forEach((b) => b.style.setProperty('--h', 25 + Math.random() * 75 + '%'));
  shuffle();
  let iv;
  if (!reduced) whenVisible(document.querySelector('.vis-dash'), () => { iv = setInterval(shuffle, 1600); }, () => clearInterval(iv));
}

// Voice wave
{
  const wave = document.querySelector('.wave');
  for (let i = 0; i < 28; i++) {
    const b = document.createElement('i');
    const center = 1 - Math.abs(i - 13.5) / 14;
    b.style.setProperty('--h', 25 + center * 70 + Math.random() * 10 + '%');
    b.style.animationDelay = -(Math.random() * 1.1) + 's';
    b.style.animationDuration = 0.8 + Math.random() * 0.6 + 's';
    wave.appendChild(b);
  }
}

// Sparkline
{
  const canvas = document.querySelector('.spark');
  const price = document.querySelector('.spark-price');
  const ctx = canvas.getContext('2d');
  const pts = [];
  let v = 67420;
  for (let i = 0; i < 40; i++) { v += (Math.random() - 0.46) * 50; pts.push(v); }
  const draw = () => {
    const w = canvas.offsetWidth, h = canvas.offsetHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return;
    canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const min = Math.min(...pts), max = Math.max(...pts);
    const X = (i) => (i / (pts.length - 1)) * w, Y = (p) => h - 8 - ((p - min) / (max - min || 1)) * (h - 40);
    const style = getComputedStyle(root);
    const violet = style.getPropertyValue('--violet').trim() || '#6D5BFF';
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(109,91,255,.28)'); g.addColorStop(1, 'rgba(109,91,255,0)');
    ctx.beginPath(); ctx.moveTo(0, h); pts.forEach((p, i) => ctx.lineTo(X(i), Y(p))); ctx.lineTo(w, h); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p)) : ctx.moveTo(X(i), Y(p))));
    ctx.strokeStyle = violet; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(X(pts.length - 1) - 3, Y(pts[pts.length - 1]), 4, 0, 7); ctx.fillStyle = violet; ctx.fill();
  };
  const step = () => {
    v += (Math.random() - 0.48) * 50; pts.push(v); pts.shift();
    price.textContent = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    draw();
  };
  draw();
  addEventListener('resize', draw);
  let iv;
  if (!reduced) whenVisible(canvas, () => { iv = setInterval(step, 700); }, () => clearInterval(iv));
}

/* ---------------- counters ---------------- */
document.querySelectorAll('[data-count]').forEach((el) => {
  const end = +el.dataset.count;
  if (reduced) { el.textContent = end; return; }
  ScrollTrigger.create({
    trigger: el, start: 'top 90%', once: true,
    onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: end, duration: 1.4, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) }); },
  });
});

/* ---------------- section headings + path ---------------- */
if (!reduced) {
  document.querySelectorAll('.sec-head').forEach((h) => {
    gsap.from(h.children, { opacity: 0, y: 30, filter: 'blur(10px)', duration: 1.1, stagger: 0.1, ease: 'expo.out', clearProps: 'filter', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  ScrollTrigger.batch('.path-item', {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.from(els, { opacity: 0, x: -40, duration: 1, stagger: 0.1, ease: 'expo.out' }),
  });
  gsap.from('.contact-card', { opacity: 0, y: 60, scale: 0.95, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.contact', start: 'top 80%' } });
}

/* ---------------- marquee: speeds up with scroll velocity ---------------- */
{
  const rows = [...document.querySelectorAll('.marquee-row')];
  rows.forEach((row) => row.append(...[...row.children].map((n) => n.cloneNode(true))));
  if (!reduced) {
    const state = rows.map((row, i) => ({ row, x: i ? -row.scrollWidth / 2 : 0, dir: i ? 1 : -1 }));
    let boost = 0;
    lenis?.on('scroll', ({ velocity }) => { boost = Math.min(8, Math.abs(velocity) * 0.4); });
    gsap.ticker.add((t, dt) => {
      boost *= 0.94;
      state.forEach((s) => {
        const half = s.row.scrollWidth / 2;
        s.x += s.dir * (0.6 + boost) * (dt / 16);
        if (s.x <= -half) s.x += half;
        if (s.x >= 0) s.x -= half;
        s.row.style.transform = `translate3d(${s.x}px,0,0)`;
      });
    });
  }
}

/* ---------------- dock: magnify + active section ---------------- */
const dock = document.querySelector('.dock');
const items = [...dock.querySelectorAll('.dock-item')];
if (fine && !reduced) {
  dock.addEventListener('pointermove', (e) => {
    items.forEach((it) => {
      const r = it.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const s = 1 + Math.max(0, 1 - d / 120) * 0.45;
      gsap.to(it, { scale: s, duration: 0.25, ease: 'power2.out' });
    });
  });
  dock.addEventListener('pointerleave', () => gsap.to(items, { scale: 1, duration: 0.4, ease: 'elastic.out(1, 0.5)' }));
}
items.forEach((it) => {
  const href = it.getAttribute('href');
  if (!href) return;
  ScrollTrigger.create({
    trigger: href, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => it.classList.toggle('is-active', self.isActive),
  });
});

/* ---------------- theme toggle ---------------- */
const toggle = document.querySelector('.theme-toggle');
const setLabel = () => toggle.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
setLabel();
toggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    root.dataset.theme = next;
    try { localStorage.setItem('fh-theme', next); } catch {}
    document.querySelector('meta[name="theme-color"]').content = next === 'dark' ? '#0B0E1F' : '#EEF1F8';
    setLabel();
    document.querySelector('.spark') && dispatchEvent(new Event('resize'));
  };
  // circular reveal where supported
  if (document.startViewTransition && !reduced) {
    const r = toggle.getBoundingClientRect();
    root.style.setProperty('--vx', r.left + r.width / 2 + 'px');
    root.style.setProperty('--vy', r.top + r.height / 2 + 'px');
    document.startViewTransition(apply);
  } else apply();
});

addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
