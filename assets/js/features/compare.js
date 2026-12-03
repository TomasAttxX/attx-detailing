/* Comparativa de planes, generada desde el catálogo.
   - Escritorio/tablet: tabla con columnas por plan.
   - Móvil: pestañas por plan + ficha con lo que incluye y lo que no. */
import { $, icon, escapeHTML, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs } from '../core/format.js';
import { state, subscribe } from '../core/state.js';
import { catalog } from '../data/catalog.js';

const PLAN_IDS = Object.keys(catalog.plans);
const GROUPS = ['Exterior', 'Interior'];
const groupOf = label => (label.toLowerCase().startsWith('interior') ? 'Interior' : 'Exterior');
const shortName = id => catalog.plans[id].shortName.replace(/^Plan /, '');

/** Filas únicas por grupo (en orden de aparición) con los planes que las incluyen. */
function buildRows() {
  const groups = { Exterior: new Map(), Interior: new Map() };
  PLAN_IDS.forEach(id => {
    catalog.plans[id].benefits.forEach(b => {
      b.items.forEach(item => {
        const rows = groups[groupOf(b.label)];
        if (!rows.has(item)) rows.set(item, new Set());
        rows.get(item).add(id);
      });
    });
  });
  return groups;
}

const ROWS = buildRows();
let key = '';
let mobilePlan = state.plan || catalog.featuredPlan;
let lastStatePlan = state.plan;

/* ---------- Tabla (escritorio) ---------- */
function renderTable(s) {
  const th = id => {
    const p = catalog.plans[id];
    return `<th scope="col" class="${id === s.plan ? 'is-selected' : ''}" style="--plan: var(--plan-${id})">
      <span class="compare__plan">${p.shortName}</span>
      <span class="compare__price">${formatGs(p.prices[s.vehicle])}</span>
      <span class="compare__time">${icon('clock')}${p.time}</span>
    </th>`;
  };

  const body = GROUPS.map(group => `
    <tr class="compare__group"><th colspan="${PLAN_IDS.length + 1}" scope="colgroup">${group}</th></tr>
    ${[...ROWS[group]].map(([item, plans]) => `
      <tr>
        <th scope="row">${escapeHTML(item)}</th>
        ${PLAN_IDS.map(id => `<td class="${id === s.plan ? 'is-selected' : ''}" style="--plan: var(--plan-${id})">${
          plans.has(id)
            ? `${icon('check')}<span class="visually-hidden">Incluido</span>`
            : '<span class="dash" aria-hidden="true">–</span><span class="visually-hidden">No incluido</span>'
        }</td>`).join('')}
      </tr>`).join('')}`).join('');

  const cta = PLAN_IDS.map(id => `
    <td class="${id === s.plan ? 'is-selected' : ''}">
      <button type="button" class="btn btn--secondary btn--sm" data-action="choose-plan" data-plan="${id}">
        ${id === s.plan ? 'Elegido' : 'Elegir'}
      </button>
    </td>`).join('');

  $('#compare-table').innerHTML = `
    <thead><tr><td class="compare__corner"><span class="compare__vehicle">${escapeHTML(catalog.vehicles[s.vehicle].label)}</span></td>${PLAN_IDS.map(th).join('')}</tr></thead>
    <tbody>${body}</tbody>
    <tfoot><tr><th scope="row">Elegí tu plan</th>${cta}</tr></tfoot>`;
}

/* ---------- Fichas (móvil) ---------- */
function renderMobile(s, animate) {
  const id = mobilePlan;
  const p = catalog.plans[id];
  let n = 0;

  const included = [];
  const missing = [];
  GROUPS.forEach(group => {
    const inc = [], miss = [];
    ROWS[group].forEach((plans, item) => (plans.has(id) ? inc : miss).push(item));
    if (inc.length) included.push({ group, items: inc });
    miss.forEach(item => missing.push({ group, item }));
  });

  const tabs = PLAN_IDS.map(pid => `
    <button type="button" class="cm-tab" role="radio" data-action="compare-pick" data-plan="${pid}"
            aria-checked="${pid === id}" tabindex="${pid === id ? 0 : -1}" style="--plan: var(--plan-${pid})">
      <span class="cm-tab__name">${shortName(pid)}</span>
      <span class="cm-tab__price">${catalog.plans[pid].prices[s.vehicle].toLocaleString('es-PY')}</span>
    </button>`).join('');

  $('#compare-mobile').innerHTML = `
    <div class="cm-tabs" role="radiogroup" aria-label="Elegí un plan para ver qué incluye">${tabs}</div>
    <article class="cm-panel ${animate ? 'is-entering' : ''}" style="--plan: var(--plan-${id})">
      <header class="cm-head">
        <span class="cm-icon">${icon(p.icon)}</span>
        <div class="cm-title">
          <h3>${p.name}</h3>
          <p>${icon('clock')}${p.time}</p>
        </div>
        <p class="cm-price">${formatGs(p.prices[s.vehicle])}<span>${escapeHTML(catalog.vehicles[s.vehicle].label)}</span></p>
      </header>
      <p class="cm-best">${p.bestFor}</p>

      ${included.map(g => `
        <section class="cm-group">
          <h4>${g.group}</h4>
          <ul>${g.items.map(item => `<li style="--i:${n++}">${icon('check')}<span>${escapeHTML(item)}</span></li>`).join('')}</ul>
        </section>`).join('')}

      ${missing.length ? `
        <details class="cm-missing">
          <summary>No incluye (${missing.length})${icon('chevron-down')}</summary>
          <ul>${missing.map(m => `<li>${icon('minus')}<span>${escapeHTML(m.item)}</span></li>`).join('')}</ul>
        </details>` : ''}

      <button type="button" class="btn ${id === s.plan ? 'btn--ghost' : 'btn--primary'} btn--block" data-action="choose-plan" data-plan="${id}">
        ${id === s.plan ? `${icon('check')}Plan elegido` : `Elegir ${p.shortName}`}
      </button>
    </article>`;
}

function render(s) {
  if (s.plan !== lastStatePlan) { mobilePlan = s.plan || mobilePlan; lastStatePlan = s.plan; }   // la ficha sigue al plan elegido
  const nextKey = `${s.vehicle}|${s.plan}|${mobilePlan}`;
  if (nextKey === key) return;
  const planChanged = key !== '' && !key.endsWith(`|${mobilePlan}`);
  key = nextKey;
  renderTable(s);
  renderMobile(s, planChanged);
  refreshIcons();
}

export function initCompare() {
  registerActions({
    'compare-pick': el => {
      mobilePlan = el.dataset.plan;
      render(state);
      $(`#compare-mobile [data-plan="${mobilePlan}"]`)?.focus();
    },
  });
  subscribe(render);
  render(state);
}
