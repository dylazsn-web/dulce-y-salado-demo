import { L, T, esc, clp, ico, H, hoja, hojaProducto, listaPedido, textoNota, abrirProducto, ofrecerDeshacer, abrirHoja, cerrarHoja, arrancar, repintar, celebrar, precuenta, imprimirPapel, barra, barraMarca, rotulo, precio, precioDeHoy, categorias, buscador, cantidad, borrador, accionesPedido, accionesCobro, cobro, calcularCobro, htmlPartes, segmento, producto, conVar, plural, mmss, nombreEstacion, iconoEstacion, iconoMedio } from './piezas.js';
import { vistaMesa, avisosActivos, avisoAtrasado, textoAviso, porAprobar, itemsDe, totales } from './nucleo.js';
import { $, sonar, vibrar, destello, hora, sinTildes } from './base.js';

const YO = L.garzones[(+new URLSearchParams(location.search).get('g') || 1) - 1] || L.garzones[0];
const ui = { cat: L.carta[0].id, busca: '', quitar: null, cobro: null, vistos: new Set() }, borradores = {};
const B = () => (borradores[mesa()] ||= borrador('demo:garzon:' + mesa()));
const ruta = () => location.hash.slice(1).split('/'), mesa = () => +ruta()[1], ir = r => { location.hash = r; };
const pide = i => { const a = T.s.anular?.[i.pedido + '|' + i.lid]; return a && !a.fin; };
// El garzón de una mesa es quien tomó su primer pedido. Si la mesa pidió por QR sin garzón, el aviso es para todos.
const garzonDe = (s, n) => { const c = s.cuentas[s.mesas[n]?.cuenta]; return c ? s.pedidos[c.pedidos[0]]?.por || '' : ''; }, esMia = (s, n) => [YO, ''].includes(garzonDe(s, n)) || !L.garzones.includes(garzonDe(s, n));
const may = t => t[0].toUpperCase() + t.slice(1);
const pie = (html, clase = '') => `<footer class="pie-fijo ${clase}">${html}</footer>`;
const pantalla = (k, html) => `<div class="pantalla" data-k="${k}">${html}</div>`;

function avisos(s, ahora) {
  const as = avisosActivos(s).map(a => {
    const rojo = avisoAtrasado(a, ahora), i = rojo ? 'alerta' : a.tipo === 'cuenta' ? 'recibo' : a.tipo === 'algo' ? 'mas' : 'campana';
    const b = !a.tomado ? `<button class="btn btn--principal" type="button" data-a="voy" data-k="${a.key}" data-key="${a.key}">Voy</button>` : a.tipo === 'cuenta' && s.mesas[a.mesa].cuenta ? `<a class="btn btn--suave" data-k="c${a.key}" href="#m/${a.mesa}/cuenta">Cobrar</a>` : `<button class="btn btn--suave" type="button" data-k="l${a.key}" data-a="atendido" data-key="${a.key}">Listo</button>`;
    return `<article class="aviso ${rojo ? 'es-urgente' : ''} ${a.tomado ? 'es-tomado' : ''}" data-k="a${a.id}"><span class="aviso__ico">${ico(a.tomado ? 'check' : i)}</span><div><h2 class="aviso__mesa">Mesa ${a.mesa}<span class="aviso__hace num">${a.tomado ? esc(a.por) + ' va' : ahora - a.ms < 10000 ? 'recién' : 'hace ' + mmss(ahora - a.ms)}</span></h2><p class="aviso__motivo">${esc(may(textoAviso(L, a)))}</p></div>${b}</article>`;
  });
  // Pedidos del QR que ya entraron a cocina: el garzón se entera, pero nadie lo espera.
  as.push(...Object.values(s.pedidos).filter(p => p.directo && !ui.vistos.has(p.id) && ahora - p.ms < 6e5 && p.cuenta && !s.cuentas[p.cuenta].cerrada).map(p => `<article class="aviso es-tomado" data-k="q${p.id}"><span class="aviso__ico">${ico('qr')}</span><div><h2 class="aviso__mesa">Mesa ${p.mesa}<span class="aviso__hace">pidió por QR</span></h2><p class="aviso__motivo">Ya está en cocina</p></div><a class="btn btn--suave" href="#m/${p.mesa}" data-a="vistoQR" data-p="${p.id}">Ver</a></article>`));
  const listos = Object.keys(s.mesas).flatMap(n => vistaMesa(s, +n, ahora).listos.map(l => ({ ...l, n })));
  listos.sort((x, y) => esMia(s, y.n) - esMia(s, x.n));
  as.push(...listos.map(l => `<article class="aviso es-listo" data-k="l${l.pedido}${l.est}"><span class="aviso__ico">${ico('plato')}</span><div><h2 class="aviso__mesa">Mesa ${l.n}<span class="aviso__hace">${esc(nombreEstacion(l.est))}${esMia(s, l.n) ? '' : ' · mesa de ' + esc(garzonDe(s, l.n))}</span></h2><p class="aviso__motivo">Listo para llevar a la mesa</p></div><button class="btn btn--principal" type="button" data-a="entregar" data-p="${l.pedido}" data-e="${l.est}">Llevado</button></article>`));
  return as.length ? `<section class="avisos" data-k="avisos" aria-label="Avisos activos" aria-live="polite">${as.join('')}</section>` : '';
}

