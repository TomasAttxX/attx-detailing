/* Paso 1: tipo y modelo de vehículo */
import { $, $$, icon, debounce, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { state, subscribe, update } from '../core/state.js';
import { catalog } from '../data/catalog.js';

export function initVehicle() {
  $('#vehicle-toggle').innerHTML = Object.entries(catalog.vehicles).map(([id, v]) => `
    <button type="button" class="segmented__btn" role="radio" data-action="select-vehicle" data-vehicle="${id}"
            aria-checked="false" tabindex="-1">
      ${icon(v.icon)}<span>${v.label}</span>
    </button>`).join('');

  registerActions({ 'select-vehicle': el => update(s => { s.vehicle = el.dataset.vehicle; }) });

  const input = $('#vehicle-model');
  input.value = state.model;
  input.addEventListener('input', debounce(() => update(s => { s.model = input.value; }), 250));

  subscribe(render);
  render(state);
  refreshIcons();
}

function render(s) {
  $$('#vehicle-toggle [data-vehicle]').forEach(btn => {
    const on = btn.dataset.vehicle === s.vehicle;
    btn.setAttribute('aria-checked', on);
    btn.tabIndex = on ? 0 : -1;
  });
}
