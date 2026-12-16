// Piezas de pantalla que se repiten. El marcado sale de las maquetas de diseno/.
import L from '../local/local.js';
import ICONOS from './iconos.js';
import { VERSION } from './version.js';
import { esc, pintar, $, acciones, sonar, vibrar, audio } from './base.js';
import { clp, precioDe, precioVenta, promoVale, indice, totales, partesPendientes, itemsDe } from './nucleo.js';
import { crearTienda } from './tienda.js';
export { L, esc, clp };

export const ico = (n, c = '') => `<svg class="ico ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const iconoEstacion = { plancha: 'fuego', pizzas: 'pizza', cafeteria: 'cafe' };
export const iconoMedio = { efectivo: 'efectivo', tarjeta: 'tarjeta', transferencia: 'transferencia' };
export const nombreEstacion = id => L.estaciones.find(e => e.id === id)?.nombre || id;
export const bajada = c => (c.nombre.startsWith(c.corto) ? c.nombre.slice(c.corto.length).trim() : '');
export const rotulo = (c, clase = 'rotulo--s', extra = '') => `<h2 class="rotulo ${clase}" ${extra}>${esc(c.corto)} <span class="rotulo__bajada">${esc(bajada(c))}</span></h2>`;
export const img = a => `local/img/${a}`;
export const sello = clase => `<img class="${clase}" src="local/${L.sello}" alt="${esc(L.nombre)}" width="76" height="76">`;
export const conVar = i => esc(i.nombre) + (i.var ? ', ' + esc(i.var.toLowerCase()) : '');
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const nombreCompleto = p => p.cocina || p.nombre;
export const producto = pid => indice(L).get(pid);

// Foto de la categoría: recorte con transparencia; negra = la misma sobre fondo negro, para portadas.
export const foto = (cat, clase = '', negra = false) => { const c = typeof cat === 'string' ? L.carta.find(x => x.id === cat) : cat, a = c.fotoGrande ? (negra ? c.fotoGrande.replace('-recorte', '') : c.fotoGrande) : c.img; return `<img class="foto ${clase}" src="${img(a)}" alt="" decoding="async" draggable="false">`; };
// La foto de un plato: la suya si existe. Para miniaturas sirve la de la categoría; en el detalle, no, porque mostraría ingredientes que no lleva.
export const fotoPlato = (p, clase = '') => foto(p.foto ? { fotoGrande: p.foto } : p.cat, clase);
export const referencial = '<small class="referencial">Foto referencial</small>';

// ---------- Modo claro u oscuro: se aplica antes del primer pintado ----------
const PANT = document.body.dataset.pantalla || '', CLAVE_MODO = 'demo:modo:' + PANT;
export const modo = () => document.documentElement.dataset.modo;
function ponerModo(m) { const h = document.documentElement; h.dataset.modo = m; document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(h).getPropertyValue('--tema-color').trim() || '#000'); }
let guardado = null; try { guardado = localStorage.getItem(CLAVE_MODO); } catch {}
ponerModo(guardado === 'claro' || guardado === 'oscuro' ? guardado : PANT === 'cocina' ? 'oscuro' : 'claro');
function cambiarModo() {
  const m = modo() === 'oscuro' ? 'claro' : 'oscuro', f = () => { ponerModo(m); repintar(); }; try { localStorage.setItem(CLAVE_MODO, m); } catch {}
  if (document.startViewTransition && window.top === window && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(f); else f();
}
export const botonModo = () => { const o = modo() === 'oscuro'; return `<button class="glifo" type="button" data-a="modo" aria-label="Cambiar a modo ${o ? 'claro' : 'oscuro'}">${ico(o ? 'sol' : 'luna')}</button>`; };

// Sonido: se puede apagar en cada equipo.
export const botonSonido = () => `<button class="glifo" type="button" data-a="silencio" aria-pressed="${audio.mudo()}" aria-label="${audio.mudo() ? 'Activar' : 'Apagar'} el sonido">${ico(audio.mudo() ? 'mudo' : 'sonido')}</button>`;
function silencio() { audio.silenciar(!audio.mudo()); sonar.listo(); repintar(); }
// Papelitos que saltan desde el visto. Solo cuando se cierra algo importante: mesa pagada o caja cuadrada.
export function celebrar(sel = '.hecho__marca') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setTimeout(() => {
    const e = $(sel); if (!e) return; const c = e.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2, capa = document.createElement('div'); capa.className = 'papelitos'; document.documentElement.append(capa);
    for (let i = 0; i < 26; i++) {
      const p = document.createElement('i'), a = (i / 26) * Math.PI * 2 + Math.random() * 0.4, d = 70 + Math.random() * 110, dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.8 - 40; p.className = 'papelito-' + (i % 3); p.style.left = x + 'px'; p.style.top = y + 'px'; capa.append(p);
      p.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${Math.random() * 300}deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.3,0,.8,.6)' }, { transform: `translate(${dx * 1.15}px,${dy + 150}px) scale(.7) rotate(${Math.random() * 700}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' });
    }
    setTimeout(() => capa.remove(), 2000);
  }, 260);
}

