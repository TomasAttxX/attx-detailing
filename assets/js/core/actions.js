import { state } from './state.js';
import { toast } from '../components/toast.js';
import { REDUCED_MOTION } from './dom.js';

/* Delegación de eventos: un solo listener para todos los [data-action] */
const registry = {};

export const registerActions = map => Object.assign(registry, map);

/** Acciones que necesitan un plan elegido para tener algo que mostrar o enviar. */
const NEEDS_PLAN = new Set(['whatsapp', 'open-sheet', 'copy', 'share', 'print', 'save-image']);

export function bindActions() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const handler = registry[el.dataset.action];
    if (NEEDS_PLAN.has(el.dataset.action) && !state.plan) {
      toast('Primero elegí un plan para ver tu presupuesto');
      document.getElementById('paso-plan')?.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    if (handler) handler(el, e);
  });
}
