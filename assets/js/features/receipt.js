/* Comprobante: misma plantilla para imprimir y para guardar como imagen */
import { $, $$, escapeHTML, loadScript } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs, lastDayOfMonth } from '../core/format.js';
import { state } from '../core/state.js';
import { computeQuote } from '../core/pricing.js';
import { toast } from '../components/toast.js';

const RECEIPT_CSS = `
  .rc{font-family:'Inter',system-ui,sans-serif;color:#111827;max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10);}
  .rc *{box-sizing:border-box;margin:0;padding:0;}
  .rc-head{background:linear-gradient(135deg,#060c17,#0f2140);padding:20px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px;color:#fff;}
  .rc-head img{width:84px;height:auto;}
  .rc-head-r{text-align:right;}
  .rc-kicker{font-family:'Sora',sans-serif;font-size:10px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.6);}
  .rc-title{font-family:'Sora',sans-serif;font-size:16px;font-weight:700;margin-top:2px;}
  .rc-body{padding:22px 24px;}
  .rc-meta{display:flex;justify-content:space-between;gap:16px;padding-bottom:16px;margin-bottom:16px;border-bottom:1px solid #eef0f3;}
  .rc-label{font-size:10px;font-weight:700;color:#8a94a6;text-transform:uppercase;letter-spacing:.1em;margin-bottom:3px;}
  .rc-value{font-size:13px;font-weight:700;color:#111827;}
  .rc-plan{border:1.5px solid #1e3a63;border-radius:12px;padding:16px;margin-bottom:16px;background:#f7f9fd;}
  .rc-plan-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px;}
  .rc-plan-name{font-family:'Sora',sans-serif;font-size:15px;font-weight:700;}
  .rc-plan-time{font-size:11px;color:#6b7280;margin-top:2px;}
  .rc-plan-price{font-family:'Sora',sans-serif;font-size:18px;font-weight:700;color:#1e3a63;white-space:nowrap;}
  .rc-group{margin-top:10px;}
  .rc-group-t{font-size:10px;font-weight:700;color:#1e3a63;text-transform:uppercase;letter-spacing:.1em;margin-bottom:5px;}
  .rc-item{font-size:11.5px;color:#374151;line-height:1.5;padding-left:10px;border-left:2px solid #dfe5ee;margin-bottom:2px;}
  .rc-extras{margin-bottom:16px;}
  .rc-row{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #f1f3f6;font-size:12px;color:#374151;}
  .rc-row b{color:#1e3a63;white-space:nowrap;}
  .rc-totals{background:linear-gradient(135deg,#060c17,#0f2140);border-radius:12px;padding:16px 18px;color:#fff;}
  .rc-t-row{display:flex;justify-content:space-between;padding:3px 0;font-size:12px;color:rgba(255,255,255,.72);}
  .rc-t-row span:last-child{color:#fff;font-weight:600;}
  .rc-t-div{height:1px;background:rgba(255,255,255,.14);margin:10px 0;}
  .rc-t-total{display:flex;justify-content:space-between;align-items:center;}
  .rc-t-total span:first-child{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;}
  .rc-t-total span:last-child{font-family:'Sora',sans-serif;font-size:24px;font-weight:700;letter-spacing:-.02em;}
  .rc-foot{background:#f8f9fb;border-top:1px solid #eef0f3;padding:14px 24px;text-align:center;font-size:10px;color:#8a94a6;line-height:1.6;}
`;

const absolute = path => new URL(path, document.baseURI).href;

/** El logo se incrusta como data URI: se imprime sin esperar red y no contamina el canvas. */
let logoData = null;
async function logoDataURI() {
  if (!logoData) {
    try {
      const svg = await (await fetch(absolute('assets/img/logo.svg'))).text();
      logoData = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
    } catch {
      logoData = absolute('assets/img/logo.svg');
    }
  }
  return logoData;
}

