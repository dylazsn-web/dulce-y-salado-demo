import { L, T, esc, clp, ico, H, hoja, hojaProducto, abrirHoja, cerrarHoja, arrancar, repintar, celebrar, botonModo, botonSonido, sello, categorias, buscador, precioDeHoy, borrador, accionesPedido, accionesCobro, cobro, calcularCobro, htmlPartes, segmento, conVar, plural, producto, cantidad, precuenta, imprimirPapel, iconoMedio, nombreCompleto } from './piezas.js';
import { avisosActivos, avisoAtrasado, textoAviso, itemsDe, totales, reporte, minutos, promoVale } from './nucleo.js';
import { $, sonar, vibrar, destello, hora, sinTildes } from './base.js';

const ui = { tipo: 'mostrador', nombre: '', tel: '', hora: '', cat: L.carta[0].id, busca: '', sel: null, cobro: null, gasto: { monto: '', motivo: '' }, contado: '' };
let b; const B = () => (b ||= borrador('demo:caja'));
const num = t => +String(t).replace(/\D/g, '') || 0, pesos = v => { const d = String(v).replace(/\D/g, '').slice(0, 7); return d ? clp(+d) : ''; }, may = t => t[0].toUpperCase() + t.slice(1);
const dentroDe = min => { const d = new Date(Date.now() + min * 60000); d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5); return hora(d); };
const TIPOS = [['mostrador', 'caja', 'Mostrador'], ['telefono', 'telefono', 'Teléfono'], ['retiro', 'bolsa', 'Retiro']];
const quien = c => (c.mesa ? 'Mesa ' + c.mesa : c.nombre || { web: 'Pedido web', telefono: 'Teléfono' }[c.canal] || 'Mostrador');
const medioDe = id => L.medios.find(m => m.id === id)?.nombre;

function izquierda(s, ahora) {
  const avisos = avisosActivos(s), abiertas = Object.values(s.cuentas).filter(c => !c.cerrada && totales(s, c).falta > 0), pide = c => c.mesa && s.avisos[c.mesa + '|cuenta'] && !s.avisos[c.mesa + '|cuenta'].fin;
  abiertas.sort((x, y) => !!pide(y) - !!pide(x) || !!x.mesa - !!y.mesa || x.abierta - y.abierta);
  const pagadas = Object.values(s.cuentas).filter(c => c.cerrada && !c.anulada).sort((x, y) => y.cerrada - x.cerrada).slice(0, 4);
  return `${avisos.length ? `<h2 class="rotulo rotulo--s">Avisos de las mesas</h2>${avisos.map(a => { const rojo = avisoAtrasado(a, ahora); return `<article class="aviso ${rojo ? 'es-urgente' : ''} ${a.tomado ? 'es-tomado' : ''}" data-k="a${a.id}">${ico(a.tomado ? 'check' : rojo ? 'alerta' : 'campana', 'aviso__ico')}<div><h3 class="aviso__mesa">Mesa ${a.mesa}<span class="aviso__hace num">${a.tomado ? esc(a.por) + ' va' : 'hace ' + minSeg(ahora - a.ms)}</span></h3><p class="aviso__motivo">${esc(may(textoAviso(L, a)))}${rojo ? '. Nadie lo ha tomado.' : ''}</p></div>${a.tomado ? '' : `<button class="btn btn--principal" type="button" data-a="voy" data-key="${a.key}">Lo veo yo</button>`}</article>`; }).join('')}` : ''}
  <h2 class="rotulo rotulo--s">Por cobrar <span class="rotulo__bajada">${plural(abiertas.length, 'cuenta', 'cuentas')}</span></h2>
  ${abiertas.map(c => { const av = pide(c), t = totales(s, c), ped = s.pedidos[c.pedidos[0]], listo = !c.mesa && c.pedidos.every(p => Object.values(s.pedidos[p].est).every(e => ['lista', 'entregada'].includes(e.a))); return `<button class="por-cobrar ${ui.sel === c.id ? 'es-activa' : ''}" type="button" data-k="${c.id}" data-a="elegir" data-c="${c.id}" aria-pressed="${ui.sel === c.id}"><span class="por-cobrar__quien">${esc(quien(c))}</span><span class="por-cobrar__total num">${clp(t.falta)}</span><span class="por-cobrar__nota estado ${av ? 'es-cocina' : listo ? 'es-listo' : ''}">${ico(av ? 'recibo' : listo ? 'check' : c.mesa ? 'reloj' : c.canal === 'web' ? 'mundo' : 'bolsa', 'ico--s')}${av ? 'Pidió ' + esc(textoAviso(L, s.avisos[c.mesa + '|cuenta'])) : listo ? 'Listo para retirar' : c.mesa ? (minutos(c.abierta, ahora) ? `Abierta hace ${minutos(c.abierta, ahora)} min` : 'Abierta recién') : [ped.hora ? 'Retira ' + esc(ped.hora) : '', c.canal === 'web' ? 'pedido web' : 'en cocina'].filter(Boolean).join(' · ')}</span></button>`; }).join('') || '<p class="caja__vacio">No hay cuentas por cobrar.</p>'}
  ${pagadas.length ? `<h2 class="rotulo rotulo--s">Pagadas recién</h2><div class="grupo">${pagadas.map(c => `<button class="pagada-fila" type="button" data-k="p${c.id}" data-a="elegir" data-c="${c.id}"><b>${esc(quien(c))}</b><b class="num">${clp(totales(s, c).total)}</b><small>${hora(c.cerrada)} · ${[...new Set(c.pagos.map(p => medioDe(p.medio).toLowerCase()))].join(' y ')}</small></button>`).join('')}</div>` : ''}`;
}
const minSeg = ms => { const x = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };

