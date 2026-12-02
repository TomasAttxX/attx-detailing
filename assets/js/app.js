/* ==========================================================================
   ATTX Detailing — Lógica del cotizador
   Los datos (precios, planes, extras…) viven en assets/js/data.js
   ========================================================================== */
(() => {
  'use strict';

  const DATA = window.ATTX;
  const PLAN_IDS = Object.keys(DATA.plans);
  const EXTRAS_BY_ID = Object.fromEntries(DATA.extras.map(e => [e.id, e]));
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Estado
  ------------------------------------------------------------------------ */
  const state = {
    vehicle: 'auto',
    plan: DATA.defaultPlan,
    extras: new Set(),
    qty: 1,
    override: false,                       // "Permisos adicionales"
    transfer: { price: 0, consult: false },
  };

  /* ------------------------------------------------------------------------
     Utilidades
  ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const formatGs = n => `${n.toLocaleString('es-PY')} Gs`;

  const escapeHTML = str => String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);

  const icon = (name, cls = '') => `<i data-lucide="${name}"${cls ? ` class="${cls}"` : ''} aria-hidden="true"></i>`;

  function refreshIcons() {
    if (window.lucide) window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
  }

  function lastDayOfMonth() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toLocaleDateString('es-PY', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  const vehicleModel = () => $('#vehicle-model').value.trim();

  /* ------------------------------------------------------------------------
     Reglas de negocio
  ------------------------------------------------------------------------ */

  /** ¿El plan actual admite extras? */
  function extrasAllowed(planId = state.plan) {
    if (planId === 'interior') return false;
    if (planId === 'express') return state.override;
    return true;
  }

  function extraPrice(extra) {
    if (extra.unitPrice) return extra.unitPrice * state.qty;
    return extra.prices[state.vehicle];
  }

  function extraLabel(extra) {
    return extra.unitPrice ? `${extra.shortName} ×${state.qty}` : extra.shortName;
  }

  /** Única fuente de verdad para totales: la usan resumen, copiar, imprimir e imagen. */
  function computeQuote() {
    const plan = DATA.plans[state.plan];
    const base = plan.prices[state.vehicle];
    const extras = extrasAllowed()
      ? DATA.extras.filter(e => state.extras.has(e.id)).map(e => ({ label: extraLabel(e), price: extraPrice(e) }))
      : [];
    const extrasTotal = extras.reduce((sum, e) => sum + e.price, 0);
    const transfer = state.transfer.price;

    return {
      plan,
      vehicleLabel: DATA.vehicles[state.vehicle].label,
      model: vehicleModel(),
      base,
      extras,
      extrasTotal,
      transfer,
      transferConsult: state.transfer.consult,
      total: base + extrasTotal + transfer,
    };
  }

  function transferForKm(km) {
    const tier = DATA.transferTiers.find(t => km <= t.maxKm);
    return tier ? { price: tier.price, consult: false } : { price: 0, consult: true };
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const rad = d => d * Math.PI / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /* ------------------------------------------------------------------------
     Render: vehículo
  ------------------------------------------------------------------------ */
  function renderVehicleToggle() {
    $('#vehicle-toggle').innerHTML = Object.entries(DATA.vehicles).map(([id, v]) => `
      <button type="button" class="segmented__btn" role="radio" data-vehicle="${id}"
              aria-checked="${id === state.vehicle}" tabindex="${id === state.vehicle ? 0 : -1}">
        ${icon(v.icon)}<span>${v.label}</span>
      </button>`).join('');
  }

  function selectVehicle(id) {
    state.vehicle = id;
    $$('#vehicle-toggle [data-vehicle]').forEach(btn => {
      const on = btn.dataset.vehicle === id;
      btn.setAttribute('aria-checked', on);
      btn.tabIndex = on ? 0 : -1;
    });
    updatePrices();
    updateSummary();
  }

  /* ------------------------------------------------------------------------
     Render: planes (carrusel infinito)
  ------------------------------------------------------------------------ */
  const CAROUSEL_SETS = 5;           // [clon][clon][PRINCIPAL][clon][clon]
  const MAIN_SET = 2;

  function planCardHTML(id, isMain) {
    const p = DATA.plans[id];
    const a11y = isMain
      ? `role="radio" aria-checked="false" aria-label="${p.shortName}"`
      : 'aria-hidden="true" tabindex="-1"';
    return `
      <button type="button" class="plan-card" data-plan="${id}" ${isMain ? 'data-main' : ''} ${a11y}>
        <span class="plan-card__top">
          <span class="plan-card__icon">${icon(p.icon)}</span>
          <span class="plan-card__check">${icon('check')}</span>
        </span>
        ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
        <span class="plan-card__name">${p.shortName}</span>
        <span class="plan-card__time">${icon('clock')}${p.time}</span>
        <span class="plan-card__price" data-price></span>
      </button>`;
  }

  function renderPlans() {
    let html = '';
    for (let s = 0; s < CAROUSEL_SETS; s++) {
      html += PLAN_IDS.map(id => planCardHTML(id, s === MAIN_SET)).join('');
    }
    $('#plans-track').innerHTML = html;
  }

  function selectPlan(id, { fromUser = false } = {}) {
    const changed = state.plan !== id;
    state.plan = id;

    const track = $('#plans-track');
    track.classList.add('has-selection');
    $$('.plan-card', track).forEach(card => card.setAttribute('aria-checked', card.dataset.plan === id));
    $$('.plan-card[data-main]', track).forEach(card => { card.tabIndex = card.dataset.plan === id ? 0 : -1; });

    if (!extrasAllowed()) state.extras.clear();

    renderPlanDetail(changed);
    updateExtras();
    updateSummary();

    if (fromUser) {
      Carousel.stop();
      Carousel.center(id, true);
    }
  }

  function renderPlanDetail(animate) {
    const p = DATA.plans[state.plan];
    const el = $('#plan-detail');
    el.style.setProperty('--plan', `var(--plan-${state.plan})`);
    el.innerHTML = `
      <div class="plan-detail__head">
        <span class="plan-detail__icon">${icon(p.icon)}</span>
        <div>
          <h3 class="plan-detail__name">${p.name}</h3>
          <p class="plan-detail__meta">${icon('clock')}Duración estimada: ${p.time}</p>
        </div>
      </div>
      <div class="benefits">
        ${p.benefits.map(group => `
          <div>
            <h4 class="benefits__group-title">${group.label}</h4>
            <ul class="benefits__list">
              ${group.items.map(item => `<li class="benefits__item">${icon('check-circle-2')}<span>${item}</span></li>`).join('')}
            </ul>
          </div>`).join('')}
      </div>`;
    if (animate) {
      el.classList.remove('is-entering');
      void el.offsetWidth;            // reinicia la animación
      el.classList.add('is-entering');
    }
    refreshIcons();
  }

  /** Carrusel con scroll infinito y auto-desplazamiento suave. */
  const Carousel = {
    track: null,
    setWidth: 0,
    pos: 0,
    running: false,
    raf: 0,
    lastT: 0,
    SPEED: 0.012,          // px por ms (~12 px/s)

    init() {
      this.track = $('#plans-track');
      this.measure();
      this.center(state.plan, false);

      this.track.addEventListener('scroll', () => this.wrap(), { passive: true });
      ['pointerdown', 'wheel', 'touchstart', 'focusin'].forEach(evt =>
        this.track.addEventListener(evt, () => this.stop(), { passive: true }));

      window.addEventListener('resize', debounce(() => {
        this.measure();
        this.center(state.plan, false);
      }, 150));

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(this.raf);
        else if (this.running) this.loop();
      });

      if (REDUCED_MOTION) this.enableSnap();
      else setTimeout(() => this.start(), 900);
    },

    measure() {
      const cards = this.track.children;
      this.setWidth = cards[PLAN_IDS.length].offsetLeft - cards[0].offsetLeft;
    },

    /** Mantiene el scroll dentro de la zona segura [1 set, 3 sets]. */
    normalize(x) {
      const w = this.setWidth;
      if (!w) return x;
      if (x < w) return x + 2 * w;
      if (x > 3 * w) return x - 2 * w;
      return x;
    },

    wrap() {
      if (!this.setWidth || this.running) return;
      const x = this.track.scrollLeft;
      const n = this.normalize(x);
      if (n !== x) this.jump(n);
    },

    jump(x) {
      const snap = this.track.classList.contains('is-snapping');
      this.track.classList.remove('is-snapping');
      this.track.scrollTo({ left: x, behavior: 'instant' });
      if (snap) requestAnimationFrame(() => this.track.classList.add('is-snapping'));
    },

    center(id, smooth) {
      const card = $(`.plan-card[data-main][data-plan="${id}"]`, this.track);
      if (!card || !this.setWidth) return;
      const target = this.normalize(card.offsetLeft + card.offsetWidth / 2 - this.track.clientWidth / 2);
      this.track.classList.remove('is-snapping');
      this.track.scrollTo({ left: target, behavior: smooth && !REDUCED_MOTION ? 'smooth' : 'instant' });
      this.pos = target;
      if (!this.running) setTimeout(() => this.enableSnap(), smooth ? 600 : 0);
    },

    enableSnap() { if (!this.running) this.track.classList.add('is-snapping'); },

    start() {
      if (this.running || !this.setWidth) return;
      this.running = true;
      this.track.classList.remove('is-snapping');
      this.pos = this.track.scrollLeft;
      this.loop();
    },

    loop() {
      this.lastT = performance.now();
      const step = t => {
        if (!this.running) return;
        const dt = Math.min(t - this.lastT, 50);
        this.lastT = t;
        this.pos += this.SPEED * dt;
        if (this.pos > 3 * this.setWidth) this.pos -= 2 * this.setWidth;
        this.track.scrollLeft = this.pos;
        this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    },

    stop() {
      if (!this.running) return;
      this.running = false;
      cancelAnimationFrame(this.raf);
      this.enableSnap();
    },
  };

  /* ------------------------------------------------------------------------
     Render: extras
  ------------------------------------------------------------------------ */
  function renderExtras() {
    $('#extras-list').innerHTML = DATA.extraGroups.map(group => `
      <div class="extras-group">
        <h3 class="extras-group__title">${icon(group.icon)}${group.label}</h3>
        <div class="extras-group__list">
          ${DATA.extras.filter(e => e.group === group.id).map(extraHTML).join('')}
        </div>
      </div>`).join('');
  }

  function extraHTML(e) {
    const qty = e.unitPrice ? `
      <div class="qty" id="qty-${e.id}" hidden>
        <span>Cantidad · ${formatGs(e.unitPrice)} c/u</span>
        <div class="qty__controls">
          <button type="button" class="qty__btn" data-qty="-1" aria-label="Quitar una ventanilla">${icon('minus')}</button>
          <span class="qty__value" id="qty-value" aria-live="polite">${state.qty}</span>
          <button type="button" class="qty__btn" data-qty="1" aria-label="Agregar una ventanilla">${icon('plus')}</button>
        </div>
      </div>` : '';
    return `
      <div class="extra-wrap" data-extra-wrap="${e.id}">
        <button type="button" class="extra" role="checkbox" aria-checked="false" data-extra="${e.id}"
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

  function toggleExtra(id) {
    if (!extrasAllowed()) return;
    if (state.extras.has(id)) state.extras.delete(id);
    else state.extras.add(id);
    updateExtras();
    updateSummary();
  }

  function changeQty(delta) {
    const extra = DATA.extras.find(e => e.unitPrice);
    state.qty = Math.min(extra.maxQty || 20, Math.max(1, state.qty + delta));
    updateExtras();
    updateSummary();
  }

  function updateExtras() {
    const allowed = extrasAllowed();
    const plan = state.plan;

    DATA.extras.forEach(e => {
      const wrap = $(`[data-extra-wrap="${e.id}"]`);
      const btn = $('.extra', wrap);
      const price = $('[data-extra-price]', btn);
      const included = (e.includedIn || []).includes(plan);
      const checked = included || (allowed && state.extras.has(e.id));

      btn.classList.toggle('is-included', included);
      btn.setAttribute('aria-checked', checked);
      btn.disabled = included || !allowed;
      price.textContent = included ? 'Incluido' : formatGs(state.extras.has(e.id) ? extraPrice(e) : (e.unitPrice || e.prices[state.vehicle]));

      if (e.unitPrice) {
        const showQty = allowed && state.extras.has(e.id);
        $(`#qty-${e.id}`).hidden = !showQty;
        wrap.classList.toggle('has-qty', showQty);
        $('#qty-value').textContent = state.qty;
        $$('.qty__btn', wrap).forEach(b => {
          const d = Number(b.dataset.qty);
          b.disabled = (d < 0 && state.qty <= 1) || (d > 0 && state.qty >= (e.maxQty || 20));
        });
      }
    });

    const notice = $('#extras-notice');
    if (plan === 'interior') {
      notice.className = 'notice notice--success';
      notice.innerHTML = `${icon('check-circle-2')}<div><strong>Plan exclusivamente interior</strong>Los servicios marcados en verde ya están incluidos en el precio. No es posible sumar otros extras.</div>`;
      notice.hidden = false;
    } else if (!allowed) {
      notice.className = 'notice';
      notice.innerHTML = `${icon('info')}<div><strong>Extras no disponibles</strong>El Plan Express no permite agregar servicios adicionales.</div>`;
      notice.hidden = false;
    } else {
      notice.hidden = true;
    }
    refreshIcons();
  }

  /* ------------------------------------------------------------------------
     Precios y resumen
  ------------------------------------------------------------------------ */
  function updatePrices() {
    $$('.plan-card').forEach(card => {
      $('[data-price]', card).textContent = formatGs(DATA.plans[card.dataset.plan].prices[state.vehicle]);
    });
    updateExtras();
  }

  let lastTotal = null;
  function updateSummary() {
    const q = computeQuote();
    const totalEl = $('#total-display');
    totalEl.textContent = formatGs(q.total);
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

  /* ------------------------------------------------------------------------
     Traslado
  ------------------------------------------------------------------------ */
  function setTransfer(t) {
    state.transfer = t;
    updateSummary();
  }

  function showLocationError(msg) {
    const el = $('#location-error');
    el.innerHTML = `${icon('alert-triangle')}<span>${escapeHTML(msg)}</span>`;
    el.hidden = false;
    refreshIcons();
  }

  function clearLocationFeedback() {
    $('#location-error').hidden = true;
    $('#address-suggestions').hidden = true;
  }

  function applyLocation(lat, lng, label) {
    const km = haversineKm(lat, lng, DATA.brand.origin.lat, DATA.brand.origin.lng);
    const kmRounded = Math.round(km * 10) / 10;
    const t = transferForKm(km);

    clearLocationFeedback();
    $('#location-result').hidden = false;
    $('#distance-text').textContent = `${kmRounded.toLocaleString('es-PY')} km de distancia${label ? ` · ${label}` : ''}`;

    let display;
    if (t.consult) {
      display = 'Más de 25 km · consultar precio';
      toast('Distancia mayor a 25 km: consultá el precio del traslado.');
    } else if (t.price === 0) {
      display = 'Sin costo de traslado';
      toast('¡Estás cerca! Sin costo de traslado.');
    } else {
      display = `Traslado: ${formatGs(t.price)}`;
      toast(`${kmRounded} km → traslado ${formatGs(t.price)}`);
    }
    $('#transfer-display').textContent = display;
    setTransfer(t);
  }

  function useGPS() {
    const btn = $('#gps-btn');
    const label = $('#gps-label');
    clearLocationFeedback();

    if (!navigator.geolocation) {
      showLocationError('Tu navegador no soporta geolocalización. Buscá tu dirección.');
      return;
    }
    btn.disabled = true;
    label.textContent = 'Detectando ubicación…';
    const reset = () => { btn.disabled = false; label.textContent = 'Usar mi ubicación'; };

    navigator.geolocation.getCurrentPosition(
      pos => { applyLocation(pos.coords.latitude, pos.coords.longitude, 'Tu ubicación'); reset(); },
      err => {
        showLocationError(err.code === 1
          ? 'Permiso de ubicación denegado. Buscá tu dirección.'
          : 'No se pudo obtener tu ubicación. Intentá buscar tu dirección.');
        reset();
      },
      { timeout: 10000, enableHighAccuracy: true },
    );
  }

  /** Acepta coordenadas pegadas desde Google Maps: "-25.352, -57.471". */
  function parseCoordinates(query) {
    const m = query.match(/(-?\d{1,3}[.,]\d+)[°,;\s]+(-?\d{1,3}[.,]\d+)/);
    if (!m) return null;
    let lat = parseFloat(m[1].replace(',', '.'));
    let lng = parseFloat(m[2].replace(',', '.'));
    if (/S/i.test(query) && lat > 0) lat = -lat;
    if (/W|O/i.test(query) && lng > 0) lng = -lng;
    // Rango aproximado de Paraguay
    return (lat >= -60 && lat <= 0 && lng >= -62 && lng <= -54) ? { lat, lng } : null;
  }

  async function geocode(query) {
    const base = 'https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=es';
    const opts = { headers: { 'Accept-Language': 'es' } };
    let res = await fetch(`${base}&countrycodes=py&viewbox=-58.8,-25.9,-57.0,-24.8&bounded=0&q=${encodeURIComponent(query)}`, opts);
    let results = await res.json();
    if (!results.length) {
      res = await fetch(`${base}&q=${encodeURIComponent(`${query} Paraguay`)}`, opts);
      results = await res.json();
    }
    return results;
  }

  async function searchAddress(query) {
    query = query.trim();
    if (!query) return;
    clearLocationFeedback();

    const coords = parseCoordinates(query);
    if (coords) { applyLocation(coords.lat, coords.lng, 'Coordenadas'); return; }

    const submit = $('#address-form [type="submit"]');
    submit.disabled = true;
    try {
      const results = await geocode(query);
      if (!results.length) {
        showLocationError('No encontramos esa dirección. Probá pegando las coordenadas de Maps (ej: -25.35, -57.47).');
      } else if (results.length === 1) {
        const r = results[0];
        applyLocation(parseFloat(r.lat), parseFloat(r.lon), r.display_name.split(',')[0]);
      } else {
        renderSuggestions(results);
      }
    } catch {
      showLocationError('Error de red. Verificá tu conexión e intentá de nuevo.');
    } finally {
      submit.disabled = false;
    }
  }

  function renderSuggestions(results) {
    const list = $('#address-suggestions');
    list.innerHTML = results.map((r, i) => `
      <li><button type="button" data-suggestion="${i}">
        ${icon('map-pin')}<span>${escapeHTML(r.display_name.split(',').slice(0, 3).join(', '))}</span>
      </button></li>`).join('');
    list.hidden = false;
    list._results = results;
    refreshIcons();
  }

  function pickSuggestion(index) {
    const r = $('#address-suggestions')._results[index];
    if (!r) return;
    const name = r.display_name.split(',')[0];
    $('#address-input').value = name;
    applyLocation(parseFloat(r.lat), parseFloat(r.lon), name);
  }

  function renderDistanceSelect() {
    let prev = 0;
    const options = DATA.transferTiers.map(t => {
      const label = t.price === 0
        ? `Hasta ${t.maxKm} km — Sin costo`
        : `${prev}–${t.maxKm} km — ${formatGs(t.price)}`;
      prev = t.maxKm;
      return `<option value="${t.price}">${label}</option>`;
    });
    options.push(`<option value="consult">Más de ${prev} km — Consultar</option>`);
    $('#distance-select').innerHTML = options.join('');
  }

  function applyDistanceSelect() {
    const v = $('#distance-select').value;
    if (v === 'consult') {
      toast('Consultá el precio del traslado (más de 25 km).');
      setTransfer({ price: 0, consult: true });
    } else {
      setTransfer({ price: Number(v), consult: false });
    }
  }

  /* ------------------------------------------------------------------------
     Permisos adicionales (modo avanzado)
  ------------------------------------------------------------------------ */
  function toggleOverride() {
    state.override = !state.override;
    $('[data-action="toggle-override"]').setAttribute('aria-checked', state.override);

    $('#transfer-auto').hidden = state.override;
    $('#transfer-manual').hidden = !state.override;
    clearLocationFeedback();
    $('#location-result').hidden = true;

    if (state.override) {
      applyDistanceSelect();
      toast('Servicios adicionales habilitados en todos los planes');
    } else {
      $('#distance-select').value = '0';
      state.extras.clear();
      state.qty = 1;
      setTransfer({ price: 0, consult: false });
      toast('Permisos adicionales desactivados');
    }
    updateExtras();
    updateSummary();
  }

  /* ------------------------------------------------------------------------
     Copiar presupuesto (formato WhatsApp)
  ------------------------------------------------------------------------ */
  function buildBudgetText() {
    const q = computeQuote();
    const vEmoji = state.vehicle === 'auto' ? '🚗' : '🚙';
    const lines = [
      '💎 *ATTX Detailing — Presupuesto*',
      '',
      `${vEmoji} *${q.vehicleLabel}${q.model ? ` — ${q.model}` : ''}*`,
      '',
      `${q.plan.emoji} *${q.plan.name}*`,
      `   ⏱ Duración: ${q.plan.time}`,
      `   💵 Precio base: ${formatGs(q.base)}`,
    ];
    if (q.extras.length) {
      lines.push('', '➕ *Servicios adicionales:*');
      q.extras.forEach(e => lines.push(`  • ${e.label}: ${formatGs(e.price)}`));
    }
    if (q.transfer > 0) lines.push('', `🚚 Traslado a domicilio: ${formatGs(q.transfer)}`);
    else if (q.transferConsult) lines.push('', '🚚 Traslado a domicilio: a consultar');
    lines.push(
      '',
      '─────────────────────',
      `💵 *TOTAL: ${formatGs(q.total)}*`,
      '─────────────────────',
      '',
      `📅 Válido hasta: ${lastDayOfMonth()}`,
    );
    return lines.join('\n');
  }

  async function copyBudget() {
    const text = buildBudgetText();
    try {
      await navigator.clipboard.writeText(text);
      toast('¡Presupuesto copiado! Pegalo en WhatsApp.');
    } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.style.cssText = 'position:fixed;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      toast(ok ? '¡Presupuesto copiado! Pegalo en WhatsApp.' : 'No se pudo copiar al portapapeles');
    }
  }

  /* ------------------------------------------------------------------------
     Comprobante (misma plantilla para imprimir y para imagen)
  ------------------------------------------------------------------------ */
  const RECEIPT_CSS = `
    .rc{font-family:'Inter',system-ui,sans-serif;color:#111827;max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10);}
    .rc *{box-sizing:border-box;margin:0;padding:0;}
    .rc-head{background:linear-gradient(135deg,#060c17,#0f2140);padding:20px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px;color:#fff;}
    .rc-head img{width:84px;height:auto;}
    .rc-head-r{text-align:right;}
    .rc-kicker{font-family:'Montserrat',sans-serif;font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.6);}
    .rc-title{font-family:'Montserrat',sans-serif;font-size:16px;font-weight:800;margin-top:2px;}
    .rc-body{padding:22px 24px;}
    .rc-meta{display:flex;justify-content:space-between;gap:16px;padding-bottom:16px;margin-bottom:16px;border-bottom:1px solid #eef0f3;}
    .rc-label{font-size:10px;font-weight:700;color:#8a94a6;text-transform:uppercase;letter-spacing:.1em;margin-bottom:3px;}
    .rc-value{font-size:13px;font-weight:700;color:#111827;}
    .rc-plan{border:1.5px solid #1e3a63;border-radius:12px;padding:16px;margin-bottom:16px;background:#f7f9fd;}
    .rc-plan-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px;}
    .rc-plan-name{font-family:'Montserrat',sans-serif;font-size:15px;font-weight:800;}
    .rc-plan-time{font-size:11px;color:#6b7280;margin-top:2px;}
    .rc-plan-price{font-family:'Montserrat',sans-serif;font-size:18px;font-weight:800;color:#1e3a63;white-space:nowrap;}
    .rc-group{margin-top:10px;}
    .rc-group-t{font-size:10px;font-weight:700;color:#1e3a63;text-transform:uppercase;letter-spacing:.1em;margin-bottom:5px;}
    .rc-item{font-size:11.5px;color:#374151;line-height:1.5;padding-left:10px;border-left:2px solid #dfe5ee;margin-bottom:2px;}
    .rc-extras{margin-bottom:16px;}
    .rc-row{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #f1f3f6;font-size:12px;color:#374151;}
    .rc-row b{color:#1e3a63;white-space:nowrap;}
    .rc-totals{background:linear-gradient(135deg,#060c17,#0f2140);border-radius:12px;padding:16px 18px;color:#fff;}
    .rc-t-row{display:flex;justify-content:space-between;padding:3px 0;font-size:12px;color:rgba(255,255,255,.72);}
    .rc-t-row span:last-child{color:#fff;font-weight:600;}
    .rc-t-div{height:1px;background:rgba(255,255,255,.14);margin:10px 0;}
    .rc-t-total{display:flex;justify-content:space-between;align-items:center;}
    .rc-t-total span:first-child{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;}
    .rc-t-total span:last-child{font-family:'Montserrat',sans-serif;font-size:24px;font-weight:800;letter-spacing:-.02em;}
    .rc-foot{background:#f8f9fb;border-top:1px solid #eef0f3;padding:14px 24px;text-align:center;font-size:10px;color:#8a94a6;line-height:1.6;}
  `;

  function buildReceiptBody(logoSrc) {
    const q = computeQuote();
    const benefits = q.plan.benefits.map(g => `
      <div class="rc-group">
        <div class="rc-group-t">${escapeHTML(g.label)}</div>
        ${g.items.map(i => `<div class="rc-item">${escapeHTML(i)}</div>`).join('')}
      </div>`).join('');

    const extras = q.extras.length ? `
      <div class="rc-extras">
        <div class="rc-label">Servicios adicionales</div>
        ${q.extras.map(e => `<div class="rc-row"><span>${escapeHTML(e.label)}</span><b>${formatGs(e.price)}</b></div>`).join('')}
      </div>` : '';

    let transferRow = '';
    if (q.transfer > 0) transferRow = `<div class="rc-t-row"><span>Traslado a domicilio</span><span>${formatGs(q.transfer)}</span></div>`;
    else if (q.transferConsult) transferRow = '<div class="rc-t-row"><span>Traslado a domicilio</span><span>A consultar</span></div>';

    return `
      <div class="rc">
        <div class="rc-head">
          <img src="${logoSrc}" alt="ATTX Detailing">
          <div class="rc-head-r">
            <div class="rc-kicker">Presupuesto estimado</div>
            <div class="rc-title">ATTX Detailing</div>
          </div>
        </div>
        <div class="rc-body">
          <div class="rc-meta">
            <div>
              <div class="rc-label">Vehículo</div>
              <div class="rc-value">${escapeHTML(q.vehicleLabel)}${q.model ? ` — ${escapeHTML(q.model)}` : ''}</div>
            </div>
            <div style="text-align:right">
              <div class="rc-label">Válido hasta</div>
              <div class="rc-value">${lastDayOfMonth()}</div>
            </div>
          </div>
          <div class="rc-plan">
            <div class="rc-plan-top">
              <div>
                <div class="rc-plan-name">${escapeHTML(q.plan.name)}</div>
                <div class="rc-plan-time">Duración estimada: ${escapeHTML(q.plan.time)}</div>
              </div>
              <div class="rc-plan-price">${formatGs(q.base)}</div>
            </div>
            <div class="rc-label">Servicios incluidos</div>
            ${benefits}
          </div>
          ${extras}
          <div class="rc-totals">
            <div class="rc-t-row"><span>Subtotal plan</span><span>${formatGs(q.base)}</span></div>
            ${q.extrasTotal > 0 ? `<div class="rc-t-row"><span>Subtotal extras</span><span>${formatGs(q.extrasTotal)}</span></div>` : ''}
            ${transferRow}
            <div class="rc-t-div"></div>
            <div class="rc-t-total"><span>Total estimado</span><span>${formatGs(q.total)}</span></div>
          </div>
        </div>
        <div class="rc-foot">
          Precios estimados sujetos al estado del vehículo.<br>
          © ${new Date().getFullYear()} ATTX Detailing™. Todos los derechos reservados.
        </div>
      </div>`;
  }

  const logoURL = () => new URL('assets/img/logo.svg', document.baseURI).href;

  function printBudget() {
    const win = window.open('', '_blank', 'width=720,height=900');
    if (!win) { toast('Habilitá las ventanas emergentes para imprimir'); return; }

    // Marca de agua solo visible al imprimir
    let wm = '';
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 5; c++) wm += `<span style="top:${r * 120 - 80}px;left:${c * 260 - 60}px">ATTX</span>`;
    }

    win.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">
      <title>Presupuesto · ATTX Detailing</title>
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Montserrat:wght@700;800&display=swap">
      <style>
        body{margin:0;padding:16px;background:#f1f3f6;}
        ${RECEIPT_CSS}
        .wm{display:none;position:fixed;inset:0;pointer-events:none;overflow:hidden;}
        .wm span{position:absolute;font:900 28px 'Montserrat',sans-serif;color:rgba(30,58,99,.06);letter-spacing:8px;transform:rotate(-38deg);}
        @media print{
          body{padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
          @page{margin:8mm;}
          .rc{box-shadow:none;border-radius:0;}
          .wm{display:block;}
        }
      </style></head>
      <body><div class="wm">${wm}</div>${buildReceiptBody(logoURL())}</body></html>`);
    win.document.close();

    const doPrint = () => { win.focus(); win.print(); };
    win.addEventListener('load', () => {
      if (win.document.fonts?.ready) win.document.fonts.ready.then(doPrint);
      else doPrint();
    });
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = Object.assign(document.createElement('script'), { src, async: true, crossOrigin: 'anonymous' });
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function saveImage() {
    toast('Generando imagen…');
    let host;
    try {
      if (!window.html2canvas) {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      }
      host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-10000px;top:0;width:560px;background:#f1f3f6;';
      host.innerHTML = `<style>${RECEIPT_CSS}</style>${buildReceiptBody(logoURL())}`;
      document.body.appendChild(host);
      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all($$('img', host).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));

      const canvas = await window.html2canvas($('.rc', host), {
        scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false,
      });
      const slug = (vehicleModel() || state.vehicle).toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
      const link = document.createElement('a');
      link.download = `presupuesto-attx-${slug || 'vehiculo'}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.92);
      link.click();
      toast('Imagen guardada');
    } catch {
      toast('No se pudo generar la imagen');
    } finally {
      host?.remove();
    }
  }

  /* ------------------------------------------------------------------------
     Menú lateral
  ------------------------------------------------------------------------ */
  function renderDrawer() {
    $('#drawer-plans').innerHTML = PLAN_IDS.map(id => {
      const p = DATA.plans[id];
      return `<button type="button" class="drawer__link" data-plan="${id}" data-action="open-plan">
        ${icon(p.icon)}<span>${p.shortName}</span>${icon('chevron-right', 'drawer__chev')}
      </button>`;
    }).join('');

    $('#drawer-contacts').innerHTML = DATA.contacts.map(c => `
      <a class="drawer__link drawer__link--contact" href="${c.href}" target="_blank" rel="noopener noreferrer">
        ${icon(c.icon)}<span>${c.label}</span>${icon('chevron-right', 'drawer__chev')}
      </a>`).join('');
  }

  const Drawer = {
    isOpen: false,
    open() {
      const drawer = $('#drawer');
      this.isOpen = true;
      drawer.inert = false;
      drawer.classList.add('is-open');
      $('.drawer-backdrop').hidden = false;
      $('[data-action="open-drawer"]').setAttribute('aria-expanded', 'true');
      document.body.classList.add('is-locked');
      $('[data-action="close-drawer"]', drawer).focus();
    },
    close({ restoreFocus = true } = {}) {
      if (!this.isOpen) return;
      const drawer = $('#drawer');
      this.isOpen = false;
      drawer.classList.remove('is-open');
      drawer.inert = true;
      $('.drawer-backdrop').hidden = true;
      $('[data-action="open-drawer"]').setAttribute('aria-expanded', 'false');
      document.body.classList.remove('is-locked');
      if (restoreFocus) $('[data-action="open-drawer"]').focus();
    },
  };

  /* ------------------------------------------------------------------------
     Modal de plan
  ------------------------------------------------------------------------ */
  function openPlanModal(id) {
    const p = DATA.plans[id];
    const modal = $('#plan-modal');
    modal.style.setProperty('--plan', `var(--plan-${id})`);
    $('#modal-title').textContent = p.name;
    $('#modal-body').innerHTML = `
      <div class="modal__stats">
        <div class="stat"><p class="stat__label">Duración</p><p class="stat__value">${p.time}</p></div>
        <div class="stat"><p class="stat__label">Auto</p><p class="stat__value">${formatGs(p.prices.auto)}</p></div>
        <div class="stat"><p class="stat__label">SUV/Camioneta</p><p class="stat__value">${formatGs(p.prices.camioneta)}</p></div>
      </div>
      <div class="benefits">
        ${p.benefits.map(group => `
          <div>
            <h3 class="benefits__group-title">${group.label}</h3>
            <ul class="benefits__list">
              ${group.items.map(item => `<li class="benefits__item">${icon('check-circle-2')}<span>${item}</span></li>`).join('')}
            </ul>
          </div>`).join('')}
      </div>
      <button type="button" class="btn btn--primary btn--block" data-action="choose-plan" data-plan="${id}">
        Elegir ${p.shortName}
      </button>`;
    refreshIcons();
    Drawer.close({ restoreFocus: false });
    modal.showModal();
  }

  /* ------------------------------------------------------------------------
     Consejos (carrusel)
  ------------------------------------------------------------------------ */
  const Tips = {
    index: 0,
    timer: 0,
    INTERVAL: 10000,

    init() {
      $('#tips-track').innerHTML = DATA.tips.map((t, i) => `
        <article class="tip" data-tone="${t.tone}" role="group" aria-roledescription="consejo"
                 aria-label="${i + 1} de ${DATA.tips.length}" ${i ? 'aria-hidden="true"' : ''}>
          <span class="tip__icon">${icon(t.icon)}</span>
          <div>
            <h3 class="tip__title">${t.title}</h3>
            <p class="tip__text">${t.text}</p>
          </div>
        </article>`).join('');

      $('#tips-dots').innerHTML = DATA.tips.map((t, i) => `
        <button type="button" class="tips__dot" role="tab" data-tip="${i}"
                aria-selected="${i === 0}" aria-label="Consejo ${i + 1}: ${escapeHTML(t.title)}"></button>`).join('');

      // Swipe en mobile
      const vp = $('#tips-viewport');
      let x0 = 0, y0 = 0;
      vp.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      vp.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - x0;
        const dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) this.go(this.index + (dx < 0 ? 1 : -1));
      }, { passive: true });

      // Pausa al pasar el mouse o enfocar
      const section = $('.tips');
      section.addEventListener('mouseenter', () => this.pause());
      section.addEventListener('mouseleave', () => this.play());
      section.addEventListener('focusin', () => this.pause());
      section.addEventListener('focusout', () => this.play());

      this.play();
    },

    go(i) {
      const n = DATA.tips.length;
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

  /* ------------------------------------------------------------------------
     Toast
  ------------------------------------------------------------------------ */
  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  /* ------------------------------------------------------------------------
     Eventos (delegación: sin onclick en el HTML)
  ------------------------------------------------------------------------ */
  function bindEvents() {
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-action], [data-vehicle], .plan-card, [data-extra], [data-qty], [data-suggestion], [data-tip]');
      if (!t) return;

      if (t.matches('[data-vehicle]')) return selectVehicle(t.dataset.vehicle);
      if (t.matches('.plan-card')) return selectPlan(t.dataset.plan, { fromUser: true });
      if (t.matches('[data-extra]')) return toggleExtra(t.dataset.extra);
      if (t.matches('[data-qty]')) return changeQty(Number(t.dataset.qty));
      if (t.matches('[data-suggestion]')) return pickSuggestion(Number(t.dataset.suggestion));
      if (t.matches('[data-tip]')) return Tips.go(Number(t.dataset.tip));

      switch (t.dataset.action) {
        case 'open-drawer':     return Drawer.open();
        case 'close-drawer':    return Drawer.close();
        case 'toggle-override': return toggleOverride();
        case 'open-plan':       return openPlanModal(t.dataset.plan);
        case 'close-modal':     return $('#plan-modal').close();
        case 'choose-plan':
          $('#plan-modal').close();
          selectPlan(t.dataset.plan, { fromUser: true });
          $('#step-plan').scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
          return;
        case 'use-gps':         return useGPS();
        case 'copy':            return copyBudget();
        case 'print':           return printBudget();
        case 'save-image':      return saveImage();
      }
    });

    // Navegación con flechas en los grupos de radio (vehículo y planes)
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && Drawer.isOpen) Drawer.close();

      const radio = e.target.closest('[role="radio"]');
      if (!radio || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const group = [...radio.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]')];
      const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
      const next = group[(group.indexOf(radio) + dir + group.length) % group.length];
      next.focus();
      next.click();
    });

    // Cerrar el modal al tocar fuera
    $('#plan-modal').addEventListener('click', e => {
      if (e.target === e.currentTarget) e.currentTarget.close();
    });

    $('#address-form').addEventListener('submit', e => {
      e.preventDefault();
      searchAddress($('#address-input').value);
    });

    $('#distance-select').addEventListener('change', applyDistanceSelect);
    $('#vehicle-model').addEventListener('input', debounce(updateSummary, 200));

    // Mostrar la marca en la barra superior al pasar el logo
    const topbar = $('.topbar');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => topbar.classList.toggle('is-scrolled', !entry.isIntersecting), {
        rootMargin: '-56px 0px 0px 0px',
      }).observe($('.hero__logo'));
    }
  }

  /* ------------------------------------------------------------------------
     Inicio
  ------------------------------------------------------------------------ */
  function init() {
    $('#year').textContent = new Date().getFullYear();

    renderVehicleToggle();
    renderPlans();
    renderExtras();
    renderDistanceSelect();
    renderDrawer();
    Tips.init();
    bindEvents();

    updatePrices();
    selectPlan(state.plan);
    refreshIcons();

    // Medir después de que se apliquen fuentes e íconos
    requestAnimationFrame(() => Carousel.init());
  }

  init();
})();
