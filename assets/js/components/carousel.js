/* Carrusel de planes con scroll infinito (5 sets: [clon][clon][PRINCIPAL][clon][clon]) */
import { $, debounce, REDUCED_MOTION } from '../core/dom.js';

export const Carousel = {
  track: null,
  count: 0,
  setWidth: 0,
  pos: 0,
  running: false,
  raf: 0,
  lastT: 0,
  SPEED: 0.012,          // px por ms (~12 px/s)

  init(getPlan, planCount) {
    this.track = $('#plans-track');
    this.count = planCount;
    this.measure();
    this.center(getPlan(), false);

    this.track.addEventListener('scroll', () => this.wrap(), { passive: true });
    ['pointerdown', 'wheel', 'touchstart', 'focusin'].forEach(evt =>
      this.track.addEventListener(evt, () => this.stop(), { passive: true }));

    window.addEventListener('resize', debounce(() => { this.measure(); this.center(getPlan(), false); }, 150));

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(this.raf);
      else if (this.running) this.loop();
    });

    if (REDUCED_MOTION) this.enableSnap();
    else setTimeout(() => this.start(), 900);
  },

  measure() {
    const cards = this.track.children;
    this.setWidth = cards[this.count].offsetLeft - cards[0].offsetLeft;
  },

  /** Mantiene el scroll dentro de la zona segura [1 set, 3 sets]. */
  normalize(x) {
    const w = this.setWidth;
    if (!w) return x;
    if (x < w) return x + 2 * w;
    if (x > 3 * w) return x - 2 * w;
    return x;
  },

  wrap() {
    if (!this.setWidth || this.running) return;
    const x = this.track.scrollLeft;
    const n = this.normalize(x);
    if (n !== x) this.jump(n);
  },

  jump(x) {
    const snap = this.track.classList.contains('is-snapping');
    this.track.classList.remove('is-snapping');
    this.track.scrollTo({ left: x, behavior: 'instant' });
    if (snap) requestAnimationFrame(() => this.track.classList.add('is-snapping'));
  },

  center(id, smooth) {
    const card = $(`.plan-card[data-main][data-plan="${id}"]`, this.track);
    if (!card || !this.setWidth) return;
    const target = this.normalize(card.offsetLeft + card.offsetWidth / 2 - this.track.clientWidth / 2);
    this.track.classList.remove('is-snapping');
    this.track.scrollTo({ left: target, behavior: smooth && !REDUCED_MOTION ? 'smooth' : 'instant' });
    this.pos = target;
    if (!this.running) setTimeout(() => this.enableSnap(), smooth ? 600 : 0);
  },

  enableSnap() { if (!this.running) this.track.classList.add('is-snapping'); },

  start() {
    if (this.running || !this.setWidth) return;
    this.running = true;
    this.track.classList.remove('is-snapping');
    this.pos = this.track.scrollLeft;
    this.loop();
  },

  loop() {
    this.lastT = performance.now();
    const step = t => {
      if (!this.running) return;
      const dt = Math.min(t - this.lastT, 50);
      this.lastT = t;
      this.pos += this.SPEED * dt;
      if (this.pos > 3 * this.setWidth) this.pos -= 2 * this.setWidth;
      this.track.scrollLeft = this.pos;
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  },

  stop() {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.enableSnap();
  },
};
