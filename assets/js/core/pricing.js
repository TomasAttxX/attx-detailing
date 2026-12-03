/* Reglas de negocio y cálculo del presupuesto (funciones puras) */
import { catalog } from '../data/catalog.js';

/** ¿El plan actual admite extras? */
export function extrasAllowed(s) {
  if (!s.plan) return false;
  if (s.plan === 'interior') return false;
  if (s.plan === 'express') return s.override;
  return true;
}

export const extraPrice = (extra, s) => extra.unitPrice ? extra.unitPrice * s.qty : extra.prices[s.vehicle];
export const extraLabel = (extra, s) => extra.unitPrice ? `${extra.shortName} ×${s.qty}` : extra.shortName;

/** Única fuente de verdad para totales: la usan resumen, copiar, imprimir, imagen y WhatsApp. */
export function computeQuote(s) {
  const plan = s.plan ? catalog.plans[s.plan] : null;
  const base = plan ? plan.prices[s.vehicle] : 0;
  const extras = extrasAllowed(s)
    ? catalog.extras.filter(e => s.extras.has(e.id)).map(e => ({ id: e.id, label: extraLabel(e, s), price: extraPrice(e, s) }))
    : [];
  const extrasTotal = extras.reduce((sum, e) => sum + e.price, 0);
  const transfer = s.transfer.price;

  return {
    planId: s.plan,
    hasPlan: !!plan,
    plan,
    vehicleId: s.vehicle,
    vehicleLabel: catalog.vehicles[s.vehicle].label,
    model: s.model.trim(),
    base,
    extras,
    extrasTotal,
    transfer,
    transferConsult: s.transfer.consult,
    transferKm: s.transfer.km,
    transferLabel: s.transfer.label,
    total: base + extrasTotal + transfer,
  };
}

export function transferForKm(km) {
  const tier = catalog.transferTiers.find(t => km <= t.maxKm);
  return tier ? { price: tier.price, consult: false } : { price: 0, consult: true };
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const rad = d => d * Math.PI / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Precio base más bajo del catálogo (para "Desde X Gs"). */
export const lowestPrice = () =>
  Math.min(...Object.values(catalog.plans).flatMap(p => Object.values(p.prices)));

/** Código corto y estable del presupuesto: fecha + huella del contenido. */
export function quoteRef(q, date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  const day = `${String(date.getFullYear()).slice(2)}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const key = [q.planId, q.vehicleId, q.model, q.extras.map(e => e.label).join(','), q.transfer, q.total].join('|');
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `ATTX-${day}-${h.toString(36).toUpperCase().padStart(4, '0').slice(-4)}`;
}