// Barra de vidrio arriba y título grande que se achica al desplazar, como en iOS.
export const barraMarca = (t, sub, lado = '') => `<header class="barra"><span class="barra__mini" aria-hidden="true">${t}</span><div class="barra__lado">${botonSonido()}${botonModo()}</div></header><div class="titular titular--marca"><div class="titular__textos"><p class="titular__sobre">${sub}</p><h1 class="titular__titulo">${t}</h1></div>${lado}${sello('sello')}</div>`;
export const barra = (volver, t, sub, lado = '') => `<header class="barra"><a class="glifo volver" href="${volver}" aria-label="Volver">${ico('chev-izq')}</a><span class="barra__mini" aria-hidden="true">${t}</span><div class="barra__lado">${botonModo()}</div></header><div class="titular"><div class="titular__textos"><h1 class="titular__titulo">${t}</h1><p class="titular__sub">${sub}</p></div>${lado}</div>`;
export const segmento = (opc, elegido, accion, nombre, clase = '') => `<div class="segmento ${clase}" role="group" aria-label="${nombre}">${opc.map(o => `<button type="button" data-a="${accion}" data-v="${esc(o.v)}" aria-pressed="${o.v === elegido}">${o.html}</button>`).join('')}</div>`;
export const opcionesMedio = () => L.medios.map(m => ({ v: m.id, html: ico(iconoMedio[m.id], 'ico--s') + esc(m.nombre) }));
export const cantidad = (n, datos, grande = '') => `<div class="cantidad ${grande}" role="group" aria-label="Cantidad"><button type="button" data-a="menos" ${datos} aria-label="Uno menos">${ico('menos')}</button><output class="num" data-k="n${n}">${n}</output><button type="button" data-a="mas" ${datos} aria-label="Uno más">${ico('mas')}</button></div>`;
export const categorias = (elegida, cuenta = () => 0) => `<div class="categorias" role="group" aria-label="Categorías">${L.carta.map(c => { const n = cuenta(c.id); return `<button class="cat" type="button" data-a="cat" data-c="${c.id}" aria-pressed="${elegida === c.id}">${foto(c, 'cat__foto')}<span class="cat__nombre">${esc(c.corto)}</span>${n ? `<span class="cat__cuenta num" aria-label="${n} en el pedido">${n}</span>` : ''}</button>`; }).join('')}</div>`;
export const buscador = (v, texto = 'Buscar en la carta') => `<label class="buscador">${ico('buscar')}<span class="solo-lector">Buscar producto</span><input type="search" placeholder="${texto}" autocomplete="off" data-i="busca" value="${esc(v)}"></label>`;

// ---------- Tienda y aviso de precio recién cambiado ----------
export let T; const recientes = new Map();
export function precio(pid, v = '', clase = '') {
  const s = T.s, k = pid + '|' + v, c = s.cambios[k], vivo = c && recientes.get(c.id) > Date.now() - 8000, promo = promoVale(s, L, pid, v);
  const antes = vivo ? c.antes : promo ? precioDe(s, L, pid, v) : null;
  return `<span class="precio ${clase} ${vivo ? 'recien-cambio' : ''}" data-k="${vivo ? c.id : 'p' + k}">${antes != null ? `<s class="precio__antes"><span class="solo-lector">Antes </span>${clp(antes)}</s>` : ''}<strong class="precio__ahora">${clp(precioVenta(s, L, pid, v))}</strong></span>`;
}
export const precioDeHoy = (pid, v = '') => precioVenta(T.s, L, pid, v);

// Portada de la promo: la foto sobre negro, a todo el ancho, con el texto encima.
export const portada = (p, s, cuando, pie = '') => { const x = producto(p.pid); return `<span class="portada__foto">${fotoPlato(x)}</span><span class="portada__textos"><span class="portada__cuando">${cuando}</span><span class="portada__titulo">${esc(p.titulo || nombreCompleto(x))}</span><span class="portada__texto">${esc(p.texto)}</span><span class="portada__pie"><span class="portada__precio num"><b>${clp(p.precio)}</b> <s>${clp(precioDe(s, L, p.pid, p.var))}</s></span>${pie}</span></span><small class="referencial">Foto referencial</small>`; };

