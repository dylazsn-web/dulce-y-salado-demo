// La web del local: portada con la escena del mesón, historia, promo, carta viva y pedido para retirar.
// Todo lo propio del restaurante sale de local/local.js y local/web.js; si a un local le falta una sección, se omite.
import { L, T, esc, clp, ico, H, hoja, hojaProducto, abrirHoja, cerrarHoja, arrancar, repintar, botonModo, foto, fotoPlato, referencial, rotulo, precio, precioDeHoy, cantidad, categorias, buscador, borrador, accionesPedido, segmento, producto, sello, img, plural, nombreCompleto, celebrar } from './piezas.js';
import { precioDe } from './nucleo.js';
import { $, $$, sonar, vibrar, destello, hora, sinTildes } from './base.js';

const W = await import('../local/web.js').then(m => m.default || {}, () => ({}));
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const CLAVE_P = 'demo:web:pedido';
let b; const B = () => (b ||= borrador('demo:web:carro'));
const ui = { parada: -1, puestas: 0, enEscena: !quieto.matches, cat: L.carta[0].id, busca: '', nombre: '', tel: '', hora: '', horas: [] };

// ---------- Paradas de la escena ----------
const P = (W.paradas || []).filter(p => producto(p.pid) && (p.img || (p.capas?.length && p.armado)));
const S = P.reduce((t, p) => t + (p.largo || 1), 0);
const nombreParada = p => p.titulo || nombreCompleto(producto(p.pid));
const capasDe = p => [...p.capas].reverse(); // de abajo hacia arriba, como se arma
const nombradas = p => capasDe(p).filter(c => c.nombre).map(c => c.nombre);
const enFrase = l => l.map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', ') + '.';

// ---------- Pedido para retirar ----------
const guardado = () => { try { return sessionStorage.getItem(CLAVE_P); } catch { return null; } };
const miPedido = () => { const id = guardado(); return (id && T.s.pedidos[id]) || null; };
// 1 recibido · 2 en preparación · 3 listo para retirar · 4 retirado
const pasoDe = p => { const e = Object.values(p.est).map(x => x.a); return e.every(x => x === 'entregada') ? 4 : e.every(x => x === 'lista' || x === 'entregada') ? 3 : e.some(x => x !== 'nueva') ? 2 : 1; };
const PASOS = ['', 'Pedido recibido', 'En preparación', 'Listo para retirar', 'Retirado'];
const enCurso = () => { const p = miPedido(); return p && pasoDe(p) < 4 ? p : null; };
function horasRetiro() {
  const paso = 5 * 60000, base = Math.ceil(Date.now() / paso) * paso;
  return [{ v: '', html: 'Lo antes posible' }, ...(W.retiro?.minutos || [20, 40, 60]).map(m => { const h = hora(base + m * 60000); return { v: h, html: `<span class="num">${h}</span>` }; })];
}

// ---------- Piezas de la página ----------
const enlaceA = (d, texto, clase = '') => `<a class="${clase}" href="#${d}" data-a="ir" data-d="${d}">${texto}</a>`;
const fuera = (url, texto, clase = '') => `<a class="${clase}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${texto}</a>`;
const tel = n => 'tel:+56' + String(n).replace(/\D/g, '');

function barraWeb() {
  const n = B().cuantos(), p = enCurso();
  return `<header class="wbarra" data-k="barra"><a class="wbarra__marca" href="#inicio" data-a="arriba" aria-label="${esc(L.nombre)}, volver arriba">${sello('sello sello--s')}<span>${esc(L.nombre)}</span></a>
  <nav class="wbarra__nav" aria-label="Secciones">${W.historia?.hechos?.length ? enlaceA('historia', 'Historia') : ''}${enlaceA('carta', 'Carta')}${enlaceA('donde', 'Dónde estamos')}</nav>
  <div class="wbarra__lado">${botonModo()}<button class="glifo wbarra__pedido" type="button" data-a="${n || !p ? 'verPedido' : 'verSeguir'}" aria-label="${n ? `Ver mi pedido: ${plural(n, 'producto', 'productos')}` : p ? 'Ver cómo va mi pedido' : 'Mi pedido, vacío'}">${ico('bolsa')}${n ? `<span class="wbarra__n num" data-k="n${n}">${n}</span>` : ''}</button></div></header>`;
}

function portadaHtml(conPista) {
  const po = W.portada || {};
  return `<div class="portada-web"><div class="portada-web__textos"><h1 class="portada-web__titulo">${esc(po.titulo || L.lema || L.nombre)}</h1>${po.texto ? `<p class="portada-web__texto">${esc(po.texto)}</p>` : ''}
  <p class="portada-web__acciones">${enlaceA('carta', 'Ver la carta', 'btn btn--principal btn--grande')}${enlaceA('donde', 'Cómo llegar', 'btn btn--texto')}</p></div>
  ${conPista && po.pista ? `<button class="portada-web__pista" type="button" data-a="irParada" data-i="0">${ico('chev-abajo', 'ico--s')}<span>${esc(po.pista)}</span></button>` : ''}</div>`;
}

function ficha(p, i, fija) {
  const x = producto(p.pid), ag = T.s.agotados[x.id], vs = Object.keys(x.precios), n = B().cuantos(it => it.pid === x.id), activa = fija || ui.parada === i;
  const ings = p.capas ? nombradas(p) : null, desc = p.texto || x.desc;
  return `<article class="ficha ${activa ? 'es-activa' : ''}" data-k="f${i}" ${activa ? '' : 'inert'}><p class="ficha__orden num">${i + 1} de ${P.length}</p>
  <h2 class="ficha__nombre">${esc(nombreParada(p))}</h2>
  ${ings?.length ? `<p class="ficha__desc">${ings.map((c, j) => `<span class="ficha__ing ${fija || j < ui.puestas ? 'es-puesto' : ''}">${esc(j ? c.charAt(0).toLowerCase() + c.slice(1) : c)}${j < ings.length - 1 ? ',' : '.'}</span>`).join(' ')}</p>` : desc ? `<p class="ficha__desc">${esc(desc)}</p>` : ''}
  <div class="ficha__pie"><p class="ficha__precio ${vs.length > 1 ? 'ficha__precio--tallas' : ''}">${ag ? '<span class="ficha__agotado">Agotado por hoy</span>' : vs.map(v => `<span class="ficha__linea">${v ? `<span class="ficha__talla">${esc(v)}</span>` : ''}${precio(x.id, v)}</span>`).join('')}</p>
  ${ag ? '' : `<button class="btn btn--principal btn--grande ficha__boton" type="button" data-a="agregar" data-p="${x.id}">${ico('mas', 'ico--s')}${n ? `Agregar otro <span class="ficha__van num" data-k="v${n}">${n}</span>` : vs.length > 1 ? 'Elegir tamaño' : 'Agregar al pedido'}</button>`}</div>
  ${referencial}</article>`;
}

