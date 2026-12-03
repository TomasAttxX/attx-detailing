/* Efectos visuales: título palabra por palabra, burbujas de espuma, cinta de servicios,
   pasos que se iluminan, tarjetas con inclinación 3D, botones magnéticos y destellos.
   Todo se omite con "reducir movimiento". */
import { $, $$, escapeHTML, REDUCED_MOTION } from '../core/dom.js';
import { catalog } from '../data/catalog.js';

const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Divide el titular en palabras para animarlas en cascada. */
function splitHeroTitle() {
  const title = $('.hero__title');
  if (!title || title.dataset.split) return;
  title.dataset.split = '1';
  let i = 0;
  const wrap = node => `<span class="w" style="--wi:${i++}">${node}</span>`;
  title.innerHTML = [...title.childNodes].map(node => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent.split(/(\s+)/).map(part => (part.trim() ? wrap(escapeHTML(part)) : part)).join('');
    }
    return wrap(node.outerHTML);
  }).join('');
}

/** Cinta infinita con servicios reales del catálogo. */
function buildMarquee() {
  const track = $('#marquee-track');
  if (!track) return;
  const items = new Set();
  Object.values(catalog.plans).forEach(p => p.benefits.forEach(b => b.items.forEach(item => {
    if (item.length <= 34) items.add(item.replace(/\s*\(.*\)$/, ''));
  })));
  catalog.extras.forEach(e => e.shortName && e.shortName.length <= 34 && items.add(e.shortName));
  const list = [...items].slice(0, 14);
  const row = list.map(t => `<span class="marquee__item">${escapeHTML(t)}</span><span class="marquee__sep" aria-hidden="true">✦</span>`).join('');
  track.innerHTML = row + row;   // duplicado para el bucle sin cortes
}

/** Burbujas de espuma que suben suavemente en el hero. */
function bubbles() {
  const hero = $('.hero');
  const canvas = $('#hero-bubbles');
  if (!hero || !canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, running = false, raf = 0;
  const count = window.innerWidth < 640 ? 16 : 28;
  const make = (anyY = true) => ({
    x: Math.random(), y: anyY ? Math.random() : 1.08,
    r: 3 + Math.random() * 14, s: 0.00025 + Math.random() * 0.0006,
    a: Math.random() * Math.PI * 2, wob: 0.0006 + Math.random() * 0.0012, o: 0.25 + Math.random() * 0.45,
  });
  const list = Array.from({ length: count }, () => make());

  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    list.forEach((b, i) => {
      b.y -= b.s; b.a += 0.02;
      if (b.y < -0.08) list[i] = make(false);
      const x = (b.x + Math.sin(b.a) * b.wob * 40) * w, y = b.y * h;
      const g = ctx.createRadialGradient(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.1, x, y, b.r);
      g.addColorStop(0, `rgba(255,255,255,${0.55 * b.o})`);
      g.addColorStop(0.55, `rgba(126,168,236,${0.08 * b.o})`);
      g.addColorStop(1, `rgba(126,168,236,${0.35 * b.o})`);
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    });
    if (running) raf = requestAnimationFrame(draw);
  };
  const start = () => { if (!running) { running = true; raf = requestAnimationFrame(draw); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop())).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}

/** Los 4 pasos de "Cómo funciona" se encienden uno detrás de otro al verlos. */
function lightSteps() {
  const list = $('#steps-list');
  if (!list) return;
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    $$('.how__step', list).forEach((step, i) => setTimeout(() => step.classList.add('is-lit'), 350 + i * 320));
  }, { threshold: 0.35 }).observe(list);
}

/** Inclinación 3D con brillo en las tarjetas de plan (solo con mouse). */
function tilt() {
  document.addEventListener('pointermove', e => {
    const card = e.target.closest?.('.plan-card, .cm-panel');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    card.style.setProperty('--rx', `${(0.5 - py) * 8}deg`);
    card.style.setProperty('--ry', `${(px - 0.5) * 10}deg`);
    card.style.setProperty('--gx', `${px * 100}%`);
    card.style.setProperty('--gy', `${py * 100}%`);
    card.classList.add('is-tilting');
  }, { passive: true });
  document.addEventListener('pointerout', e => {
    const card = e.target.closest?.('.plan-card, .cm-panel');
    if (card && !card.contains(e.relatedTarget)) card.classList.remove('is-tilting');
  });
}

/** Botones que "atraen" levemente el cursor. */
function magnetic() {
  $$('.hero__actions .btn, .cta__actions .btn, .quote-end .btn').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      btn.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.12}px ${(e.clientY - r.top - r.height / 2) * 0.2}px`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.translate = ''; });
  });
}

/** Pequeño destello de partículas al elegir un plan o sumar un extra. */
function sparkles() {
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-action="select-plan"], [data-action="toggle-extra"], [data-action="choose-plan"], [data-action="advisor-apply"]');
    if (!el || !e.clientX) return;
    if (el.dataset.action === 'toggle-extra' && el.getAttribute('aria-checked') === 'false') return;   // al quitar, sin destello
    const color = getComputedStyle(el).getPropertyValue('--plan').trim() || '#7ea8ec';
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('span');
      p.className = 'spark';
      p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;background:${i % 3 ? color : '#ffffff'}`;
      document.body.appendChild(p);
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.4, dist = 28 + Math.random() * 34;
      p.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(0)`, opacity: 0 },
      ], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = () => p.remove();
    }
  });
}

export function initFx() {
  buildMarquee();
  if (REDUCED_MOTION) return;
  splitHeroTitle();
  bubbles();
  lightSteps();
  sparkles();
  if (FINE_POINTER) { tilt(); magnetic(); }
}
