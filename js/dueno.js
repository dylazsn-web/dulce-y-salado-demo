import { L, T, esc, clp, ico, H, hoja, abrirHoja, cerrarHoja, arrancar, repintar, segmento, nombreEstacion, iconoEstacion, celebrar, barraMarca, portada, foto, fotoPlato, sello, rotulo, precio, precioDeHoy, buscador, producto, img, nombreCompleto, plural, LISTAS } from './piezas.js';
import { reporte, precioDe, precioBase, ahoraMismo, diasEjemplo, horasEjemplo } from './nucleo.js';
import { hoy, sinTildes, sonar, hora } from './base.js';

const ui = { busca: '', contado: '', recontar: false, dias: 'hoy', promo: null, promoLista: 0 };
const num = t => +String(t).replace(/\D/g, '') || 0, pesos = v => { const d = String(v).replace(/\D/g, '').slice(0, 7); return d ? clp(+d) : ''; };
const may = t => t[0].toUpperCase() + t.slice(1);
const TABS = [['', 'grafico', 'Ventas'], ['equipo', 'persona', 'Equipo'], ['carta', 'carta', 'Carta'], ['promo', 'etiqueta', 'Promo']];
const marco = (k, cab, cuerpo, pie = '') => `<div class="pantalla" data-k="${k}">${cab}${cuerpo}${pie}<nav class="pestanas" aria-label="Secciones">${TABS.map(([h, i, t]) => `<a class="pestana" href="#${h}" ${location.hash.slice(1) === h ? 'aria-current="page"' : ''}>${ico(i)}${t}</a>`).join('')}</nav></div>`;

const CANAL = { mesa: 'Garzón en la mesa', qr: 'QR de la mesa', mostrador: 'Mostrador', telefono: 'Teléfono', web: 'Página web', retiro: 'Retiro' };
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], diaLargo = n => new Date(Date.now() - n * 864e5).toLocaleDateString('es-CL', { weekday: 'long' });
// «12% más que el miércoles pasado»: la comparación que un dueño hace de memoria.
const versus = (ahora, antes, con) => { const p = Math.round((ahora / antes - 1) * 100); return `<p class="versus ${p < 0 ? 'es-baja' : ''}"><b class="num">${p < 0 ? '↓' : '↑'} ${Math.abs(p)}%</b> ${p < 0 ? 'menos' : 'más'} que ${con}</p>`; };
const filaBarra = (t, dato, v, i, sub = '') => `<li class="barras__fila"><span>${esc(t)}${sub ? `<small class="num">${sub}</small>` : ''}</span><b class="num">${dato}</b><span class="ranking__barra" style="--v:${Math.max(2, Math.round(v))};--i:${i}"><i></i></span></li>`;
const cabVenta = t => `<p class="venta-hoy__cab"><span>${t}</span><span class="ejemplo">Datos de ejemplo</span></p>`;
const periodo = () => segmento([{ v: 'hoy', html: 'Hoy' }, { v: 'semana', html: '7 días' }], ui.dias, 'periodo', 'Período', 'periodo');

