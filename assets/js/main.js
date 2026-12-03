/* ==========================================================================
   ATTX Detailing — Punto de entrada
   Los datos viven en assets/js/data/ ; cada módulo de features/ maneja
   una parte de la página y se suscribe al estado global.
   ========================================================================== */
import { bindActions } from './core/actions.js';
import { hydrate, update } from './core/state.js';
import { REDUCED_MOTION, $, refreshIcons } from './core/dom.js';
import { initDialogs } from './components/dialog.js';
import { initDrawer } from './components/drawer.js';
import { initTips } from './components/tips.js';
import { initSections } from './features/sections.js';
import { initVehicle } from './features/vehicle.js';
import { initPlans } from './features/plans.js';
import { initExtras } from './features/extras.js';
import { initTransfer } from './features/transfer.js';
import { initStepNav } from './features/stepnav.js';
import { initCompare } from './features/compare.js';
import { initAdvisor } from './features/advisor.js';
import { initSummary } from './features/summary.js';
import { initShare } from './features/share.js';
import { initReceipt } from './features/receipt.js';
import { initReveal, initScrollEffects, initSpotlight } from './components/motion.js';
import { runIntro } from './components/intro.js';
import { initFx } from './components/fx.js';

/** Navegación con flechas en los grupos de radio (vehículo y planes). */
function bindRadioKeys() {
  document.addEventListener('keydown', e => {
    const radio = e.target.closest?.('[role="radio"]');
    if (!radio || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const group = [...radio.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]')];
    const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
    const next = group[(group.indexOf(radio) + dir + group.length) % group.length];
    next.focus();
    next.click();
  });
}

/** Scroll suave a las secciones desde los enlaces internos. */
function bindAnchors() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });
}

function init() {
  hydrate();
  bindActions();
  initDialogs();
  initDrawer();
  initSections();
  initVehicle();
  initPlans();
  initExtras();
  initTransfer();
  initStepNav();
  initCompare();
  initAdvisor();
  initSummary();
  initShare();
  initReceipt();
  initTips();
  bindRadioKeys();
  bindAnchors();

  update();            // primer render coherente de todos los módulos
  refreshIcons();
  initReveal();
  initScrollEffects();
  initSpotlight();
  initFx();
  runIntro();
  $('#drawer').addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) $('[data-action="close-drawer"]').click(); });
}

init();