function vMesas() {
  const s = T.s, ahora = Date.now(), vs = Object.keys(s.mesas).map(n => vistaMesa(s, +n, ahora)), con = vs.filter(v => v.cuenta).length;
  const ic = { 'por-aprobar': ['qr', 'es-qr', 'Por aprobar'], llamando: ['campana', 'es-llamando', 'Llama'], cuenta: ['recibo', 'es-cuenta', 'Cuenta'], listo: ['plato', 'es-listo', 'Plato listo'], ocupada: ['', 'es-ocupada', 'Ocupada'], libre: ['', 'es-libre', 'Libre'] };
  return pantalla('mesas', `${barraMarca('Mesas', `${may(new Date().toLocaleDateString('es-CL', { weekday: 'long' }))} · ${esc(YO)}`)}
  ${avisos(s, ahora)}
  <main class="pantalla__cuerpo"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Salón</h2><p class="seccion-cab__lado">${con} con gente, ${vs.length - con} libres</p></div>
  <div class="mesas">${vs.map(v => {
    const [i, clase, txt] = ic[v.estado], rojo = v.avisos.some(a => avisoAtrasado(a, ahora)), b = (borradores[v.n] ||= borrador('demo:garzon:' + v.n));
    const a = v.estado === 'por-aprobar' ? 'aprobar' : v.cuenta ? '' : 'pedido';
    return `<a class="mesa ${clase} ${rojo ? 'es-urgente' : ''}" href="#m/${v.n}${a ? '/' + a : ''}" aria-label="Mesa ${v.n}, ${txt}${v.total ? ', ' + clp(v.total) : ''}"><span class="mesa__num num">${v.n}</span>${v.cuenta ? `<span class="mesa__min num">${v.min ? v.min + ' min' : 'recién'}</span>` : ''}<span class="mesa__pie"><span class="mesa__estado">${i ? ico(i, 'ico--s') : ''}${!v.cuenta && b.items.length && v.estado === 'libre' ? 'Sin enviar' : txt}</span>${v.total ? `<span class="mesa__total num">${clp(v.total)}</span>` : ''}</span></a>`;
  }).join('')}</div></main>`);
}