function ventasHoy(r) {
  const antes = horasEjemplo(L), hs = [...Object.keys(r.horas), ...Object.keys(antes)].map(Number), de = Math.min(...hs), rango = Array.from({ length: Math.max(...hs) - de + 1 }, (_, i) => de + i), mayor = Math.max(...Object.values(r.horas)), max = Math.max(mayor, ...Object.values(antes)), mejor = rango.find(h => r.horas[h] === mayor), alto = v => Math.round(((v || 0) / max) * 84);
  return `<section class="venta-hoy" data-k="v-hoy" aria-label="Ventas de hoy">${periodo()}${cabVenta('Ventas de hoy')}<p class="venta-hoy__total num" data-cifra="ventas" data-sube="${r.ventas}">${clp(r.ventas)}</p>${versus(r.ventas, diasEjemplo(L).at(-7), `el ${diaLargo(7)} pasado`)}<p class="venta-hoy__nota num">${r.vivas ? 'Incluye ' + plural(r.vivas, 'cuenta', 'cuentas') + ' de esta demo' : 'Un día de ejemplo'}</p>
  <div class="grafico grupo"><p class="grafico__cab"><span>Ventas por hora</span><span>Mejor: <b class="num">${mejor} a ${mejor + 1} h</b></span></p><div class="horas horas--dobles" role="img" aria-label="Ventas por hora. La mejor hora fue de ${mejor} a ${mejor + 1}, con ${clp(mayor)}.">${rango.map((h, i) => `<div class="horas__barra ${h === mejor ? 'es-mayor' : ''}" style="--v:${alto(r.horas[h])};--a:${alto(antes[h])};--i:${i}"><u></u><i></i>${h === mejor ? `<b class="num">${clp(mayor)}</b>` : ''}</div>`).join('')}</div><div class="horas__eje num" aria-hidden="true" style="grid-template-columns:repeat(${rango.length},minmax(0,1fr))">${rango.map(h => `<span>${h}</span>`).join('')}</div><p class="grafico__clave"><i></i>Hoy<u></u>${may(diaLargo(7))} pasado</p></div>
  <dl class="venta-hoy__hechos"><div class="grupo"><dt>Cuentas cerradas</dt><dd class="num" data-cifra="cuentas" data-fmt="n" data-sube="${r.cuentas}">${r.cuentas}</dd></div><div class="grupo"><dt>Promedio por cuenta</dt><dd class="num" data-cifra="promedio" data-sube="${r.promedio}">${clp(r.promedio)}</dd></div></dl></section>`;
}
function ventasSemana(r) {
  const d = diasEjemplo(L), sem = [...d.slice(-6), r.ventas], ant = d.slice(0, 7), suma = x => x.reduce((a, b) => a + b, 0), tot = suma(sem), mayor = Math.max(...sem), max = Math.max(mayor, ...ant), nom = i => new Date(Date.now() - (6 - i) * 864e5).getDay(), m = sem.indexOf(mayor), menor = sem.indexOf(Math.min(...sem)), alto = v => Math.round((v / max) * 84);
  return `<section class="venta-hoy" data-k="v-sem" aria-label="Ventas de los últimos 7 días">${periodo()}${cabVenta('Últimos 7 días')}<p class="venta-hoy__total venta-hoy__total--largo num" data-cifra="semana" data-sube="${tot}">${clp(tot)}</p>${versus(tot, suma(ant), 'los 7 días anteriores')}
  <div class="grafico grupo"><p class="grafico__cab"><span>Ventas por día</span><span>Mejor: <b>${m === 6 ? 'hoy' : diaLargo(6 - m)}</b></span></p><div class="horas horas--dobles horas--dias" role="img" aria-label="Ventas por día. El mejor fue ${DIAS[nom(m)]}, con ${clp(mayor)}.">${sem.map((v, i) => `<div class="horas__barra ${i === m ? 'es-mayor' : ''}" style="--v:${alto(v)};--a:${alto(ant[i])};--i:${i}"><u></u><i></i>${i === m ? `<b class="num">${clp(v)}</b>` : ''}</div>`).join('')}</div><div class="horas__eje horas__eje--dias" aria-hidden="true" style="grid-template-columns:repeat(7,minmax(0,1fr))">${sem.map((_, i) => `<span>${i === 6 ? 'hoy' : DIAS[nom(i)]}</span>`).join('')}</div><p class="grafico__clave"><i></i>Esta semana<u></u>La anterior</p></div>
  <dl class="venta-hoy__hechos"><div class="grupo"><dt>Promedio por día</dt><dd class="num">${clp(Math.round(tot / 7))}</dd></div><div class="grupo"><dt>Menos ventas: ${menor === 6 ? 'hoy' : diaLargo(6 - menor)}</dt><dd class="num">${clp(sem[menor])}</dd></div></dl><p class="pie-de-grupo">Lo que sigue es de hoy.</p></section>`;
}
// En vivo: sale de las mesas abiertas, no del ejemplo.
function enVivo(s) {
  const a = ahoraMismo(s, L), c = (n, t, mal) => `<div class="grupo ${mal ? 'es-ojo' : ''}"><dd class="num">${n}</dd><dt>${t}</dt></div>`;
  return `<section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Ahora mismo</h2><p class="vivo">En vivo</p></div><dl class="ahora">${c(`${a.ocupadas}<small> de ${a.mesas}</small>`, 'Mesas con gente')}${c(a.comandas, a.comandas === 1 ? 'Pedido en cocina' : 'Pedidos en cocina', a.atrasadas.length)}${c(clp(a.porCobrar), 'Por cobrar')}</dl></section>`;
}
function porRevisar(r, s) {
  const a = ahoraMismo(s, L), ag = Object.values(s.agotados).filter(Boolean).length, quit = r.quitados.reduce((t, q) => t + q.monto, 0), x = [];
  if (a.atrasadas.length) { const p = a.atrasadas[0].pedido; x.push(['alerta', `${plural(a.atrasadas.length, 'pedido lleva', 'pedidos llevan')} más de 15 minutos en cocina`, `${p.mesa ? 'Mesa ' + p.mesa : p.nombre || 'Retiro'}${a.atrasadas.length > 1 ? ' y otros' : ''}`, '#equipo', 1]); }
  if (a.llamando) x.push(['campana', plural(a.llamando, 'mesa espera que la atiendan', 'mesas esperan que las atiendan'), 'Todavía no va ningún garzón', '#equipo', 1]);
  if (ag) x.push(['agotado', plural(ag, 'producto agotado', 'productos agotados'), 'Nadie los puede pedir', '#carta']);
  if (r.quitados.length) x.push(['basura', `${plural(r.quitados.length, 'anulación', 'anulaciones')} hoy`, `Suman ${clp(quit)}`, '#equipo']);
  if (r.sinAcompanar) x.push(['cafe', `${r.sinAcompanar} de ${r.cuentas} cuentas sin nada para tomar`, 'Pídale al garzón que ofrezca algo para tomar', '']);
  return x.length ? `<section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Para revisar</h2></div><div class="grupo revisar">${x.map(([i, t, d, h, ojo]) => `<${h ? `a href="${h}"` : 'div'} class="accion-fila ${ojo ? 'es-ojo' : ''}" data-k="${i}">${ico(i)}<span><b>${t}</b><small>${esc(d)}</small></span>${h ? ico('chev-der') : ''}</${h ? 'a' : 'div'}>`).join('')}</div></section>` : '';
}
const minutosTxt = m => (m < 10 ? m.toFixed(1).replace('.', ',') : Math.round(m)) + ' min';
function vEquipo() {
  const s = T.s, r = reporte(s, L), lenta = [...r.cocina].sort((a, b) => b.min - a.min)[0], mg = Math.max(1, ...r.garzones.map(g => g.total)), quit = r.quitados.reduce((t, q) => t + q.monto, 0);
  return marco('equipo', barraMarca('Equipo', 'Cocina y garzones, hoy'), `<main class="pantalla__cuerpo pantalla__cuerpo--con-pie"><section class="apartado apartado--primero"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Cuánto se demora la cocina</h2><span class="ejemplo">Datos de ejemplo</span></div><ul class="grupo barras">${r.cocina.filter(c => c.n).map((c, i) => filaBarra(c.nombre, minutosTxt(c.min), (c.min / lenta.min) * 100, i, plural(c.n, 'pedido', 'pedidos'))).join('') || '<li class="barras__fila"><span>Todavía no hay platos listos.</span></li>'}</ul><p class="pie-de-grupo">Desde que cocina recibe el pedido hasta que lo marca listo.</p></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Ventas por garzón</h2></div><ul class="grupo barras">${r.garzones.map((g, i) => filaBarra(g.nombre, clp(g.total), (g.total / mg) * 100, i, g.cuentas ? `${plural(g.cuentas, 'cuenta', 'cuentas')} · ${clp(Math.round(g.total / g.cuentas))} en promedio` : 'Sin cuentas cerradas')).join('')}</ul></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Llamados de las mesas</h2></div><div class="respuesta grupo"><p class="respuesta__tiempo num">${r.respuesta >= 60 ? `${Math.floor(r.respuesta / 60)}<small>min</small>` : ''}${r.respuesta % 60}<small>s</small></p><p class="respuesta__texto">demora el garzón en tomar un llamado, en promedio.<br>${L.ejemplo.respuestas.length + (s.respuestas?.length || 0)} llamados hoy.</p></div></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Pedidos por QR</h2></div><div class="grupo ajuste"><label class="interruptor interruptor--fila"><input type="checkbox" data-i="qrDirecto" ${s.qrDirecto ? 'checked' : ''}><span class="interruptor__riel"></span>Directo a la cocina</label></div><p class="pie-de-grupo">${s.qrDirecto ? 'El pedido llega a cocina al enviarlo y el garzón recibe un aviso.' : 'El garzón revisa cada pedido y lo aprueba antes de que pase a cocina.'}</p></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Anulaciones</h2>${quit ? `<p class="seccion-cab__lado num">${clp(quit)}</p>` : ''}</div>${r.quitados.length ? `<ul class="grupo lista">${[...r.quitados].reverse().map(q => `<li class="fila fila--compacta"><span class="fila__cant num">${q.hora || hora(q.ms)}</span><div class="fila__cuerpo"><p class="fila__nombre">${esc(q.nombre)}${q.mesa ? ` <small class="fila__detalle">mesa ${q.mesa}</small>` : ''}</p><p class="fila__detalle">${[q.motivo ? '«' + esc(q.motivo) + '»' : 'Sin motivo', q.pidio ? 'pidió ' + esc(q.pidio) : '', q.por ? 'anuló ' + esc(q.por) : ''].filter(Boolean).join(' · ')}</p></div><span class="fila__precio num">${clp(q.monto)}</span></li>`).join('')}</ul>` : '<p class="caja__vacio">Hoy no se ha anulado nada.</p>'}</section></main>`);
}
function resumen() {
  const r = reporte(T.s, L), top = [...r.top].sort((x, y) => y.total - x.total).slice(0, 3).map(t => `${t.nombre} (${t.cant})`).join(', '), a = diasEjemplo(L).at(-7), p = Math.round((r.ventas / a - 1) * 100);
  return `${L.nombre} · ${may(hoy())}\nVentas: ${clp(r.ventas)} (${p >= 0 ? '+' : ''}${p}% que el ${diaLargo(7)} pasado)\nCuentas: ${r.cuentas}, promedio ${clp(r.promedio)}\nLo más vendido: ${top}\nEfectivo esperado en caja: ${clp(r.efectivoEsperado)}\n(Demostración, con datos de ejemplo)`;
}