function escena() {
  if (!P.length) return `<section class="escena escena--quieta escena--sola" id="inicio" data-k="escena-q">${portadaHtml()}</section>`;
  if (quieto.matches) return `<section class="escena escena--quieta" id="inicio" data-k="escena-q" aria-label="Platos de la casa">${portadaHtml()}${P.map((p, i) => `<div class="parada-q" data-k="q${i}"><figure class="parada-q__foto"><img src="${img(p.armado?.img || p.img)}" alt="" decoding="async" draggable="false"></figure>${ficha(p, i, true)}</div>`).join('')}</section>`;
  return `<section class="escena" id="inicio" data-k="escena" style="--largo:${S}" aria-label="Platos de la casa"><div class="escena__fija">
    <div class="tabla" data-k="tabla" data-ajeno></div>
    <div class="fichas" data-k="fichas">${P.map((p, i) => ficha(p, i)).join('')}</div>
    <nav class="indice ${ui.parada < 0 ? 'es-oculto' : ''}" data-k="indice" aria-label="Platos de la escena">${P.map((p, i) => `<button type="button" data-a="irParada" data-i="${i}" class="${i < ui.parada ? 'es-visto' : ''}" ${ui.parada === i ? 'aria-current="true"' : ''}><span>${esc(nombreParada(p))}</span></button>`).join('')}</nav>
  </div></section>`;
}

function historia() {
  const h = W.historia, hechos = (h?.hechos || []).filter(x => producto(x.pid)); if (!hechos.length) return '';
  return `<section class="historia ${h.fondo ? 'historia--dibujos' : ''}" ${h.fondo ? `style="--dibujos:url(${new URL(img(h.fondo), document.baseURI).href})"` : ''} id="historia" data-k="historia" aria-labelledby="t-historia"><div class="wcaja"><header class="cab"><h2 class="cab__titulo" id="t-historia">${esc(h.titulo || 'Historia')}</h2>${h.texto ? `<p class="cab__texto">${esc(h.texto)}</p>` : ''}</header>
  <ol class="relatos">${hechos.map(r => { const x = producto(r.pid), ag = T.s.agotados[x.id], v = Object.keys(x.precios)[0], n = B().cuantos(it => it.pid === x.id);
    return `<li class="relato" data-k="${x.id}">${r.ano ? `<p class="relato__ano num">${esc(r.ano)}</p>` : ''}<h3 class="relato__nombre">${esc(x.nombre)}</h3><p class="relato__texto">${esc(r.texto)}</p>
    ${r.fuentes?.length ? `<div class="relato__fuente"><span>${r.fuentes.length > 1 ? 'Fuentes' : 'Fuente'}</span>${r.fuentes.map(f => fuera(f.url, esc(f.nombre))).join('')}</div>` : ''}
    <div class="relato__plato"><p><span class="relato__tipo">${esc(x.catNombre)}</span>${ag ? '<span class="relato__agotado">Agotado por hoy</span>' : precio(x.id, v)}</p>${ag ? '' : `<button class="plato__mas num ${n ? 'es-elegido' : ''}" type="button" data-a="agregar" data-p="${x.id}" aria-label="${n ? n + ' en su pedido. ' : ''}Agregar ${esc(nombreCompleto(x))}">${n || ico('mas')}</button>`}</div></li>`; }).join('')}</ol></div></section>`;
}

function promo() {
  const s = T.s, p = s.promo, x = p && producto(p.pid); if (!x || !p.activa || s.agotados[p.pid] || !(p.precio < precioDe(s, L, p.pid, p.var))) return '';
  return `<section class="promo" id="promo" data-k="promo" aria-labelledby="t-promo"><div class="wcaja"><div class="promo__tarjeta"><div class="promo__textos"><p class="promo__cuando">Promo de hoy${p.ejemplo ? ' (ejemplo)' : ''}</p>
  <h2 class="promo__titulo" id="t-promo">${esc(p.titulo || nombreCompleto(x))}</h2>${p.texto ? `<p class="promo__texto">${esc(p.texto)}</p>` : ''}
  <p class="promo__precio num"><b>${clp(p.precio)}</b><s><span class="solo-lector">Antes </span>${clp(precioDe(s, L, p.pid, p.var))}</s></p>
  <button class="btn btn--principal btn--grande" type="button" data-a="agregarPromo">${ico('mas', 'ico--s')}Agregar al pedido</button></div>
  <figure class="promo__foto">${fotoPlato(x)}${referencial}</figure></div></div></section>`;
}

