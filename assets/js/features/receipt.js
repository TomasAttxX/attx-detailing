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

/* Imagen para WhatsApp: tarjeta vertical con cabecera de marca y el color del plan. Solo flex (html2canvas). */
const IMAGE_CSS = `
  .ri{width:540px;font-family:'Inter',system-ui,sans-serif;color:#0f1b2d;background:#ffffff;line-height:1.45;overflow:hidden;}
  .ri *{box-sizing:border-box;margin:0;padding:0;}
  .ri-head{position:relative;padding:30px 32px 74px;background:linear-gradient(140deg,#0b1525 0%,#13284a 55%,#1e3a63 100%);color:#fff;overflow:hidden;}
  .ri-glow{position:absolute;right:-90px;top:-110px;width:300px;height:300px;border-radius:50%;background:radial-gradient(closest-side,rgba(106,156,240,.45),rgba(106,156,240,0));}
  .ri-row{position:relative;display:flex;justify-content:space-between;align-items:center;}
  .ri-head img{width:92px;height:auto;display:block;}
  .ri-ref{text-align:right;font-size:11px;line-height:1.6;color:rgba(255,255,255,.7);}
  .ri-ref b{color:#fff;font-weight:600;}
  .ri-title{position:relative;margin-top:26px;font-family:'Sora',sans-serif;font-size:30px;font-weight:700;letter-spacing:-.03em;line-height:1.1;}
  .ri-lead{position:relative;margin-top:6px;font-size:13px;color:rgba(255,255,255,.72);}
  .ri-card{position:relative;margin:-50px 20px 0;padding:18px 20px;background:#fff;border-radius:18px;border:1px solid #e3e8f0;box-shadow:0 12px 30px rgba(15,33,64,.16);display:flex;align-items:center;gap:14px;}
  .ri-dot{flex:none;width:44px;height:44px;border-radius:12px;display:block;text-align:center;line-height:38px;font-family:'Sora',sans-serif;font-weight:700;font-size:18px;color:#0b1525;}
  .ri-card-main{flex:1;min-width:0;}
  .ri-plan{font-family:'Sora',sans-serif;font-size:17px;font-weight:700;letter-spacing:-.01em;}
  .ri-meta{margin-top:2px;font-size:12px;color:#5b6678;}
  .ri-body{padding:22px 32px 8px;}
  .ri-h{font-size:10.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#8090a6;margin-bottom:10px;}
  .ri-line{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:11px 0;border-bottom:1px solid #edf0f5;font-size:13.5px;}
  .ri-line span:first-child{color:#2a3547;}
  .ri-line small{display:block;font-size:11.5px;color:#8090a6;}
  .ri-line b{font-family:'Sora',sans-serif;font-weight:600;white-space:nowrap;color:#0f1b2d;}
  .ri-total{margin:18px 0 0;padding:18px 20px;border-radius:16px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(120deg,#2f63b8,#4a7fd4);color:#fff;}
  .ri-total span{line-height:28px;font-size:11px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.8);}
  .ri-total b{position:relative;top:-5px;line-height:28px;font-family:'Sora',sans-serif;font-size:28px;font-weight:700;letter-spacing:-.03em;}
  .ri-incl{margin-top:22px;padding:16px 18px;border-radius:14px;background:#f4f7fb;}
  .ri-cols{display:flex;gap:16px;}
  .ri-cols>div{flex:1;}
  .ri-cols p{display:flex;gap:6px;padding:2px 0;font-size:11.5px;line-height:1.4;color:#3d4a5e;}
  .ri-cols i{font-style:normal;font-weight:700;}
  .ri-note{margin-top:16px;font-size:11px;line-height:1.55;color:#7a879a;text-align:center;}
  .ri-foot{margin-top:18px;padding:18px 32px 22px;background:#0b1525;color:rgba(255,255,255,.75);display:flex;justify-content:space-between;align-items:center;gap:16px;font-size:11.5px;line-height:1.6;}
  .ri-foot b{color:#fff;font-weight:600;}
  .ri-foot-r{text-align:right;}
`;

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

  return `
    <div class="ri">
      <div class="ri-head">
        <div class="ri-glow"></div>
        <div class="ri-row">
          <img src="${logoSrc}" alt="ATTX Detailing">
          <div class="ri-ref">N.º <b>${quoteRef(q)}</b><br>${formatDate()}</div>
        </div>
        <h1 class="ri-title">Tu presupuesto</h1>
        <p class="ri-lead">${escapeHTML(q.vehicleLabel)}${q.model ? ` · ${escapeHTML(q.model)}` : ''}</p>
      </div>

      <div class="ri-card">
        <div class="ri-dot" style="background:${color}">${escapeHTML(q.plan.shortName.replace(/^Plan /, '').charAt(0))}</div>
        <div class="ri-card-main">
          <div class="ri-plan">${escapeHTML(q.plan.name)}</div>
          <div class="ri-meta">Duración estimada: ${escapeHTML(q.plan.time)}</div>
        </div>
      </div>

      <div class="ri-body">
        <div class="ri-h">Detalle</div>
        <div class="ri-line"><span>${escapeHTML(q.plan.name)}</span><b>${formatGs(q.base)}</b></div>
        ${q.extras.map(e => `<div class="ri-line"><span>${escapeHTML(e.label)}</span><b>${formatGs(e.price)}</b></div>`).join('')}
        ${hasTransfer ? `<div class="ri-line"><span>Traslado a domicilio${km ? `<small>${km}</small>` : ''}</span><b>${transferValue}</b></div>` : ''}

        <div class="ri-total"><span>Total estimado</span><b>${formatGs(q.total)}</b></div>

        <div class="ri-incl">
          <div class="ri-h">Incluye</div>
          <div class="ri-cols">${col(items.slice(0, half))}${col(items.slice(half))}</div>
        </div>

        <p class="ri-note">Precio estimado, sujeto al estado del vehículo · Válido hasta el ${lastDayOfMonth()}</p>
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
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:540px;background:#ffffff;';
    host.innerHTML = `<style>${IMAGE_CSS}</style>${buildImageBody(await logoWhiteURI())}`;
    document.body.appendChild(host);
    if (document.fonts?.ready) await document.fonts.ready;
    await Promise.all($$('img', host).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));

    const canvas = await window.html2canvas($('.ri', host), { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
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