function centro(s) {
  const q = sinTildes(ui.busca.trim()), cats = (q ? L.carta : L.carta.filter(c => c.id === ui.cat)), ps = cats.flatMap(c => c.productos).filter(p => !q || sinTildes(nombreCompleto(p)).includes(q));
  return `<h2 class="rotulo rotulo--s">Pedido nuevo</h2>${segmento(TIPOS.map(([v, i, t]) => ({ v, html: ico(i, 'ico--s') + t })), ui.tipo, 'tipo', 'Tipo de pedido', 'segmento--fila')}
  <div class="campos-2" style="margin-top:10px"><label class="campo"><span>Nombre</span><input type="text" data-i="nombre" maxlength="30" placeholder="${ui.tipo === 'mostrador' ? 'Opcional' : 'Quién retira'}" autocomplete="off" value="${esc(ui.nombre)}"></label>${ui.tipo === 'mostrador' ? '' : `<label class="campo"><span>Retira a las</span><input class="num" type="time" data-i="hora" value="${esc(ui.hora)}"></label>`}</div>
  ${buscador(ui.busca)}${categorias(q ? '' : ui.cat, B().deCat)}
  <div class="productos-rejilla">${ps.map(p => { const vs = Object.keys(p.precios), ag = s.agotados[p.id], n = B().cuantos(i => i.pid === p.id); return `<button class="producto-tecla ${n ? 'es-elegido' : ''} ${ag ? 'es-agotado' : ''}" type="button" data-k="${p.id}" data-a="agregar" data-p="${p.id}" ${n ? `data-cant="${n}"` : ''} ${ag ? 'disabled' : ''}><span class="producto-tecla__nombre">${esc(q ? nombreCompleto(p) : p.nombre)}</span><span class="producto-tecla__precio num">${ag ? 'Agotado' : vs.map(v => (v ? v + ' ' : '') + clp(precioDeHoy(p.id, v)) + (promoVale(s, L, p.id, v) ? ' promo' : '')).join(' · ')}</span></button>`; }).join('') || `<p class="caja__vacio">Nada en la carta con «${esc(ui.busca)}».</p>`}</div>`;
}