const ESTADO = { nueva: ['es-cocina', 'reloj', 'En cocina'], preparando: ['es-cocina', 'fuego', 'En preparación'], lista: ['es-listo', 'plato', 'Para llevar a la mesa'], entregada: ['es-entregado', 'check', 'Entregado'] };
function vMesa(n) {
  const s = T.s, v = vistaMesa(s, n); if (!v.cuenta) return vPedido(n);
  const its = itemsDe(s, v.cuenta).reverse(), orden = { lista: 0, nueva: 1, preparando: 1, entregada: 2 }; its.sort((a, b) => orden[a.estado] - orden[b.estado]);
  return pantalla('mesa' + n, `${barra('#', 'Mesa ' + n, `Abierta ${v.min ? `hace ${v.min} min` : 'recién'} · ${esc(s.pedidos[v.cuenta.pedidos[0]].por || YO)}`, `<p class="titular__dato">${plural(its.reduce((t, i) => t + (i.quitado ? 0 : i.cant), 0), 'producto', 'productos')}<strong class="num">${clp(v.total)}</strong></p>`)}
  ${v.qr.length ? `<section class="avisos"><article class="aviso"><span class="aviso__ico">${ico('qr')}</span><div><h2 class="aviso__mesa">Pedido por QR</h2><p class="aviso__motivo">Espera su aprobación</p></div><a class="btn btn--principal" href="#m/${n}/aprobar">Ver</a></article></section>` : ''}
  ${v.listos.length ? `<section class="avisos">${v.listos.map(l => `<article class="aviso es-listo" data-k="${l.pedido}${l.est}"><span class="aviso__ico">${ico('plato')}</span><div><h2 class="aviso__mesa">${esc(nombreEstacion(l.est))}</h2><p class="aviso__motivo">Listo para llevar a la mesa</p></div><button class="btn btn--principal" type="button" data-a="entregar" data-p="${l.pedido}" data-e="${l.est}">Llevado</button></article>`).join('')}</section>` : ''}
  <main class="pantalla__cuerpo pantalla__cuerpo--con-pie"><ul class="lista grupo">${its.map(i => {
    const k = i.pedido + i.lid, [c, ic, t] = ESTADO[i.estado], ped = s.pedidos[i.pedido], det = [i.var, i.cant > 1 ? clp(i.precio) + ' c/u' : '', ped.agregado ? 'agregado a las ' + hora(i.ms) : ''].filter(Boolean).join(' · ');
    return `<li class="fila ${i.quitado ? 'es-quitado' : ''}" data-k="${k}"><span class="fila__cant num">${i.cant}</span><div class="fila__cuerpo"><p class="fila__nombre">${esc(i.nombre)}</p>${det ? `<p class="fila__detalle">${esc(det)}</p>` : ''}<p class="fila__meta">${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : ''}${i.quitado ? '<span class="estado">Anulado</span>' : pide(i) ? `<span class="estado es-cocina">${ico('reloj', 'ico--s')}Anulación pedida al mostrador</span>` : `<span class="estado ${c}">${ico(ic, 'ico--s')}${t}</span>`}</p></div>
    <div class="fila__lado"><span class="fila__precio num">${clp(i.cant * i.precio)}</span>${!i.quitado && ['nueva', 'preparando'].includes(i.estado) ? `<button class="btn btn--ico btn--tenue" type="button" data-a="editarEnviado" data-p="${i.pedido}" data-l="${i.lid}" aria-label="Cambiar ${esc(i.nombre)}">${ico('lapiz')}</button>` : ''}${i.quitado || pide(i) ? '' : `<button class="btn btn--ico btn--tenue" type="button" data-a="pedirQuitar" data-q="${k}" aria-label="Pedir que anulen ${esc(i.nombre)}">${ico('basura')}</button>`}</div>
    ${ui.quitar === k ? `<div class="fila__confirmar" role="alertdialog" aria-label="Pedir anular ${esc(i.nombre)}"><p><strong>¿Pedir que anulen ${esc(i.nombre)}?</strong>Lo decide el mostrador y queda registrado.</p><button class="btn btn--suave" type="button" data-a="noQuitar">No</button><button class="btn btn--peligro" type="button" data-a="quitar" data-p="${i.pedido}" data-l="${i.lid}">Pedir</button></div>` : ''}</li>`;
  }).join('')}</ul><div class="suma grupo">${v.pagado ? `<p class="suma__fila"><span>Ya pagado</span><span class="num">${clp(v.pagado)}</span></p>` : ''}<p class="suma__fila suma__fila--total"><span>${v.pagado ? 'Falta' : 'Total'}</span><span class="num">${clp(v.falta)}</span></p></div></main>
  ${pie(`<a class="btn btn--suave btn--grande" href="#m/${n}/pedido">${ico('mas')}Agregar</a><a class="btn btn--principal btn--grande" href="#m/${n}/cuenta">${ico('recibo')}Cuenta</a>`)}`);
}

