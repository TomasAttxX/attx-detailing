/* Intro: el logo aparece solo, y luego "hace zoom out": viaja hasta la barra superior
   mientras el resto de la página se revela. Se omite con movimiento reducido o con ?nointro. */
import { $ } from '../core/dom.js';

const html = document.documentElement;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const HOLD_MS = 2200;          // tiempo del logo antes del zoom out
const OUTRO_MS = 1150;

function finish(splash, animations = []) {
  html.classList.add('intro-go', 'intro-done');
  html.classList.remove('has-intro');          // el logo de la barra vuelve a verse en el mismo cuadro
  animations.forEach(a => a.cancel());
  splash?.remove();
  document.body.classList.remove('is-locked');
  document.dispatchEvent(new Event('attx:intro-done'));
}

async function outro(splash) {
  const wrap = $('.splash__logo-wrap', splash);
  const target = $('.topbar__logo img');
  const page = $('#page');
  const topbar = $('.topbar');

  // Mover el logo del splash exactamente sobre el logo de la barra superior (técnica FLIP)
  const from = wrap.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
  const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
  const scale = to.width / from.width;

  $('.splash__logo', splash).style.animation = 'none';
  html.classList.add('intro-go');               // arranca la entrada escalonada del encabezado

  const move = 'cubic-bezier(.7, 0, .2, 1)';
  const reveal = 'cubic-bezier(.2, .7, .2, 1)';
  const animations = [
    wrap.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }],
      { duration: OUTRO_MS, easing: move, fill: 'forwards' }),
    $('.splash__bg', splash).animate([{ opacity: 1 }, { opacity: 0 }],
      { duration: OUTRO_MS * 0.8, delay: OUTRO_MS * 0.25, easing: 'ease', fill: 'forwards' }),
    $('.splash__line', splash).animate([{ opacity: 1 }, { opacity: 0 }],
      { duration: 350, easing: 'ease', fill: 'forwards' }),
    // zoom out: la página empieza "cerca" y se aleja hasta su tamaño normal
    page.animate([{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: OUTRO_MS + 250, easing: reveal, fill: 'both' }),
    topbar.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 600, delay: OUTRO_MS * 0.5, easing: 'ease', fill: 'both' }),
  ];
  await Promise.all(animations.map(a => a.finished));
  return animations;
}

export async function runIntro() {
  const splash = $('#splash');
  if (!html.classList.contains('has-intro') || !splash) { finish(splash); return; }

  document.body.classList.add('is-locked');
  const skip = new Promise(resolve => {
    ['click', 'keydown', 'touchstart'].forEach(evt => splash.addEventListener(evt, resolve, { once: true, passive: true }));
    window.addEventListener('keydown', resolve, { once: true });
  });

  let animations = [];
  try {
    await Promise.race([Promise.all([wait(HOLD_MS), document.fonts?.ready]), skip]);
    animations = await outro(splash);
  } catch {
    /* si algo falla, igual se muestra la página */
  } finally {
    finish(splash, animations);
  }
}
