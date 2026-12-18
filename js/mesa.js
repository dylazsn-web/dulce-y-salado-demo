import { L, T, esc, clp, ico, H, hoja, hojaProducto, listaPedido, opcionesDe, abrirHoja, cerrarHoja, arrancar, repintar, barra, barraMarca, portada, foto, fotoPlato, referencial, rotulo, precio, precioDeHoy, cantidad, borrador, accionesPedido, segmento, opcionesMedio, producto, sello, img, conVar, plural, nombreCompleto } from './piezas.js';
import { itemsDe, totales, textoAviso, precioDe, promoVigente } from './nucleo.js';
import { $, $$, sonar, vibrar, destello, hora } from './base.js';

const pedida = +new URLSearchParams(location.search).get('mesa'), N = pedida >= 1 && pedida <= L.mesas ? pedida : 6;
let b; const B = () => (b ||= borrador('demo:cliente:' + N));
const ui = { activa: L.carta[0].id, medio: 'tarjeta', partes: 1, cosas: [], otra: '', anunciado: '' };
const mios = () => Object.values(T.s.pedidos).filter(p => p.mesa === N && p.canal === 'qr' && (p.estado === 'por-aprobar' || p.estado === 'rechazado' ? Date.now() - p.ms < 36e5 && (p.estado !== 'rechazado' || !Object.values(T.s.pedidos).some(x => x.mesa === N && x.canal === 'qr' && x.ms > p.ms)) : p.cuenta === T.s.mesas[N].cuenta));
const aviso = () => Object.values(T.s.avisos).filter(a => a.mesa === N && !a.fin).sort((x, y) => y.ms - x.ms)[0];
const ver = () => location.hash === '#pedido';