function vVentas() {
  const s = T.s, r = reporte(s, L);
  const tops = [...r.top].sort((x, y) => y.total - x.total).slice(0, 5), rec = Object.values(r.medios).reduce((x, y) => x + y, 0), orden = [...L.medios].sort((x, y) => r.medios[y.id] - r.medios[x.id]), pct = m => (m === orden.at(-1).id ? 100 - orden.slice(0, -1).reduce((t, x) => t + pct(x.id), 0) : Math.round((r.medios[m] / rec) * 100));
  const cerr = s.cierre && !ui.recontar ? s.cierre : null, cont = cerr ? cerr.contado : num(ui.contado), esp = cerr ? cerr.esperado : r.efectivoEsperado, dif = cont - esp, hay = cerr || ui.contado;
  return marco('ventas', barraMarca('Hoy', may(hoy())), `<main class="pantalla__cuerpo pantalla__cuerpo--con-pie">
  ${ui.dias === 'hoy' ? ventasHoy(r, s) : ventasSemana(r)}
  ${enVivo(s)}${porRevisar(r, s)}
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Lo más vendido</h2><p class="seccion-cab__lado">por plata que dejó</p></div><ol class="grupo">${tops.map((t, i) => `<li class="ranking__fila" data-k="${t.pid}"><span class="ranking__foto">${fotoPlato(producto(t.pid))}</span><p class="ranking__nombre">${esc(t.nombre)}<small>${esc(producto(t.pid).catNombre)} · ${plural(t.cant, 'unidad', 'unidades')}</small></p><p class="ranking__dato num"><b>${clp(t.total)}</b></p><span class="ranking__barra" style="--v:${Math.round((t.total / tops[0].total) * 100)};--i:${i}"><i></i></span></li>`).join('')}</ol><p class="pie-de-grupo">Fotos referenciales, una por categoría.</p></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Cómo llegaron los pedidos</h2></div><ul class="grupo barras">${Object.entries(r.canales).sort((x, y) => y[1] - x[1]).map(([c, v], i) => filaBarra(CANAL[c] || c, clp(v), (v / r.ventas) * 100, i, Math.round((v / r.ventas) * 100) + '%')).join('')}</ul></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Cómo pagaron</h2></div><div class="grupo medios"><div class="medios-barra" aria-hidden="true">${orden.map(m => `<i class="es-${m.id}" style="--v:${pct(m.id)}"></i>`).join('')}</div><ul>${orden.map(m => `<li class="medios__fila"><span class="medios__clave es-${m.id}"></span>${esc(m.nombre)}<span class="num">${pct(m.id)}%</span><b class="num">${clp(r.medios[m.id])}</b></li>`).join('')}</ul></div></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Caja</h2>${r.porCobrar ? `<p class="seccion-cab__lado num">${clp(r.porCobrar)} por cobrar</p>` : ''}</div><div class="pase ${hay ? (dif ? 'es-descuadre' : 'es-cuadrada') : ''}"><p class="pase__cab">${sello('sello sello--s')}<span>Caja de hoy</span><span class="pase__estado">${cerr ? 'Cerrada ' + hora(cerr.ms) : 'Abierta'}</span></p><div class="cuadre__fila cuadre__fila--esperado"><span>Efectivo esperado</span><b class="num">${clp(esp)}</b><small>${clp(L.fondoCaja)} de inicio + ${clp(esp - L.fondoCaja + r.gastos)} recibido${r.gastos ? ` − ${clp(r.gastos)} en gastos` : ''}</small></div>
  <label class="cuadre__fila"><span>Efectivo contado</span><input class="num" type="text" inputmode="numeric" data-i="contado" placeholder="$0" value="${cerr ? clp(cont) : ui.contado}" ${cerr ? 'readonly' : ''} aria-label="Efectivo contado"></label>
  ${hay ? `<p class="cuadre__resultado ${dif ? 'es-descuadre' : ''}" role="status">${dif ? `${ico('alerta')}${dif > 0 ? 'Sobran' : 'Faltan'}<b class="num">${clp(Math.abs(dif))}</b>` : `${ico('check')}Caja cuadrada<b class="num">$0</b>`}</p>` : '<p class="pase__ayuda">Cuente el efectivo y escríbalo para cuadrar.</p>'}</div>${!cerr && r.abiertas ? `<p class="pie-de-grupo">Ojo: ${r.abiertas === 1 ? 'queda 1 cuenta abierta' : `quedan ${r.abiertas} cuentas abiertas`} por ${clp(r.porCobrar)}.</p>` : ''}
  ${cerr ? `<p class="pie-de-grupo">Caja cerrada a las ${hora(cerr.ms)}.</p><button class="btn btn--suave btn--grande btn--bloque" type="button" data-k="rec" data-a="recontar">Volver a contar</button>` : `<button class="btn btn--principal btn--grande btn--bloque" type="button" data-k="cer" data-a="cerrarCaja" ${hay ? '' : 'disabled'}>Cerrar caja</button>`}</section>
  <button class="btn btn--suave btn--grande btn--bloque" type="button" data-a="compartir">${ico(ui.copiado > Date.now() - 3000 ? 'check' : 'flecha')}${ui.copiado > Date.now() - 3000 ? 'Resumen copiado' : 'Enviar el resumen del día'}</button></main>`);
}