function buildReceiptBody(logoSrc) {
  const q = computeQuote(state);
  const benefits = q.plan.benefits.map(g => `
    <div class="rc-group">
      <div class="rc-group-t">${escapeHTML(g.label)}</div>
      ${g.items.map(i => `<div class="rc-item">${escapeHTML(i)}</div>`).join('')}
    </div>`).join('');

  const extras = q.extras.length ? `
    <div class="rc-extras">
      <div class="rc-label">Servicios adicionales</div>
      ${q.extras.map(e => `<div class="rc-row"><span>${escapeHTML(e.label)}</span><b>${formatGs(e.price)}</b></div>`).join('')}
    </div>` : '';

  let transferRow = '';
  if (q.transfer > 0) transferRow = `<div class="rc-t-row"><span>Traslado a domicilio</span><span>${formatGs(q.transfer)}</span></div>`;
  else if (q.transferConsult) transferRow = '<div class="rc-t-row"><span>Traslado a domicilio</span><span>A consultar</span></div>';

  return `
    <div class="rc">
      <div class="rc-head">
        <img src="${logoSrc}" alt="ATTX Detailing">
        <div class="rc-head-r">
          <div class="rc-kicker">Presupuesto estimado</div>
          <div class="rc-title">ATTX Detailing</div>
        </div>
      </div>
      <div class="rc-body">
        <div class="rc-meta">
          <div>
            <div class="rc-label">Vehículo</div>
            <div class="rc-value">${escapeHTML(q.vehicleLabel)}${q.model ? ` — ${escapeHTML(q.model)}` : ''}</div>
          </div>
          <div style="text-align:right">
            <div class="rc-label">Válido hasta</div>
            <div class="rc-value">${lastDayOfMonth()}</div>
          </div>
        </div>
        <div class="rc-plan">
          <div class="rc-plan-top">
            <div>
              <div class="rc-plan-name">${escapeHTML(q.plan.name)}</div>
              <div class="rc-plan-time">Duración estimada: ${escapeHTML(q.plan.time)}</div>
            </div>
            <div class="rc-plan-price">${formatGs(q.base)}</div>
          </div>
          <div class="rc-label">Servicios incluidos</div>
          ${benefits}
        </div>
        ${extras}
        <div class="rc-totals">
          <div class="rc-t-row"><span>Subtotal plan</span><span>${formatGs(q.base)}</span></div>
          ${q.extrasTotal > 0 ? `<div class="rc-t-row"><span>Subtotal extras</span><span>${formatGs(q.extrasTotal)}</span></div>` : ''}
          ${transferRow}
          <div class="rc-t-div"></div>
          <div class="rc-t-total"><span>Total estimado</span><span>${formatGs(q.total)}</span></div>
        </div>
      </div>
      <div class="rc-foot">
        Precios estimados sujetos al estado del vehículo.<br>
        © ${new Date().getFullYear()} ATTX Detailing™. Todos los derechos reservados.
      </div>
    </div>`;
}

async function printBudget() {
  const win = window.open('', '_blank', 'width=720,height=900');   // debe abrirse en el clic del usuario
  if (!win) { toast('Habilitá las ventanas emergentes para imprimir'); return; }
  const logo = await logoDataURI();

  let wm = '';   // marca de agua (solo al imprimir)
  for (let r = 0; r < 12; r++) for (let c = 0; c < 5; c++) wm += `<span style="top:${r * 120 - 80}px;left:${c * 260 - 60}px">ATTX</span>`;

  win.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">
    <title>Presupuesto · ATTX Detailing</title>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      @font-face{font-family:'Inter';src:url('${absolute('assets/fonts/inter-latin-wght-normal.woff2')}') format('woff2');font-weight:100 900;}
      @font-face{font-family:'Sora';src:url('${absolute('assets/fonts/sora-latin-wght-normal.woff2')}') format('woff2');font-weight:100 800;}
      body{margin:0;padding:16px;background:#f1f3f6;}
      ${RECEIPT_CSS}
      .wm{display:none;position:fixed;inset:0;pointer-events:none;overflow:hidden;}
      .wm span{position:absolute;font:800 28px 'Sora',sans-serif;color:rgba(30,58,99,.06);letter-spacing:8px;transform:rotate(-38deg);}
      @media print{
        body{padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
        @page{margin:8mm;}
        .rc{box-shadow:none;border-radius:0;}
        .wm{display:block;}
      }
    </style></head>
    <body><div class="wm">${wm}</div>${buildReceiptBody(logo)}</body></html>`);
  win.document.close();

  const doPrint = () => { win.focus(); win.print(); };
  win.addEventListener('load', () => {
    if (win.document.fonts?.ready) win.document.fonts.ready.then(doPrint); else doPrint();
  });
}

async function saveImage() {
  toast('Generando imagen…');
  let host;
  try {
    if (!window.html2canvas) await loadScript(absolute('assets/vendor/html2canvas-1.4.1.min.js'));
    host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:560px;background:#f1f3f6;';
    host.innerHTML = `<style>${RECEIPT_CSS}</style>${buildReceiptBody(await logoDataURI())}`;
    document.body.appendChild(host);
    if (document.fonts?.ready) await document.fonts.ready;
    await Promise.all($$('img', host).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));

    const canvas = await window.html2canvas($('.rc', host), { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
    const slug = (state.model.trim() || state.vehicle).toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.download = `presupuesto-attx-${slug || 'vehiculo'}.jpg`;
    link.href = canvas.toDataURL('image/jpeg', 0.92);
    link.click();
    toast('Imagen guardada');
  } catch {
    toast('No se pudo generar la imagen');
  } finally {
    host?.remove();
  }
}

export function initReceipt() {
  registerActions({ print: printBudget, 'save-image': saveImage });
}