function plato(p) {
  const ag = T.s.agotados[p.id], vs = Object.keys(p.precios), n = B().cuantos(i => i.pid === p.id);
  return `<li class="plato ${n ? 'es-elegido' : ''} ${ag ? 'es-agotado' : ''}" data-k="${p.id}">${ag ? '' : `<button class="plato__toque" type="button" data-a="ver" data-p="${p.id}" aria-label="Personalizar ${esc(p.nombre)}"></button>`}<h3 class="plato__nombre">${esc(p.nombre)}</h3>${p.desc && !ag ? `<p class="plato__desc">${esc(p.desc)}</p>` : ''}<p class="plato__precio">${ag ? 'Agotado por hoy' : vs.map(v => `${v ? `<span class="plato__talla">${esc(v)} </span>` : ''}${precio(p.id, v, 'precio--antes-al-lado')}`).join('<br>')}</p>${!ag && p.desc && opcionesDe(p).quitar.length ? `<p class="plato__cambia" aria-hidden="true">${ico('lapiz', 'ico--s')}Personalizar</p>` : ''}${ag ? '' : `<div class="plato__lado"><button class="plato__mas num" type="button" data-a="agregar" data-p="${p.id}" aria-label="${n ? n + ' en su pedido. ' : ''}Agregar ${esc(p.nombre)}">${n || ico('mas')}</button></div>`}</li>`;
}
function vCarta() {
  const s = T.s, p = s.promo, n = B().cuantos(), m = mios(), a = aviso();
  const promo = promoVigente(s, L, p), sem = s.promoSemana, semana = promoVigente(s, L, sem) && !(sem.pid === p.pid && sem.var === p.var && promo);
  return `<div class="pantalla" data-k="carta">${barraMarca('Mesa ' + N, `${esc(L.nombre)} · ${esc(L.ciudad)}`)}<p class="titular__lema">${s.qrDirecto ? 'Pida desde aquí, directo a la cocina.' : 'Pida desde aquí. Su garzón lo confirma.'}</p>
  <nav class="carta-indice" aria-label="Categorías de la carta">${L.carta.map(c => `<a href="#" data-a="irCat" data-c="${c.id}" ${ui.activa === c.id ? 'aria-current="true"' : ''}>${foto(c, 'carta-indice__foto')}${esc(c.corto)}</a>`).join('')}</nav>
  <main class="pantalla__cuerpo pantalla__cuerpo--con-pie">${promo ? `<button class="portada" type="button" data-k="promo" data-a="agregarPromo" data-c="dia" aria-label="Agregar la promo de hoy">${portada(p, s, `Promo de hoy${p.ejemplo ? ' (ejemplo)' : ''}`, `<span class="portada__mas">${ico('mas', 'ico--s')}Agregar</span>`)}</button>` : ''}${semana ? `<button class="promo-sem" type="button" data-k="promo-sem" data-a="agregarPromo" data-c="semana" aria-label="Agregar la promo de la semana">${fotoPlato(producto(sem.pid), 'promo-sem__foto')}<span class="promo-sem__textos"><small>Promo de la semana${sem.ejemplo ? ' (ejemplo)' : ''}</small><b>${esc(sem.titulo || nombreCompleto(producto(sem.pid)))}</b><span class="num"><b>${clp(sem.precio)}</b> <s>${clp(precioDe(s, L, sem.pid, sem.var))}</s></span></span><span class="promo-sem__mas">${ico('mas')}</span></button>` : ''}
  ${L.carta.map(c => `<section class="carta-seccion" id="c-${c.id}" data-k="${c.id}" data-cat="${c.id}" aria-label="${esc(c.nombre)}"><header class="carta-seccion__cab">${rotulo(c, '')}</header><div class="grupo"><figure class="carta-seccion__foto">${foto(c)}${referencial}</figure><ul>${c.productos.map(plato).join('')}</ul></div></section>`).join('')}</main>
  <nav class="muelle" aria-label="Acciones">${a?.tomado ? `<button class="muelle__llamar es-en-camino" type="button" data-k="cam" data-a="llamar">${ico('check')}<span>Su garzón<br>va en camino</span></button>` : `<button class="muelle__llamar" type="button" data-k="lla" data-a="llamar">${ico('campana')}<span>${a ? 'Garzón<br>avisado' : 'Llamar<br>al garzón'}</span></button>`}
  ${n ? `<button class="muelle__pedido" type="button" data-k="ped" data-a="verPedido"><span>Ver mi pedido<small class="num">${plural(n, 'producto', 'productos')}</small></span><span class="num" data-k="t${B().total()}">${clp(B().total())}</span></button>` : m.length ? `<a class="muelle__pedido" data-k="seg" href="#pedido"><span>Ver cómo va<small>${esc(paso(m.at(-1))[1])}</small></span>${ico('chev-der')}</a>` : `<button class="muelle__pedido" type="button" data-k="vac" disabled><span>Su pedido<small>Toque + para agregar</small></span></button>`}</nav></div>`;
}
// 0 rechazado · 1 esperando · 2 en preparación · 3 listo · 4 entregado
function paso(p) {
  if (p.estado === 'rechazado') return [0, 'No se pudo tomar']; if (p.estado === 'por-aprobar') return [1, 'Esperando a su garzón'];
  const e = Object.values(p.est).map(x => x.a); if (p.directo && e.every(x => x === 'nueva')) return [1, 'Recibido en cocina']; return e.every(x => x === 'entregada') ? [4, 'En su mesa'] : e.every(x => x === 'lista' || x === 'entregada') ? [3, 'Listo'] : [2, 'En preparación'];
}
function vSeguir() {
  const s = T.s, m = mios(), p = m.at(-1); if (!p) return vCarta(); const [n] = paso(p), c = s.cuentas[s.mesas[N].cuenta], t = c ? totales(s, c) : null;
  const fila = (i, ic, ti, tx) => `<li class="paso ${n > i || n === 4 ? 'es-hecho' : n === i ? 'es-actual' : ''}"><span class="paso__marca">${ico(n > i || n === 4 ? 'check' : ic, 'ico--s')}</span><div><h3 class="paso__titulo">${ti}</h3>${tx ? `<p class="paso__texto">${tx}</p>` : ''}</div></li>`;
  return `<div class="pantalla" data-k="seguir">${barra('#', 'Mi pedido', `Mesa ${N} · enviado a las ${hora(p.ms)}`)}<main class="pantalla__cuerpo pantalla__cuerpo--con-pie">
  ${n === 0 ? `<div class="hecho" role="status"><h2 class="hecho__titulo">Su garzón no pudo<br>tomar este pedido</h2><p class="hecho__sub">Llámelo y lo ven juntos.</p></div>` : `<ol class="pasos grupo" aria-label="Estado del pedido">${fila(0, 'check', p.directo ? 'Pedido recibido en cocina' : 'Pedido enviado', '')}${p.directo ? '' : fila(1, 'persona', n > 1 ? 'Confirmado por su garzón' : 'Esperando a su garzón', n === 1 ? 'Su garzón lo confirma antes de pasarlo a cocina.' : '')}${fila(2, 'fuego', 'En preparación', '')}${fila(3, 'plato', n === 4 ? 'En su mesa' : 'Listo', n === 3 ? 'Se lo llevan a la mesa.' : '')}</ol>`}
  <div class="seccion-cab"><h2 class="seccion-cab__titulo">${t ? 'Su cuenta hasta ahora' : 'Lo que pidió'}</h2></div><ul class="lista grupo">${(c ? itemsDe(s, c).filter(i => !i.quitado) : []).concat(m.filter(x => x.estado === 'por-aprobar').flatMap(x => x.items.map(i => ({ ...i, falta: 1 })))).map(i => `<li class="fila fila--compacta"><span class="fila__cant num">${i.cant}</span><p class="fila__nombre">${conVar(i)} ${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : ''}${i.falta && c ? '<small class="fila__detalle"> por confirmar</small>' : ''}</p><span class="fila__precio num">${clp(i.cant * i.precio)}</span></li>`).join('')}</ul>
  <div class="suma grupo"><p class="suma__fila suma__fila--total"><span>Total</span><span class="num">${clp((t?.consumo || 0) + m.filter(x => x.estado === 'por-aprobar').flatMap(x => x.items).reduce((a, i) => a + i.cant * i.precio, 0))}</span></p></div></main>
  <nav class="muelle muelle--solo" aria-label="Acciones"><button class="muelle__llamar" type="button" data-a="llamar">${ico('campana')}<span>${aviso() ? (aviso().tomado ? 'Su garzón va en camino' : 'Garzón avisado') : 'Llamar al garzón'}</span></button></nav></div>`;
}
const atras = `<button class="glifo glifo--suave" type="button" data-a="llamar" aria-label="Volver">${ico('chev-izq')}</button>`;
function hojas() {
  const s = T.s, c = s.cuentas[s.mesas[N].cuenta], a = aviso(), activo = t => s.avisos[N + '|' + t] && !s.avisos[N + '|' + t].fin;
  const fila = (id, ac, i, t, d) => activo(id) ? `<button class="accion-fila" type="button" disabled>${ico('check')}<span><b>${t}</b><small>${s.avisos[N + '|' + id].tomado ? 'Su garzón va en camino' : 'Ya le avisamos a su garzón'}</small></span></button>` : `<button class="accion-fila" type="button" data-a="${ac}">${ico(i)}<span><b>${t}</b><small>${d}</small></span>${ico('chev-der')}</button>`;
  switch (H.id) {
    case 'producto': return hojaProducto(H.d);
    case 'pedido': return hoja('Mi pedido', s.qrDirecto ? `Mesa ${N}. Al enviarlo, llega directo a la cocina.` : `Mesa ${N}. Su garzón lo confirma antes de pasarlo a cocina.`, `${listaPedido(B().items)}<footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="enviar" ${B().cuantos() ? '' : 'disabled'}>Enviar pedido <span class="num">${clp(B().total())}</span></button></footer>`);
    case 'llamar': return hoja('¿Qué necesita?', `Mesa ${N}. Le avisamos a su garzón de inmediato.`, `<div class="grupo grupo--hundido">${c ? fila('cuenta', 'aCuenta', 'recibo', 'Pedir la cuenta', 'Elija cómo paga y si la dividen') : ''}${fila('algo', 'aAlgo', 'mas', 'Necesito algo', esc(L.pideCosas.join(', ')))}${fila('garzon', 'aGarzon', 'persona', 'Que venga el garzón', 'Sin decir para qué')}</div>`);
    case 'cuenta': return hoja('Pedir la cuenta', `Su consumo hasta ahora: <b class="num">${clp(c ? totales(s, c).consumo : 0)}</b>`, `<div class="hoja__grupo"><h3>¿Cómo va a pagar?</h3>${segmento(opcionesMedio(), ui.medio, 'medioC', 'Medio de pago', 'segmento--fila')}</div><div class="hoja__grupo"><h3>¿La dividen?</h3>${segmento([1, 2, 3, 4].map(v => ({ v, html: v === 1 ? 'No' : 'En ' + v })), ui.partes, 'partesC', 'Dividir la cuenta')}</div><footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="pedirCuenta">Pedir la cuenta</button></footer>`, atras);
    case 'algo': return hoja('Necesito algo', 'Marque lo que le falta.', `<div class="opciones">${L.pideCosas.map(x => `<button class="opcion" type="button" data-a="cosa" data-v="${esc(x)}" aria-pressed="${ui.cosas.includes(x)}">${esc(x)}${ico('check')}</button>`).join('')}</div><label class="campo hoja__grupo"><span>Otra cosa</span><input type="text" maxlength="50" placeholder="Escríbala aquí" autocomplete="off" data-i="otraCosa" value="${esc(ui.otra)}"></label><footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="pedirAlgo" ${ui.cosas.length || ui.otra.trim() ? '' : 'disabled'}>Avisar al garzón</button></footer>`, atras);
    case 'avisado': return hoja('', '', `<div class="en-camino" role="status"><span class="en-camino__marca ${a?.tomado ? 'es-en-camino' : ''}">${ico(a?.tomado ? 'check' : 'campana')}</span><h2 class="en-camino__titulo">${a?.tomado ? 'Su garzón<br>va en camino' : 'Avisamos<br>a su garzón'}</h2><p>${a ? (a.tomado ? 'Vio su aviso: ' : 'Su aviso: ') + esc(textoAviso(L, a)) + '.' : ''}</p></div><footer class="hoja__pie"><button class="btn btn--suave btn--grande" type="button" data-a="cerrarHoja">Seguir viendo la carta</button></footer>`);
  } return '';
}
const vista = () => `${ver() ? vSeguir() : vCarta()}<div class="velo ${H.abierta ? 'es-abierta' : ''}" data-k="velo" data-a="cerrarHoja"></div>${hojas()}`;
const avisar = d => { T.emitir('aviso', { mesa: N, ...d }); sonar.enviar(); abrirHoja('avisado'); };