function plato(p, cat) {
  const ag = T.s.agotados[p.id], vs = Object.keys(p.precios), n = B().cuantos(i => i.pid === p.id);
  return `<li class="plato ${n ? 'es-elegido' : ''} ${ag ? 'es-agotado' : ''}" data-k="${p.id}"><h3 class="plato__nombre">${esc(p.nombre)}${cat ? ` <span class="plato__cat">${esc(cat.corto)}</span>` : ''}</h3>${p.desc && !ag ? `<p class="plato__desc">${esc(p.desc)}</p>` : ''}<p class="plato__precio">${ag ? 'Agotado por hoy' : vs.map(v => `${v ? `<span class="plato__talla">${esc(v)} </span>` : ''}${precio(p.id, v, 'precio--antes-al-lado')}`).join('<br>')}</p>${ag ? '' : `<div class="plato__lado"><button class="plato__mas num" type="button" data-a="agregar" data-p="${p.id}" aria-label="${n ? n + ' en su pedido. ' : ''}Agregar ${esc(p.nombre)}">${n || ico('mas')}</button></div>`}</li>`;
}
function carta() {
  const total = L.carta.reduce((t, c) => t + c.productos.length, 0), q = sinTildes(ui.busca.trim()), c = L.carta.find(x => x.id === ui.cat) || L.carta[0];
  const hallados = q ? L.carta.flatMap(k => k.productos.filter(p => sinTildes(`${p.nombre} ${p.cocina || ''} ${p.desc || ''} ${k.nombre}`).includes(q)).map(p => [p, k])) : [];
  return `<section class="carta-web" id="carta" data-k="carta" aria-labelledby="t-carta"><div class="wcaja"><header class="cab"><h2 class="cab__titulo" id="t-carta">${esc(W.carta?.titulo || 'La carta')}</h2><p class="cab__texto">${plural(total, 'producto', 'productos')}, con los precios al día.</p></header>
  <div class="carta-web__cuerpo"><div class="carta-web__guia">${buscador(ui.busca)}${categorias(q ? '' : c.id, id => B().deCat(id))}</div>
  <div class="carta-web__lista" data-k="lista" aria-live="polite">${q
    ? `<h3 class="carta-web__hallados">${hallados.length ? plural(hallados.length, 'resultado', 'resultados') : 'Sin resultados'} para «${esc(ui.busca.trim())}»</h3>${hallados.length ? `<ul class="grupo carta-web__platos" data-k="hallados">${hallados.map(([p, k]) => plato(p, k)).join('')}</ul>` : `<p class="sin-resultados">Pruebe con otra palabra o elija una categoría.</p>`}`
    : `<header class="carta-web__cat" data-k="cab-${c.id}">${rotulo(c, '')}<figure class="carta-web__foto">${foto(c)}${referencial}</figure></header><ul class="grupo carta-web__platos" data-k="ul-${c.id}">${c.productos.map(p => plato(p)).join('')}</ul>`}</div></div></div></section>`;
}

function seguimiento(p, enHoja) {
  const n = pasoDe(p), total = p.items.reduce((t, i) => t + i.cant * i.precio, 0);
  const fila = (i, ic, ti, tx) => `<li class="paso ${n > i ? 'es-hecho' : n === i ? 'es-actual' : ''}"><span class="paso__marca">${ico(n > i ? 'check' : ic, 'ico--s')}</span><div><h3 class="paso__titulo">${ti}</h3>${tx && n === i ? `<p class="paso__texto">${tx}</p>` : ''}</div></li>`;
  return `${n >= 3 && enHoja ? `<div class="hecho hecho--hoja" role="status"><span class="hecho__marca">${ico('check')}</span><h2 class="hecho__titulo">${n === 4 ? 'Pedido retirado' : 'Su pedido está listo'}</h2><p class="hecho__sub">${n === 4 ? 'Gracias por su visita.' : `Lo esperamos en ${esc(L.direccion)}.`}</p></div>` : ''}
  <ol class="pasos grupo ${enHoja ? 'grupo--hundido' : ''}" aria-label="Estado del pedido">${fila(1, 'check', 'Pedido recibido', 'La cocina ya lo tiene en su pantalla.')}${fila(2, 'fuego', 'En preparación', 'Le avisamos aquí cuando esté listo.')}${fila(3, 'bolsa', n === 4 ? 'Retirado' : 'Listo para retirar', `Lo esperamos en ${esc(L.direccion)}.`)}</ol>
  <ul class="lista grupo ${enHoja ? 'grupo--hundido' : ''} seguir__items">${p.items.map(i => `<li class="fila fila--compacta"><span class="fila__cant num">${i.cant}</span><p class="fila__nombre">${esc(i.cocina)}${i.var ? ', ' + esc(i.var.toLowerCase()) : ''} ${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : ''}</p><span class="fila__precio num">${clp(i.cant * i.precio)}</span></li>`).join('')}
  <li class="fila fila--compacta seguir__total"><span></span><p class="fila__nombre">Se paga al retirar</p><span class="fila__precio num">${clp(total)}</span></li></ul>
  <p class="pie-de-grupo">A nombre de ${esc(p.nombre)}${p.hora ? `, para las ${esc(p.hora)}` : ''}. ${esc(W.avisos?.demo || '')}</p>`;
}
function retiro() {
  const r = W.retiro; if (!r) return ''; const p = miPedido(), n = B().cuantos();
  return `<section class="retiro" id="retiro" data-k="retiro" aria-labelledby="t-retiro"><div class="wcaja retiro__caja"><header class="cab"><h2 class="cab__titulo" id="t-retiro">${esc(r.titulo)}</h2>${r.texto ? `<p class="cab__texto">${esc(r.texto)}</p>` : ''}
  <p class="retiro__accion">${n ? `<button class="btn btn--principal btn--grande" type="button" data-a="verPedido">Ver mi pedido <span class="num">${clp(B().total())}</span></button>` : enlaceA('carta', 'Elegir de la carta', 'btn btn--principal btn--grande')}</p></header>
  ${p ? `<div class="retiro__estado" data-k="estado"><h3 class="retiro__sub">Su pedido de las ${hora(p.ms)}</h3>${seguimiento(p)}</div>` : `<div class="retiro__estado" data-k="muestra"><h3 class="retiro__sub">Después de enviarlo, aquí ve cómo va</h3><ol class="pasos grupo">${[['check', 'Pedido recibido'], ['fuego', 'En preparación'], ['bolsa', 'Listo para retirar']].map(([i, t]) => `<li class="paso"><span class="paso__marca">${ico(i, 'ico--s')}</span><div><h4 class="paso__titulo">${t}</h4></div></li>`).join('')}</ol></div>`}</div></section>`;
}

function donde() {
  const mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(L.direccion || '');
  const fila = (t, v, url, externo) => `<li class="dato"><span class="dato__que">${t}</span>${externo ? fuera(url, v, 'dato__valor') : `<a class="dato__valor num" href="${url}">${v}</a>`}</li>`;
  return `<section class="donde" id="donde" data-k="donde" aria-labelledby="t-donde"><div class="wcaja donde__caja"><header class="cab"><h2 class="cab__titulo" id="t-donde">${esc(W.donde?.titulo || 'Dónde estamos')}</h2><p class="donde__direccion">${esc(L.direccion || '')}</p>
  ${L.direccion ? `<p>${fuera(mapa, 'Abrir en el mapa', 'btn btn--suave btn--grande')}</p>` : ''}</header>
  <ul class="datos">${L.telefono ? fila('Teléfono', esc(L.telefono), 'tel:+56' + L.telefono.replace(/\D/g, '')) : ''}${L.celular ? fila('Celular', esc(L.celular), tel(L.celular)) : ''}${L.instagram ? fila('Instagram', '@' + esc(L.instagram), 'https://www.instagram.com/' + encodeURIComponent(L.instagram) + '/', true) : ''}</ul>
  ${L.direccion && navigator.onLine ? `<div class="donde__mapa" data-k="mapa" data-ajeno><iframe title="Mapa: ${esc(L.direccion)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent((W.donde?.mapa || L.nombre + ', ' + L.direccion))}&z=16&hl=es-419&output=embed"></iframe></div>` : ''}</div></section>`;
}