// ---------- Hojas que suben desde abajo ----------
export const H = { id: null, abierta: false, d: {} };
let cierre, volverFoco;
export function abrirHoja(id, d = {}) { clearTimeout(cierre); volverFoco ||= document.activeElement; H.id = id; H.d = d; H.abierta = false; repintar(); void document.body.offsetWidth; H.abierta = true; if (!['cambiado', 'avisado'].includes(id) && !d.callada) sonar.abrir(); repintar(); $('.hoja.es-abierta')?.focus({ preventScroll: true }); }
export function cerrarHoja(sonido = true) { if (!H.abierta) return; if (sonido !== false) sonar.cerrar(); H.abierta = false; repintar(); clearTimeout(cierre); cierre = setTimeout(() => { H.id = null; H.d = {}; repintar(); }, 430); if (volverFoco?.isConnected) volverFoco.focus({ preventScroll: true }); volverFoco = null; }
export const hoja = (titulo, sub, cuerpo, lado = `<button class="glifo glifo--suave" type="button" data-a="cerrarHoja" aria-label="Cerrar">${ico('x')}</button>`, arriba = '') =>
  `<section class="hoja ${H.abierta ? 'es-abierta' : ''}" data-k="hoja-${H.id}" role="dialog" aria-modal="true" aria-label="${esc(titulo || 'Detalle')}" tabindex="-1"><div class="hoja__asa"></div>${arriba}${titulo ? `<header class="hoja__cab"><div><h2 class="hoja__titulo">${titulo}</h2><p class="hoja__sub">${sub || ''}</p></div>${lado}</header>` : ''}${cuerpo}</section>`;

// Hoja de producto: tamaño, cantidad y nota. d = {pid, var, cant, notas:[], otra, lid}
export function hojaProducto(d, conTalla = true) {
  const p = producto(d.pid), vs = Object.keys(p.precios), rapidas = L.notasRapidas[p.cat] || [];
  return hoja(esc(p.nombre), esc(p.desc || ''), `
    <div class="hoja__fila"><span>Cantidad</span>${cantidad(d.cant, 'data-hoja="1"', 'cantidad--grande')}</div>
    ${vs.length > 1 && conTalla ? `<div class="hoja__grupo"><h3>Tamaño</h3>${segmento(vs.map(v => ({ v, html: `${esc(v)}<span class="segmento__sub num">${clp(precioDeHoy(p.id, v))}</span>` })), d.var, 'hojaVar', 'Tamaño', 'segmento--alto')}</div>` : ''}
    ${rapidas.length ? `<div class="hoja__grupo"><h3>Nota para cocina</h3><div class="opciones">${rapidas.map(n => `<button class="opcion" type="button" data-a="hojaNota" data-n="${esc(n)}" aria-pressed="${d.notas.includes(n)}">${esc(n)}${ico('check')}</button>`).join('')}</div></div>` : ''}
    <label class="campo hoja__grupo"><span>Otra indicación</span><input type="text" maxlength="60" placeholder="Escríbala aquí" autocomplete="off" data-i="hojaOtra" value="${esc(d.otra)}"></label>
    <footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="hojaLista">${d.lid ? 'Listo' : 'Agregar'} <span class="num">${clp(d.cant * precioDeHoy(p.id, d.var))}</span></button></footer>`, undefined, p.foto ? `<figure class="hoja__foto">${fotoPlato(p)}${referencial}</figure>` : '');
}

// ---------- Pedido en borrador (garzón, caja, cliente y web comparten esta lógica) ----------
export function borrador(clave) {
  const leer = () => { try { const g = JSON.parse(sessionStorage.getItem(clave)); return g?.ep === T.epoca ? g.i : []; } catch { return []; } };
  const b = { items: leer(),
    guardar() { b.items = b.items.filter(i => i.cant > 0); sessionStorage.setItem(clave, JSON.stringify({ ep: T.epoca, i: b.items })); },
    vaciar() { b.items = []; b.guardar(); },
    agregar({ pid, var: v = '', cant = 1, nota = '' }) { if (T.s.agotados[pid]) return; const y = b.items.find(i => i.pid === pid && i.var === v && i.nota === nota); if (y) y.cant += cant; else b.items.push({ lid: 'l' + Math.random().toString(36).slice(2, 9), pid, var: v, cant, nota }); b.guardar(); },
    cuantos: f => b.items.reduce((t, i) => t + (!f || f(i) ? i.cant : 0), 0),
    total: () => b.items.reduce((t, i) => t + i.cant * precioDeHoy(i.pid, i.var), 0),
    deCat: c => b.cuantos(i => producto(i.pid).cat === c),
    sinAgotados() { const m = b.items.filter(i => T.s.agotados[i.pid]); b.items = b.items.filter(i => !T.s.agotados[i.pid]); b.guardar(); return m; },
    paraEnviar: () => b.items.map(i => ({ ...i, precio: precioDeHoy(i.pid, i.var) })) };
  return b;
}
// El pedido completo antes de enviarlo: el mismo para el garzón, el cliente y la web.
export const listaPedido = items => `<ul class="lista grupo grupo--hundido">${items.map(i => { const p = producto(i.pid); return `<li class="producto producto--con-foto es-elegido" data-k="${i.lid}"><button class="producto__toque" type="button" data-a="editar" data-l="${i.lid}">${fotoPlato(p, 'producto__foto')}<span class="producto__nombre">${esc(p.nombre)}${i.var ? ', ' + esc(i.var.toLowerCase()) : ''}</span><span class="producto__precio num">${clp(i.cant * precioDeHoy(i.pid, i.var))}</span></button><div class="producto__pie"><button class="nota-boton" type="button" data-a="editar" data-l="${i.lid}">${ico('lapiz', 'ico--s')}${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : 'Agregar nota'}</button>${cantidad(i.cant, `data-l="${i.lid}"`)}</div></li>`; }).join('')}</ul>`;