function vCarta() {
  const s = T.s, q = sinTildes(ui.busca.trim()), total = L.carta.reduce((t, c) => t + c.productos.length, 0), ag = Object.values(s.agotados).filter(Boolean).length;
  const cats = L.carta.map(c => ({ ...c, productos: c.productos.filter(p => !q || sinTildes(p.nombre + ' ' + (p.cocina || '') + ' ' + c.nombre).includes(q)) })).filter(c => c.productos.length);
  return marco('carta', barraMarca('Carta', `${total} productos${ag ? ' · ' + plural(ag, 'agotado', 'agotados') : ''}`), `<main class="pantalla__cuerpo pantalla__cuerpo--con-pie">${buscador(ui.busca, 'Buscar producto')}
  ${cats.map(c => `<section class="tramo" data-k="${c.id}">${rotulo(c)}<ul class="grupo">${c.productos.flatMap(p => Object.keys(p.precios).map((v, i) => { const no = s.agotados[p.id]; return `<li class="carta-admin__fila ${no ? 'es-agotado' : ''}" data-k="${p.id}|${v}"><p class="carta-admin__nombre">${esc(p.nombre)}${no ? '<small>No se puede pedir</small>' : v ? `<small>${esc(v)}</small>` : ''}</p><button class="carta-admin__precio num" type="button" data-a="abrirPrecio" data-p="${p.id}" data-v="${esc(v)}" aria-label="Cambiar precio de ${esc(p.nombre)} ${esc(v)}">${precioAdmin(p.id, v)}${ico('lapiz', 'ico--s')}</button>${i ? '<span></span>' : `<label class="interruptor"><input type="checkbox" data-i="agotado" data-p="${p.id}" ${no ? '' : 'checked'} aria-label="${esc(p.nombre)}, hay"><span class="interruptor__riel"></span><span class="interruptor__texto">${no ? 'Agotado' : 'Hay'}</span></label>`}</li>`; })).join('')}</ul></section>`).join('') || `<p class="sin-resultados">Nada con «${esc(ui.busca)}».</p>`}</main>`);
}
// El dueño ve el precio de carta, sin descuento de promo.
const precioAdmin = (pid, v) => { const p = T.s.promo; if (!(p.activa && p.pid === pid && p.var === v)) return precio(pid, v); return `<span class="precio"><strong class="precio__ahora">${clp(precioDe(T.s, L, pid, v))}</strong></span>`; };

