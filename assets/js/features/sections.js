/* Secciones de contenido: cómo funciona, preguntas frecuentes, contacto y pie de página */
import { $, icon, refreshIcons } from '../core/dom.js';
import { formatGs } from '../core/format.js';
import { lowestPrice } from '../core/pricing.js';
import { catalog } from '../data/catalog.js';
import { steps, faq } from '../data/content.js';

export function initSections() {
  $('#steps-list').innerHTML = steps.map((s, i) => `
    <li class="how__step">
      <span class="how__num" aria-hidden="true">${i + 1}</span>
      <span class="how__icon">${icon(s.icon)}</span>
      <h3 class="how__title">${s.title}</h3>
      <p class="how__text">${s.text}</p>
    </li>`).join('');

  $('#faq-list').innerHTML = faq.map(item => `
    <details class="faq__item">
      <summary>${item.q}${icon('plus', 'faq__chev')}</summary>
      <p>${item.a()}</p>
    </details>`).join('');

  $('#cta-contacts').innerHTML = catalog.contacts.map(c => `
    <a class="btn ${c.whatsapp ? 'btn--primary' : 'btn--ghost'}" href="${c.href}" target="_blank" rel="noopener noreferrer">
      ${icon(c.icon)}<span>${c.label}</span>
    </a>`).join('');

  $('#footer-contacts').insertAdjacentHTML('beforeend', catalog.contacts.map(c => `
    <a href="${c.href}" target="_blank" rel="noopener noreferrer">${icon(c.icon)}<span>${c.label}</span></a>`).join(''));

  $('#hero-from').textContent = formatGs(lowestPrice());
  $('#year').textContent = new Date().getFullYear();
  refreshIcons();
}
