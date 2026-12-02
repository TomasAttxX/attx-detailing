/* Menú lateral */
import { $, icon, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { subscribe, update, emptyTransfer } from '../core/state.js';
import { catalog } from '../data/catalog.js';
import { toast } from './toast.js';
import { transferFromSelect } from '../features/transfer.js';

export const Drawer = {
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

export function initDrawer() {
  $('#drawer-plans').innerHTML = Object.entries(catalog.plans).map(([id, p]) => `
    <button type="button" class="drawer__link" data-plan="${id}" data-action="open-plan">
      ${icon(p.icon)}<span>${p.shortName}</span>${icon('chevron-right', 'drawer__chev')}
    </button>`).join('');

  $('#drawer-contacts').innerHTML = catalog.contacts.map(c => `
    <a class="drawer__link drawer__link--contact" href="${c.href}" target="_blank" rel="noopener noreferrer">
      ${icon(c.icon)}<span>${c.label}</span>${icon('chevron-right', 'drawer__chev')}
    </a>`).join('');

  registerActions({
    'open-drawer': () => Drawer.open(),
    'close-drawer': () => Drawer.close(),
    'drawer-link': () => Drawer.close({ restoreFocus: false }),
    'toggle-override': () => {
      update(s => {
        s.override = !s.override;
        if (s.override) s.transfer = transferFromSelect();
        else { s.extras.clear(); s.qty = 1; s.transfer = emptyTransfer(); }
      });
      const on = $('[data-action="toggle-override"]').getAttribute('aria-checked') === 'true';
      toast(on ? 'Permisos adicionales activados' : 'Permisos adicionales desactivados');
    },
  });

  subscribe(s => $('[data-action="toggle-override"]').setAttribute('aria-checked', s.override));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && Drawer.isOpen) Drawer.close(); });
  refreshIcons();
}
