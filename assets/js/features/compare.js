/* Tabla comparativa de planes (generada desde el catálogo) */
import { $, icon, escapeHTML, refreshIcons } from '../core/dom.js';
import { formatGs } from '../core/format.js';
import { state, subscribe } from '../core/state.js';
import { catalog } from '../data/catalog.js';

const PLAN_IDS = Object.keys(catalog.plans);
const groupOf = label => (label.toLowerCase().startsWith('interior') ? 'Interior' : 'Exterior');

/** Filas únicas por grupo, en el orden en que aparecen en los planes. */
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

function render(s) {
  const nextKey = `${s.vehicle}|${s.plan}`;
  if (nextKey === key) return;
  key = nextKey;

  const th = id => {
    const p = catalog.plans[id];
    return `<th scope="col" class="${id === s.plan ? 'is-selected' : ''}" style="--plan: var(--plan-${id})">
      <span class="compare__plan">${p.shortName}</span>
      <span class="compare__price">${formatGs(p.prices[s.vehicle])}</span>
      <span class="compare__time">${icon('clock')}${p.time}</span>
    </th>`;
  };

  const body = Object.entries(ROWS).map(([group, rows]) => `
    <tr class="compare__group"><th colspan="${PLAN_IDS.length + 1}" scope="colgroup">${group}</th></tr>
    ${[...rows].map(([item, plans]) => `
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
  refreshIcons();
}

export function initCompare() {
  subscribe(render);
  render(state);
}
