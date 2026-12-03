/* Navegación por pasos del cotizador: muestra tu elección en cada paso, marca dónde estás y permite saltar. */
import { $, $$, escapeHTML, REDUCED_MOTION } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs } from '../core/format.js';
import { subscribe } from '../core/state.js';
import { computeQuote } from '../core/pricing.js';

const STEPS = [
  { id: 'paso-vehiculo', label: 'Vehículo', value: q => q.vehicleLabel },
  { id: 'paso-plan', label: 'Plan', value: q => (q.plan ? q.plan.shortName.replace(/^Plan /, '') : 'Sin elegir') },
  { id: 'paso-extras', label: 'Extras', value: q => (q.extras.length ? `${q.extras.length} ${q.extras.length === 1 ? 'extra' : 'extras'}` : 'Sin extras') },
  {
    id: 'paso-traslado', label: 'Traslado',
    value: q => (q.transfer > 0 ? formatGs(q.transfer) : q.transferConsult ? 'A consultar' : q.transferKm != null ? 'Sin costo' : 'Sin calcular'),
  },
];

let active = 0;
let lastQuote = null;

function render() {
  if (!lastQuote) return;
  $('#stepnav').innerHTML = STEPS.map((step, i) => `
    <button type="button" class="stepnav__item ${i === active ? 'is-active' : ''} ${i < active ? 'is-done' : ''}"
            data-action="goto-step" data-step="${step.id}" ${i === active ? 'aria-current="step"' : ''}>
      <span class="stepnav__num" aria-hidden="true">${i < active ? '✓' : i + 1}</span>
      <span class="stepnav__text">
        <span class="stepnav__label">${step.label}</span>
        <span class="stepnav__value">${escapeHTML(step.value(lastQuote))}</span>
      </span>
    </button>`).join('');
}

export function initStepNav() {
  registerActions({
    'goto-step': el => {
      const target = document.getElementById(el.dataset.step);
      target?.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
    },
  });

  // Paso visible: el que ocupa la franja central de la pantalla
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const i = STEPS.findIndex(s => s.id === entry.target.id);
        if (i !== -1 && i !== active) { active = i; render(); }
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    STEPS.forEach(s => { const el = document.getElementById(s.id); if (el) io.observe(el); });
  }

  subscribe(s => { lastQuote = computeQuote(s); render(); });
}
