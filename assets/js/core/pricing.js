/* Reglas de negocio y cálculo del presupuesto (funciones puras) */
import { catalog } from '../data/catalog.js';

/** ¿El plan actual admite extras? */
export function extrasAllowed(s) {
  if (s.plan === 'interior') return false;
  if (s.plan === 'express') return s.override;
  return true;
}

export const extraPrice = (extra, s) => extra.unitPrice ? extra.unitPrice * s.qty : extra.prices[s.vehicle];
export const extraLabel = (extra, s) => extra.unitPrice ? `${extra.shortName} ×${s.qty}` : extra.shortName;

/** Única fuente de verdad para totales: la usan resumen, copiar, imprimir, imagen y WhatsApp. */
export function computeQuote(s) {
  const plan = catalog.plans[s.plan];
  const base = plan.prices[s.vehicle];
  const extras = extrasAllowed(s)
    ? catalog.extras.filter(e => s.extras.has(e.id)).map(e => ({ id: e.id, label: extraLabel(e, s), price: extraPrice(e, s) }))
    : [];
  const extrasTotal = extras.reduce((sum, e) => sum + e.price, 0);
  const transfer = s.transfer.price;

  return {
    planId: s.plan,
    plan,
    vehicleId: s.vehicle,
    vehicleLabel: catalog.vehicles[s.vehicle].label,
    model: s.model.trim(),
    base,
    extras,
    extrasTotal,
    transfer,
    transferConsult: s.transfer.consult,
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