function derecha(s) {
  const c = s.cuentas[ui.sel]; if (c) return c.cerrada ? pagada(s, c) : cuenta(s, c);
  const it = B().items, ok = it.length && (ui.tipo === 'mostrador' || ui.nombre.trim());
  return `<h2 class="rotulo rotulo--s">${esc(ui.nombre.trim() || TIPOS.find(t => t[0] === ui.tipo)[2])} ${ui.tipo !== 'mostrador' && ui.hora ? `<span class="rotulo__bajada num">retira ${esc(ui.hora)}</span>` : ''}</h2>
  ${it.length ? `<ul class="lista grupo grupo--hundido">${it.map(i => { const p = producto(i.pid); return `<li class="producto es-elegido" data-k="${i.lid}"><button class="producto__toque" type="button" data-a="editar" data-l="${i.lid}"><span class="producto__nombre">${esc(nombreCompleto(p))}${i.var ? ', ' + esc(i.var.toLowerCase()) : ''}</span><span class="producto__precio num">${clp(i.cant * precioDeHoy(i.pid, i.var))}</span></button><div class="producto__pie"><button class="nota-boton" type="button" data-a="editar" data-l="${i.lid}">${ico('lapiz', 'ico--s')}${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : 'Personalizar'}</button>${cantidad(i.cant, `data-l="${i.lid}"`)}</div></li>`; }).join('')}</ul>` : '<p class="caja__vacio">Toque los productos para armar el pedido, o elija una cuenta de la izquierda para cobrarla.</p>'}
  <div class="caja__cobro-pie">${it.length ? `<p class="suma__fila suma__fila--total"><span>Total</span><span class="num" data-k="t${B().total()}">${clp(B().total())}</span></p>` : ''}
  <button class="btn btn--principal btn--grande" type="button" data-a="enviar" data-v="cobrar" ${ok ? '' : 'disabled'}>Enviar a cocina y cobrar</button><button class="btn btn--suave" type="button" data-a="enviar" ${ok ? '' : 'disabled'}>Enviar, paga al retirar</button>${it.length && !ok ? '<p class="caja__sub">Falta el nombre de quien retira.</p>' : ''}</div>`;
}
const detalle = (s, c) => `<ul class="lista grupo grupo--hundido">${itemsDe(s, c).filter(i => !i.quitado).map(i => `<li class="fila fila--compacta"><span class="fila__cant num">${i.cant}</span><p class="fila__nombre">${esc(i.cocina)}${i.var ? ', ' + esc(i.var.toLowerCase()) : ''} ${i.nota ? `<span class="nota">${esc(i.nota)}</span>` : ''}</p><span class="fila__precio num">${clp(i.cant * i.precio)}</span></li>`).join('')}</ul>`;
const cab = (c, sub) => `<div class="hoja__cab" style="margin:0"><div><h2 class="hoja__titulo">${esc(quien(c))}</h2><p class="hoja__sub">${sub}</p></div><button class="glifo glifo--suave" type="button" data-a="soltar" aria-label="Cerrar esta cuenta">${ico('x')}</button></div>`;
function cuenta(s, c) {
  if (ui.cobro?.cuenta !== c.id) ui.cobro = cobro(c); const q = ui.cobro, k = calcularCobro(q), p = s.pedidos[c.pedidos[0]];
  return `${cab(c, c.mesa ? esc(p.por || '') : [p.hora ? 'Retira ' + esc(p.hora) : '', { web: 'pedido web', telefono: 'por teléfono' }[c.canal]].filter(Boolean).join(' · ') || 'Pedido de mostrador')}${detalle(s, c)}
  ${c.mesa ? `<div class="suma grupo grupo--hundido"><div class="suma__fila">${c.pagadas ? '<span>Propina</span>' : `<button class="interruptor" type="button" role="switch" aria-checked="${q.propina}" data-a="propina"><input type="checkbox" tabindex="-1" aria-hidden="true" ${q.propina ? 'checked' : ''}><span class="interruptor__riel"></span>Propina sugerida ${L.propina}%</button>`}<span class="num">${clp(k.propina)}</span></div></div>` : ''}
  <p class="suma__fila suma__fila--total"><span>${k.pagado ? 'Falta' : 'Total'}</span><span class="num">${clp(k.falta)}</span></p>
  ${c.pagadas ? '' : segmento([1, 2, 3, 4].map(v => ({ v, html: v === 1 ? 'Sin dividir' : 'En ' + v })), q.n, 'dividir', 'Dividir la cuenta')}
  <section class="bloque" aria-label="Pagos">${htmlPartes(q, k)}</section>
  <div class="caja__cobro-pie"><button class="btn btn--principal btn--grande" type="button" data-a="cobrar" ${k.queda > 0 ? 'disabled' : ''}>${k.queda > 0 ? `Faltan ${clp(k.queda)}` : `Cobrar${k.n > 1 ? ' parte ' + k.parte : ''} <span class="num">${clp(k.esta)}</span>`}</button><button class="btn btn--suave" type="button" data-a="precuenta" data-c="${c.id}">${ico('impresora', 'ico--s')}Imprimir precuenta</button></div>`;
}
function pagada(s, c) {
  const t = totales(s, c), pend = !c.mesa && c.pedidos.some(p => Object.values(s.pedidos[p].est).some(e => e.a !== 'entregada'));
  return `${cab(c, `Pagada a las ${hora(c.cerrada)}`)}<div class="hecho" role="status"><span class="hecho__marca">${ico('check')}</span><h2 class="hecho__titulo num">${clp(t.total)}</h2><p class="hecho__sub">${c.propina ? `Con ${clp(c.propina)} de propina. ` : ''}La boleta se emite como siempre.</p></div>
  <h3 class="rotulo rotulo--s">Cómo pagó</h3><div class="grupo grupo--hundido">${c.pagos.map((p, i) => `<button class="pagada-fila" type="button" data-a="abrirPago" data-c="${c.id}" data-n="${i}"><b>${esc(medioDe(p.medio))}</b><b class="num">${clp(p.monto)}</b><small>${p.antes ? `Antes decía ${medioDe(p.antes.at(-1).medio).toLowerCase()}. ` : ''}Toque para corregir</small></button>`).join('')}</div>
  <div class="caja__cobro-pie">${pend ? `<button class="btn btn--ok btn--grande" type="button" data-a="entregado" data-c="${c.id}">Entregado al cliente</button>` : ''}<button class="btn btn--principal btn--grande" type="button" data-a="soltar">Pedido nuevo</button></div>`;
}

