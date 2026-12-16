import { H, L, T, abrirHoja, arrancar, botonModo, buscador, cerrarHoja, esc, hoja, ico, imprimir, mmss, nombreCompleto, ofrecerDeshacer, origen, otrasEstaciones, plural, repintar, sello } from './piezas.js';
import { comandas, minutos } from './nucleo.js';
import { audio, hora, noApagar, sinTildes, sonar, vibrar } from './base.js';

const ATRASO = 15; // minutos
const fija = L.estaciones.find(e => e.id === new URLSearchParams(location.search).get('estacion'));
const ui = { est: fija?.id || L.estaciones[0].id, busca: '' }, recien = new Map();

function tarjeta({ pedido: p, estado, desde, items }, est) {
  const ahora = Date.now(), min = minutos(desde, ahora), atraso = min >= ATRASO && estado !== 'lista', soloQuitado = items.every(i => i.quitado);
  const [cl, ic, t] = estado === 'lista' ? ['es-lista', 'check', p.mesa ? 'Lista, por llevar' : 'Lista, por retirar'] : atraso ? ['es-atrasada', 'alerta', 'Atrasada'] : estado === 'preparando' ? ['es-preparando', 'fuego', 'Preparando'] : p.agregado ? ['es-agregado', 'mas', 'Agregado'] : ['es-nueva', 'campana', 'Nueva'];
  const nueva = recien.get(p.id) > ahora - 8000, k = p.id + est;
  const b = soloQuitado ? `<button class="btn btn--suave" type="button" data-a="paso" data-p="${p.id}" data-e="${est}" data-v="entregada">Quitar de la pantalla</button>` : estado === 'nueva' ? `<button class="btn btn--inverso" type="button" data-a="paso" data-p="${p.id}" data-e="${est}" data-v="preparando">Empezar</button>` : estado === 'preparando' ? `<button class="btn btn--ok" type="button" data-a="paso" data-p="${p.id}" data-e="${est}" data-v="lista">Lista</button>` : `<button class="btn btn--suave" type="button" data-a="paso" data-p="${p.id}" data-e="${est}" data-v="entregada">Entregada</button>`;
  return `<article class="comanda ${cl} ${nueva ? 'recien-cambio' : ''}" data-k="${k}"><p class="comanda__estado">${ico(ic)}${t}<span class="comanda__min num">${min < 1 ? mmss(ahora - desde) : min + ' min'}</span></p>
  <header class="comanda__cab"><h3 class="comanda__mesa ${p.mesa ? '' : 'comanda__mesa--retiro'}"><small>${p.mesa ? 'Mesa' : 'Retiro'}</small><b class="num">${esc(p.mesa || p.nombre || 'Mostrador')}</b></h3><p class="comanda__quien num">${p.hora ? 'Retira ' + esc(p.hora) : esc(p.por || origen(p))}<br>${p.hora ? esc(origen(p)) : hora(desde)}</p></header>
  <ul class="comanda__items">${items.map(i => `<li class="comanda__item ${i.quitado ? 'es-quitado' : ''}"><span class="comanda__cant num">${i.cant}</span><span class="comanda__nombre">${esc(i.cocina)}</span>${i.var ? `<span class="comanda__var">${esc(i.var)}</span>` : ''}${i.quitado ? '<span class="comanda__quitado">Quitado por el garzón</span>' : `${i.editadoMs ? `<span class="comanda__cambio">${i.nota ? 'Cambió' : 'Cambió: va completo'}</span>` : ''}${i.nota ? `<strong class="comanda__nota">${ico('alerta', 'ico--l')}${esc(i.nota)}</strong>` : ''}`}</li>`).join('')}</ul>
  ${otrasEstaciones(p, est).length ? `<p class="comanda__resto">También lleva ${esc(otrasEstaciones(p, est).join(' y '))}</p>` : ''}
  <footer class="comanda__pie">${b}<button class="btn btn--suave btn--ico" type="button" data-a="imprimir" data-p="${p.id}" data-e="${est}" aria-label="Imprimir comanda">${ico('impresora')}</button></footer></article>`;
}
function vista() {
  const s = T.s, es = (fija ? [fija] : L.estaciones).map(e => ({ ...e, c: comandas(s, e.id) })), tot = new Set(es.flatMap(e => e.c.map(c => c.pedido.id + e.id))).size;
  const nAg = Object.values(s.agotados).filter(Boolean).length;
  const son = !audio.activo() ? `<button class="btn btn--principal btn--capsula" type="button" data-k="nos" data-a="sonido">${ico('sonido', 'ico--s')}Activar sonido</button>` : `<button class="btn btn--suave btn--capsula" type="button" data-k="son" data-a="silencio">${ico(audio.mudo() ? 'mudo' : 'sonido', 'ico--s')}${audio.mudo() ? 'Sonido apagado' : 'Sonido activado'}</button>`;
  return `<div class="pantalla" data-k="cocina"><header class="barra barra--cocina">${sello('sello sello--s')}<div class="barra__textos"><h1 class="barra__titulo">Cocina</h1><p class="barra__sub num">${plural(tot, 'comanda', 'comandas')}</p></div><button class="btn btn--suave btn--capsula" type="button" data-a="agotados">${ico('agotado', 'ico--s')}Agotados${nAg ? ` (${nAg})` : ''}</button>${son}<p class="barra__reloj num">${hora(Date.now())}</p>${botonModo()}</header>
  ${fija ? '' : `<div class="cocina-filtro"><div class="segmento" role="tablist" aria-label="Estación">${es.map(e => `<button type="button" role="tab" data-a="est" data-v="${e.id}" aria-selected="${ui.est === e.id}">${esc(e.nombre.split(' ')[0])}<span class="segmento__sub num">${e.c.length}</span></button>`).join('')}</div></div>`}
  <main class="tablero" ${fija ? 'data-una' : ''}>${es.map(e => `<section class="estacion ${ui.est === e.id ? 'es-activa' : ''}" data-k="${e.id}" aria-label="${esc(e.nombre)}"><header class="estacion__cab"><h2 class="estacion__nombre">${esc(e.nombre)}</h2><p class="estacion__cuenta num">${plural(e.c.length, 'comanda', 'comandas')}</p></header><div class="estacion__lista">${e.c.map(c => tarjeta(c, e.id)).join('') || '<p class="estacion__vacia">Todo al día.</p>'}</div></section>`).join('')}</main></div><div class="velo ${H.abierta ? 'es-abierta' : ''}" data-k="velo" data-a="cerrarHoja"></div>${H.id === 'agotados' ? hojaAgotados() : ''}`;
}
function hojaAgotados() {
  const s = T.s, q = sinTildes(ui.busca.trim()), ps = L.carta.flatMap(c => c.productos).filter(p => (q ? sinTildes(nombreCompleto(p)).includes(q) : s.agotados[p.id]));
  return hoja('Agotados', 'Lo que apague aquí se agota de inmediato en el garzón, la caja, la mesa y la web.', `${buscador(ui.busca, 'Buscar producto')}<ul class="grupo grupo--hundido agotados">${ps.slice(0, 12).map(p => `<li class="carta-admin__fila" data-k="${p.id}"><p class="carta-admin__nombre">${esc(nombreCompleto(p))}<small>${s.agotados[p.id] ? 'Agotado' : esc(p.catNombre || '')}</small></p><label class="interruptor"><input type="checkbox" data-i="agotado" data-p="${p.id}" ${s.agotados[p.id] ? '' : 'checked'} aria-label="${esc(p.nombre)}, hay"><span class="interruptor__riel"></span></label></li>`).join('') || `<li class="agotados__nada">${q ? 'Nada con ese nombre.' : 'Hoy no hay nada agotado. Busque un producto para marcarlo.'}</li>`}</ul>`);
}
document.body.className = 'esquema-oscuro pantalla-fija';
arrancar('cocina', {
  vista, cada: 1000,
  hechos: {
    sonido() { audio.despertar(); setTimeout(() => { sonar.comanda(); repintar(); }, 120); },
    agotados() { ui.busca = ''; abrirHoja('agotados'); },
    busca(v) { ui.busca = v; repintar(); },
    agotado(v, i) { sonar.interruptor(i.checked); T.emitir('agotado', { pid: i.dataset.p, si: !i.checked }); },
    est({ v }) { ui.est = v; repintar(); },
    paso({ p, e, v }) { const x = T.s.pedidos[p], era = x.est[e].a, q = x.mesa ? 'Mesa ' + x.mesa : x.nombre || 'Mostrador'; v === 'lista' ? sonar.listo() : sonar.toque(); T.emitir('estacion', { pedido: p, est: e, a: v }); ofrecerDeshacer(`${q}: ${{ preparando: 'preparando', lista: 'lista', entregada: 'entregada' }[v]}`, () => T.emitir('estacion', { pedido: p, est: e, a: era, atras: true })); },
    imprimir({ p, e }) { imprimir(T.s.pedidos[p], e); },
  },
  alCambiar(s, q) {
    const ids = (q.nuevos || []).filter(o => (o.k === 'pedido' && o.canal !== 'qr') || o.k === 'aprobar').map(o => o.pedido || o.id).filter(id => s.pedidos[id]?.cuenta && Date.now() - s.pedidos[id].enviadoMs < 60000);
    const cambios = (q.nuevos || []).filter(o => o.k === 'editar' && Date.now() - o.ms < 60000 && s.pedidos[o.pedido]?.items.some(i => i.lid === o.lid && i.editadoMs === o.ms)).map(o => o.pedido);
    if (cambios.length) { cambios.forEach(id => recien.set(id, Date.now())); sonar.comanda(); vibrar([120, 60, 120]); }
    if (!ids.length) return;
    ids.forEach(id => recien.set(id, Date.now())); sonar.comanda(); vibrar([120, 60, 120]);
    // La comanda nueva siempre queda a la vista, aunque haya otras antes.
    setTimeout(() => ids.forEach(id => document.querySelectorAll(`.comanda[data-k^="${id}"]`).forEach(c => {
      const l = c.closest('.estacion'), propia = l.scrollHeight > l.clientHeight + 2 && getComputedStyle(l).overflowY === 'auto', caja = propia ? l : document.scrollingElement;
      const alto = propia ? l.clientHeight : innerHeight, r = c.getBoundingClientRect(), arriba = propia ? l.getBoundingClientRect().top : 0;
      const baja = r.bottom - arriba - alto + 16; if (baja > 0 && c.offsetParent) caja.scrollBy({ top: Math.min(baja, r.top - arriba - 130), behavior: 'smooth' });
    })), 150);
    const p = s.pedidos[ids.at(-1)]; if (!p.est[ui.est] && !fija) ui.est = Object.keys(p.est)[0];
  },
});
noApagar();