function filaProducto(p) {
  const s = T.s, vs = Object.keys(p.precios), ag = s.agotados[p.id], lin = B().items.filter(i => i.pid === p.id), n = lin.reduce((t, i) => t + i.cant, 0);
  return `<li class="producto ${lin.length ? 'es-elegido' : ''} ${ag ? 'es-agotado' : ''}" data-k="${p.id}"><button class="producto__toque" type="button" data-a="ver" data-p="${p.id}" ${ag ? 'disabled' : ''}><span class="producto__nombre">${n ? `<b class="producto__cant num">${n} ×</b>` : ''}${esc(p.nombre)}</span>${ag ? '<span class="producto__precio">Agotado</span>' : vs.length > 1 ? `<span class="producto__variantes num">${vs.map(v => `${esc(v)} <b>${precio(p.id, v)}</b>`).join('<br>')}</span>` : `<span class="producto__precio">${precio(p.id)}</span>`}${p.desc ? `<span class="producto__desc">${esc(p.desc)}</span>` : ''}</button>
  ${lin.map(i => `<div class="producto__pie" data-k="${i.lid}"><button class="nota-boton" type="button" data-a="editar" data-l="${i.lid}">${ico('lapiz', 'ico--s')}${i.var ? esc(i.var) + (i.nota ? ' ' : ' · ') : ''}${textoNota(i)}</button>${cantidad(i.cant, `data-l="${i.lid}"`)}</div>`).join('') || (ag ? '' : `<button class="producto__mas" type="button" data-a="agregar" data-p="${p.id}" aria-label="Agregar ${esc(p.nombre)}">${ico('mas')}</button>`)}</li>`;
}
function vPedido(n) {
  const q = sinTildes(ui.busca.trim()), b = B(), abierta = T.s.mesas[n].cuenta, tot = b.cuantos();
  const cats = (q ? L.carta.map(c => ({ ...c, productos: c.productos.filter(p => sinTildes(p.nombre + ' ' + (p.cocina || '') + ' ' + c.nombre).includes(q)) })) : L.carta.filter(c => c.id === ui.cat)).filter(c => c.productos.length);
  return pantalla('pedido' + n, `${barra(abierta ? '#m/' + n : '#', 'Mesa ' + n, abierta ? 'Agregar a la cuenta' : 'Tomar pedido')}
  <main class="pantalla__cuerpo pantalla__cuerpo--con-pie">${buscador(ui.busca)}${categorias(q ? '' : ui.cat, b.deCat)}
  ${cats.map(c => `<section class="tramo" data-k="s${c.id}">${rotulo(c)}<ul class="grupo">${c.productos.map(filaProducto).join('')}</ul></section>`).join('') || `<p class="sin-resultados">Nada en la carta con «${esc(ui.busca)}».</p>`}</main>
  <div class="envio ${tot ? '' : 'es-vacio'}" data-k="envio">${tot ? `<button class="envio__ver" type="button" data-k="ver" data-a="revisar" aria-label="Revisar el pedido, ${plural(tot, 'producto', 'productos')}">${ico('carta')}<span>Revisar</span><b class="envio__n num" data-k="n${tot}">${tot}</b></button>` : ''}<button class="envio__boton" type="button" data-k="env" data-a="enviar" ${tot ? '' : 'disabled'}><span class="envio__accion">${tot ? '' : ico('flecha')}Enviar a cocina</span><span class="envio__cuenta num">${tot ? plural(tot, 'producto', 'productos') : 'Elija un producto'}</span>${tot ? `<span class="envio__total num" data-k="t${b.total()}">${clp(b.total())}</span>` : ''}</button></div>`);
}