function hojas(s) {
  const g = ui.gasto, r = reporte(s, L);
  if (H.id === 'producto') return hojaProducto(H.d);
  if (H.id === 'pago') { const c = s.cuentas[H.d.c], p = c.pagos[H.d.n]; return hoja('Corregir el pago', `${esc(quien(c))} · <span class="num">${clp(p.monto)}</span>. Queda anotado quién y cuándo.`, `<ul class="grupo grupo--hundido">${L.medios.map(m => `<li><button class="accion-fila" type="button" data-a="cambiarPago" data-v="${m.id}" ${m.id === p.medio ? 'disabled' : ''}>${ico(iconoMedio[m.id])}<span><b>${esc(m.nombre)}</b><small>${m.id === p.medio ? 'Así está ahora' : 'Cambiar a este medio'}</small></span>${ico(m.id === p.medio ? 'check' : 'chev-der')}</button></li>`).join('')}</ul>`); }
  if (H.id === 'gasto') return hoja('Anotar un gasto', 'Sale del efectivo de la caja.', `<label class="campo"><span>Monto</span><input class="num" type="text" inputmode="numeric" data-i="gMonto" placeholder="$0" value="${g.monto}"></label><div class="hoja__grupo"><h3>En qué</h3><div class="opciones">${L.gastosRapidos.map(x => `<button class="opcion" type="button" data-a="motivo" data-v="${esc(x)}" aria-pressed="${g.motivo === x}">${esc(x)}${ico('check')}</button>`).join('')}</div></div><label class="campo hoja__grupo"><span>Otro motivo</span><input type="text" maxlength="40" data-i="gMotivo" placeholder="Escríbalo aquí" autocomplete="off" value="${L.gastosRapidos.includes(g.motivo) ? '' : esc(g.motivo)}"></label>
    ${s.gastos.some(x => !x.anulado) ? `<h3 class="rotulo rotulo--s">Gastos de hoy</h3><ul class="grupo grupo--hundido">${s.gastos.filter(x => !x.anulado).map(x => `<li class="fila fila--compacta" data-k="${x.id}"><span class="fila__cant num">${hora(x.ms)}</span><p class="fila__nombre">${esc(x.motivo)}</p><span class="fila__precio num">${clp(x.monto)}</span><button class="glifo glifo--suave" type="button" data-a="quitarGasto" data-g="${x.id}" aria-label="Quitar este gasto">${ico('basura')}</button></li>`).join('')}</ul>` : ''}
    <footer class="hoja__pie"><button class="btn btn--principal btn--grande" type="button" data-a="anotarGasto" ${num(g.monto) && g.motivo.trim() ? '' : 'disabled'}>Anotar gasto</button></footer>`);
  if (H.id === 'cierre') { const cerr = s.cierre, cont = cerr ? cerr.contado : num(ui.contado), esp = cerr ? cerr.esperado : r.efectivoEsperado, dif = cont - esp, hay = cerr || ui.contado;
    return hoja('Cerrar caja', 'Cuente el efectivo del cajón.', `<div class="grupo grupo--hundido suma"><p class="suma__fila"><span>Con que partió</span><span class="num">${clp(L.fondoCaja)}</span></p><p class="suma__fila"><span>Efectivo recibido</span><span class="num">${clp(r.medios.efectivo)}</span></p><p class="suma__fila"><span>Gastos</span><span class="num">−${clp(r.gastos)}</span></p><p class="suma__fila suma__fila--total"><span>Debería haber</span><span class="num">${clp(esp)}</span></p></div>
    <label class="campo hoja__grupo"><span>Efectivo contado</span><input class="num" type="text" inputmode="numeric" data-i="contado" placeholder="$0" value="${cerr ? clp(cont) : ui.contado}" ${cerr ? 'readonly' : ''}></label>
    ${hay ? `<p class="cuadre__resultado ${dif ? 'es-descuadre' : ''}" role="status">${dif ? `${ico('alerta')}${dif > 0 ? 'Sobran' : 'Faltan'}<b class="num">${clp(Math.abs(dif))}</b>` : `${ico('check')}Caja cuadrada<b class="num">$0</b>`}</p>` : ''}
    ${!cerr && r.abiertas ? `<p class="pie-de-grupo">Ojo: ${r.abiertas === 1 ? 'queda 1 cuenta abierta' : `quedan ${r.abiertas} cuentas abiertas`} por ${clp(r.porCobrar)}.</p>` : ''}<p class="pie-de-grupo">Incluye ventas de ejemplo.</p>
    <footer class="hoja__pie">${cerr ? `<button class="btn btn--suave btn--grande" type="button" data-a="cerrarHoja">Cerrada a las ${hora(cerr.ms)}</button>` : `<button class="btn btn--principal btn--grande" type="button" data-a="cerrarCaja" ${hay ? '' : 'disabled'}>Cerrar caja</button>`}</footer>`); }
  return '';
}
function vista() {
  const s = T.s, r = reporte(s, L);
  return `<div class="pantalla" data-k="caja"><header class="barra barra--cocina barra--caja">${sello('sello sello--s')}<div class="barra__textos"><h1 class="barra__titulo">Caja</h1><p class="barra__sub num">Efectivo ${clp(r.efectivoEsperado)} · con datos de ejemplo</p></div><button class="btn btn--suave btn--capsula" type="button" data-a="gasto">${ico('efectivo', 'ico--s')}Gasto</button><button class="btn btn--suave btn--capsula" type="button" data-a="cierre">${ico('caja', 'ico--s')}Cerrar caja</button><p class="barra__reloj num">${hora(Date.now())}</p>${botonSonido()}${botonModo()}</header>
  <main class="caja"><section class="caja__col" aria-label="Cuentas y avisos">${izquierda(s, Date.now())}</section><section class="caja__col" aria-label="Tomar pedido">${centro(s)}</section><section class="caja__col caja__col--cobro" aria-label="Cuenta y cobro">${derecha(s)}</section></main></div>
  <div class="velo ${H.abierta ? 'es-abierta' : ''}" data-k="velo" data-a="cerrarHoja"></div>${hojas(s)}`;
}

