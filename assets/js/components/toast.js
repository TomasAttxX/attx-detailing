import { $ } from '../core/dom.js';

let timer = 0;

/** Mensaje breve. Con `action` muestra un botón (ej. "Deshacer") y dura un poco más. */
export function toast(msg, action) {
  const el = $('#toast');
  el.textContent = msg;
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast__action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => { el.classList.remove('is-visible'); action.onClick(); }, { once: true });
    el.append(btn);
  }
  el.classList.add('is-visible');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('is-visible'), action ? 5000 : 2600);
}
