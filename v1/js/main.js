import { initLattice } from './lattice.js';
import { initPhones } from './phones.js';

const { gsap, ScrollTrigger, Lenis } = window;
const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');
if (reduced) root.classList.add('reduced');

gsap.registerPlugin(ScrollTrigger);

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (location.hostname === 'localhost') window.__lenis = lenis; // handy for local testing
}
const scrollTo = (target) => {
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
  else (typeof target === 'number' ? window.scrollTo(0, target) : target.scrollIntoView());
};
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id === '#main') return;
    const el = id === '#top' ? 0 : document.querySelector(id);
    if (el === null) return;
    e.preventDefault();
    scrollTo(el);
  });
});

/* ---------------- text helpers ---------------- */
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=<>/';
const rand = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

// Wrap each character so a scrambled glyph can sit over it without changing width
function cipherize(el) {
  const text = el.textContent;
  el.textContent = '';
  return [...text].map((c) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = c;
    s.setAttribute('aria-hidden', 'true');
    el.appendChild(s);
    return s;
  });
}

function decrypt(chars, { duration = 1.4, delay = 0 } = {}) {
  chars.forEach((c) => { c.classList.add('scr'); c.dataset.g = rand(); });
  return new Promise((res) => {
    const startAt = performance.now() + delay * 1000;
    const total = chars.length;
    // each char locks in at a staggered time
    const lockAt = chars.map((_, i) => (i / total) * 0.65 + Math.random() * 0.25);
    let lastSwap = 0;
    function tick(now) {
      if (now < startAt) return requestAnimationFrame(tick);
      const p = Math.min(1, (now - startAt) / (duration * 1000));
      const swap = now - lastSwap > 45;
      if (swap) lastSwap = now;
      chars.forEach((c, i) => {
        if (p >= lockAt[i]) c.classList.remove('scr');
        else if (swap) c.dataset.g = rand();
      });
      if (p < 1) requestAnimationFrame(tick); else res();
    }
    requestAnimationFrame(tick);
  });
}

// Plain text scramble for hover (keeps the final text in data-text)
function scramble(el, duration = 600) {
  if (reduced || el._busy) return;
  const final = el.dataset.text || (el.dataset.text = el.textContent);
  el._busy = true;
  const start = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - start) / duration);
    const n = Math.floor(p * final.length);
    let out = final.slice(0, n);
    for (let i = n; i < final.length; i++) out += final[i] === ' ' ? ' ' : rand().toLowerCase();
    el.textContent = out;
    if (p < 1) requestAnimationFrame(tick);
    else { el.textContent = final; el._busy = false; }
  }
  requestAnimationFrame(tick);
}

// Split headings into words that rise out of a mask
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="sw" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  return el.querySelectorAll('.sw > span');
}
function splitChars(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words
    .map((w) => `<span class="cw" aria-hidden="true">${[...w].map((c) => `<span class="cc">${c}</span>`).join('')}</span>`)
    .join(' ');
  return el.querySelectorAll('.cc');
}

/* ---------------- hero ---------------- */
initLattice(document.querySelector('.lattice'), { reduced });
const nameLines = [...document.querySelectorAll('[data-cipher]')].map(cipherize);

function countUp() {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = +el.dataset.count;
    if (reduced) { el.textContent = end; return; }
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) });
  });
}

function heroIntro() {
  if (reduced) { countUp(); return; }
  nameLines.forEach((chars, i) => decrypt(chars, { duration: 1.5, delay: i * 0.25 }));
  gsap.from('.hero-name .hero-line', { yPercent: 30, opacity: 0, duration: 1.2, stagger: 0.15, ease: 'expo.out' });
  gsap.to('.hero .reveal-up', { opacity: 1, y: 0, duration: 1, stagger: 0.12, delay: 0.5, ease: 'expo.out', onStart: countUp });
  gsap.from('.nav', { yPercent: -100, opacity: 0, duration: 1, delay: 0.4, ease: 'expo.out' });
  gsap.fromTo('.lattice', { '--in': 0, scale: 1.08 }, { '--in': 1, scale: 1, duration: 2.4, ease: 'power2.out' });
}

/* ---------------- loader ---------------- */
const loader = document.querySelector('.loader');
if (reduced || sessionStorage.getItem('fh-seen')) {
  loader.remove();
  heroIntro();
} else {
  document.body.classList.add('is-loading');
  sessionStorage.setItem('fh-seen', '1');
  const tl = gsap.timeline({
    onComplete: () => { loader.remove(); document.body.classList.remove('is-loading'); },
  });
  tl.to('.loader-steps li', { opacity: 1, y: 0, duration: 0.3, stagger: 0.38, ease: 'power2.out' })
    .to('.loader-bar span', { scaleX: 1, duration: 1.15, ease: 'power2.inOut' }, 0)
    .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '+=0.15')
    .add(heroIntro, '-=0.45');
}