const itemLinea = i => `<b class="num">${i.cant}</b> ${conVar(i)}${i.nota ? ` <span class="nota">${esc(i.nota)}</span>` : ''}`;
function vEnviado(n, id) {
  const p = T.s.pedidos[id]; if (!p) return vMesas();
  const vivo = T.pantallas().includes('cocina'), its = p.items;
  return pantalla('enviado' + id, `<main class="pantalla__cuerpo pantalla__cuerpo--con-pie-alto"><div class="hecho" role="status"><span class="hecho__marca">${ico('check')}</span><h1 class="hecho__titulo">Mesa ${n}<br>enviado a cocina</h1><p class="hecho__sub num">${hora(p.enviadoMs)} · ${plural(its.reduce((t, i) => t + i.cant, 0), 'producto', 'productos')} · ${clp(its.reduce((t, i) => t + i.cant * i.precio, 0))}</p></div>
  <ul class="reparto-estaciones grupo" aria-label="Qué fue a cada estación">${L.estaciones.filter(e => p.est[e.id]).map(e => `<li class="reparto-estaciones__fila"><span class="glifo-cuadro">${ico(iconoEstacion[e.id] || 'plato')}</span><div><h2 class="reparto-estaciones__estacion">${esc(e.nombre)}</h2><p class="reparto-estaciones__items">${its.filter(i => i.estacion === e.id).map(itemLinea).join('<br>')}</p></div><span class="estado ${vivo ? 'es-listo' : ''}">${ico('check', 'ico--s')}${vivo ? 'Recibido' : 'Enviado'}</span></li>`).join('')}</ul></main>
  ${pie(`<a class="btn btn--principal btn--grande" href="#">Volver a las mesas</a><a class="btn btn--texto" href="#m/${n}/pedido">${ico('mas', 'ico--s')}Agregar algo más a la mesa ${n}</a>`, 'pie-fijo--columna')}`);
}