// ---------- Deshacer: cinco segundos para arrepentirse de un toque ----------
let arrepentir = null, relojDes;
export function ofrecerDeshacer(texto, volver) { arrepentir = { id: Date.now(), texto, volver }; clearTimeout(relojDes); relojDes = setTimeout(() => { arrepentir = null; repintar(); }, 5000); repintar(); }
const olvidar = () => { arrepentir = null; clearTimeout(relojDes); };
function deshacer() { const a = arrepentir; olvidar(); if (a) { sonar.quitar(); a.volver(); } repintar(); }
const brindis = () => (arrepentir ? `<div class="brindis" data-k="brindis${arrepentir.id}" role="status"><span>${esc(arrepentir.texto)}</span><button type="button" data-a="deshacer">Deshacer</button></div>` : '');

// Al agregar, una burbuja viaja desde el botón hasta la barra del pedido y deja otras chicas atrás.
export function burbujas(boton) {
  if (!boton?.getBoundingClientRect || quieto.matches) return;
  const c = boton.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2, capa = document.createElement('div'); capa.className = 'burbujas'; capa.setAttribute('aria-hidden', 'true'); document.documentElement.append(capa);
  const una = (clase, t, cuadros, op) => { const i = document.createElement('i'); i.className = clase; i.style.cssText = `left:${x}px;top:${y}px;width:${t}px;height:${t}px;margin:${-t / 2}px`; capa.append(i); i.animate(cuadros, { fill: 'both', ...op }); };
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42 + (Math.random() - 0.5) * 0.3, d = 30 + Math.random() * 34, dx = Math.cos(a) * d, dy = Math.sin(a) * d; una('', 7 + Math.random() * 10, [{ transform: 'scale(.2)', opacity: 0 }, { transform: `translate(${dx * 0.6}px,${dy * 0.6}px) scale(1)`, opacity: 1, offset: 0.35 }, { transform: `translate(${dx}px,${dy - 12}px) scale(1.1)`, opacity: 0.9, offset: 0.8 }, { transform: `translate(${dx}px,${dy - 14}px) scale(1.7)`, opacity: 0 }], { duration: 480 + Math.random() * 220, delay: i * 14, easing: 'cubic-bezier(.2,.8,.4,1)' }); }
  const m = $('.envio, .muelle__pedido, .wbarra__pedido')?.getBoundingClientRect();
  if (m?.width && !boton.closest('.hoja')) { const dx = m.left + m.width * 0.72 - x, dy = m.top + m.height / 2 - y; una('es-viajera', 20, [{ transform: 'scale(.4)', opacity: 1 }, { transform: `translate(${dx * 0.35 - 18}px,${Math.min(dy * 0.15, 0) - 34}px) scale(1.15)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 0.2 }], { duration: 460, easing: 'cubic-bezier(.2,.7,.4,1)' }); }
  setTimeout(() => capa.remove(), 900);
}
export const abrirProducto = (pid, linea) => {
  const p = producto(pid), rap = L.notasRapidas[p.cat] || [], partes = linea?.nota ? linea.nota.split(', ') : [];
  abrirHoja('producto', { pid, var: linea?.var ?? Object.keys(p.precios).at(-1), cant: linea?.cant || 1, notas: partes.filter(n => rap.includes(n)), otra: partes.filter(n => !rap.includes(n)).join(', '), lid: linea?.lid });
};
// Acciones comunes de pedido. b() devuelve el borrador en uso.
export const accionesPedido = b => ({
  agregar({ p }, boton) { const vs = Object.keys(producto(p).precios); if (vs.length > 1) return abrirProducto(p); sonar.agregar(); burbujas(boton); b().agregar({ pid: p }); repintar(); },
  ver({ p }) { abrirProducto(p); },
  editar({ l }) { const i = b().items.find(x => x.lid === l); if (!i) return; const vuelve = H.abierta ? H.id : null; abrirProducto(i.pid, i); H.d.vuelve = vuelve; },
  mas({ l, hoja: h }, boton) { burbujas(boton); if (h) { H.d.cant = Math.min(30, H.d.cant + 1); sonar.agregar(); } else { sonar.agregar(); b().items.find(i => i.lid === l).cant++; b().guardar(); } repintar(); },
  menos({ l, hoja: h }) { if (h) { H.d.cant = Math.max(1, H.d.cant - 1); sonar.quitar(); } else {
    const B = b(), i = B.items.find(x => x.lid === l), donde = B.items.indexOf(i); sonar.quitar(); i.cant--; B.guardar();
    if (!i.cant) { if (!B.items.length && ['pedido', 'revisar'].includes(H.id)) cerrarHoja(false); ofrecerDeshacer(`Quitó ${producto(i.pid).nombre}`, () => { i.cant = 1; B.items.splice(donde, 0, i); B.guardar(); }); }
  } repintar(); },
  hojaVar({ v }) { sonar.toque(); H.d.var = v; repintar(); },
  hojaNota({ n }) { sonar.toque(); const x = H.d.notas; x.includes(n) ? x.splice(x.indexOf(n), 1) : x.push(n); repintar(); },
  hojaOtra(v) { H.d.otra = v; },
  hojaLista() {
    const d = H.d, nota = [...d.notas, d.otra.trim()].filter(Boolean).join(', '), B = b();
    const donde = B.items.findIndex(i => i.lid === d.lid); if (d.lid) B.items = B.items.filter(i => i.lid !== d.lid);
    const largo = B.items.length; B.agregar({ pid: d.pid, var: d.var, cant: d.cant, nota });
    if (donde >= 0 && B.items.length > largo) { B.items.splice(donde, 0, B.items.pop()); B.guardar(); } /* al editar, queda en su lugar */ sonar.agregar(); d.vuelve ? abrirHoja(d.vuelve) : cerrarHoja(false);
  },
  cerrarHoja,
});

// ---------- Cobro por partes, igual en garzón y caja ----------
export function cobro(c) {
  const av = c.mesa && T.s.avisos[c.mesa + '|cuenta'], pedida = av && !av.fin ? av : null;
  return { cuenta: c.id, n: pedida?.partes || 1, propina: !!c.mesa, lineas: [{ medio: pedida?.medio || 'tarjeta', recibe: '' }] };
}
export function calcularCobro(q) {
  const c = T.s.cuentas[q.cuenta], base = totales(T.s, c), propina = c.pagadas ? c.propina : q.propina ? Math.round(base.consumo * L.propina / 100) : 0;
  const falta = base.consumo + propina - base.pagado, n = c.pagadas ? c.partes : q.n;
  const partes = partesPendientes({ ...T.s }, { ...c, propina, partes: n }, n), esta = partes[0] || 0;
  let queda = esta; const pagos = q.lineas.map((l, i) => {
    const ult = i === q.lineas.length - 1, dio = +String(l.recibe).replace(/\D/g, '') || 0;
    const monto = ult ? (l.medio === 'efectivo' && dio && dio < queda ? dio : queda) : Math.min(dio, queda);
    queda -= monto; return { medio: l.medio, monto, dio, ult, vuelto: ult && l.medio === 'efectivo' && dio > monto && queda === 0 ? dio - monto : 0 };
  });
  return { c, consumo: base.consumo, propina, total: base.consumo + propina, pagado: base.pagado, falta, n, partes, esta, pagos, queda, parte: c.pagadas + 1 };
}
export function htmlPartes(q, k) {
  const { c, n, partes, pagos, queda } = k, hechas = Array.from({ length: c.pagadas }, (_, i) => c.pagos.filter(p => p.parte === i + 1));
  const nom = i => (n > 1 ? `Parte ${i}` : c.pagadas ? `Pago ${i}` : 'Pago');
  return `${hechas.map((ps, i) => `<article class="parte es-pagada"><header class="parte__cab"><h3 class="parte__nombre">${nom(i + 1)}</h3><span class="estado es-listo">${ico('check', 'ico--s')}Pagada con ${[...new Set(ps.map(p => L.medios.find(m => m.id === p.medio).nombre.toLowerCase()))].join(' y ')}</span><span class="parte__monto num">${clp(ps.reduce((t, p) => t + p.monto, 0))}</span></header></article>`).join('')}
    ${pagos.map((p, i) => `<article class="parte" data-k="linea${i}"><header class="parte__cab"><h3 class="parte__nombre">${i ? 'Otro pago' : nom(k.parte)}</h3><span class="parte__monto num">${clp(p.monto)}</span></header>
      <div class="segmento segmento--fila" role="group" aria-label="Medio de pago">${opcionesMedio().map(o => `<button type="button" data-a="medio" data-l="${i}" data-v="${o.v}" aria-pressed="${o.v === p.medio}">${o.html}</button>`).join('')}</div>
      ${p.medio === 'efectivo' || !p.ult ? `<div class="parte__efectivo"><label class="campo"><span>${p.medio === 'efectivo' ? 'Recibe en efectivo' : 'Monto de este pago'}</span><input class="num" type="text" inputmode="numeric" data-i="recibe" data-l="${i}" placeholder="${clp(p.ult ? p.monto : 0)}" value="${q.lineas[i].recibe}"></label><p class="vuelto">${p.ult && queda > 0 ? 'Queda por pagar' : p.ult ? 'Vuelto' : 'Sigue en otro pago'}<strong class="num">${p.ult && queda > 0 ? clp(queda) : p.ult ? clp(p.vuelto) : clp(k.esta - p.monto)}</strong></p></div>` : ''}
    </article>`).join('')}
    ${partes.slice(1).map((m, i) => `<article class="parte"><header class="parte__cab"><h3 class="parte__nombre">${nom(k.parte + i + 1)}</h3><span class="parte__monto num">${clp(m)}</span></header></article>`).join('')}
    ${q.lineas.length < 3 ? `<button class="btn btn--texto" type="button" data-a="otroPago">${ico('mas', 'ico--s')}Agregar otro pago</button>` : `<button class="btn btn--texto" type="button" data-a="unSoloPago">${ico('menos', 'ico--s')}Volver a un solo pago</button>`}`;
}
export const accionesCobro = (q, alCobrar) => ({
  medio({ l, v }) { sonar.toque(); q().lineas[l].medio = v; repintar(); },
  recibe(v, i) { const d = v.replace(/\D/g, '').slice(0, 7); i.value = d ? clp(+d) : ''; q().lineas[i.dataset.l].recibe = i.value; repintar(); },
  otroPago() { const Q = q(), k = calcularCobro(Q), u = Q.lineas.at(-1), p = k.pagos.at(-1); if (!p.dio || p.dio >= p.monto + k.queda) u.recibe = clp(Math.max(1, Math.round((p.monto + k.queda) / 2000) * 1000)); Q.lineas.push({ medio: L.medios.find(m => !Q.lineas.some(x => x.medio === m.id))?.id || 'efectivo', recibe: '' }); repintar(); },
  unSoloPago() { q().lineas = [{ medio: q().lineas[0].medio, recibe: '' }]; repintar(); },
  dividir({ v }) { sonar.toque(); q().n = +v; repintar(); },
  propina() { sonar.interruptor(!q().propina); q().propina = !q().propina; repintar(); },
  cobrar() {
    const Q = q(), k = calcularCobro(Q); if (k.queda > 0 || k.esta <= 0) return;
    T.emitir('pagar', { cuenta: k.c.id, propina: k.propina, partes: k.n, parte: k.parte, pagos: k.pagos.filter(p => p.monto > 0).map(({ medio, monto }) => ({ medio, monto })) });
    Q.lineas = [{ medio: Q.lineas[0].medio, recibe: '' }]; sonar.pagado(); vibrar([30, 40, 60]); alCobrar(T.s.cuentas[k.c.id]);
  },
});

// ---------- Comanda en papel ----------
export function termica(pedido, est) {
  const f = new Date(pedido.enviadoMs), d = x => String(x).padStart(2, '0');
  return `<article class="termica ${pedido.agregado ? 'es-agregado' : ''}"><p class="termica__local">${esc(L.nombre)} · ${esc(L.ciudad)}</p><p class="termica__estacion">${esc(nombreEstacion(est))}</p>
    <h2 class="termica__mesa"><small>${pedido.mesa ? 'Mesa' : 'Retiro'}</small><b class="num" ${pedido.mesa ? '' : 'style="font-size:26pt"'}>${esc(pedido.mesa || pedido.nombre || 'Mostrador')}</b></h2>
    <p class="termica__meta num"><span>${esc(pedido.por || origen(pedido))}</span><span>${d(f.getDate())}-${d(f.getMonth() + 1)} · ${d(f.getHours())}:${d(f.getMinutes())}</span></p>
    <ul>${pedido.items.filter(i => i.estacion === est && !i.quitado).map(i => `<li class="termica__item"><span class="termica__cant num">${i.cant}</span><span class="termica__nombre">${esc(i.cocina)}</span>${i.var ? `<span class="termica__var">${esc(i.var)}</span>` : ''}${i.nota ? `<strong class="termica__nota"><span>${esc(i.nota)}</span></strong>` : ''}</li>`).join('')}</ul>
    ${otrasEstaciones(pedido, est).length ? `<p class="termica__aviso">Este pedido también lleva: ${esc(otrasEstaciones(pedido, est).join(' y '))}</p>` : ''}
    <p class="termica__pie num">Comanda ${pedido.n} · no es boleta</p></article>`;
}
// Para que nadie entregue medio pedido: cada estación sabe qué más viene de las otras.
export const otrasEstaciones = (p, est) => L.estaciones.filter(e => e.id !== est && p.items.some(i => i.estacion === e.id && !i.quitado)).map(e => e.nombre.toLowerCase());
export function precuenta(c) {
  const s = T.s, t = totales(s, c), prop = c.pagadas ? c.propina : Math.round(t.consumo * L.propina / 100), f = new Date();
  return `<article class="termica"><p class="termica__local">${esc(L.nombre)} · ${esc(L.ciudad)}</p><p class="termica__estacion">Precuenta</p><h2 class="termica__mesa"><small>${c.mesa ? 'Mesa' : 'Retiro'}</small><b class="num" ${c.mesa ? '' : 'style="font-size:26pt"'}>${esc(c.mesa || c.nombre || 'Mostrador')}</b></h2><p class="termica__meta num"><span>${f.toLocaleDateString('es-CL')}</span><span>${f.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false })}</span></p>
    <ul class="termica__cuenta">${itemsDe(s, c).filter(i => !i.quitado).map(i => `<li><span class="num">${i.cant}</span><span>${conVar(i)}</span><b class="num">${clp(i.cant * i.precio)}</b></li>`).join('')}</ul>
    <p class="termica__suma num"><span>Consumo</span><b>${clp(t.consumo)}</b></p>${c.mesa ? `<p class="termica__suma num"><span>Propina sugerida ${L.propina}% (voluntaria)</span><b>${clp(prop)}</b></p><p class="termica__suma termica__suma--total num"><span>Total</span><b>${clp(t.consumo + prop)}</b></p>` : ''}<p class="termica__pie">No es boleta</p></article>`;
}
export const origen = p => ({ qr: 'Pidió por QR', web: 'Pedido web', telefono: 'Por teléfono', mostrador: 'Mostrador', retiro: 'Retiro' })[p.canal] || '';
export function imprimir(pedido, est) { imprimirPapel(termica(pedido, est)); }
export function imprimirPapel(html) {
  let n = $('#impresion'); if (!n) { n = document.createElement('div'); n.id = 'impresion'; n.className = 'mesa-de-impresion'; n.dataset.k = 'impresion'; n.setAttribute('data-ajeno', ''); document.documentElement.append(n); }
  document.body.append(n); n.innerHTML = html;
  const st = document.createElement('style'); st.textContent = '@page{size:80mm auto;margin:0}'; document.head.append(st);
  document.body.classList.add('imprime-comanda'); const fin = () => { document.body.classList.remove('imprime-comanda'); st.remove(); n.remove(); removeEventListener('afterprint', fin); };
  addEventListener('afterprint', fin); print();
}

// ---------- Arranque de cada pantalla ----------
const PANTALLAS = [['garzon', 'Garzón'], ['cocina', 'Cocina'], ['caja', 'Caja'], ['dueno', 'Dueño'], ['mesa', 'Cliente'], ['web', 'Web']];
export const LISTAS = ['garzon', 'cocina', 'caja', 'dueno', 'mesa', 'web'];
export const rutaDe = p => ({ mesa: 'mesa.html?mesa=6', web: './' })[p] || p + '.html';
const conSala = r => { const s = new URLSearchParams(location.search).get('sala'); return s ? r + (r.includes('?') ? '&' : '?') + 'sala=' + encodeURIComponent(s) : r; };
export const enlace = p => conSala(rutaDe(p));
// El cambiador solo aparece en los equipos de Dylan (los que pasaron por el centro de la demo), nunca en el celular de un cliente.
function salto(actual) {
  if (actual === 'demo' || window.top !== window || !localStorage.getItem('demo:control')) return '';
  return `<details class="demo-salto" data-k="salto"><summary>${ico('chev-abajo', 'ico--s')} Demo: cambiar de pantalla</summary><nav class="demo-salto__lista" aria-label="Pantallas de la demo">${PANTALLAS.filter(([p]) => LISTAS.includes(p)).map(([p, n]) => `<a href="${enlace(p)}" ${p === actual ? 'aria-current="page"' : ''}>${n}</a>`).join('')}<a href="${conSala('demo.html')}">Centro</a></nav></details>`;
}
let vistaActual, repintarYa = false;
// Cifras que suben: <b data-cifra="ventas" data-sube="486300">$486.300</b> (data-fmt="n" para números sin $).
const cifras = new Map(), quieto = matchMedia('(prefers-reduced-motion: reduce)'); let cuadro = 0;
const textoCifra = (e, v) => (e.dataset.fmt === 'n' ? String(v) : clp(v));
function tic() {
  cuadro = 0; let vivo = false; const ahora = performance.now();
  for (const [k, c] of cifras) { const e = $(`[data-cifra="${k}"]`); if (!e || c.fin) continue; const p = Math.min(1, (ahora - c.t0) / c.dur); c.ve = Math.round(c.de + (c.a - c.de) * (1 - Math.pow(1 - p, 4))); if (p >= 1) c.fin = true; else vivo = true; const t = textoCifra(e, c.ve); if (e.textContent !== t) e.textContent = t; }
  if (vivo) cuadro = requestAnimationFrame(tic);
}
function subir() {
  for (const e of document.querySelectorAll('[data-cifra]')) {
    const k = e.dataset.cifra, a = +e.dataset.sube; let c = cifras.get(k);
    if (!c) cifras.set(k, c = { de: Math.round(a * 0.4), ve: Math.round(a * 0.4), a, t0: performance.now(), dur: 1200, fin: quieto.matches });
    else if (c.a !== a) Object.assign(c, { de: c.ve, a, t0: performance.now(), dur: 900, fin: quieto.matches });
    if (c.fin) c.ve = a; else e.textContent = textoCifra(e, c.ve);
  }
  if (!cuadro && [...cifras.values()].some(c => !c.fin)) cuadro = requestAnimationFrame(tic);
}
// Las hojas se cierran deslizando hacia abajo, como en el iPhone. La posición vive en <html> para que repintar no la corte a mitad del gesto.
let g = null; const raiz = document.documentElement;
addEventListener('touchstart', e => { const h = e.touches.length === 1 && e.target.closest?.('.hoja.es-abierta'); g = h && !e.target.closest('input, textarea, select') ? { h, x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, v: 0, t: e.timeStamp } : null; }, { passive: true });
addEventListener('touchmove', e => {
  if (!g) return; const p = e.touches[0], dy = p.clientY - g.y, dx = p.clientX - g.x;
  if (!g.va) { if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return; if (dy < Math.abs(dx) || g.h.scrollTop > 0) { g = null; return; } g.va = true; g.y0 = p.clientY; raiz.classList.add('arrastra-hoja'); }
  if (e.cancelable) e.preventDefault(); const d = Math.max(0, p.clientY - g.y0); g.v = (d - g.d) / Math.max(1, e.timeStamp - g.t); g.d = d; g.t = e.timeStamp; raiz.style.setProperty('--arrastre', d + 'px'); raiz.style.setProperty('--velo-queda', Math.max(0, 1 - d / g.h.offsetHeight));
}, { passive: false });
const soltar = e => { if (!g?.va) { g = null; return; } const { d, v, h } = g; g = null; void h.offsetHeight; raiz.classList.remove('arrastra-hoja'); if (e.type === 'touchend' && (v > 0.45 || d > h.offsetHeight * 0.35)) cerrarHoja(); };
addEventListener('touchend', soltar); addEventListener('touchcancel', soltar);
const alDesplazar = () => document.documentElement.toggleAttribute('data-desplazado', scrollY > 30);
export function repintar() { if (!T || !vistaActual) return; pintar(document.body, `<svg class="iconos" aria-hidden="true" data-k="iconos" data-ajeno></svg>${salto(T.L.pantallaActual)}${vistaActual()}${brindis()}`); const i = $('.iconos'); if (!i.childElementCount) i.innerHTML = ICONOS; document.documentElement.classList.toggle('con-hoja', H.abierta); subir(); }
export const pronto = () => { if (repintarYa) return; repintarYa = true; requestAnimationFrame(() => { repintarYa = false; repintar(); }); };
export function arrancar(pantalla, { vista, hechos = {}, alCambiar, cada = 0 }) {
  L.pantallaActual = pantalla;
  const notebook = !location.hostname.endsWith('.github.io') && (location.protocol === 'http:' || location.hostname === 'localhost');
  T = crearTienda(L, { pantalla, notebook }); window.T = T; // útil para revisar en la consola
  vistaActual = vista;
  T.suscribir((s, q) => {
    for (const o of q.nuevos || []) if (o.k === 'precio' && s.cambios[o.pid + '|' + (o.var || '')]?.id === o.id && (!q.remoto || Date.now() - o.ms < 30000)) { recientes.set(o.id, Date.now()); if (q.remoto) sonar.precio(); setTimeout(pronto, 8100); }
    if (q.reinicio) olvidar(); alCambiar?.(s, q); pronto();
  });
  acciones({ cerrarHoja, deshacer, escapar: cerrarHoja, modo: cambiarModo, silencio, ...hechos });
  addEventListener('scroll', alDesplazar, { passive: true }); alDesplazar();
  addEventListener('hashchange', () => { H.id = null; H.abierta = false; repintar(); scrollTo(0, 0); });
  repintar(); if (cada) setInterval(() => { if (!document.hidden) repintar(); }, cada);
  if (VERSION && 'serviceWorker' in navigator) {
    // Si hay una versión nueva recién al abrir, se recarga sola una vez; más tarde no, para no cortar un pedido.
    const habia = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && performance.now() < 12000) location.reload(); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  return T;
}
