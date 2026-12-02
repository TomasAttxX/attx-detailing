/* Delegación de eventos: un solo listener para todos los [data-action] */
const registry = {};

export const registerActions = map => Object.assign(registry, map);

export function bindActions() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const handler = registry[el.dataset.action];
    if (handler) handler(el, e);
  });
}