const YO = 'Caja'; document.body.className = 'esquema-claro pantalla-fija';
const verCobro = () => { if (innerWidth < 1100) setTimeout(() => $('.caja__col--cobro').scrollIntoView({ behavior: 'smooth' }), 60); };
arrancar('caja', {
  vista, cada: 1000,
  hechos: {
    ...accionesPedido(B), ...accionesCobro(() => ui.cobro, c => { if (c.cerrada) { ui.cobro = null; celebrar(); } repintar(); }),
    agregar(d) { ui.sel = null; accionesPedido(B).agregar(d); },
    tipo({ v }) { sonar.toque(); ui.tipo = v; ui.sel = null; if (v !== 'mostrador' && !ui.hora) ui.hora = dentroDe(25); repintar(); },
    nombre(v) { ui.nombre = v; repintar(); }, hora(v) { ui.hora = v; repintar(); },
    cat({ c }) { sonar.toque(); ui.cat = c; ui.busca = ''; const i = $('.buscador input'); if (i) i.value = ''; repintar(); }, busca(v) { ui.busca = v; repintar(); },
    elegir({ c }) { sonar.toque(); ui.sel = ui.sel === c ? null : c; ui.cobro = null; repintar(); verCobro(); }, soltar() { sonar.toque(); ui.sel = null; repintar(); },
    enviar({ v }) {
      if (B().sinAgotados().length || !B().items.length) return repintar();
      const o = T.emitir('pedido', { canal: ui.tipo, nombre: ui.nombre.trim(), hora: ui.tipo === 'mostrador' ? '' : ui.hora, por: YO, items: B().paraEnviar() });
      B().vaciar(); Object.assign(ui, { nombre: '', hora: ui.tipo === 'mostrador' ? '' : dentroDe(25), busca: '', sel: v ? 'c-' + o.id : null }); for (const i of document.querySelectorAll('.caja input')) i.blur(); sonar.enviar(); repintar(); if (v) verCobro();
    },
    precuenta({ c }) { imprimirPapel(precuenta(T.s.cuentas[c])); },
    voy({ key }) { sonar.listo(); T.emitir('voy', { key, aviso: T.s.avisos[key].id, por: YO }); },
    entregado({ c }) { sonar.listo(); for (const p of T.s.cuentas[c].pedidos) for (const e in T.s.pedidos[p].est) T.emitir('estacion', { pedido: p, est: e, a: 'entregada' }); },
    abrirPago({ c, n }) { abrirHoja('pago', { c, n: +n }); }, cambiarPago({ v }) { T.emitir('cambiarPago', { cuenta: H.d.c, i: H.d.n, medio: v, por: YO }); sonar.listo(); cerrarHoja(false); },
    gasto() { ui.gasto = { monto: '', motivo: '' }; abrirHoja('gasto'); }, gMonto(v, i) { i.value = ui.gasto.monto = pesos(v); repintar(); }, gMotivo(v) { ui.gasto.motivo = v; repintar(); }, motivo({ v }) { sonar.toque(); ui.gasto.motivo = v; repintar(); },
    anotarGasto() { T.emitir('gasto', { monto: num(ui.gasto.monto), motivo: ui.gasto.motivo.trim(), por: YO }); sonar.listo(); cerrarHoja(false); }, quitarGasto({ g }) { sonar.quitar(); T.emitir('quitarGasto', { gasto: g }); },
    cierre() { abrirHoja('cierre'); }, contado(v, i) { i.value = ui.contado = pesos(v); repintar(); },
    cerrarCaja() { T.emitir('cierre', { contado: num(ui.contado), esperado: reporte(T.s, L).efectivoEsperado }); const c = T.s.cierre; if (c.contado === c.esperado) { sonar.pagado(); celebrar('.cuadre__resultado'); } else sonar.error(); },
  },
  alCambiar(s, q) {
    if (q.reinicio) { b = null; Object.assign(ui, { sel: null, cobro: null, nombre: '', contado: '' }); H.id = null; H.abierta = false; }
    if (!q.remoto) return;
    for (const o of q.nuevos || []) { if (Date.now() - o.ms > 60000) continue; if (o.k === 'pedido' && o.canal === 'web') { sonar.llamado(); vibrar(200); destello(); } if (o.k === 'aviso' && o.tipo === 'cuenta' && s.avisos[o.mesa + '|cuenta']?.id === o.id) sonar.llamado(); }
  },
});
