// Tarjeta QR de la mesa, en tres diseños chicos. Sale con el nombre, los colores y las fotos del local.
import { L, esc, ico, img, sello, arrancar, repintar } from './piezas.js';
import { svgQR } from './qr.js';
const q = new URLSearchParams(location.search); let n = +q.get('mesa') || 6, d = q.get('d') || L.tarjeta?.diseno || 'antojo', base = L.publicada || location.href; const local = /^(localhost|127\.)/.test(location.hostname) && !L.publicada;
// Desde el notebook, el celular no entiende «localhost»: se usa su dirección en el wifi.
if (local) fetch('/_notebook').then(r => r.json()).then(x => { if (x.ip) { base = `http://${x.ip}:${x.puerto}/`; repintar(); } }).catch(() => {});
const D = { antojo: ['Antojo', 80, 120], lota: ['Dibujos', 80, 100], redonda: ['Redonda', 85, 85] }, foto = L.tarjeta?.foto, fondo = L.tarjeta?.fondo;
const st = document.createElement('style'); document.head.append(st);
export function tarjeta(id, u) {
  const codigo = `<div class="tq__codigo" data-k="${esc(u)}">${svgQR(u)}</div>`, mesa = `<p class="tq__mesa">Mesa <b class="num">${n}</b></p>`, dib = fondo ? `<span class="tq__dibujos" aria-hidden="true">${`<img src="${img(fondo)}" alt="">`.repeat(4)}</span>` : ''; // como imágenes: los fondos repetidos se deforman al imprimir
  if (id === 'antojo') return `<article class="tq tq--antojo">${foto ? `<img class="tq__foto" src="${img(foto)}" alt="">` : ''}<h1 class="tq__grito">¿Se le antojó?</h1><p class="tq__texto">Pida desde su celular</p>${codigo}<footer>${mesa}${sello('tq__sello')}</footer></article>`;
  if (id === 'lota') return `<article class="tq tq--lota">${dib}${sello('tq__sello')}<h1 class="tq__grito">Mire, elija y pida</h1>${codigo}${mesa}<p class="tq__texto">También llama a su garzón y pide la cuenta</p></article>`;
  return `<article class="tq tq--redonda">${dib}${sello('tq__sello')}${codigo}<p class="tq__mesa">Mesa <b class="num">${n}</b></p><p class="tq__texto">Escanee y pida</p></article>`;
}
let todas = q.get('todas') === '1';
const urlDe = m => { const u = new URL('mesa.html', base); u.search = '?mesa=' + m + (q.get('sala') ? '&sala=' + encodeURIComponent(q.get('sala')) : ''); return u; };
function vista() {
  const [, w, h] = D[d]; st.textContent = todas ? '@page{size:letter;margin:8mm}' : `@page{size:${w}mm ${h}mm;margin:0}`;
  const u = urlDe(n);
  if (todas) { const yo = n, html = Array.from({ length: L.mesas }, (_, i) => { n = i + 1; return tarjeta(d, urlDe(n).href); }).join(''); n = yo; return `<main class="mesa-de-impresion"><div class="tarjeta-control no-imprimir"><button class="btn btn--suave" type="button" data-a="todas">${ico('chev-izq')}Una mesa</button><button class="btn btn--principal" type="button" data-a="imprimir">${ico('impresora')}Imprimir las ${L.mesas}</button><p>Cuatro por hoja carta. Imprima a tamaño real y con fondo.</p></div><div class="tq-todas">${html}</div></main>`; }
  return `<main class="mesa-de-impresion"><div class="tarjeta-control no-imprimir"><a class="btn btn--suave" href="demo.html">${ico('chev-izq')}Centro</a>${Object.entries(D).map(([k, [t, a, b]]) => `<button class="btn ${k === d ? 'btn--inverso' : 'btn--suave'}" type="button" data-a="diseno" data-v="${k}" aria-pressed="${k === d}">${t}, ${a / 10}×${b / 10} cm</button>`).join('').replaceAll('.', ',')}<button class="btn btn--suave btn--ico" type="button" data-a="otra" data-v="-1" aria-label="Mesa anterior">${ico('menos')}</button><b class="num">Mesa ${n}</b><button class="btn btn--suave btn--ico" type="button" data-a="otra" data-v="1" aria-label="Mesa siguiente">${ico('mas')}</button><button class="btn btn--principal" type="button" data-a="imprimir">${ico('impresora')}Imprimir</button><button class="btn btn--suave" type="button" data-a="todas">Las ${L.mesas} mesas</button><p>${local ? 'Este código solo sirve con celulares en el mismo wifi que el notebook.' : 'Imprima a tamaño real, sin márgenes y con fondo.'}<br>${esc(u.href)}</p></div>${tarjeta(d, u.href)}</main>`;
}
document.body.className = 'esquema-claro';
arrancar('tarjeta', { vista, hechos: { diseno({ v }) { d = v; repintar(); }, otra({ v }) { n = Math.min(L.mesas, Math.max(1, n + +v)); repintar(); }, imprimir() { print(); }, todas() { todas = !todas; repintar(); } } });