const pie = () => `<footer class="wpie" data-k="pie"><div class="wcaja wpie__caja">${sello('sello')}<p class="wpie__marca"><b>${esc(L.nombre)}</b>${L.lema ? `<span>${esc(L.lema)}</span>` : ''}</p>
  <p class="wpie__dato">${[L.direccion, L.desde ? `Desde ${L.desde}` : ''].filter(Boolean).map(esc).join('<br>')}</p><p class="wpie__nota">${[W.avisos?.fotos, W.avisos?.demo].filter(Boolean).map(esc).join(' ')}</p></div></footer>`;

function muelle() {
  const n = B().cuantos(), p = enCurso();
  if (n) return `<nav class="muelle muelle--solo wmuelle" data-k="muelle" aria-label="Mi pedido"><button class="muelle__pedido" type="button" data-k="ped" data-a="verPedido"><span>Ver mi pedido<small class="num">${plural(n, 'producto', 'productos')}</small></span><span class="num" data-k="t${B().total()}">${clp(B().total())}</span></button></nav>`;
  if (p) return `<nav class="muelle muelle--solo wmuelle" data-k="muelle" aria-label="Mi pedido"><button class="muelle__pedido wmuelle__estado" type="button" data-k="seg" data-a="verSeguir"><span>Su pedido<small>${PASOS[pasoDe(p)]}</small></span>${ico('chev-der')}</button></nav>`;
  return '';
}

function hojas() {
  switch (H.id) {
    case 'producto': return hojaProducto(H.d);
    case 'pedido': {
      const its = B().items, listo = its.length && ui.nombre.trim().length >= 2;
      if (!its.length) return hoja('Mi pedido', 'Todavía no ha elegido nada.', `<footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="aLaCarta">Ver la carta</button></footer>`);
      return hoja('Mi pedido', `Para retirar en ${esc(L.direccion)}.`, `<ul class="lista grupo grupo--hundido">${its.map(i => { const p = producto(i.pid); return `<li class="producto producto--con-foto es-elegido" data-k="${i.lid}"><button class="producto__toque" type="button" data-a="editar" data-l="${i.lid}">${fotoPlato(p, 'producto__foto')}<span class="producto__nombre">${esc(p.nombre)}${i.var ? ', ' + esc(i.var.toLowerCase()) : ''}</span><span class="producto__precio num">${clp(i.cant * precioDeHoy(i.pid, i.var))}</span></button><div class="producto__pie"><button class="nota-boton" type="button" data-a="editar" data-l="${i.lid}">${ico('lapiz', 'ico--s')}${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : 'Agregar nota'}</button>${cantidad(i.cant, `data-l="${i.lid}"`)}</div></li>`; }).join('')}</ul>
      <label class="campo hoja__grupo"><span>Su nombre</span><input type="text" maxlength="40" autocomplete="given-name" autocapitalize="words" placeholder="Para llamarlo al retirar" data-i="nombre" value="${esc(ui.nombre)}"></label>
      <label class="campo hoja__grupo"><span>Teléfono (opcional)</span><input type="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="Por si hay que avisarle algo" data-i="tel" value="${esc(ui.tel)}"></label>
      <div class="hoja__grupo"><h3>Hora de retiro</h3>${segmento(ui.horas, ui.hora, 'hora', 'Hora de retiro', 'retiro-horas')}</div>
      <p class="pie-de-grupo">Se paga al retirar. ${esc(W.avisos?.demo || '')}</p>
      <footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="enviar" ${listo ? '' : 'disabled'}>${ui.nombre.trim().length >= 2 ? 'Enviar pedido' : 'Escriba su nombre'} <span class="num">${clp(B().total())}</span></button></footer>`);
    }
    case 'seguir': { const p = miPedido(); if (!p) return ''; return hoja(PASOS[pasoDe(p)], `Pedido de las ${hora(p.ms)}, para retirar.`, `${seguimiento(p, true)}<footer class="hoja__pie"><button class="btn btn--suave btn--grande" type="button" data-a="cerrarHoja">Seguir viendo la carta</button></footer>`); }
  } return '';
}

const vista = () => { queueMicrotask(tras); return `<div class="web ${B().cuantos() || enCurso() ? 'con-muelle' : ''} ${ui.enEscena && P.length && !quieto.matches ? 'en-escena' : ''}" data-k="web">${barraWeb()}<main class="web__cuerpo">${escena()}${historia()}${promo()}${carta()}${retiro()}${donde()}</main>${pie()}${muelle()}</div><div class="velo ${H.abierta ? 'es-abierta' : ''}" data-k="velo" data-a="cerrarHoja"></div>${hojas()}`; };
const mover = (e, bloque = 'start') => e?.scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth', block: bloque });

