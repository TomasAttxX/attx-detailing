/* Estado global con suscripción y persistencia local */
import { catalog } from '../data/catalog.js';
import { extrasAllowed } from './pricing.js';

const KEY = 'attx.quote.v1';
export const emptyTransfer = () => ({ price: 0, consult: false, km: null, label: '' });

const defaults = () => ({
  vehicle: 'auto',
  plan: catalog.defaultPlan,
  extras: new Set(),
  qty: 1,
  model: '',
  override: false,            // "Permisos adicionales" (uso interno)
  transfer: emptyTransfer(),
});

export const state = defaults();
const listeners = new Set();

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

function save() {
  try {
    const { vehicle, plan, qty, model, transfer } = state;
    localStorage.setItem(KEY, JSON.stringify({ vehicle, plan, qty, model, transfer, extras: [...state.extras] }));
  } catch { /* almacenamiento no disponible */ }
}

export function hydrate() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw) return;
    if (catalog.vehicles[raw.vehicle]) state.vehicle = raw.vehicle;
    if (catalog.plans[raw.plan]) state.plan = raw.plan;
    if (Number.isInteger(raw.qty)) state.qty = Math.min(20, Math.max(1, raw.qty));
    if (typeof raw.model === 'string') state.model = raw.model.slice(0, 60);
    if (Array.isArray(raw.extras)) state.extras = new Set(raw.extras.filter(id => catalog.extras.some(e => e.id === id)));
    if (raw.transfer && Number.isFinite(raw.transfer.price)) state.transfer = { ...emptyTransfer(), ...raw.transfer };
    normalize();
  } catch { /* datos corruptos: se ignoran */ }
}

function normalize() {
  if (!extrasAllowed(state)) state.extras.clear();
}

/** Aplica un cambio y avisa a todos los módulos. */
export function update(mutator = () => {}) {
  mutator(state);
  normalize();
  save();
  listeners.forEach(fn => fn(state));
}

/** Copia del estado para poder deshacer. */
export function snapshot() {
  return { ...state, extras: new Set(state.extras), transfer: { ...state.transfer } };
}

export function restore(snap) {
  update(s => Object.assign(s, snap, { extras: new Set(snap.extras), transfer: { ...snap.transfer } }));
}

export function reset() {
  update(s => Object.assign(s, defaults()));
}