/* ---------------- hero on scroll ---------------- */
if (!reduced) {
  gsap.to('.hero-name', {
    yPercent: -18, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.fromTo('.lattice', { '--sf': 1, yPercent: 0 }, {
    '--sf': 0.15, yPercent: 12, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
}

/* ---------------- section titles ---------------- */
document.querySelectorAll('[data-split]').forEach((el) => {
  const words = splitWords(el);
  if (reduced) return;
  gsap.from(words, {
    yPercent: 110, rotate: 4, duration: 1.1, stagger: 0.06, ease: 'expo.out',
    scrollTrigger: { trigger: el, start: 'top 85%' },
  });
});

/* ---------------- secure apps: pinned horizontal ---------------- */
const mm = gsap.matchMedia();
mm.add('(min-width: 961px) and (prefers-reduced-motion: no-preference)', () => {
  const track = document.querySelector('.apps-track');
  const pin = document.querySelector('.apps-pin');
  const distance = () => track.scrollWidth - window.innerWidth;

  const tween = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: pin, pin: true, scrub: 1, start: 'top top',
      end: () => '+=' + distance(),
      invalidateOnRefresh: true,
      anticipatePin: 1,
    },
  });
  gsap.to('.apps-progress span', {
    scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + distance(), scrub: true },
  });

  document.querySelectorAll('.app-panel').forEach((panel) => {
    const phone = panel.querySelector('.phone');
    const copy = panel.querySelector('.app-copy');
    const name = panel.querySelector('.app-name');
    gsap.fromTo(phone,
      { rotateY: -28, rotateX: 6, y: 80, scale: 0.88 },
      { rotateY: 0, rotateX: 0, y: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left 90%', end: 'center 55%', scrub: true } });
    gsap.fromTo(phone,
      { rotateY: 0 },
      { rotateY: 22, y: -40, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'center 45%', end: 'right 10%', scrub: true } });
    gsap.from(copy, {
      x: 120, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left 85%', end: 'left 35%', scrub: true },
    });
    ScrollTrigger.create({
      trigger: panel, containerAnimation: tween, start: 'left 60%',
      onEnter: () => scramble(name, 700), onEnterBack: () => scramble(name, 700),
    });
  });
  // first panel is already in view when the pin starts
  return () => {};
});
mm.add('(max-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
  document.querySelectorAll('.app-panel').forEach((panel) => {
    gsap.from(panel.querySelector('.phone'), {
      y: 80, rotateX: 18, opacity: 0, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: panel, start: 'top 75%' },
    });
  });
});
initPhones({ reduced });

/* ---------------- work accordion ---------------- */
document.querySelectorAll('.work-row').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.work-item');
    const open = !item.classList.contains('is-open');
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    setTimeout(() => ScrollTrigger.refresh(), 650);
  });
});
if (!reduced) {
  gsap.from('.work-item', {
    y: 40, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out',
    scrollTrigger: { trigger: '.work-list', start: 'top 80%' },
  });
}

/* ---------------- hover scramble ---------------- */
document.querySelectorAll('[data-scramble]').forEach((el) => {
  const target = el.closest('.work-row') || el;
  target.addEventListener('mouseenter', () => scramble(el, 500));
});

/* ---------------- timeline ---------------- */
const timeline = document.querySelector('.timeline');
gsap.to(timeline, {
  '--tl': 1, ease: 'none',
  scrollTrigger: { trigger: timeline, start: 'top 60%', end: 'bottom 60%', scrub: true },
});
document.querySelectorAll('.tl-item').forEach((item) => {
  ScrollTrigger.create({
    trigger: item, start: 'top 60%',
    onEnter: () => item.classList.add('is-lit'),
    onLeaveBack: () => item.classList.remove('is-lit'),
  });
  if (!reduced) {
    gsap.from(item.querySelectorAll('.tl-date, .tl-role, .tl-org, .tl-text'), {
      x: 40, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out',
      scrollTrigger: { trigger: item, start: 'top 78%' },
    });
  }
});

/* ---------------- stack ---------------- */
document.querySelectorAll('.stack-group').forEach((g) => {
  g.addEventListener('pointermove', (e) => {
    const r = g.getBoundingClientRect();
    g.style.setProperty('--mx', e.clientX - r.left + 'px');
    g.style.setProperty('--my', e.clientY - r.top + 'px');
  });
});
if (!reduced) {
  gsap.from('.stack-group li', {
    y: 24, opacity: 0, duration: 0.7, stagger: 0.025, ease: 'power3.out',
    scrollTrigger: { trigger: '.stack-grid', start: 'top 78%' },
  });
}

/* ---------------- contact ---------------- */
const contactChars = splitChars(document.querySelector('[data-split-chars]'));
if (!reduced) {
  gsap.from(contactChars, {
    yPercent: 115, rotate: 8, duration: 1.1, stagger: 0.022, ease: 'expo.out',
    scrollTrigger: { trigger: '.contact', start: 'top 70%' },
  });
  gsap.from('.contact-lede, .contact-actions', {
    y: 30, opacity: 0, duration: 1, stagger: 0.1, delay: 0.3, ease: 'expo.out',
    scrollTrigger: { trigger: '.contact', start: 'top 70%' },
  });
}

const toast = document.querySelector('.toast');
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
}
document.querySelector('.email-copy').addEventListener('click', async (e) => {
  const email = e.currentTarget.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    showToast('Email copied');
    const hint = e.currentTarget.querySelector('.email-hint');
    hint.textContent = 'Copied';
    setTimeout(() => (hint.textContent = 'Copy email'), 2200);
  } catch {
    window.location.href = `mailto:${email}`;
  }
});

/* ---------------- nav ---------------- */
const nav = document.querySelector('.nav');
let lastY = 0;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (self) => {
    const y = self.scroll();
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > 400 && y > lastY && !nav.matches(':focus-within'));
    lastY = y;
  },
});
document.querySelectorAll('.nav-links a').forEach((a) => {
  const sec = document.querySelector(a.getAttribute('href'));
  ScrollTrigger.create({
    trigger: sec, start: 'top 50%', end: 'bottom 50%',
    onToggle: (self) => a.classList.toggle('is-active', self.isActive),
  });
});

/* ---------------- cursor + magnetic ---------------- */
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (finePointer && !reduced) {
  const cursor = document.querySelector('.cursor');
  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    root.classList.add('has-cursor');
    xTo(e.clientX); yTo(e.clientY);
  }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('has-cursor'));
  window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  document.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });

  document.querySelectorAll('.magnetic').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.3);
      my((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
