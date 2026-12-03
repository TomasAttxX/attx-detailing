/* Comprobante: plantilla A4 para imprimir y una imagen con estilo de marca para enviar por WhatsApp */
import { $, $$, escapeHTML, loadScript } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs, formatDate, formatPhone, lastDayOfMonth } from '../core/format.js';
import { state } from '../core/state.js';
import { computeQuote, quoteRef } from '../core/pricing.js';
import { catalog } from '../data/catalog.js';
import { toast } from '../components/toast.js';

/* Solo flex/tabla: html2canvas no soporta bien CSS grid. */
const RECEIPT_CSS = `
  .rc{font-family:'Inter',system-ui,sans-serif;color:#1a2233;background:#fff;max-width:640px;margin:0 auto;padding:40px 44px 32px;border-radius:16px;box-shadow:0 6px 30px rgba(15,33,64,.10);line-height:1.5;}
  .rc *{box-sizing:border-box;margin:0;padding:0;}
  .rc-top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding-bottom:22px;border-bottom:2px solid #0f2140;}
  .rc-top img{width:118px;height:auto;display:block;}
  .rc-doc{text-align:right;}
  .rc-doc-title{font-family:'Sora',sans-serif;font-size:21px;font-weight:700;letter-spacing:-.02em;color:#0f2140;}
  .rc-doc-meta{margin-top:8px;font-size:11px;color:#6b7686;line-height:1.75;}
  .rc-doc-meta b{color:#1a2233;font-weight:600;}
  .rc-info{display:flex;margin-top:22px;border:1px solid #e1e6ee;border-radius:10px;}
  .rc-info>div{flex:1;padding:13px 15px;border-right:1px solid #e1e6ee;}
  .rc-info>div:last-child{border-right:0;}
  .rc-label{font-size:9.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8a94a6;}
  .rc-value{margin-top:4px;font-size:13px;font-weight:600;color:#1a2233;}
  .rc-sub{margin-top:2px;font-size:11px;color:#6b7686;}
  .rc-table{width:100%;margin-top:26px;border-collapse:collapse;}
  .rc-table th{padding:0 0 9px;text-align:left;font-size:9.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8a94a6;border-bottom:1px solid #c9d1dd;}
  .rc-table th.r,.rc-table td.r{text-align:right;white-space:nowrap;}
  .rc-table td{padding:14px 0;vertical-align:top;border-bottom:1px solid #edf0f4;font-size:12.5px;}
  .rc-table tr{page-break-inside:avoid;break-inside:avoid;}
  .rc-name{font-weight:600;color:#1a2233;}
  .rc-amount{font-family:'Sora',sans-serif;font-weight:600;color:#0f2140;}
  .rc-incl{margin-top:10px;}
  .rc-incl-t{margin:10px 0 5px;font-size:9.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#0f2140;}
  .rc-incl-t:first-child{margin-top:0;}
  .rc-cols{display:flex;gap:18px;}
  .rc-cols>div{flex:1;}
  .rc-cols span{display:block;padding-bottom:3px;font-size:10.5px;line-height:1.4;color:#566175;}
  .rc-totals{width:270px;margin:20px 0 0 auto;}
  .rc-t-row{display:flex;justify-content:space-between;padding:5px 0;font-size:12px;color:#566175;}
  .rc-t-row span:last-child{color:#1a2233;font-weight:500;}
  .rc-t-total{display:flex;justify-content:space-between;align-items:baseline;margin-top:8px;padding-top:12px;border-top:2px solid #0f2140;}
  .rc-t-total span:first-child{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#0f2140;}
  .rc-t-total span:last-child{font-family:'Sora',sans-serif;font-size:23px;font-weight:700;letter-spacing:-.02em;color:#0f2140;}
  .rc-note{margin-top:26px;padding:13px 16px;background:#f4f6fa;border-radius:8px;font-size:10.5px;line-height:1.65;color:#566175;}
  .rc-note b{color:#1a2233;font-weight:600;}
  .rc-foot{display:flex;justify-content:space-between;gap:20px;margin-top:22px;padding-top:16px;border-top:1px solid #e1e6ee;font-size:10.5px;line-height:1.7;color:#6b7686;}
  .rc-foot b{color:#1a2233;font-weight:600;}
  .rc-foot-r{text-align:right;}
  .rc-totals,.rc-note,.rc-foot,.rc-info{page-break-inside:avoid;break-inside:avoid;}
`;

const absolute = path => new URL(path, document.baseURI).href;

