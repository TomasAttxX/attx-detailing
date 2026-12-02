/* Carrusel de consejos */
import { $, $$, icon, escapeHTML, REDUCED_MOTION, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { tips } from '../data/content.js';

const Tips = {
  index: 0,
  timer: 0,
  INTERVAL: 10000,

  go(i) {
    const n = tips.length;
    this.index = (i + n) % n;
    $('#tips-track').style.transform = `translateX(-${this.index * 100}%)`;
    $$('.tip').forEach((el, k) => el.setAttribute('aria-hidden', k !== this.index));
    $$('.tips__dot').forEach((el, k) => el.setAttribute('aria-selected', k === this.index));
    this.play();
  },
  play() {
    clearInterval(this.timer);
    if (!REDUCED_MOTION) this.timer = setInterval(() => this.go(this.index + 1), this.INTERVAL);
  },
  pause() { clearInterval(this.timer); },
};

export function initTips() {
  $('#tips-track').innerHTML = tips.map((t, i) => `
    <article class="tip" data-tone="${t.tone}" role="group" aria-roledescription="consejo"
             aria-label="${i + 1} de ${tips.length}" ${i ? 'aria-hidden="true"' : ''}>
      <span class="tip__icon">${icon(t.icon)}</span>
      <div>
        <h3 class="tip__title">${t.title}</h3>
        <p class="tip__text">${t.text}</p>
      </div>
    </article>`).join('');

  $('#tips-dots').innerHTML = tips.map((t, i) => `
    <button type="button" class="tips__dot" role="tab" data-action="go-tip" data-tip="${i}"
            aria-selected="${i === 0}" aria-label="Consejo ${i + 1}: ${escapeHTML(t.title)}"></button>`).join('');

  registerActions({ 'go-tip': el => Tips.go(Number(el.dataset.tip)) });

  const vp = $('#tips-viewport');
  let x0 = 0, y0 = 0;
  vp.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  vp.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) Tips.go(Tips.index + (dx < 0 ? 1 : -1));
  }, { passive: true });

  const section = $('.tips');
  section.addEventListener('mouseenter', () => Tips.pause());
  section.addEventListener('mouseleave', () => Tips.play());
  section.addEventListener('focusin', () => Tips.pause());
  section.addEventListener('focusout', () => Tips.play());

  Tips.play();
  refreshIcons();
}
