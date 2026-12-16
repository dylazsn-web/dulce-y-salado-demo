import { L, T, esc, clp, ico, H, hoja, abrirHoja, cerrarHoja, arrancar, repintar, celebrar, barraMarca, portada, foto, fotoPlato, sello, rotulo, precio, precioDeHoy, buscador, producto, img, nombreCompleto, plural, LISTAS } from './piezas.js';
import { reporte, precioDe, precioBase } from './nucleo.js';
import { hoy, sinTildes, sonar, hora } from './base.js';

const ui = { busca: '', contado: '', recontar: false, promo: null, promoLista: 0 };
const num = t => +String(t).replace(/\D/g, '') || 0, pesos = v => { const d = String(v).replace(/\D/g, '').slice(0, 7); return d ? clp(+d) : ''; };
const may = t => t[0].toUpperCase() + t.slice(1);
const TABS = [['', 'grafico', 'Ventas'], ['carta', 'carta', 'Carta'], ['promo', 'etiqueta', 'Promo']];
const marco = (k, cab, cuerpo, pie = '') => `<div class="pantalla" data-k="${k}">${cab}${cuerpo}${pie}<nav class="pestanas" aria-label="Secciones">${TABS.map(([h, i, t]) => `<a class="pestana" href="#${h}" ${location.hash.slice(1) === h ? 'aria-current="page"' : ''}>${ico(i)}${t}</a>`).join('')}</nav></div>`;

