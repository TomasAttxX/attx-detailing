/* Animaciones: aparición al hacer scroll, barra de progreso, parallax del hero, luz que sigue al cursor y contador numérico */
import { $, $$, REDUCED_MOTION } from '../core/dom.js';

const html = document.documentElement;

/** Los elementos con [data-reveal] (o hijos de [data-reveal-group]) aparecen al entrar en pantalla. */
export function initReveal() {
  $$('[data-reveal]').forEach(el => el.classList.add('reveal'));
  $$('[data-reveal-group]').forEach(group => {
    [...group.children].forEach((child, i) => {
      child.classList.add('reveal');
      child.style.setProperty('--d', `${i * 90}ms`);
    });
  });

  const items = $$('.reveal');
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.remove('reveal'));
    html.classList.add('js-ready');
    return;
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      io.unobserve(el);
      el.classList.add('is-in');
      // al terminar, se limpia para no dejar transformaciones que molesten a otros estilos
      setTimeout(() => { el.classList.remove('reveal', 'is-in'); el.style.removeProperty('--d'); }, 1300);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

  items.forEach(el => io.observe(el));
  html.classList.add('js-ready');
}

/** Barra de progreso de lectura y desplazamiento suave del encabezado. */
export function initScrollEffects() {
  const bar = $('#progress');
  const hero = $('.hero');
  let ticking = false;

  const update = () => {
    ticking = false;
    const max = html.scrollHeight - html.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, html.scrollTop / max) : 0})`;
    if (hero && !REDUCED_MOTION) {
      const p = Math.min(1, Math.max(0, html.scrollTop / (hero.offsetHeight * 0.9)));
      hero.style.setProperty('--hero-p', p.toFixed(3));
    }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/** Brillo suave que sigue al cursor sobre las tarjetas (solo con mouse). */
export function initSpotlight() {
  if (!window.matchMedia('(hover: hover)').matches) return;
  document.addEventListener('pointermove', e => {
    const el = e.target.closest?.('.how__step, .step, .cta');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
}

/** Anima un número de su valor actual al nuevo (ej. el total al cambiar el plan). */
export function tweenNumber(el, to, format, { duration = 650 } = {}) {
  cancelAnimationFrame(el._raf);
  const from = el._val;
  el._val = to;
  if (REDUCED_MOTION || from === undefined || from === to) { el.textContent = format(to); return; }

  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / duration);
    const eased = 1 - Math.pow(1 - k, 3);
    el.textContent = format(k < 1 ? Math.round((from + (to - from) * eased) / 10) * 10 : to);
    if (k < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}
