// Tarjeta QR de la mesa, lista para imprimir en tamaño A6.
import { L, esc, ico, sello, arrancar, repintar } from './piezas.js';
import { svgQR } from './qr.js';
const q = new URLSearchParams(location.search); let n = +q.get('mesa') || 6, base = L.publicada || location.href, local = /^(localhost|127\.)/.test(location.hostname) && !L.publicada;
// Desde el notebook, el celular no entiende «localhost»: se usa su dirección en el wifi.
if (local) fetch('/_notebook').then(r => r.json()).then(d => { if (d.ip) { base = `http://${d.ip}:${d.puerto}/`; repintar(); } }).catch(() => {});
function vista() {
  const u = new URL('mesa.html', base); u.search = '?mesa=' + n + (q.get('sala') ? '&sala=' + encodeURIComponent(q.get('sala')) : '');
  return `<main class="mesa-de-impresion"><div class="tarjeta-control no-imprimir"><a class="btn btn--suave" href="demo.html">${ico('chev-izq')}Centro</a><button class="btn btn--suave btn--ico" type="button" data-a="otra" data-v="-1" aria-label="Mesa anterior">${ico('menos')}</button><b class="num">Mesa ${n}</b><button class="btn btn--suave btn--ico" type="button" data-a="otra" data-v="1" aria-label="Mesa siguiente">${ico('mas')}</button><button class="btn btn--principal" type="button" data-a="imprimir">${ico('impresora')}Imprimir</button><p>${local ? 'Este código solo sirve con celulares en el mismo wifi que el notebook. Para usarlo con datos, imprima la tarjeta desde la dirección publicada.' : 'Tamaño A6. Imprima sin márgenes y con fondo.'}<br>${esc(u.href)}</p></div>
  <article class="tarjeta-qr">${sello('tarjeta-qr__sello')}<h1 class="tarjeta-qr__mesa"><small>Mesa</small><b class="num">${n}</b></h1><div class="tarjeta-qr__codigo" data-k="${esc(u.href)}">${svgQR(u.href)}</div><p class="tarjeta-qr__texto">Vea la carta y pida desde su celular<small>Apunte la cámara al código. También puede llamar a su garzón o pedir la cuenta.</small></p></article></main>`;
}
const st = document.createElement('style'); st.textContent = '@page{size:105mm 148mm;margin:0}'; document.head.append(st);
document.body.className = 'esquema-claro';
arrancar('tarjeta', { vista, hechos: { otra({ v }) { n = Math.min(L.mesas, Math.max(1, n + +v)); repintar(); }, imprimir() { print(); } } });