document.title = [L.nombre, L.ciudad].filter(Boolean).join(', ');
arrancar('web', {
  vista,
  hechos: {
    ...accionesPedido(B),
    ir({ d }, _, e) { e?.preventDefault(); mover($('#' + d)); },
    arriba(_, __, e) { e?.preventDefault(); scrollTo({ top: 0, behavior: quieto.matches ? 'auto' : 'smooth' }); },
    aLaCarta() { cerrarHoja(); mover($('#carta')); },
    irParada({ i }) { const s = $('.escena'); if (!s || !E.Hh) return; i = +i; scrollTo({ top: s.offsetTop + (E.a[i] + (i ? 0.45 : (P[0].largo || 1) - D - 0.12)) * E.Hh, behavior: quieto.matches ? 'auto' : 'smooth' }); },
    agregarPromo() { const p = T.s.promo; B().agregar({ pid: p.pid, var: p.var }); sonar.agregar(); repintar(); },
    cat({ c }) { sonar.toque(); ui.cat = c; ui.busca = ''; const i = $('.carta-web .buscador input'); if (i) i.value = ''; repintar(); const l = $('.carta-web__lista'); if (l && l.getBoundingClientRect().top > innerHeight * 0.7) mover(l, 'center'); },
    busca(v) { ui.busca = v; repintar(); },
    verPedido() { ui.horas = horasRetiro(); if (!ui.horas.some(h => h.v === ui.hora)) ui.hora = ''; abrirHoja('pedido'); },
    verSeguir() { abrirHoja('seguir'); },
    nombre(v) { const antes = ui.nombre.trim().length >= 2; ui.nombre = v; if (antes !== v.trim().length >= 2) repintar(); },
    tel(v) { ui.tel = v; },
    hora({ v }) { sonar.toque(); ui.hora = v; repintar(); },
    enviar() {
      const c = B(); if (c.sinAgotados().length || !c.items.length) return repintar();
      const nombre = ui.nombre.trim(); if (nombre.length < 2) return;
      const o = T.emitir('pedido', { canal: 'web', nombre, tel: ui.tel.trim(), hora: ui.hora, items: c.paraEnviar() });
      try { sessionStorage.setItem(CLAVE_P, o.id); } catch {}
      c.vaciar(); sonar.enviar(); vibrar(40); abrirHoja('seguir');
    },
  },
  alCambiar(s, q) {
    if (q.reinicio) { b = null; try { sessionStorage.removeItem(CLAVE_P); } catch {} H.id = null; H.abierta = false; return; }
    if (!q.remoto) return; const id = guardado();
    for (const o of q.nuevos || []) if (o.k === 'estacion' && o.pedido === id && Date.now() - o.ms < 60000) {
      const n = pasoDe(s.pedidos[id]);
      if (n === 3 && o.a === 'lista') { sonar.listo(); vibrar([120, 60, 120]); destello(); abrirHoja('seguir'); celebrar('.hoja .hecho__marca'); }
      else if (n === 2 && o.a === 'preparando') sonar.toque();
    }
  },
});
quieto.addEventListener('change', () => { E.tabla = null; repintar(); });

// =====================================================================================================
// La escena del mesón. Va ligada al desplazamiento: cada cuadro se calcula desde la posición de la página,
// así que es reversible y no secuestra el scroll. Solo se escriben transform y opacity.
// =====================================================================================================
const D = 0.36; // cuánto dura el cambio de plato, en pantallas
const RAD = Math.PI / 180;
const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
const mezcla = (a, z, t) => a + (z - a) * t;
const sale = t => 1 - (1 - t) ** 3;
const suave = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const r2 = x => Math.round(x * 100) / 100;
const pon = (e, prop, v) => { const k = '_' + prop; if (e[k] !== v) { e[k] = v; e.style[prop] = v; } };
const platoDe = p => { const q = { w: 1.34, h: 0.4, x: 0, y: 0, ...(p.plato || {}) }; q.y -= p.alza || 0; return q; };
const E = { tabla: null, a: [], Hh: 0, s: -9, cuadro: 0, intro0: 0, vistos: new Set() };
{ let t = 0; for (const p of P) { E.a.push(t); t += p.largo || 1; } }

function cuna(a1, a2, pasos) {
  const pts = ['50% 50%']; for (let i = 0; i <= pasos; i++) { const a = (a1 + (a2 - a1) * i / pasos) * RAD; pts.push(`${r2(50 + 80 * Math.cos(a))}% ${r2(50 + 80 * Math.sin(a))}%`); }
  return `polygon(${pts.join(',')})`;
}
const fotoEscena = (src, clase = '', estilo = '') => `<img class="${clase}" src="${img(src)}" alt="" decoding="async" draggable="false" ${estilo ? `style="${estilo}"` : ''}>`;
function comidaHtml(p, i) {
  if (p.capas) return `<div class="comida comida--capas" data-c="${i}"><div class="comida__dentro">${capasDe(p).map((c, k) => `<div class="capa">${k ? '<i class="capa__sombra"></i>' : ''}${fotoEscena(c.img)}</div>`).join('')}${fotoEscena(p.armado.img, 'comida__armado')}</div></div>`;
  // Con foto de la pizza abierta y del trozo: tres imágenes con volumen real. Parte entera, el trozo se levanta y queda a la vista la masa por dentro.
  if (p.corte?.abierta) { const q = p.corte; return `<div class="comida comida--corte" data-c="${i}"><div class="comida__dentro">${fotoEscena(q.abierta, 'comida__capa')}${fotoEscena(p.img, 'comida__capa comida__entera')}<div class="comida__sombra3d">${fotoEscena(q.trozo)}</div>${fotoEscena(p.img, 'comida__capa comida__plano', `clip-path:polygon(${q.cuna})`)}<div class="comida__3d">${fotoEscena(q.trozo)}</div></div></div>`; }
  if (p.corte) { const { desde, hasta } = p.corte; return `<div class="comida comida--corte" data-c="${i}"><div class="comida__dentro">${fotoEscena(p.img, 'comida__resto', `clip-path:${cuna(hasta, desde + 360, 28)}`)}<div class="comida__trozo-sombra">${fotoEscena(p.img, '', `clip-path:${cuna(desde, hasta, 6)}`)}</div><div class="comida__trozo">${fotoEscena(p.img, '', `clip-path:${cuna(desde, hasta, 6)}`)}</div></div></div>`; }
  return `<div class="comida" data-c="${i}"><div class="comida__dentro">${fotoEscena(p.img)}</div></div>`;
}

