/* Paso 3: extras */
import { $, $$, icon, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs } from '../core/format.js';
import { state, subscribe, update } from '../core/state.js';
import { extrasAllowed, extraPrice } from '../core/pricing.js';
import { catalog } from '../data/catalog.js';

function extraHTML(e) {
  const qty = e.unitPrice ? `
    <div class="qty" id="qty-${e.id}" hidden>
      <span>Cantidad · ${formatGs(e.unitPrice)} c/u</span>
      <div class="qty__controls">
        <button type="button" class="qty__btn" data-action="qty" data-qty="-1" aria-label="Quitar una ventanilla">${icon('minus')}</button>
        <span class="qty__value" data-qty-value aria-live="polite">1</span>
        <button type="button" class="qty__btn" data-action="qty" data-qty="1" aria-label="Agregar una ventanilla">${icon('plus')}</button>
      </div>
    </div>` : '';
  return `
    <div class="extra-wrap" data-extra-wrap="${e.id}">
      <button type="button" class="extra" role="checkbox" aria-checked="false" data-action="toggle-extra" data-extra="${e.id}"
              aria-describedby="extra-desc-${e.id}">
        <span class="extra__box">${icon('check')}</span>
        <span>
          <span class="extra__name">${e.name}${e.badge ? `<span class="badge badge--new">${e.badge}</span>` : ''}</span>
          <span class="extra__desc" id="extra-desc-${e.id}">${e.description}</span>
        </span>
        <span class="extra__price" data-extra-price></span>
      </button>
      ${qty}
    </div>`;
}

export function initExtras() {
  $('#extras-list').innerHTML = catalog.extraGroups.map(group => `
    <div class="extras-group">
      <h3 class="extras-group__title">${icon(group.icon)}${group.label}</h3>
      <div class="extras-group__list">
        ${catalog.extras.filter(e => e.group === group.id).map(extraHTML).join('')}
      </div>
    </div>`).join('');

  registerActions({
    'toggle-extra': el => update(s => {
      if (!extrasAllowed(s)) return;
      const id = el.dataset.extra;
      if (s.extras.has(id)) s.extras.delete(id); else s.extras.add(id);
    }),
    'qty': el => update(s => {
      const max = catalog.extras.find(e => e.unitPrice).maxQty || 20;
      s.qty = Math.min(max, Math.max(1, s.qty + Number(el.dataset.qty)));
    }),
  });

  subscribe(render);
  render(state);
  refreshIcons();
}

function render(s) {
  const allowed = extrasAllowed(s);

  catalog.extras.forEach(e => {
    const wrap = $(`[data-extra-wrap="${e.id}"]`);
    const btn = $('.extra', wrap);
    const included = (e.includedIn || []).includes(s.plan);
    const checked = included || (allowed && s.extras.has(e.id));

    btn.classList.toggle('is-included', included);
    btn.setAttribute('aria-checked', checked);
    btn.disabled = included || !allowed;
    $('[data-extra-price]', btn).textContent = included
      ? 'Incluido'
      : formatGs(s.extras.has(e.id) ? extraPrice(e, s) : (e.unitPrice || e.prices[s.vehicle]));

    if (e.unitPrice) {
      const showQty = allowed && s.extras.has(e.id);
      $(`#qty-${e.id}`).hidden = !showQty;
      wrap.classList.toggle('has-qty', showQty);
      $('[data-qty-value]', wrap).textContent = s.qty;
      $$('.qty__btn', wrap).forEach(b => {
        const d = Number(b.dataset.qty);
        b.disabled = (d < 0 && s.qty <= 1) || (d > 0 && s.qty >= (e.maxQty || 20));
      });
    }
  });

  const notice = $('#extras-notice');
  if (!s.plan) {
    notice.className = 'notice';
    notice.innerHTML = `${icon('info')}<div><strong>Primero elegí tu plan</strong>Los extras se habilitan cuando elegís un plan en el paso 2. Podés ver los precios desde ya.</div>`;
    notice.hidden = false;
    refreshIcons();
  } else if (s.plan === 'interior') {
    notice.className = 'notice notice--success';
    notice.innerHTML = `${icon('check-circle-2')}<div><strong>Plan exclusivamente interior</strong>Los servicios marcados en verde ya están incluidos en el precio. No es posible sumar otros extras.</div>`;
    notice.hidden = false;
    refreshIcons();
  } else if (!allowed) {
    notice.className = 'notice';
    notice.innerHTML = `${icon('info')}<div><strong>Extras no disponibles</strong>El Plan Express es de mantenimiento rápido y no admite servicios adicionales. Para sumar extras, elegí el Plan Detallado.</div>`;
    notice.hidden = false;
    refreshIcons();
  } else {
    notice.hidden = true;
  }
}