function hojaPrecio({ pid, v, nuevo, tecleo = 0 }) {
  const p = producto(pid), antes = precioDe(T.s, L, pid, v), n = num(nuevo), raro = n && Date.now() - tecleo > 1100 && (n < antes * 0.5 || n > antes * 2);
  return hoja(esc(p.nombre), esc([producto(pid).catNombre, v].filter(Boolean).join(' · ')), `<dl class="cambio-precio ${n ? 'es-escrito' : ''}"><div class="cambio-precio__antes"><dt>Precio de hoy</dt><dd>${clp(antes)}</dd></div>${ico('flecha', 'cambio-precio__flecha')}<div class="cambio-precio__nuevo" aria-live="polite"><dt>Precio nuevo</dt><dd>${n ? clp(n) : '$'}</dd></div></dl>
  ${raro ? `<p class="cambio-precio__ojo">Es ${n < antes ? 'menos de la mitad' : 'más del doble'} del precio de hoy. Revíselo.</p>` : ''}
  <div class="teclado" role="group" aria-label="Teclado de precio">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '000', 0].map(t => `<button type="button" class="num" data-a="tecla" data-t="${t}">${t}</button>`).join('')}<button type="button" class="teclado__borrar" data-a="tecla" data-t="<" aria-label="Borrar">${ico('borrar')}</button></div>
  <footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="cambiarPrecio" ${n && n !== antes ? '' : 'disabled'}>Cambiar en todas partes</button></footer>`);
}
function hojaCambiado({ pid, v }) {
  const vivas = T.pantallas(), fila = (i, id, t, d) => !LISTAS.includes(id) ? '' : `<li><span class="glifo-cuadro">${ico(i)}</span><span><b>${t}</b><small>${d}</small></span><span class="estado ${vivas.includes(id) ? 'es-listo' : ''}">${ico(vivas.includes(id) ? 'check' : 'sinc', 'ico--s')}${vivas.includes(id) ? 'Ya cambió' : 'Cambia al abrir'}</span></li>`;
  return hoja('', '', `<div class="hecho hecho--hoja" role="status"><span class="hecho__marca">${ico('check')}</span><h2 class="hecho__titulo">Precio cambiado</h2><p class="hecho__sub">${esc(nombreCompleto(producto(pid)))}${v ? ', ' + esc(v.toLowerCase()) + ',' : ''} ahora cuesta <span class="hecho__precio">${precio(pid, v, 'precio--antes-al-lado')}</span></p></div>
  <ul class="propagacion grupo grupo--hundido" aria-label="Dónde cambió">${fila('celular', 'garzon', 'Garzón', 'Al tomar el pedido')}${fila('qr', 'mesa', 'Carta de la mesa', 'La que abre el cliente con el QR')}${fila('caja', 'caja', 'Caja', 'Mostrador, teléfono y retiro')}${fila('mundo', 'web', 'Página web', 'Pedidos para retirar')}</ul><footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="cerrarHoja">Listo</button></footer>`);
}