function montar(tabla) {
  E.tabla = tabla; E.s = -9;
  tabla.innerHTML = `<div class="tabla__dentro"><div class="tabla__piso"></div>
    <div class="tabla__ecos" aria-hidden="true">${P.map(p => `<span class="tabla__eco" style="--n:${Math.max(5, (p.eco || '').length)}">${esc(p.eco || '')}</span>`).join('')}</div>
    <div class="tabla__camara"><div class="tabla__sombra"></div><div class="tabla__plato"></div>${P.map(() => '<i class="tabla__contacto"></i>').join('')}${P.map(comidaHtml).join('')}</div>
    <div class="tabla__rotulos" aria-hidden="true">${P.map((p, i) => (p.capas ? capasDe(p).map((c, k) => (c.nombre ? `<span class="rotulo-capa" data-c="${i}" data-n="${k}">${esc(c.nombre)}</span>` : '')).join('') : '')).join('')}</div>
    ${portadaHtml(true)}</div>`;
  const d = E.dentro = tabla.firstElementChild;
  Object.assign(E, { camara: $('.tabla__camara', d), plato: $('.tabla__plato', d), sombra: $('.tabla__sombra', d), portada: $('.portada-web', d), ecos: $$('.tabla__eco', d), contactos: $$('.tabla__contacto', d), seccion: tabla.closest('.escena') });
  E.comidas = P.map((p, i) => {
    const el = $(`.comida[data-c="${i}"]`, d), c = { el, dentro: el.firstElementChild };
    if (p.capas) {
      const datos = capasDe(p), n = datos.length; let orden = 0;
      c.capas = $$('.capa', el).map((e, k) => ({ el: e, sombra: $('.capa__sombra', e), dato: datos[k], lado: k % 2 ? 1 : -1, rotulo: $(`.rotulo-capa[data-c="${i}"][data-n="${k}"]`, d), ini: 0.16 + Math.max(0, k - 1) * (0.52 / Math.max(1, n - 2)), dur: 0.15, puesta: false, orden: datos[k].nombre ? orden++ : -1 }));
      c.armado = $('.comida__armado', el);
    }
    if (p.corte?.abierta) { c.entera = $('.comida__entera', el); c.plano = $('.comida__plano', el); c.t3 = $('.comida__3d', el); c.s3 = $('.comida__sombra3d', el); }
    else if (p.corte) { c.trozo = $('.comida__trozo', el); c.trozoSombra = $('.comida__trozo-sombra', el); }
    return c;
  });
  const fotos = $$('img', d); let faltan = fotos.length; const lista = () => { if (--faltan > 0) return; E.intro0 = performance.now(); d.classList.add('es-lista'); pedir(); };
  for (const f of fotos) { if (f.complete) lista(); else { f.addEventListener('load', lista, { once: true }); f.addEventListener('error', lista, { once: true }); } }
  new ResizeObserver(() => { medir(); pedir(); }).observe(d);
  medir(); pedir();
}

// Tamaños y posiciones fijas: se calculan al montar y al cambiar el tamaño de la ventana, nunca por cuadro.
function medir() {
  const d = E.dentro; if (!d) return; const Wd = d.clientWidth, Hh = d.clientHeight; if (!Wd || !Hh) return;
  const movil = Wd < 860, fw = movil ? Math.min(Wd * 0.8, Hh * 0.37, 400) : Math.min(Wd * 0.4, Hh * 0.6, 640);
  const cx = movil ? Wd / 2 : Wd / 2 + Math.min(Wd, 1280) * 0.115, by = movil ? Hh * 0.565 : Hh * 0.69;
  Object.assign(E, { Wd, Hh, movil, fw, cx, by, s: -9, fino: matchMedia('(hover: hover) and (pointer: fine)').matches });
  d.style.setProperty('--by', by + 'px'); d.style.setProperty('--cx', cx + 'px'); d.style.setProperty('--fw', fw + 'px');
  const caja = (e, w, h, x, y) => { e.style.width = r2(w) + 'px'; e.style.height = r2(h) + 'px'; e.style.left = r2(x) + 'px'; e.style.top = r2(y) + 'px'; };
  P.forEach((p, i) => {
    const c = E.comidas[i], w = fw * (p.ancho || 1), corr = (p.x || 0) * w, alza = (p.alza || 0) * fw;
    if (p.capas) {
      const A = p.armado, k = w / A.w, alto = A.h * k, arriba = -alto + (p.base || 0) * alto - alza;
      c.capas.forEach(l => { const q = l.dato; caja(l.el, q.w * k, q.h * k, -q.w * k / 2 + (q.x || 0) * k + corr, arriba + q.y * k); l.cy = arriba + q.y * k + q.h * k / 2; });
      caja(c.armado, w, alto, -w / 2 + corr, arriba); c.alto = alto; c.w = w;
      // Mientras flotan van todas al centro y a la misma distancia; el calce fino de cada capa aparece recién al caer.
      const pasos = c.capas.map((l, n) => (n ? c.capas[n - 1].cy - l.cy : 0)), medio = pasos.reduce((x, y) => x + y, 0) / Math.max(1, pasos.length - 1);
      c.capas.forEach((l, n) => { l.centro = -(l.dato.x || 0) * k; l.extra = n ? medio - pasos[n] : 0; });
      // Separación entre capas mientras flotan, en unidades de la cámara: lo que cabe sobre el plato.
      E.z0 = movil ? 0.78 : 0.74;
      E.G = clamp(((by - (movil ? 72 : 84)) / E.z0 - alto) / Math.max(1, c.capas.length - 1), 10, fw * 0.17);
      E.Gh = E.G * (movil ? 1.45 : 1.1);
      E.corre = movil ? Hh * 0.47 - (by - E.z0 * (alto + (c.capas.length - 1) * E.Gh)) : 0;
    } else {
      const alto = w * p.h / p.w; caja(c.el, w, alto, -w / 2 + corr, -alto + (p.base || 0) * alto - alza); c.alto = alto; c.w = w;
      if (c.t3) { const q = p.corte, tw = q.tw * w, th = tw * q.th; for (const e of [c.t3, c.s3]) caja(e, tw, th, q.tx * w - tw / 2, q.ty * alto - th); }
    }
    caja(E.contactos[i], w * 0.9, w * 0.22, -w * 0.45 + corr, (p.base || 0) * c.alto - w * 0.15 - alza);
  });
}