/* Imagen para WhatsApp: misma paleta oscura que la web. Montos en Inter (alinea bien en html2canvas). Solo flex. */
const IMAGE_CSS = `
  .ri{width:540px;font-family:'Inter',system-ui,sans-serif;color:#f4f7fc;background:#0b1525;line-height:1.45;overflow:hidden;}
  .ri *{box-sizing:border-box;margin:0;padding:0;}
  .ri svg{display:block;}
  .ri-vehicle svg,.ri-plan-time svg,.ri-next svg{position:relative;top:3px;}
  .ri-head{position:relative;padding:28px 28px 30px;background:linear-gradient(160deg,#101d33 0%,#0b1525 70%);border-bottom:1px solid rgba(255,255,255,.08);overflow:hidden;}
  .ri-glow{position:absolute;right:-120px;top:-140px;width:340px;height:340px;border-radius:50%;background:radial-gradient(closest-side,rgba(74,127,212,.38),rgba(74,127,212,0));}
  .ri-row{position:relative;display:flex;justify-content:space-between;align-items:center;}
  .ri-head img{width:88px;height:auto;display:block;}
  .ri-ref{text-align:right;font-size:11.5px;line-height:1.6;color:#a9b6c9;}
  .ri-ref b{color:#f4f7fc;font-weight:600;}
  .ri-eyebrow{position:relative;margin-top:26px;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#7ea8ec;}
  .ri-title{position:relative;margin-top:6px;font-family:'Sora',sans-serif;font-size:28px;font-weight:700;letter-spacing:-.03em;line-height:1.15;}
  .ri-vehicle{position:relative;display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14px;color:#a9b6c9;}
  .ri-vehicle b{color:#f4f7fc;font-weight:600;}
  .ri-body{padding:22px 28px 24px;}
  .ri-h{font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#75849a;margin-bottom:10px;}
  .ri-plan{display:flex;align-items:center;gap:14px;padding:16px;border-radius:16px;background:#101d33;border:1px solid var(--pc-border);}
  .ri-plan-ic{flex:none;width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--pc-bg);}
  .ri-plan-main{flex:1;}
  .ri-plan-name{font-family:'Sora',sans-serif;font-size:17px;font-weight:700;letter-spacing:-.01em;}
  .ri-plan-time{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:12.5px;color:#a9b6c9;}
  .ri-list{margin-top:22px;}
  .ri-line{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid rgba(255,255,255,.07);}
  .ri-line-l{font-size:14px;color:#dbe3ef;}
  .ri-line-l small{display:block;margin-top:1px;font-size:12px;color:#75849a;}
  .ri-amt{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;color:#f4f7fc;}
  .ri-total{margin-top:18px;padding:18px 20px;border-radius:16px;background:#15243d;border:1px solid rgba(74,127,212,.45);}
  .ri-total-row{display:flex;justify-content:space-between;align-items:baseline;}
  .ri-total-l{font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#7ea8ec;}
  .ri-total-v{font-size:28px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:#ffffff;}
  .ri-total-meta{display:flex;justify-content:space-between;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08);font-size:12px;color:#a9b6c9;}
  .ri-total-meta b{color:#f4f7fc;font-weight:600;}
  .ri-incl{margin-top:22px;}
  .ri-cols{display:flex;gap:16px;}
  .ri-cols>div{flex:1;}
  .ri-cols p{display:flex;gap:7px;padding:3px 0;font-size:12px;line-height:1.4;color:#c3cede;}
  .ri-cols i{flex:none;font-style:normal;font-weight:700;}
  .ri-next{display:flex;align-items:center;gap:12px;margin-top:22px;padding:14px 16px;border-radius:14px;background:rgba(37,211,102,.1);border:1px solid rgba(74,222,128,.35);font-size:13px;color:#dbe3ef;}
  .ri-next b{color:#ffffff;font-weight:600;}
  .ri-note{margin-top:14px;font-size:11.5px;line-height:1.55;color:#75849a;text-align:center;}
  .ri-foot{padding:16px 28px 20px;background:#060c17;border-top:1px solid rgba(255,255,255,.06);display:flex;justify-content:space-between;align-items:center;gap:16px;font-size:12px;line-height:1.6;color:#a9b6c9;}
  .ri-foot b{color:#f4f7fc;font-weight:600;}
  .ri-foot-r{text-align:right;}
`;

const rgba = (hex, a) => {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  return m ? `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${a})` : hex;
};

