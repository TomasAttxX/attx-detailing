/* Paso 4: traslado a domicilio (GPS, dirección, coordenadas o selector manual) */
import { $, icon, escapeHTML, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs } from '../core/format.js';
import { state, subscribe, update, emptyTransfer } from '../core/state.js';
import { haversineKm, transferForKm } from '../core/pricing.js';
import { catalog } from '../data/catalog.js';
import { toast } from '../components/toast.js';

const MAX_KM = catalog.transferTiers[catalog.transferTiers.length - 1].maxKm;
let suggestions = [];

/* Modo manual (permisos adicionales) */
export function transferFromSelect() {
  const v = $('#distance-select').value;
  return v === 'consult'
    ? { ...emptyTransfer(), consult: true }
    : { ...emptyTransfer(), price: Number(v) };
}

function renderDistanceSelect() {
  let prev = 0;
  const options = catalog.transferTiers.map(t => {
    const label = t.price === 0 ? `Hasta ${t.maxKm} km — Sin costo` : `${prev}–${t.maxKm} km — ${formatGs(t.price)}`;
    prev = t.maxKm;
    return `<option value="${t.price}">${label}</option>`;
  });
  options.push(`<option value="consult">Más de ${prev} km — Consultar</option>`);
  $('#distance-select').innerHTML = options.join('');
}

function showError(msg) {
  const el = $('#location-error');
  el.innerHTML = `${icon('alert-triangle')}<span>${escapeHTML(msg)}</span>`;
  el.hidden = false;
  refreshIcons();
}

function clearFeedback() {
  $('#location-error').hidden = true;
  $('#address-suggestions').hidden = true;
}

function applyLocation(lat, lng, label) {
  const { origin } = catalog.brand;
  const km = Math.round(haversineKm(lat, lng, origin.lat, origin.lng) * 10) / 10;
  const t = transferForKm(km);
  clearFeedback();
  update(s => { s.transfer = { ...t, km, label: label || '' }; });

  if (t.consult) toast(`Distancia mayor a ${MAX_KM} km: consultá el precio del traslado.`);
  else if (t.price === 0) toast('¡Estás cerca! Sin costo de traslado.');
  else toast(`${km.toLocaleString('es-PY')} km → traslado ${formatGs(t.price)}`);
}

function useGPS() {
  const btn = $('#gps-btn');
  const label = $('#gps-label');
  clearFeedback();
  if (!navigator.geolocation) {
    showError('Tu navegador no soporta geolocalización. Buscá tu dirección.');
    return;
  }
  btn.disabled = true;
  label.textContent = 'Detectando ubicación…';
  const reset = () => { btn.disabled = false; label.textContent = 'Usar mi ubicación'; };

  navigator.geolocation.getCurrentPosition(
    pos => { applyLocation(pos.coords.latitude, pos.coords.longitude, 'Tu ubicación'); reset(); },
    err => {
      showError(err.code === 1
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
  return (lat >= -60 && lat <= 0 && lng >= -62 && lng <= -54) ? { lat, lng } : null;   // rango aprox. de Paraguay
}

async function geocode(query) {
  const base = 'https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=es';
  const opts = { headers: { 'Accept-Language': 'es' } };
  let results = await (await fetch(`${base}&countrycodes=py&viewbox=-58.8,-25.9,-57.0,-24.8&bounded=0&q=${encodeURIComponent(query)}`, opts)).json();
  if (!results.length) results = await (await fetch(`${base}&q=${encodeURIComponent(`${query} Paraguay`)}`, opts)).json();
  return results;
}

async function searchAddress(query) {
  query = query.trim();
  if (!query) return;
  clearFeedback();

  const coords = parseCoordinates(query);
  if (coords) { applyLocation(coords.lat, coords.lng, 'Coordenadas'); return; }

  const submit = $('#address-form [type="submit"]');
  submit.disabled = true;
  try {
    const results = await geocode(query);
    if (!results.length) {
      showError('No encontramos esa dirección. Probá pegando las coordenadas de Maps (ej: -25.35, -57.47).');
    } else if (results.length === 1) {
      applyLocation(parseFloat(results[0].lat), parseFloat(results[0].lon), results[0].display_name.split(',')[0]);
    } else {
      suggestions = results;
      const list = $('#address-suggestions');
      list.innerHTML = results.map((r, i) => `
        <li><button type="button" data-action="pick-suggestion" data-suggestion="${i}">
          ${icon('map-pin')}<span>${escapeHTML(r.display_name.split(',').slice(0, 3).join(', '))}</span>
        </button></li>`).join('');
      list.hidden = false;
      refreshIcons();
    }
  } catch {
    showError('Error de red. Verificá tu conexión e intentá de nuevo.');
  } finally {
    submit.disabled = false;
  }
}

export function initTransfer() {
  renderDistanceSelect();

  registerActions({
    'use-gps': useGPS,
    'pick-suggestion': el => {
      const r = suggestions[Number(el.dataset.suggestion)];
      if (!r) return;
      const name = r.display_name.split(',')[0];
      $('#address-input').value = name;
      applyLocation(parseFloat(r.lat), parseFloat(r.lon), name);
    },
  });

  $('#address-form').addEventListener('submit', e => { e.preventDefault(); searchAddress($('#address-input').value); });
  $('#distance-select').addEventListener('change', () => {
    const t = transferFromSelect();
    if (t.consult) toast(`Consultá el precio del traslado (más de ${MAX_KM} km).`);
    update(s => { s.transfer = t; });
  });

  subscribe(render);
  render(state);
  refreshIcons();
}

function render(s) {
  $('#transfer-auto').hidden = s.override;
  $('#transfer-manual').hidden = !s.override;

  const show = !s.override && s.transfer.km !== null;
  $('#location-result').hidden = !show;
  if (!show) return;

  const t = s.transfer;
  $('#distance-text').textContent = `${t.km.toLocaleString('es-PY')} km de distancia${t.label ? ` · ${t.label}` : ''}`;
  $('#transfer-display').textContent = t.consult
    ? `Más de ${MAX_KM} km · consultar precio`
    : t.price === 0 ? 'Sin costo de traslado' : `Traslado: ${formatGs(t.price)}`;
}
