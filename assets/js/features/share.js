/* Compartir el presupuesto: copiar, WhatsApp y menú nativo de compartir */
import { $, icon, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs, lastDayOfMonth } from '../core/format.js';
import { state } from '../core/state.js';
import { computeQuote } from '../core/pricing.js';
import { catalog } from '../data/catalog.js';
import { toast } from '../components/toast.js';
import { openDialog } from '../components/dialog.js';

/** Texto del presupuesto con formato de WhatsApp (*negrita*). */
export function buildBudgetText() {
  const q = computeQuote(state);
  const lines = [
    '💎 *ATTX Detailing — Presupuesto*',
    '',
    `${state.vehicle === 'auto' ? '🚗' : '🚙'} *${q.vehicleLabel}${q.model ? ` — ${q.model}` : ''}*`,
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

const whatsappContacts = () => catalog.contacts.filter(c => c.whatsapp);

export function whatsappURL(phone) {
  const text = `Hola ATTX Detailing, quisiera reservar un turno con este presupuesto:\n\n${buildBudgetText()}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

function sendWhatsApp() {
  const contacts = whatsappContacts();
  if (contacts.length === 1) {
    window.open(whatsappURL(contacts[0].whatsapp), '_blank', 'noopener');
    return;
  }
  const dialog = $('#contact-dialog');
  $('#contact-options').innerHTML = contacts.map(c => `
    <a class="drawer__link drawer__link--contact" href="${whatsappURL(c.whatsapp)}" target="_blank" rel="noopener noreferrer">
      ${icon('message-circle')}<span>${c.label}</span>${icon('arrow-up-right', 'drawer__chev')}
    </a>`).join('');
  refreshIcons();
  openDialog(dialog);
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

async function shareBudget() {
  try {
    await navigator.share({ title: 'Presupuesto ATTX Detailing', text: buildBudgetText() });
  } catch (err) {
    if (err.name !== 'AbortError') toast('No se pudo compartir');
  }
}

export function initShare() {
  registerActions({
    whatsapp: sendWhatsApp,
    copy: copyBudget,
    share: shareBudget,
  });
}