/** Ícono Lucide como SVG con color fijo (html2canvas no resuelve currentColor). */
function svgIcon(name, color, size = 20) {
  const pascal = name.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
  const node = window.lucide?.icons?.[pascal];
  if (!node) return '';
  const children = (Array.isArray(node[2]) ? node[2] : node).map(([tag, attrs]) =>
    `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${children}</svg>`;
}

const planColor = id => getComputedStyle(document.documentElement).getPropertyValue(`--plan-${id}`).trim() || '#6a9cf0';

let logoWhite = null;
async function logoWhiteURI() {
  if (!logoWhite) {
    try {
      const svg = await (await fetch(absolute('assets/img/logo.svg'))).text();
      logoWhite = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
    } catch { logoWhite = absolute('assets/img/logo.svg'); }
  }
  return logoWhite;
}

function buildImageBody(logoSrc) {
  const q = computeQuote(state);
  const color = planColor(q.planId);
  const km = q.transferKm !== null ? `${q.transferKm.toLocaleString('es-PY')} km` : '';
  const hasTransfer = q.transfer > 0 || q.transferConsult || q.transferKm !== null;
  const transferValue = q.transferConsult ? 'A consultar' : q.transfer > 0 ? formatGs(q.transfer) : 'Sin costo';
  const items = q.plan.benefits.flatMap(g => g.items);
  const half = Math.ceil(items.length / 2);
  const col = list => `<div>${list.map(i => `<p><i style="color:${color}">✓</i><span>${escapeHTML(i)}</span></p>`).join('')}</div>`;
  const wa = catalog.contacts.filter(c => c.whatsapp);
  const ig = catalog.contacts.find(c => c.label.toLowerCase() === 'instagram');
  const line = (label, amount, sub = '') =>
    `<div class="ri-line"><div class="ri-line-l">${label}${sub ? `<small>${sub}</small>` : ''}</div><div class="ri-amt">${amount}</div></div>`;

  return `
    <div class="ri" style="--pc-border:${rgba(color, 0.35)};--pc-bg:${rgba(color, 0.15)}">
      <div class="ri-head">
        <div class="ri-glow"></div>
        <div class="ri-row">
          <img src="${logoSrc}" alt="ATTX Detailing">
          <div class="ri-ref">N.º <b>${quoteRef(q)}</b><br>${formatDate()}</div>
        </div>
        <p class="ri-eyebrow">Presupuesto de detailing</p>
        <h1 class="ri-title">Tu presupuesto</h1>
        <div class="ri-vehicle">${svgIcon(catalog.vehicles[q.vehicleId].icon, '#7ea8ec', 18)}<span><b>${escapeHTML(q.vehicleLabel)}</b>${q.model ? ` · ${escapeHTML(q.model)}` : ''}</span></div>
      </div>

      <div class="ri-body">
        <div class="ri-h">Servicio elegido</div>
        <div class="ri-plan">
          <div class="ri-plan-ic">${svgIcon(q.plan.icon, color, 22)}</div>
          <div class="ri-plan-main">
            <div class="ri-plan-name">${escapeHTML(q.plan.name)}</div>
            <div class="ri-plan-time">${svgIcon('clock', '#a9b6c9', 13)}<span>Duración estimada: ${escapeHTML(q.plan.time)}</span></div>
          </div>
        </div>

        <div class="ri-list">
          <div class="ri-h">Detalle</div>
          ${line(escapeHTML(q.plan.name), formatGs(q.base))}
          ${q.extras.map(e => line(escapeHTML(e.label), formatGs(e.price))).join('')}
          ${hasTransfer ? line('Traslado a domicilio', transferValue, km) : ''}
        </div>

        <div class="ri-total">
          <div class="ri-total-row"><span class="ri-total-l">Total estimado</span><span class="ri-total-v">${formatGs(q.total)}</span></div>
          <div class="ri-total-meta"><span>Válido hasta <b>${lastDayOfMonth()}</b></span><span>${q.extras.length ? `${q.extras.length} ${q.extras.length === 1 ? 'extra' : 'extras'}` : 'Sin extras'}${hasTransfer ? ' · a domicilio' : ''}</span></div>
        </div>

        <div class="ri-incl">
          <div class="ri-h">Qué incluye tu plan</div>
          <div class="ri-cols">${col(items.slice(0, half))}${col(items.slice(half))}</div>
        </div>

        <div class="ri-next">${svgIcon('message-circle', '#4ade80', 20)}<span><b>Próximo paso:</b> escribinos por WhatsApp y coordinamos día y horario.</span></div>
        <p class="ri-note">Precio estimado, puede variar según el estado del vehículo.</p>
      </div>

      <div class="ri-foot">
        <div>${wa.map(c => `<b>${escapeHTML(contactName(c))}</b> · ${formatPhone(c.whatsapp)}`).join('<br>')}</div>
        <div class="ri-foot-r">${ig ? `<b>${escapeHTML(handle(ig.href))}</b><br>` : ''}ATTX Detailing™</div>
      </div>
    </div>`;
}

/** El logo se incrusta como data URI: se imprime sin esperar red y no contamina el canvas. */
let logoData = null;
async function logoDataURI() {
  if (!logoData) {
    try {
      const svg = await (await fetch(absolute('assets/img/logo-dark.svg'))).text();
      logoData = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
    } catch {
      logoData = absolute('assets/img/logo-dark.svg');
    }
  }
  return logoData;
}

const contactName = c => c.label.split('·').pop().trim();
const handle = href => `@${href.replace(/\/+$/, '').split('/').pop()}`;

/** Lista de servicios incluidos en dos columnas equilibradas. */
function includesHTML(plan) {
  const col = items => `<div>${items.map(i => `<span>• ${escapeHTML(i)}</span>`).join('')}</div>`;
  return plan.benefits.map(g => {
    const half = Math.ceil(g.items.length / 2);
    return `<div class="rc-incl-t">${escapeHTML(g.label)}</div>
      <div class="rc-cols">${col(g.items.slice(0, half))}${g.items.length > 1 ? col(g.items.slice(half)) : ''}</div>`;
  }).join('');
}

function buildReceiptBody(logoSrc) {
  const q = computeQuote(state);
  const today = formatDate();
  const km = q.transferKm !== null ? q.transferKm.toLocaleString('es-PY') : null;
  const hasTransfer = q.transfer > 0 || q.transferConsult || q.transferKm !== null;

  const transferValue = q.transferConsult ? 'A consultar' : q.transfer > 0 ? formatGs(q.transfer) : 'Sin costo';
  const transferSub = [km && `${km} km`, q.transferLabel].filter(Boolean).join(' · ');

  const rows = [`
    <tr>
      <td>
        <div class="rc-name">${escapeHTML(q.plan.name)}</div>
        <div class="rc-sub">Duración estimada: ${escapeHTML(q.plan.time)}</div>
        <div class="rc-incl">${includesHTML(q.plan)}</div>
      </td>
      <td class="r rc-amount">${formatGs(q.base)}</td>
    </tr>`];
  q.extras.forEach(e => rows.push(`
    <tr><td><div class="rc-name">${escapeHTML(e.label)}</div></td><td class="r rc-amount">${formatGs(e.price)}</td></tr>`));
  if (hasTransfer) rows.push(`
    <tr>
      <td><div class="rc-name">Traslado a domicilio</div>${transferSub ? `<div class="rc-sub">${escapeHTML(transferSub)}</div>` : ''}</td>
      <td class="r rc-amount">${transferValue}</td>
    </tr>`);

  const wa = catalog.contacts.filter(c => c.whatsapp);
  const ig = catalog.contacts.find(c => c.label.toLowerCase() === 'instagram');

  return `
    <div class="rc">
      <div class="rc-top">
        <img src="${logoSrc}" alt="ATTX Detailing">
        <div class="rc-doc">
          <div class="rc-doc-title">Presupuesto</div>
          <div class="rc-doc-meta">
            N.º <b>${quoteRef(q)}</b><br>
            Emitido el <b>${today}</b><br>
            Válido hasta el <b>${lastDayOfMonth()}</b>
          </div>
        </div>
      </div>

      <div class="rc-info">
        <div>
          <div class="rc-label">Vehículo</div>
          <div class="rc-value">${escapeHTML(q.vehicleLabel)}</div>
          <div class="rc-sub">${q.model ? escapeHTML(q.model) : 'Modelo no indicado'}</div>
        </div>
        <div>
          <div class="rc-label">Plan</div>
          <div class="rc-value">${escapeHTML(q.plan.shortName)}</div>
          <div class="rc-sub">${escapeHTML(q.plan.time)}</div>
        </div>
        <div>
          <div class="rc-label">Servicio</div>
          <div class="rc-value">${hasTransfer ? 'A domicilio' : 'En taller'}</div>
          <div class="rc-sub">${hasTransfer ? (escapeHTML(transferSub) || 'Traslado a consultar') : 'Sin traslado'}</div>
        </div>
      </div>

      <table class="rc-table">
        <thead><tr><th>Detalle del servicio</th><th class="r">Importe</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>

      <div class="rc-totals">
        <div class="rc-t-row"><span>Plan base</span><span>${formatGs(q.base)}</span></div>
        ${q.extrasTotal > 0 ? `<div class="rc-t-row"><span>Servicios adicionales</span><span>${formatGs(q.extrasTotal)}</span></div>` : ''}
        ${hasTransfer ? `<div class="rc-t-row"><span>Traslado</span><span>${transferValue}</span></div>` : ''}
        <div class="rc-t-total"><span>Total estimado</span><span>${formatGs(q.total)}</span></div>
      </div>

      <div class="rc-note">
        <b>Importante:</b> este es un presupuesto estimado y puede variar según el estado real del vehículo.
        Se confirma por WhatsApp antes de comenzar el servicio. Válido hasta el ${lastDayOfMonth()}.
      </div>

      <div class="rc-foot">
        <div>
          ${wa.map(c => `<b>${escapeHTML(contactName(c))}</b> · ${formatPhone(c.whatsapp)}`).join('<br>')}
        </div>
        <div class="rc-foot-r">
          ${ig ? `<b>${escapeHTML(handle(ig.href))}</b><br>` : ''}
          © ${new Date().getFullYear()} ATTX Detailing™
        </div>
      </div>
    </div>`;
}

async function printBudget() {
  const win = window.open('', '_blank', 'width=760,height=900');   // debe abrirse en el clic del usuario
  if (!win) { toast('Habilitá las ventanas emergentes para imprimir'); return; }
  const logo = await logoDataURI();
  const q = computeQuote(state);

  win.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">
    <title>Presupuesto ${quoteRef(q)} · ATTX Detailing</title>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      @font-face{font-family:'Inter';src:url('${absolute('assets/fonts/inter-latin-wght-normal.woff2')}') format('woff2');font-weight:100 900;}
      @font-face{font-family:'Sora';src:url('${absolute('assets/fonts/sora-latin-wght-normal.woff2')}') format('woff2');font-weight:100 800;}
      body{margin:0;padding:20px 16px;background:#eef1f6;}
      ${RECEIPT_CSS}
      @page{size:A4;margin:14mm;}
      @media print{
        body{padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
        .rc{max-width:none;padding:0;box-shadow:none;border-radius:0;}
      }
    </style></head>
    <body>${buildReceiptBody(logo)}</body></html>`);
  win.document.close();

  const doPrint = () => { win.focus(); win.print(); };
  const ready = () => (win.document.fonts?.ready ?? Promise.resolve())
    .then(() => Promise.all([...win.document.images].map(img => img.decode?.().catch(() => {}))));
  if (win.document.readyState === 'complete') ready().then(doPrint);
  else win.addEventListener('load', () => ready().then(doPrint));
}

/** Genera la imagen del presupuesto. En el celular abre "Compartir" (directo a WhatsApp); si no, la descarga. */
async function saveImage() {
  toast('Generando imagen…');
  let host;
  try {
    if (!window.html2canvas) await loadScript(absolute('assets/vendor/html2canvas-1.4.1.min.js'));
    host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:540px;background:#0b1525;';
    host.innerHTML = `<style>${IMAGE_CSS}</style>${buildImageBody(await logoWhiteURI())}`;
    document.body.appendChild(host);
    if (document.fonts?.ready) await document.fonts.ready;
    await Promise.all($$('img', host).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));

    const canvas = await window.html2canvas($('.ri', host), { scale: 2, useCORS: true, backgroundColor: '#0b1525', logging: false });
    const slug = (state.model.trim() || state.vehicle).toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
    const name = `presupuesto-attx-${slug || 'vehiculo'}.jpg`;
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    const file = new File([blob], name, { type: 'image/jpeg' });

    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Presupuesto ATTX Detailing' });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;          // la persona cerró el menú de compartir
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = name;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Imagen guardada');
  } catch {
    toast('No se pudo generar la imagen');
  } finally {
    host?.remove();
  }
}

export function initReceipt() {
  registerActions({ print: printBudget, 'save-image': saveImage });
  // En el celular la imagen se comparte directo (WhatsApp, etc.): el botón lo dice
  try {
    const probe = new File([''], 'p.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [probe] })) {
      $$('[data-action="save-image"] span').forEach(el => { el.textContent = 'Compartir imagen del presupuesto'; });
    }
  } catch { /* sin soporte: queda "Guardar" */ }
}