function vVentas() {
  const s = T.s, r = reporte(s, L), hs = Object.keys(r.horas).map(Number), de = Math.min(...hs), a = Math.max(...hs), rango = Array.from({ length: a - de + 1 }, (_, i) => de + i), max = Math.max(...Object.values(r.horas)), mil = n => (n / 1000).toFixed(1).replace('.', ',');
  const mejor = rango.find(h => r.horas[h] === max), tops = [...r.top].sort((x, y) => y.total - x.total).slice(0, 5), rec = Object.values(r.medios).reduce((x, y) => x + y, 0), orden = [...L.medios].sort((x, y) => r.medios[y.id] - r.medios[x.id]), pct = m => (m === orden.at(-1).id ? 100 - orden.slice(0, -1).reduce((t, x) => t + pct(x.id), 0) : Math.round((r.medios[m] / rec) * 100));
  const cerr = s.cierre && !ui.recontar ? s.cierre : null, cont = cerr ? cerr.contado : num(ui.contado), esp = cerr ? cerr.esperado : r.efectivoEsperado, dif = cont - esp, hay = cerr || ui.contado;
  return marco('ventas', barraMarca('Hoy', may(hoy())), `<main class="pantalla__cuerpo pantalla__cuerpo--con-pie">
  <section class="venta-hoy" aria-label="Ventas de hoy"><p class="venta-hoy__cab"><span>Ventas de hoy</span><span class="ejemplo">Datos de ejemplo</span></p><p class="venta-hoy__total num" data-cifra="ventas" data-sube="${r.ventas}">${clp(r.ventas)}</p><p class="venta-hoy__nota num">${r.vivas ? 'Incluye ' + plural(r.vivas, 'cuenta', 'cuentas') + ' de esta demo' : 'Un día de ejemplo'}</p>
  <div class="grafico grupo"><p class="grafico__cab"><span>Por hora</span><span>Mejor hora: <b class="num">${mejor} a ${mejor + 1} h</b></span></p><div class="horas" role="img" aria-label="Ventas por hora. La mejor hora fue de ${mejor} a ${mejor + 1}, con ${clp(max)}.">${rango.map((h, i) => `<div class="horas__barra ${h === mejor ? 'es-mayor' : ''}" style="--v:${Math.round(((r.horas[h] || 0) / max) * 84)};--i:${i}"><i></i>${h === mejor ? `<b class="num">${clp(max)}</b>` : ''}</div>`).join('')}</div><div class="horas__eje num" aria-hidden="true" style="grid-template-columns:repeat(${rango.length},minmax(0,1fr))">${rango.map(h => `<span>${h}</span>`).join('')}</div></div>
  <dl class="venta-hoy__hechos"><div class="grupo"><dt>Cuentas cerradas</dt><dd class="num" data-cifra="cuentas" data-fmt="n" data-sube="${r.cuentas}">${r.cuentas}</dd></div><div class="grupo"><dt>Promedio por cuenta</dt><dd class="num" data-cifra="promedio" data-sube="${r.promedio}">${clp(r.promedio)}</dd></div></dl></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Lo más vendido</h2><p class="seccion-cab__lado">por plata que dejó</p></div><ol class="grupo">${tops.map((t, i) => `<li class="ranking__fila" data-k="${t.pid}"><span class="ranking__foto">${fotoPlato(producto(t.pid))}</span><p class="ranking__nombre">${esc(t.nombre)}<small>${esc(producto(t.pid).catNombre)} · ${plural(t.cant, 'unidad', 'unidades')}</small></p><p class="ranking__dato num"><b>${clp(t.total)}</b></p><span class="ranking__barra" style="--v:${Math.round((t.total / tops[0].total) * 100)};--i:${i}"><i></i></span></li>`).join('')}</ol><p class="pie-de-grupo">Fotos referenciales, una por categoría.</p></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Cómo pagaron</h2></div><div class="grupo medios"><div class="medios-barra" aria-hidden="true">${orden.map(m => `<i class="es-${m.id}" style="--v:${pct(m.id)}"></i>`).join('')}</div><ul>${orden.map(m => `<li class="medios__fila"><span class="medios__clave es-${m.id}"></span>${esc(m.nombre)}<span class="num">${pct(m.id)}%</span><b class="num">${clp(r.medios[m.id])}</b></li>`).join('')}</ul></div></section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Caja</h2>${r.porCobrar ? `<p class="seccion-cab__lado num">${clp(r.porCobrar)} por cobrar</p>` : ''}</div><div class="pase ${hay ? (dif ? 'es-descuadre' : 'es-cuadrada') : ''}"><p class="pase__cab">${sello('sello sello--s')}<span>Caja de hoy</span><span class="pase__estado">${cerr ? 'Cerrada ' + hora(cerr.ms) : 'Abierta'}</span></p><div class="cuadre__fila cuadre__fila--esperado"><span>Efectivo esperado</span><b class="num">${clp(esp)}</b><small>${clp(L.fondoCaja)} de inicio + ${clp(esp - L.fondoCaja + r.gastos)} recibido${r.gastos ? ` − ${clp(r.gastos)} en gastos` : ''}</small></div>
  <label class="cuadre__fila"><span>Efectivo contado</span><input class="num" type="text" inputmode="numeric" data-i="contado" placeholder="$0" value="${cerr ? clp(cont) : ui.contado}" ${cerr ? 'readonly' : ''} aria-label="Efectivo contado"></label>
  ${hay ? `<p class="cuadre__resultado ${dif ? 'es-descuadre' : ''}" role="status">${dif ? `${ico('alerta')}${dif > 0 ? 'Sobran' : 'Faltan'}<b class="num">${clp(Math.abs(dif))}</b>` : `${ico('check')}Caja cuadrada<b class="num">$0</b>`}</p>` : '<p class="pase__ayuda">Cuente el efectivo y escríbalo para cuadrar.</p>'}</div>${!cerr && r.abiertas ? `<p class="pie-de-grupo">Ojo: ${r.abiertas === 1 ? 'queda 1 cuenta abierta' : `quedan ${r.abiertas} cuentas abiertas`} por ${clp(r.porCobrar)}.</p>` : ''}
  ${cerr ? `<p class="pie-de-grupo">Caja cerrada a las ${hora(cerr.ms)}.</p><button class="btn btn--suave btn--grande btn--bloque" type="button" data-k="rec" data-a="recontar">Volver a contar</button>` : `<button class="btn btn--principal btn--grande btn--bloque" type="button" data-k="cer" data-a="cerrarCaja" ${hay ? '' : 'disabled'}>Cerrar caja</button>`}</section>
  <section class="apartado"><div class="seccion-cab"><h2 class="seccion-cab__titulo">Llamados de las mesas</h2></div><div class="respuesta grupo"><p class="respuesta__tiempo num">${r.respuesta >= 60 ? `${Math.floor(r.respuesta / 60)}<small>min</small>` : ''}${r.respuesta % 60}<small>s</small></p><p class="respuesta__texto">demora el garzón en tomar un llamado, en promedio.<br>${L.ejemplo.respuestas.length + (s.respuestas?.length || 0)} llamados hoy.</p></div></section></main>`);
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
const vista = () => `${{ carta: vCarta, promo: vPromo }[location.hash.slice(1)]?.() || vVentas()}<div class="velo ${H.abierta ? 'es-abierta' : ''}" data-k="velo" data-a="cerrarHoja"></div>${H.id === 'precio' ? hojaPrecio(H.d) : H.id === 'cambiado' ? hojaCambiado(H.d) : ''}`;

if (document.body.dataset.pantalla === 'dueno') {
  document.body.className = 'esquema-oscuro';
  arrancar('dueno', {
    vista,
    hechos: {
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