export const tarjetaPromo = (p, s) => `<div class="portada">${portada(p, s, 'Promo de hoy')}</div>`;
function vPromo() {
  const s = T.s, p = (ui.promo ||= { ...s.promo }), normal = precioDe(s, L, p.pid, p.var), ahorro = normal - p.precio, igual = ['activa', 'pid', 'var', 'precio', 'titulo', 'texto'].every(k => p[k] === s.promo[k]);
  return marco('promo', barraMarca('Promo del día', LISTAS.includes('web') ? 'Sale en la carta de la mesa y en la web' : 'Sale en la carta de la mesa'), `<main class="pantalla__cuerpo pantalla__cuerpo--con-pie-alto"><section class="apartado apartado--primero"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Así la ve el cliente</h2>${s.promo.ejemplo ? '<span class="ejemplo">Ejemplo</span>' : ''}</div>${tarjetaPromo(p, s)}</section>
  <section class="apartado formulario grupo"><label class="interruptor interruptor--fila"><input type="checkbox" data-i="promoActiva" ${p.activa ? 'checked' : ''}><span class="interruptor__riel"></span>Promo activa hoy</label>
  <label class="campo"><span>Producto</span><select data-i="promoProducto">${L.carta.map(c => `<optgroup label="${esc(c.corto)}">${c.productos.flatMap(x => Object.keys(x.precios).map(v => `<option value="${x.id}|${esc(v)}" ${x.id === p.pid && v === p.var ? 'selected' : ''}>${esc(x.nombre)}${v ? ' · ' + esc(v) : ''} (${clp(precioDe(s, L, x.id, v))})</option>`)).join('')}</optgroup>`).join('')}</select></label>
  <div class="campos-2"><label class="campo"><span>Precio de promo</span><input class="num" type="text" inputmode="numeric" data-i="promoPrecio" value="${clp(p.precio)}"></label><p class="vuelto">${ahorro > 0 ? 'El cliente ahorra' : 'Debe ser menor a'}<strong class="num">${clp(ahorro > 0 ? ahorro : normal)}</strong></p></div>
  <label class="campo"><span>Título</span><input type="text" maxlength="40" data-i="promoTitulo" value="${esc(p.titulo)}"></label><label class="campo"><span>Texto corto</span><textarea rows="2" maxlength="90" data-i="promoTexto">${esc(p.texto)}</textarea></label></section></main>`,
  `<div class="pie-fijo pie-fijo--sobre-pestanas"><button class="btn btn--principal btn--grande" type="button" data-a="publicarPromo" ${igual || ahorro <= 0 || !p.precio ? 'disabled' : ''}>${igual && ui.promoLista > Date.now() - 4000 ? 'Publicada' : p.activa ? 'Publicar la promo' : 'Guardar sin promo'}</button></div>`);
}
const vista = () => `${{ equipo: vEquipo, carta: vCarta, promo: vPromo }[location.hash.slice(1)]?.() || vVentas()}<div class="velo ${H.abierta ? 'es-abierta' : ''}" data-k="velo" data-a="cerrarHoja"></div>${H.id === 'precio' ? hojaPrecio(H.d) : H.id === 'cambiado' ? hojaCambiado(H.d) : ''}`;

