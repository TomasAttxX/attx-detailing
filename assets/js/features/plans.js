/* Paso 2: carrusel de planes + detalle del plan seleccionado + modal de plan */
import { $, $$, icon, refreshIcons, REDUCED_MOTION } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs } from '../core/format.js';
import { state, subscribe, update } from '../core/state.js';
import { catalog } from '../data/catalog.js';
import { Carousel } from '../components/carousel.js';
import { openDialog } from '../components/dialog.js';
import { Drawer } from '../components/drawer.js';

const PLAN_IDS = Object.keys(catalog.plans);
const SETS = 5;
const MAIN_SET = 2;

function cardHTML(id, isMain) {
  const p = catalog.plans[id];
  const a11y = isMain
    ? `role="radio" aria-checked="false" aria-label="${p.shortName}"`
    : 'aria-hidden="true" tabindex="-1"';
  return `
    <button type="button" class="plan-card" data-action="select-plan" data-plan="${id}" ${isMain ? 'data-main' : ''} ${a11y}>
      <span class="plan-card__top">
        <span class="plan-card__icon">${icon(p.icon)}</span>
        <span class="plan-card__check">${icon('check')}</span>
      </span>
      ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
      <span class="plan-card__name">${p.shortName}</span>
      <span class="plan-card__tagline">${p.tagline}</span>
      <span class="plan-card__time">${icon('clock')}${p.time}</span>
      <span class="plan-card__price" data-price></span>
    </button>`;
}

let lastPlan = null;
let lastVehicle = null;

export function initPlans() {
  let html = '';
  for (let s = 0; s < SETS; s++) html += PLAN_IDS.map(id => cardHTML(id, s === MAIN_SET)).join('');
  $('#plans-track').innerHTML = html;

  registerActions({
    'select-plan': el => {
      update(s => { s.plan = el.dataset.plan; });
      Carousel.stop();
      Carousel.center(el.dataset.plan, true);
    },
    'open-plan': el => openPlanModal(el.dataset.plan),
    'choose-plan': el => {
      $('#plan-modal').close();
      update(s => { s.plan = el.dataset.plan; });
      Carousel.stop();
      document.getElementById('paso-plan').scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
      setTimeout(() => Carousel.center(el.dataset.plan, true), 400);
    },
  });

  subscribe(render);
  render(state);
  refreshIcons();
  requestAnimationFrame(() => Carousel.init(() => state.plan || catalog.featuredPlan, PLAN_IDS.length));
}

function render(s) {
  const track = $('#plans-track');
  track.classList.toggle('has-selection', !!s.plan);
  $$('.plan-card', track).forEach(card => card.setAttribute('aria-checked', card.dataset.plan === s.plan));
  $$('.plan-card[data-main]', track).forEach(card => { card.tabIndex = card.dataset.plan === s.plan ? 0 : -1; });

  if (s.vehicle !== lastVehicle) {
    $$('.plan-card', track).forEach(card => {
      $('[data-price]', card).textContent = formatGs(catalog.plans[card.dataset.plan].prices[s.vehicle]);
    });
    lastVehicle = s.vehicle;
  }
  if (s.plan !== lastPlan || !s.plan && !$('#plan-detail').innerHTML.trim()) {
    if (s.plan) renderDetail(s.plan, lastPlan !== null);
    else $('#plan-detail').innerHTML = `<p class="plan-detail__empty">${icon('mouse-pointer-click')}Tocá un plan para ver qué incluye y sumarlo a tu presupuesto.</p>`;
    lastPlan = s.plan;
  }
}

function benefitsHTML(p) {
  return p.benefits.map(group => `
    <div>
      <h4 class="benefits__group-title">${group.label}</h4>
      <ul class="benefits__list">
        ${group.items.map(item => `<li class="benefits__item">${icon('check-circle-2')}<span>${item}</span></li>`).join('')}
      </ul>
    </div>`).join('');
}

function renderDetail(planId, animate) {
  const p = catalog.plans[planId];
  const el = $('#plan-detail');
  el.style.setProperty('--plan', `var(--plan-${planId})`);
  el.innerHTML = `
    <div class="plan-detail__head">
      <span class="plan-detail__icon">${icon(p.icon)}</span>
      <div>
        <h3 class="plan-detail__name">${p.name}</h3>
        <p class="plan-detail__meta">${icon('clock')}Duración estimada: ${p.time}</p>
      </div>
    </div>
    <p class="plan-detail__best">${p.bestFor}</p>
    <div class="benefits">${benefitsHTML(p)}</div>`;
  if (animate) {
    el.classList.remove('is-entering');
    void el.offsetWidth;
    el.classList.add('is-entering');
  }
  refreshIcons();
}

/* Modal con el detalle completo de un plan (desde el menú o la comparación) */
export function openPlanModal(id) {
  const p = catalog.plans[id];
  const modal = $('#plan-modal');
  modal.style.setProperty('--plan', `var(--plan-${id})`);
  $('#modal-title').textContent = p.name;
  $('#modal-body').innerHTML = `
    <p class="plan-detail__best" style="--plan: var(--plan-${id})">${p.bestFor}</p>
    <div class="modal__stats">
      <div class="stat"><p class="stat__label">Duración</p><p class="stat__value">${p.time}</p></div>
      <div class="stat"><p class="stat__label">Auto</p><p class="stat__value">${formatGs(p.prices.auto)}</p></div>
      <div class="stat"><p class="stat__label">SUV/Camioneta</p><p class="stat__value">${formatGs(p.prices.camioneta)}</p></div>
    </div>
    <div class="benefits" style="--plan: var(--plan-${id})">${benefitsHTML(p)}</div>
    <button type="button" class="btn btn--primary btn--block" data-action="choose-plan" data-plan="${id}">
      Elegir ${p.shortName}
    </button>`;
  refreshIcons();
  Drawer.close({ restoreFocus: false });
  openDialog(modal);
}