function cuadro(ahora) {
  E.cuadro = 0; const sec = E.seccion; if (!sec?.isConnected || !E.Hh || !E.comidas) return;
  const caja = sec.getBoundingClientRect(), dentro = caja.top < E.Hh * 0.4 && caja.bottom > E.Hh * 0.8;
  if (dentro !== ui.enEscena) { ui.enEscena = dentro; $('.web')?.classList.toggle('en-escena', dentro); }
  if (caja.bottom < -80 || caja.top > innerHeight + 80) return;
  const meta = clamp(-caja.top / E.Hh, -0.3, S + 1.1);
  E.s = E.s < -8 || !E.fino || Math.abs(meta - E.s) < 0.0008 ? meta : E.s + (meta - E.s) * 0.2;
  const s = E.s, { Hh, Wd, fw, cx, by, movil } = E, intro = E.intro0 ? clamp((ahora - E.intro0) / 1300) : 0;
  let sigue = E.s !== meta || (E.intro0 && intro < 1), u = 1, z = 1;
  const n = P.length, fin = i => E.a[i] + (P[i].largo || 1);

  // Platos: cada uno entra, se muestra y sale.
  for (let i = 0; i < n; i++) {
    const p = P[i], c = E.comidas[i];
    const en = i ? clamp((s - (E.a[i] - D * 0.72)) / (D * 1.0)) : 1, x = i < n - 1 ? clamp((s - (fin(i) - D)) / (D * 0.62)) : 0;
    const e = sale(en), ex = x * x; let op = clamp(en * 2.6) * (1 - clamp((x - 0.15) / 0.6)), ty = 0, rot = 0, esc_ = 1;
    if (p.entra === 'funde') { esc_ = (0.9 + 0.1 * e) * (1 - 0.05 * ex); op = e * (1 - clamp(x / 0.8)); }
    else { ty = -(1 - e) * Hh * 0.36 - ex * Hh * 0.13; rot = (1 - e) * (p.giro ?? -7) + ex * 4; esc_ = (1 + (1 - e) * 0.12) * (1 - ex * 0.1); }
    const f = clamp((s - E.a[i] - 0.22) / Math.max(0.1, (p.largo || 1) - 0.22 - D - 0.08));
    if (!p.capas && !p.corte) rot += (f - 0.5) * (p.mece ?? 2.4);
    pon(c.el, 'visibility', op > 0.002 ? 'visible' : 'hidden');
    if (p.capas && op <= 0.002) for (const l of c.capas) if (l.rotulo) pon(l.rotulo, 'visibility', 'hidden');
    if (op > 0.002) {
      pon(c.el, 'opacity', r2(op)); pon(c.el, 'transform', `translate3d(0,${r2(ty)}px,0) rotate(${r2(rot)}deg) scale(${r2(esc_ * 1000) / 1000})`);
      if (p.capas) { const t = clamp((s - E.a[i]) / Math.max(0.2, (p.largo || 1) - D)), v = capasCuadro(c, p, i, t, ahora, intro); u = v.u; z = v.z; sigue ||= v.flota && !quieto.matches && s < fin(i); }
      if (c.t3) {
        const g = suave(clamp(f / 0.92)), w = c.w, x3 = r2(w * 0.1 * g), y3 = r2(w * (0.27 * g - 0.07 * Math.sin(Math.PI * g))), k = 1 + 0.2 * g, giro = -8 + 14 * g, alto = 0.76 + 0.24 * clamp(g / 0.7);
        pon(c.entera, 'opacity', r2(1 - clamp(f / 0.07))); pon(c.plano, 'opacity', r2(1 - clamp((f - 0.06) / 0.1))); pon(c.plano, 'transform', `translate3d(0,${r2(w * 0.05 * g)}px,0) scale(${r2(k * 100) / 100})`);
        pon(c.t3, 'opacity', r2(clamp((f - 0.04) / 0.08))); pon(c.t3, 'transform', `translate3d(${x3}px,${y3}px,0) rotate(${r2(giro)}deg) scale(${r2(k * 1000) / 1000},${r2(k * alto * 1000) / 1000})`);
        pon(c.s3, 'opacity', r2(0.42 * g)); pon(c.s3, 'transform', `translate3d(${r2(x3 + w * 0.02)}px,${r2(y3 + w * 0.06 * g)}px,0) rotate(${r2(giro)}deg) scale(${r2(k * 0.98 * 1000) / 1000},${r2(k * alto * 0.94 * 1000) / 1000})`);
      }
      else if (p.corte) { const q = suave(f), a = (p.corte.desde + p.corte.hasta) / 2 * RAD, lejos = (p.corte.lejos ?? 0.16) * c.w * q, mov = `translate3d(${r2(Math.cos(a) * lejos)}px,${r2(Math.sin(a) * lejos)}px,0) rotate(${r2(q * 3)}deg) scale(${r2(1000 + q * 40) / 1000})`; pon(c.trozo, 'transform', mov); pon(c.trozoSombra, 'transform', `translate3d(${r2(Math.cos(a) * lejos)}px,${r2(Math.sin(a) * lejos + q * c.w * 0.035)}px,0) rotate(${r2(q * 3)}deg)`); pon(c.trozoSombra, 'opacity', r2(q * 0.5)); }
    }
    const som = E.contactos[i], os = p.sombra === false ? 0 : e * e * (1 - clamp(x * 1.4)) * (p.capas ? clamp(intro * 2) : 1);
    pon(som, 'visibility', os > 0.002 ? 'visible' : 'hidden'); if (os > 0.002) { pon(som, 'opacity', r2(os)); pon(som, 'transform', `scale(${r2(0.55 + 0.45 * e)})`); }
    const eco = E.ecos[i], oe = clamp(en * 2 - 0.8) * (1 - clamp(x * 2)) * (p.capas ? E.ecoCapas ?? 0 : 1);
    pon(eco, 'visibility', oe > 0.002 ? 'visible' : 'hidden'); if (oe > 0.002) { pon(eco, 'opacity', r2(oe)); pon(eco, 'transform', `translate3d(-50%,${r2((E.a[i] + (p.largo || 1) / 2 - s) * Hh * 0.06)}px,0)`); }
  }
  if (!P[0].capas) { u = suave(clamp(s / 0.3)); }

  // El plato cambia de forma entre una parada y la siguiente; la cámara se acerca mientras se arma.
  let j = 0; while (j < n - 1 && s >= fin(j) + D * 0.15) j++;
  const A = platoDe(P[j]), Z = platoDe(P[Math.min(n - 1, j + 1)]), m = j < n - 1 ? suave(clamp((s - (fin(j) - D * 0.9)) / (D * 1.05))) : 0;
  const pw = Math.min(mezcla(A.w, Z.w, m) * fw, Wd * 0.95), ph = pw * mezcla(A.h, Z.h, m), px = mezcla(A.x, Z.x, m) * fw, py = mezcla(A.y, Z.y, m) * fw;
  pon(E.plato, 'transform', `translate3d(${r2(px)}px,${r2(py)}px,0) scale(${r2(pw) / 1000},${r2(ph) / 1000})`);
  pon(E.sombra, 'transform', `translate3d(${r2(px)}px,${r2(py + ph * 0.09 + fw * 0.02)}px,0) scale(${r2(pw * 1.08) / 1000},${r2(ph * 1.14) / 1000})`);
  const corre = (E.corre || 0) * (1 - u);
  pon(E.camara, 'transform', `translate3d(${r2(cx)}px,${r2(by + corre)}px,0) scale(${r2(z * 1000) / 1000})`);
  pon(E.plato, 'opacity', r2(clamp(intro * 2.5))); pon(E.sombra, 'opacity', r2(clamp(intro * 2.5)));

  // La portada se va con el primer tramo.
  const op = 1 - clamp(s / 0.16);
  pon(E.portada, 'visibility', op > 0.01 ? 'visible' : 'hidden'); if (op > 0.01) { pon(E.portada, 'opacity', r2(op)); pon(E.portada, 'transform', `translate3d(0,${r2(-Math.max(0, s) * Hh * 0.35)}px,0)`); }

  // La ficha y el índice cambian de una vez (transición por tiempo), sin repintar toda la página.
  let par = s > 0.14 ? 0 : -1; for (let i = 1; i < n; i++) if (s >= E.a[i] - D * 0.55) par = i;
  if (par !== ui.parada) {
    ui.parada = par;
    $$('.fichas > .ficha').forEach((f, i) => { f.classList.toggle('es-activa', i === par); f.toggleAttribute('inert', i !== par); });
    $$('.indice > button').forEach((x, i) => { x.classList.toggle('es-visto', i < par); i === par ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); });
    $('.indice')?.classList.toggle('es-oculto', par < 0);
  }
  if (sigue) pedir();
}