function vCuenta(n) {
  const s = T.s, c = s.cuentas[s.mesas[n].cuenta]; if (!c) return vMesas();
  if (ui.cobro?.cuenta !== c.id) ui.cobro = cobro(c);
  const q = ui.cobro, k = calcularCobro(q), av = s.avisos[n + '|cuenta'];
  return pantalla('cuenta' + n, `${barra('#m/' + n, 'Cuenta', `Mesa ${n}${av && !av.fin ? ' · pidió ' + esc(textoAviso(L, av).replace('cuenta ', '')) : ''}`)}
  <main class="pantalla__cuerpo pantalla__cuerpo--con-pie-alto"><ul class="lista grupo">${itemsDe(s, c).filter(i => !i.quitado).map(i => `<li class="fila fila--compacta"><span class="fila__cant num">${i.cant}</span><p class="fila__nombre">${conVar(i)} ${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : ''}</p><span class="fila__precio num">${clp(i.cant * i.precio)}</span></li>`).join('')}</ul>
  <div class="suma grupo"><p class="suma__fila"><span>Consumo</span><span class="num">${clp(k.consumo)}</span></p>
  <div class="suma__fila">${c.pagadas ? '<span>Propina</span>' : `<button class="interruptor" type="button" role="switch" aria-checked="${q.propina}" data-a="propina"><input type="checkbox" tabindex="-1" aria-hidden="true" ${q.propina ? 'checked' : ''}><span class="interruptor__riel"></span>Propina sugerida ${L.propina}%</button>`}<span class="num">${clp(k.propina)}</span></div>
  <p class="suma__fila suma__fila--total"><span>Total</span><span class="num">${clp(k.total)}</span></p></div>
  ${c.pagadas ? '' : `<section class="bloque"><h2 class="bloque__titulo">Dividir entre ${q.n > 1 ? `<span class="num">${q.n} partes de ${clp(k.partes.at(-1))}</span>` : ''}</h2>${segmento([1, 2, 3, 4].map(v => ({ v, html: `<span class="num">${v}</span>` })), q.n, 'dividir', 'Dividir la cuenta')}</section>`}
  <section class="bloque" aria-label="Pagos">${htmlPartes(q, k)}</section><button class="btn btn--texto" type="button" data-a="precuenta" data-c="${c.id}">${ico('impresora', 'ico--s')}Imprimir precuenta</button></main>
  ${pie(`<p class="pie-fijo__dato"><span>${k.pagado ? `Pagado ${clp(k.pagado)}` : k.n > 1 ? `Parte ${k.parte} de ${k.n}` : 'Total de la mesa'}</span><span>Falta <strong class="num">${clp(k.falta)}</strong></span></p><button class="btn btn--principal btn--grande" type="button" data-a="cobrar" ${k.queda > 0 ? 'disabled' : ''}>${k.queda > 0 ? `Faltan ${clp(k.queda)} de esta parte` : `Cobrar${k.n > 1 ? ' parte ' + k.parte : ''} <span class="num">${clp(k.esta)}</span>`}</button>`, 'pie-fijo--columna')}`);
}
function vPagada(id) {
  const s = T.s, c = s.cuentas[id]; if (!c) return vMesas(); const t = totales(s, c), porMedio = {};
  for (const p of c.pagos) (porMedio[p.medio] ||= []).push(p);
  return pantalla('pagada' + id, `<main class="pantalla__cuerpo pantalla__cuerpo--con-pie"><div class="hecho" role="status"><span class="hecho__marca">${ico('check')}</span><h1 class="hecho__titulo">Mesa ${c.mesa}<br>pagada</h1><p class="hecho__sub num">${hora(c.cerrada || Date.now())} · ${clp(t.total)}${c.propina ? ' con propina' : ''}</p></div>
  <ul class="reparto-estaciones grupo" aria-label="Cómo se pagó">${Object.entries(porMedio).map(([m, ps]) => `<li class="reparto-estaciones__fila"><span class="glifo-cuadro">${ico(iconoMedio[m])}</span><div><h2 class="reparto-estaciones__estacion">${esc(L.medios.find(x => x.id === m).nombre)}</h2><p class="reparto-estaciones__items">${c.partes > 1 ? ps.map(p => 'Parte ' + p.parte).join(' y ') : 'Cuenta completa'}</p></div><b class="num">${clp(ps.reduce((a, p) => a + p.monto, 0))}</b></li>`).join('')}</ul><p class="pie-de-grupo">La mesa quedó libre. La boleta se emite como siempre.</p></main>${pie('<a class="btn btn--principal btn--grande" href="#">Volver a las mesas</a>')}`);
}
function vAprobar(n) {
  const p = porAprobar(T.s).find(x => x.mesa === n); if (!p) return vMesa(n);
  return pantalla('aprobar' + p.id, `${barra('#', 'Mesa ' + n, `Pidió desde su celular hace ${Math.floor((Date.now() - p.ms) / 60000) || 'menos de 1'} min`)}<main class="pantalla__cuerpo pantalla__cuerpo--con-pie-alto"><p class="recado">${ico('qr')}<span>Nada pasa a cocina hasta que usted lo apruebe.</span></p>
  <ul class="lista grupo">${p.items.map(i => { const d = [i.var, producto(i.pid).desc, i.cant > 1 ? clp(i.precio) + ' c/u' : ''].filter(Boolean).join(' · '); return `<li class="fila"><span class="fila__cant num">${i.cant}</span><div class="fila__cuerpo"><p class="fila__nombre">${esc(i.cocina)}</p>${d ? `<p class="fila__detalle">${esc(d)}</p>` : ''}${i.nota ? `<p class="fila__meta"><span class="nota">${esc(i.nota)}</span></p>` : ''}</div><span class="fila__precio num">${clp(i.cant * i.precio)}</span></li>`; }).join('')}</ul>
  <div class="suma grupo"><p class="suma__fila suma__fila--total"><span>Total</span><span class="num">${clp(p.items.reduce((t, i) => t + i.cant * i.precio, 0))}</span></p></div></main>
  ${pie(`<button class="btn btn--principal btn--grande" type="button" data-a="aprobar" data-p="${p.id}">${ico('check')}Aprobar y enviar a cocina</button><button class="btn btn--texto btn--peligro" type="button" data-a="rechazar" data-p="${p.id}">${ico('x', 'ico--s')}Rechazar el pedido</button>`, 'pie-fijo--columna')}`);
}

// Antes de mandar, el garzón lee el pedido de vuelta al cliente: todo junto, con notas y cantidades.
const hojaRevisar = () => { const b = B(), n = b.cuantos(); return hoja('Mesa ' + mesa(), 'Léale el pedido al cliente antes de enviarlo.', `${listaPedido(b.items)}<footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="enviar" ${n ? '' : 'disabled'}>Enviar a cocina <span class="num">${clp(b.total())}</span></button></footer>`); };