document.body.className = 'esquema-oscuro';
arrancar('mesa', {
  vista,
  hechos: {
    ...accionesPedido(B),
    agregarPromo({ c }) { const p = c === 'semana' ? T.s.promoSemana : T.s.promo; B().agregar({ pid: p.pid, var: p.var }); sonar.agregar(); repintar(); },
    irCat({ c }, _, e) { e.preventDefault(); $('#c-' + c).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
    verPedido() { abrirHoja('pedido'); },
    enviar() { if (B().sinAgotados().length || !B().items.length) return repintar(); T.emitir('pedido', { canal: 'qr', mesa: N, items: B().paraEnviar() }); B().vaciar(); sonar.enviar(); location.hash = 'pedido'; },
    llamar() { abrirHoja('llamar'); }, aCuenta() { abrirHoja('cuenta'); }, aAlgo() { ui.cosas = []; ui.otra = ''; abrirHoja('algo'); }, aGarzon() { avisar({ tipo: 'garzon' }); },
    medioC({ v }) { ui.medio = v; repintar(); }, partesC({ v }) { ui.partes = +v; repintar(); },
    pedirCuenta() { avisar({ tipo: 'cuenta', medio: ui.medio, partes: ui.partes }); },
    cosa({ v }) { ui.cosas.includes(v) ? ui.cosas.splice(ui.cosas.indexOf(v), 1) : ui.cosas.push(v); repintar(); }, otraCosa(v) { ui.otra = v; repintar(); },
    pedirAlgo() { avisar({ tipo: 'algo', detalle: [...ui.cosas, ui.otra.trim()].filter(Boolean).join(', ') }); },
  },
  alCambiar(s, q) {
    if (q.reinicio) { b = null; H.id = null; H.abierta = false; if (location.hash) location.hash = ''; }
    if (H.id === 'avisado' && H.abierta && !aviso()) cerrarHoja(false); // ya lo atendieron o la mesa pagó
    if (!q.remoto) return; const fresco = o => Date.now() - o.ms < 60000;
    for (const o of q.nuevos || []) {
      if (o.k === 'voy' && s.avisos[o.key]?.mesa === N && fresco(o)) { sonar.listo(); vibrar(200); destello(); abrirHoja('avisado'); }
      if (o.k === 'aprobar' && s.pedidos[o.pedido]?.mesa === N && fresco(o)) { sonar.listo(); vibrar(120); }
    }
  },
});
const ojo = new IntersectionObserver(es => { const v = es.filter(e => e.isIntersecting)[0]; if (v && ui.activa !== v.target.dataset.cat) { ui.activa = v.target.dataset.cat; repintar(); const a = $('.carta-indice [aria-current]'), n = a?.parentElement; n?.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' }); } }, { rootMargin: '-25% 0px -70% 0px' });
const mirar = () => $$('[data-cat]').forEach(x => ojo.observe(x)); mirar(); addEventListener('hashchange', () => setTimeout(mirar, 50));
