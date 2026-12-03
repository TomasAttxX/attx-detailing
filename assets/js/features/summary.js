/* Barra de resumen fija + hoja con el desglose del presupuesto */
import { $, icon, escapeHTML, refreshIcons, REDUCED_MOTION } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs, lastDayOfMonth } from '../core/format.js';
import { state, subscribe, reset, snapshot, restore } from '../core/state.js';
import { computeQuote } from '../core/pricing.js';
import { openDialog } from '../components/dialog.js';
import { toast } from '../components/toast.js';
import { tweenNumber } from '../components/motion.js';

let lastTotal = null;
let heroGone = false;

function renderBar(q) {
  document.body.classList.toggle('has-plan', q.hasPlan);
  if (!q.hasPlan) return;
  const totalEl = $('#total-display');
  tweenNumber(totalEl, q.total, formatGs);
  $('#total-sr').textContent = `Total estimado ${formatGs(q.total)}`;
  if (lastTotal !== null && lastTotal !== q.total && !REDUCED_MOTION) {
    totalEl.classList.remove('is-bumped');
    void totalEl.offsetWidth;
    totalEl.classList.add('is-bumped');
  }
  lastTotal = q.total;

  const parts = [q.plan.shortName, q.vehicleLabel];
  if (q.extras.length) parts.push(`${q.extras.length} ${q.extras.length === 1 ? 'extra' : 'extras'}`);
  if (q.transfer > 0) parts.push('traslado');
  else if (q.transferConsult) parts.push('traslado a consultar');
  $('#summary-detail').textContent = parts.join(' · ');
}

function renderSheet(q) {
  const rows = [
    `<div class="breakdown__row"><span>${escapeHTML(q.plan.name)}</span><b>${formatGs(q.base)}</b></div>`,
    ...q.extras.map(e => `<div class="breakdown__row"><span>${escapeHTML(e.label)}</span><b>${formatGs(e.price)}</b></div>`),
  ];
  if (q.transfer > 0) rows.push(`<div class="breakdown__row"><span>Traslado a domicilio</span><b>${formatGs(q.transfer)}</b></div>`);
  else if (q.transferConsult) rows.push('<div class="breakdown__row"><span>Traslado a domicilio</span><b>A consultar</b></div>');

  $('#sheet-body').innerHTML = `
    <div class="sheet-vehicle">
      ${icon(q.vehicleId === 'auto' ? 'car' : 'truck')}
      <span>${escapeHTML(q.vehicleLabel)}${q.model ? ` · ${escapeHTML(q.model)}` : ''}</span>
    </div>
    <div class="breakdown">
      ${rows.join('')}
      <div class="breakdown__total"><span>Total estimado</span><b>${formatGs(q.total)}</b></div>
    </div>
    <ul class="sheet-meta">
      <li>${icon('clock')}<span>Duración estimada: <b>${escapeHTML(q.plan.time)}</b></span></li>
      <li>${icon('calendar-check')}<span>Válido hasta: <b>${lastDayOfMonth()}</b></span></li>
    </ul>`;
  refreshIcons();
}

function render(s) {
  const q = computeQuote(s);
  renderBar(q);
  if (q.hasPlan && $('#quote-sheet').open) renderSheet(q);
}

export function initSummary() {
  registerActions({
    'open-sheet': () => { renderSheet(computeQuote(state)); openDialog($('#quote-sheet')); },
    'reset-quote': () => {
      const before = snapshot();
      const fields = { model: $('#vehicle-model').value, address: $('#address-input').value };
      reset();
      $('#vehicle-model').value = '';
      $('#address-input').value = '';
      $('#quote-sheet').close();
      toast('Presupuesto reiniciado', {
        label: 'Deshacer',
        onClick: () => {
          restore(before);
          $('#vehicle-model').value = fields.model;
          $('#address-input').value = fields.address;
          toast('Presupuesto recuperado');
        },
      });
    },
  });

  if (!navigator.share) $('[data-action="share"]').hidden = true;

  // La barra aparece cuando el usuario baja del encabezado
  const hero = $('.hero');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      heroGone = !entry.isIntersecting;
      document.body.classList.toggle('show-bar', heroGone);
      $('.topbar').classList.toggle('is-scrolled', !entry.isIntersecting);
    }, { rootMargin: '-56px 0px 0px 0px' }).observe(hero);
  } else {
    document.body.classList.add('show-bar');
  }

  subscribe(render);
  render(state);
}