function vista() {
  const [a, n, v, id] = ruta(), ok = a === 'm' && T.s.mesas[n];
  const html = !ok ? vMesas() : v === 'pedido' ? vPedido(+n) : v === 'enviado' ? vEnviado(+n, id) : v === 'cuenta' ? vCuenta(+n) : v === 'pagada' ? vPagada(id) : v === 'aprobar' ? vAprobar(+n) : vMesa(+n);
  return `${html}<div class="velo ${H.abierta ? 'es-abierta' : ''}" data-k="velo" data-a="cerrarHoja"></div>${H.id === 'producto' ? hojaProducto(H.d) : H.id === 'revisar' ? hojaRevisar() : ''}`;
}

document.body.className = 'esquema-claro';
arrancar('garzon', {
  vista, cada: 1000,
  hechos: {
    ...accionesPedido(B),
    ...accionesCobro(() => ui.cobro, c => { if (c.cerrada) { ui.cobro = null; ir('m/' + c.mesa + '/pagada/' + c.id); celebrar(); } else repintar(); }),
    cat({ c }) { sonar.toque(); ui.cat = c; ui.busca = ''; const i = $('.buscador input'); if (i) i.value = ''; repintar(); },
    busca(v) { ui.busca = v; repintar(); },
    enviar() {
      const b = B(), fuera = b.sinAgotados(); if (fuera.length || !b.items.length) return repintar();
      const o = T.emitir('pedido', { canal: 'mesa', mesa: mesa(), por: YO, items: b.paraEnviar() }); b.vaciar(); ui.busca = ''; ui.cat = L.carta[0].id; sonar.enviar(); vibrar(40); ir(`m/${mesa()}/enviado/${o.id}`);
    },
    vistoQR({ p }) { ui.vistos.add(p); },
    revisar() { abrirHoja('revisar'); },
    precuenta({ c }) { imprimirPapel(precuenta(T.s.cuentas[c])); },
    voy({ key }) { sonar.listo(); const a = T.s.avisos[key]; T.emitir('voy', { key, aviso: a.id, por: YO }); },
    atendido({ key }) { sonar.listo(); T.emitir('avisoListo', { key, aviso: T.s.avisos[key].id }); },
    entregar({ p, e }) { sonar.listo(); T.emitir('estacion', { pedido: p, est: e, a: 'entregada' }); ofrecerDeshacer(`Mesa ${T.s.pedidos[p].mesa}: llevado`, () => T.emitir('estacion', { pedido: p, est: e, a: 'lista', atras: true })); },
    editarEnviado({ p, l }) { const i = T.s.pedidos[p].items.find(x => x.lid === l); abrirProducto(i.pid, i); H.d.enviado = { pedido: p, lid: l, nota: i.nota, por: YO }; repintar(); },
    pedirQuitar({ q }) { ui.quitar = ui.quitar === q ? null : q; repintar(); }, noQuitar() { ui.quitar = null; repintar(); },
    quitar({ p, l }) { sonar.enviar(); ui.quitar = null; T.emitir('pedirAnular', { pedido: p, lid: l, por: YO }); repintar(); },
    aprobar({ p }) { T.emitir('aprobar', { pedido: p, por: YO }); sonar.enviar(); ir(`m/${mesa()}/enviado/${p}`); },
    rechazar({ p }) { sonar.quitar(); T.emitir('rechazar', { pedido: p }); ir(''); },
  },
  alCambiar(s, q) {
    if (q.reinicio) { for (const k in borradores) delete borradores[k]; ui.cobro = null; H.abierta = false; H.id = null; if (location.hash) ir(''); }
    if (!q.remoto || Date.now() - q.nuevos?.at(-1)?.ms > 60000) return;
    for (const o of q.nuevos) {
      if (o.k === 'aviso' && s.avisos[o.mesa + '|' + o.tipo]?.id === o.id) { sonar.llamado(); vibrar([200, 100, 200, 100, 300]); destello(); }
      if (o.k === 'pedido' && o.canal === 'qr') { if (s.pedidos[o.id]?.directo) { sonar.listo(); vibrar(120); } else { sonar.llamado(); vibrar([150, 80, 150]); destello(); } }
      if (o.k === 'estacion' && o.a === 'lista' && s.pedidos[o.pedido]?.mesa && esMia(s, s.pedidos[o.pedido].mesa)) { sonar.listo(); vibrar([100, 60, 100]); destello(); }
    }
  },
});