// El sándwich en capas: flotan separadas, caen una a una de abajo hacia arriba y al final se funden con la foto armada.
function capasCuadro(c, p, i, t, ahora, intro) {
  const { fw, by, cx, Wd, movil } = E, N = c.capas.length, u = suave(clamp(t / 0.14)), G = mezcla(E.Gh, E.G, u);
  const z = mezcla(E.z0, 1, suave(clamp((t - 0.16) / 0.66))), m = clamp((t - 0.86) / 0.07), corre = (E.corre || 0) * (1 - u);
  let alza = 0, flota = false, puestas = 0;
  for (let k = 0; k < N; k++) {
    const l = c.capas[k], cae = k ? suave(clamp((t - l.ini) / l.dur)) : 1, g = G * (1 - cae), rel = Math.min(1.5, g / E.G); alza += g + (k ? l.extra * Math.min(1, rel) : 0);
    if (rel > 0.01) flota = true;
    const di = clamp(intro * 1.8 - (N - 1 - k) * 0.11), vaiven = quieto.matches || !k ? 0 : Math.sin(ahora / 1150 + k * 1.7) * 3.5 * Math.min(1, rel);
    const y = -alza + vaiven + (1 - sale(di)) * 90;
    pon(l.el, 'transform', `translate3d(${r2((l.centro || 0) * Math.min(1, rel))}px,${r2(y)}px,0)`);
    pon(l.el, 'opacity', r2(clamp(di * 2.2) * (1 - clamp((m - 0.5) / 0.5))));
    if (l.sombra) { const r = Math.min(1, rel); pon(l.sombra, 'transform', `translate3d(0,${r2(g * 0.9)}px,0) scale(${r2(1 - 0.14 * r)})`); pon(l.sombra, 'opacity', r2(0.62 - 0.4 * r)); }
    const puesta = cae > 0.9; if (puesta && !l.puesta && k && E.s > E.sAntes && intro >= 1) sonar.tic(); l.puesta = puesta;
    if (l.orden >= 0 && cae > 0.55) puestas++;
    if (l.rotulo) {
      const a = clamp((t - l.ini + 0.02) / (l.dur * 0.6)) * (1 - clamp((t - 0.84) / 0.035)) * clamp(intro * 3 - 2), der = movil ? l.lado > 0 : true;
      pon(l.rotulo, 'visibility', a > 0.01 ? 'visible' : 'hidden');
      if (a > 0.01) {
        l.ry = by + corre + z * (l.cy + y); l.rx = (movil ? (der ? Wd - 12 : 12) : cx + z * c.w * 0.5 + 44) + (1 - sale(a)) * 14 * (der ? 1 : -1); l.rder = der;
        pon(l.rotulo, 'opacity', r2(a));
        if (l.rotulo._lado !== der) { l.rotulo._lado = der; l.rotulo.classList.toggle('rotulo-capa--der', der); }
      } else l.ry = null;
    }
  }
  E.sAntes = E.s; E.ecoCapas = clamp((t - 0.6) / 0.2);
  separar(c.capas, movil ? 34 : 30);
  pon(c.armado, 'opacity', r2(clamp(m / 0.55)));
  pon(c.dentro, 'transform', `scale(1,${r2(1000 - 22 * Math.sin(Math.PI * m)) / 1000})`);
  if (puestas !== ui.puestas) { ui.puestas = puestas; $$(`.ficha[data-k="f${i}"] .ficha__ing`).forEach((e, j) => e.classList.toggle('es-puesto', j < puestas)); }
  return { u, z, flota };
}

// Los nombres no se montan: de arriba hacia abajo, cada uno guarda distancia con el anterior de su mismo lado.
function separar(capas, min) {
  const ultimo = {};
  for (let k = capas.length - 1; k >= 0; k--) { const l = capas[k]; if (!l.rotulo || l.ry == null) continue; const lado = l.rder ? 'd' : 'i'; if (ultimo[lado] != null) l.ry = Math.max(l.ry, ultimo[lado] + min); ultimo[lado] = l.ry;
    pon(l.rotulo, 'transform', `translate3d(${r2(l.rx)}px,${r2(l.ry)}px,0) translate(${E.movil && l.rder ? '-100%' : '0'},-50%)`); }
}
function pedir() { if (!E.cuadro && E.tabla) E.cuadro = requestAnimationFrame(cuadro); }
// Después de cada pintado: si la escena es nueva, se monta; si ya estaba, sigue como iba.
function tras() { const t = $('.tabla'); if (t && (t !== E.tabla || !t.firstChild)) montar(t); else if (!t) E.tabla = null; }
addEventListener('scroll', pedir, { passive: true });
tras();

// Barra oscura mientras está sobre la franja negra.
let mirandoBarra = 0; const verBarra = () => { mirandoBarra = 0; const r = document.querySelector('#historia')?.getBoundingClientRect(); document.documentElement.toggleAttribute('data-sobre-negro', !!r && r.top < 36 && r.bottom > 36); };
addEventListener('scroll', () => { mirandoBarra ||= requestAnimationFrame(verBarra); }, { passive: true });