if (document.body.dataset.pantalla === 'dueno') {
  document.body.className = 'esquema-oscuro';
  arrancar('dueno', {
    vista, cada: 15000,
    hechos: {
      qrDirecto(v, i) { sonar.interruptor(i.checked); T.emitir('ajuste', { qrDirecto: i.checked }); },
      periodo({ v }) { sonar.toque(); ui.dias = v; repintar(); },
      compartir() { const t = resumen(); if (navigator.share) navigator.share({ text: t }).catch(() => {}); else navigator.clipboard?.writeText(t).then(() => { ui.copiado = Date.now(); repintar(); setTimeout(repintar, 3100); }, () => {}); },
      busca(v) { ui.busca = v; repintar(); },
      contado(v, i) { i.value = ui.contado = pesos(v); repintar(); },
      cerrarCaja() { T.emitir('cierre', { contado: num(ui.contado), esperado: reporte(T.s, L).efectivoEsperado }); ui.recontar = false; const c = T.s.cierre; if (c.contado === c.esperado) { sonar.pagado(); celebrar('.cuadre__resultado'); } else sonar.error(); },
      recontar() { ui.recontar = true; ui.contado = ''; repintar(); },
      agotado(v, i) { sonar.interruptor(i.checked); T.emitir('agotado', { pid: i.dataset.p, si: !i.checked }); },
      abrirPrecio({ p, v }) { abrirHoja('precio', { pid: p, v: v || '', nuevo: '' }); },
      tecla({ t }) { H.d.nuevo = t === '<' ? H.d.nuevo.slice(0, -1) : String(num((H.d.nuevo + t).slice(0, 7)) || ''); H.d.tecleo = Date.now(); setTimeout(repintar, 1200); sonar.toque(); repintar(); },
      cambiarPrecio() { const { pid, v, nuevo } = H.d; T.emitir('precio', { pid, var: v, precio: num(nuevo) }); sonar.precio(); abrirHoja('cambiado', { pid, v }); },
      promoActiva(v, i) { sonar.interruptor(i.checked); ui.promo.activa = i.checked; repintar(); },
      promoProducto(v) { const [pid, va] = v.split('|'), x = producto(pid), n = precioDe(T.s, L, pid, va); Object.assign(ui.promo, { pid, var: va, precio: Math.round((n * 0.85) / 100) * 100, titulo: (nombreCompleto(x) + (va ? ' ' + va.toLowerCase() : '')).slice(0, 40), texto: (x.desc || '').slice(0, 90) }); const t = document.querySelector('[data-i=promoTexto]'); if (t) t.value = ui.promo.texto; repintar(); },
      promoPrecio(v, i) { i.value = pesos(v); ui.promo.precio = num(v); repintar(); },
      promoTitulo(v) { ui.promo.titulo = v; repintar(); }, promoTexto(v) { ui.promo.texto = v; repintar(); },
      publicarPromo() { T.emitir('promo', { ...ui.promo }); ui.promoLista = Date.now(); sonar.pagado(); repintar(); setTimeout(repintar, 4100); },
    },
    alCambiar(s, q) { if (q.reinicio || q.nuevos?.some(o => o.k === 'promo')) ui.promo = null; if (q.reinicio) { ui.contado = ''; ui.recontar = false; H.id = null; H.abierta = false; } },
  });
}
