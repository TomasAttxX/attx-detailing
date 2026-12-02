/* Diálogos nativos <dialog>: cierre por fondo, botones y bloqueo de scroll */
import { $$ } from '../core/dom.js';
import { registerActions } from '../core/actions.js';

export function initDialogs() {
  $$('dialog').forEach(dialog => {
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      if (!$$('dialog[open]').length) document.body.classList.remove('is-locked');
    });
  });
  registerActions({
    'close-dialog': el => el.closest('dialog')?.close(),
  });
}

export function openDialog(dialog) {
  if (dialog.open) return;
  dialog.showModal();
  document.body.classList.add('is-locked');
}
