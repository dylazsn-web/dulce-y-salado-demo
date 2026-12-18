// El local visto desde arriba, funcionando con el mismo motor que las pantallas de la demo.
// Cada paso del guion emite un hecho real (pedido, «lista», anular, cobrar) y el plano dibuja lo que el motor dice.
const q = new URLSearchParams(location.search); if (!q.get('sala')) { q.set('sala', 'sim-' + Math.random().toString(36).slice(2, 8)); q.set('red', 'no'); history.replaceState(null, '', '?' + q); }
const P = await import('./piezas.js'), { L, esc, clp, ico, arrancar, repintar, sello, botonModo, enlace } = P;
const { vistaMesa, comandas, anulacionesPendientes, totales } = await import('./nucleo.js');
const { sonar, hora } = await import('./base.js');
let T; // el motor: se toma de piezas.js, que lo crea al arrancar

// ---------- El plano (dibujado por Dylan): baños y computador arriba a la izquierda, 3 estaciones y la caja por la derecha, entrada abajo al medio ----------
// Medidas del dibujo de Dylan pasadas a 600×800: el salón a la izquierda, las estaciones y la caja por la derecha.
const W = 600, H = 800, EST = [['plancha', 'Estación 1'], ['pizzas', 'Estación 2'], ['cafeteria', 'Estación 3']];
const ZONA = { plancha: [230, 372], pizzas: [372, 458], cafeteria: [458, 632], caja: [632, 784] };
const caja = { x: 402, y: 708 }, estPos = { plancha: { x: 402, y: 300 }, pizzas: { x: 402, y: 415 }, cafeteria: { x: 402, y: 545 } }, puerta = { x: 362, y: 790 }, pasillo = 402;
// Las mesas como están en el dibujo: dos hileras en zigzag y dos mesitas junto a las estaciones.
const mesas = [[68, 318], [213, 329], [68, 407], [168, 431], [106, 501], [291, 511], [179, 628], [51, 706], [266, 718], [372, 271, 1], [376, 393, 1]].map(([x, y, chica], i) => ({ n: i + 1, x, y, chica }));
const M = n => mesas[n - 1];
const gente = { g1: { x: 402, y: 610, rol: 'garzon', nombre: 'Garzón 1' }, g2: { x: 402, y: 250, rol: 'garzon', nombre: 'Garzón 2' }, caja: { x: 520, y: 708, rol: 'caja', nombre: 'Mostrador' }, c1: { x: 362, y: 830, rol: 'cliente', nombre: 'Clientes' }, c2: { x: 362, y: 830, rol: 'cliente', nombre: 'Clientes' } };
const globo = {}, lleva = {}; let paso = { n: 0, t: 'Así funcionaría en su local', s: 'Haga clic en «Empezar» para ver la demostración.' }, corriendo = false, pausa = false, registro = [];

// ---------- Caminar: por el pasillo entre las mesas y las estaciones, a paso tranquilo ----------
const espera = ms => new Promise(r => { const fin = Date.now() + ms; (function tic() { if (!corriendo) return r(); if (pausa) return setTimeout(tic, 120); Date.now() >= fin ? r() : setTimeout(tic, 60); })(); });
async function ir(k, a) {
  const p = gente[k], tramos = p.rol === 'garzon' && Math.abs(p.x - a.x) > 40 ? [{ x: pasillo, y: p.y }, { x: pasillo, y: a.y }, a] : [a];
  for (const t of tramos) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < 2) continue; p.x = t.x; p.y = t.y; p.ms = Math.max(350, d / 0.16); repintar(); await espera(p.ms + 80); }
}
const dice = (k, t, ms = 2600) => { globo[k] = { t, id: Date.now() }; repintar(); setTimeout(() => { if (globo[k]?.t === t) { delete globo[k]; repintar(); } }, ms); };
const narrar = (t, s) => { paso = { n: paso.n + 1, t, s }; repintar(); };

// ---------- Lo que pasa en el motor, contado con palabras simples ----------
const nombre = (p, lid) => p.items.find(i => i.lid === lid)?.cocina || '';
function contar(s, o) {
  const p = s.pedidos[o.pedido || o.id], dondeMesa = p?.mesa ? 'Mesa ' + p.mesa : 'Mostrador';
  if (o.k === 'pedido') return [ico('qr', 'ico--s'), `${dondeMesa} pidió${o.canal === 'qr' ? ' por QR' : ''}: ${p.items.map(i => i.cocina).join(', ')}`];
  if (o.k === 'estacion' && o.a === 'lista') return [ico('check', 'ico--s'), `${EST.find(e => e[0] === o.est)?.[1]}: lista la parte de la ${dondeMesa.toLowerCase()}`];
  if (o.k === 'estacion' && o.a === 'entregada') return [ico('plato', 'ico--s'), `El garzón llevó el plato a la ${dondeMesa.toLowerCase()}`];
  if (o.k === 'pedirAnular') return [ico('alerta', 'ico--s'), `${esc(o.por)} pide anular ${nombre(p, o.lid)} (${dondeMesa.toLowerCase()})`];
  if (o.k === 'quitar') return [ico('basura', 'ico--s'), `Mostrador anuló ${nombre(p, o.lid)}: «${esc(o.motivo || '')}»`];
  if (o.k === 'aviso') return [ico('campana', 'ico--s'), `Mesa ${o.mesa} pidió la cuenta`];
  if (o.k === 'pagar') return [ico('tarjeta', 'ico--s'), `Se cobró la mesa: ${clp(o.pagos.reduce((t, x) => t + x.monto, 0))}`];
  return null;
}

// ---------- El guion: una mesa por QR, otra con garzón, una anulación y el cobro ----------
const item = (lid, pid, v = '', nota = '') => ({ lid, pid, var: v, cant: 1, nota });
async function guion() {
  corriendo = true; T.reiniciar(); registro = []; Object.assign(gente.c1, { x: puerta.x, y: 830 }); Object.assign(gente.c2, { x: puerta.x, y: 830 }); Object.assign(gente.g1, { x: 402, y: 610 }); Object.assign(gente.g2, { x: 402, y: 250 }); paso.n = 0; repintar(); await espera(400);
  narrar('Llega una familia', 'Se sientan en la mesa 6. Ahí encuentran la tarjeta con el código QR.'); await ir('c1', { x: M(6).x - 26, y: M(6).y + 40 }); await espera(900);
  narrar('Piden con el celular', 'Escanean el QR. Lo primero que ven es la promo del día y la de la semana. Eligen y mandan el pedido.'); dice('c1', 'Promo del día: Pizza Napolitana familiar', 3000); await espera(3200);
  const p1 = T.emitir('pedido', { canal: 'qr', mesa: 6, items: [item('a', 'sandwich.el-guameco', '', 'Sin mayo'), item('b', 'pizzas.napolitana', 'Familiar'), item('c', 'cafeteria.jugos-naturales')] }); sonar.enviar(); await espera(500);
  narrar('Cada estación imprime lo suyo', 'En sándwiches se imprime el Guameco. En pizzas sale la pizza y en bebidas, el jugo.'); await espera(4200);
  dice('g1', 'Mesa 6 pidió por QR'); await espera(2200);
  narrar('El garzón atiende la mesa 7', 'Anota el pedido en su celular. Cada estación recibe su parte.'); await ir('c2', { x: M(7).x - 26, y: M(7).y + 40 }); await ir('g2', { x: M(7).x + 42, y: M(7).y }); dice('g2', 'Mesa 7: dos tés y un kuchen'); await espera(1400);
  const p2 = T.emitir('pedido', { canal: 'mesa', mesa: 7, por: 'Garzón 2', items: [item('d', 'cafeteria.te'), item('e', 'cafeteria.te'), item('f', 'reposteria.kuchen-nuez', 'Trozo')] }); sonar.enviar(); await espera(2600);
  narrar('Bebidas termina primero', 'En la estación de bebidas marcan «listo». Al garzón le suena el celular con la mesa exacta.'); T.emitir('estacion', { pedido: p1.id, est: 'cafeteria', a: 'lista' }); sonar.listo(); dice('g1', '¡Jugo listo para la mesa 6!', 3200); await espera(1600);
  await ir('g1', { x: estPos.cafeteria.x, y: estPos.cafeteria.y }); lleva.g1 = 'jugo'; repintar(); await ir('g1', { x: M(6).x + 42, y: M(6).y }); T.emitir('estacion', { pedido: p1.id, est: 'cafeteria', a: 'entregada' }); delete lleva.g1; repintar(); await espera(900);
  narrar('Hay un té de más', 'El garzón pide anular un té de la mesa 7. En la caja deciden si lo anulan.'); dice('g2', 'Pedí anular un té'); T.emitir('pedirAnular', { pedido: p2.id, lid: 'e', por: 'Garzón 2' }); await espera(2400);
  dice('caja', 'Anulo un té. Se pidió dos veces.', 3000); await espera(1400); T.emitir('quitar', { pedido: p2.id, lid: 'e', por: 'Mostrador', motivo: 'Se pidió dos veces' }); sonar.quitar();
  narrar('Queda registrado', 'En su celular ustedes ven quién pidió anular el té, quién lo anuló, a qué hora y por qué.'); await espera(4400);
  narrar('Salen la pizza y el sándwich', 'Cada estación marca lo suyo. Cuando está todo, al garzón le avisa y lo lleva a la mesa 6.'); T.emitir('estacion', { pedido: p1.id, est: 'pizzas', a: 'lista' }); await espera(900); T.emitir('estacion', { pedido: p1.id, est: 'plancha', a: 'lista' }); sonar.listo(); dice('g1', '¡Mesa 6 lista!'); await espera(1000);
  await ir('g1', { x: estPos.pizzas.x, y: estPos.pizzas.y }); await ir('g1', { x: estPos.plancha.x, y: estPos.plancha.y }); lleva.g1 = 'pizza'; repintar(); await ir('g1', { x: M(6).x + 42, y: M(6).y });
  for (const e of ['pizzas', 'plancha']) T.emitir('estacion', { pedido: p1.id, est: e, a: 'entregada' }); delete lleva.g1; repintar(); await espera(1800);
  narrar('Piden la cuenta desde el celular', 'Sin levantar la mano. La caja marca el pago y la mesa queda libre. La boleta sigue en su sistema de siempre.'); T.emitir('aviso', { mesa: 6, tipo: 'cuenta', medio: 'tarjeta', partes: 1 }); sonar.llamado(); dice('c1', 'La cuenta, con tarjeta'); await espera(2400);
  const c = T.s.cuentas[T.s.mesas[6].cuenta]; await ir('g1', { x: caja.x, y: caja.y - 30 }); dice('caja', 'Cobrado con tarjeta'); T.emitir('pagar', { cuenta: c.id, propina: 0, partes: 1, parte: 1, pagos: [{ medio: 'tarjeta', monto: totales(T.s, c).falta}] }); sonar.pagado(); await espera(1400);
  await ir('c1', { x: puerta.x, y: 830 }); narrar('Así se atendieron las dos mesas', 'Haga clic en «Ver de nuevo» para repetir la demostración.'); corriendo = false; repintar();
}

// ---------- El dibujo ----------
const est = (s, id) => { const cs = comandas(s, id).filter(c => c.items.some(i => !i.quitado)); return { espera: cs.filter(c => c.estado !== 'lista').length, listas: cs.filter(c => c.estado === 'lista').length }; };
// ---------- El local en 3D: piso inclinado, muebles con volumen y personas de pie mirando a la cámara ----------
const px = (x, y) => `left:${(x / W) * 100}%;top:${(y / H) * 100}%`;
const rect = (x1, y1, x2, y2) => `left:${(x1 / W) * 100}%;top:${(y1 / H) * 100}%;width:${((x2 - x1) / W) * 100}%;height:${((y2 - y1) / H) * 100}%`;
// Una caja con volumen: la tapa a la altura h y los cuatro costados de pie.
const caja3 = (x1, y1, x2, y2, h, clase, dentro = '', k = '') => `<div class="b3 ${clase}" style="${rect(x1, y1, x2, y2)};--h:${h}px" ${k ? `data-k="${k}"` : ''}><i class="b3-n"></i><i class="b3-o"></i><i class="b3-e"></i><i class="b3-s"></i><div class="b3-tapa">${dentro}</div></div>`;
const cartel = (x, y, html, clase = '', k = '') => `<div class="s3-parado ${clase}" style="${px(x, y)}" ${k ? `data-k="${k}"` : ''}><div class="s3-parado__cara">${html}</div></div>`;
// Mesas negras con sillas rojas y negras, como en las fotos del local.
const sillas = m => (m.chica ? [[-30, 0], [30, 0]] : [[-15, -34], [15, -34], [-15, 34], [15, 34]]).map(([dx, dy], i) => caja3(m.x + dx - 8, m.y + dy - 7, m.x + dx + 8, m.y + dy + 7, 20, 's3-silla ' + ((i + m.n) % 2 ? 's3-silla--roja' : ''))).join('');
function plano(s) {
  const pend = anulacionesPendientes(s).length;
  return `<div class="sim-plano"><div class="s3-mundo" role="img" aria-label="El local en 3D, visto desde arriba">
  <div class="s3-piso"></div>
  ${caja3(0, 0, 362, 10, 92, 's3-muro')}${caja3(476, 0, 600, 10, 92, 's3-muro')}${caja3(0, 0, 10, 800, 92, 's3-muro')}${caja3(590, 0, 600, 800, 92, 's3-muro')}${caja3(0, 790, 330, 800, 30, 's3-muro s3-muro--frente')}<div class="s3-letrero" style="${rect(40, 772, 300, 801)}"><span>Dulce &amp; Salado</span></div>${caja3(396, 790, 600, 800, 30, 's3-muro s3-muro--frente')}${caja3(300, 786, 330, 804, 92, 's3-pilar-piedra')}
  ${[120, 300, 480, 660].map(y => caja3(10, y, 22, y + 16, 92, 's3-pilar')).join('')}${caja3(12, 560, 40, 600, 80, 's3-refri', '<i></i>')}${caja3(12, 604, 40, 644, 80, 's3-refri', '<i></i>')}
  <div class="s3-terraza" style="${rect(0, 800, 600, 900)}"></div><div class="s3-quitasol" style="${px(70, 860)}"></div><div class="s3-quitasol" style="${px(170, 860)}"></div>
  ${caja3(30, 18, 312, 168, 64, 's3-sala', '<b>Baños</b>')}${caja3(30, 168, 312, 222, 46, 's3-sala s3-sala--pc', '<b>Computador · boleta (SII)</b>')}
  <div class="zona-personal" style="${rect(420, 0, 600, 230)}"></div>${cartel(470, 70, 'Pasillo del personal', 's3-cartel s3-cartel--chico')}${cartel(362, 790, 'Entrada', 's3-cartel')}
  ${EST.map(([id, t]) => { const e = est(s, id), [y1, y2] = ZONA[id], imp = Array.from({ length: Math.min(e.espera, 3) }, (_, i) => `<i class="s3-papel" style="--i:${i}"></i>`).join(''); return `<div class="zona-est ${e.listas ? 'es-lista' : ''}" style="${rect(420, y1, 600, y2)}"></div>${caja3(424, y1 + 10, 458, y2 - 10, 34, 's3-meson ' + (e.listas ? 'es-lista' : ''), '', 'm' + id)}${caja3(470, (y1 + y2) / 2 - 14, 500, (y1 + y2) / 2 + 14, 52, 's3-impresora', imp, 'i' + id)}${cartel(540, (y1 + y2) / 2 + 18, `<b>${t}</b><small>${esc(L.estaciones.find(x => x.id === id).nombre)}</small>${e.listas ? `<em class="ok">${ico('check', 'ico--s')}Lista</em>` : e.espera ? `<em>${e.espera} en cola</em>` : ''}`, 's3-cartel s3-cartel--est', 'c' + id)}`; }).join('')}
  <div class="zona-est zona-caja ${pend ? 'es-alerta' : ''}" style="${rect(420, ZONA.caja[0], 600, ZONA.caja[1])}"></div>${caja3(424, 646, 458, 772, 40, 's3-meson s3-meson--caja')}${cartel(540, 742, `<b>Caja</b><small>Mostrador</small>${pend ? `<em class="mal">${ico('alerta', 'ico--s')}Piden anular</em>` : ''}`, 's3-cartel s3-cartel--est', 'ccaja')}
  ${mesas.map(m => { const v = vistaMesa(s, m.n), w = m.chica ? 17 : 30, d = m.chica ? 17 : 20, t = d; return sillas(m) + caja3(m.x - w, m.y - d, m.x + w, m.y + d, 30, `s3-mesa es-${v.estado}`, '', 's3-mesa' + m.n) + cartel(m.x, m.y, `<b class="num">${m.n}</b>${v.total ? `<small class="num">${clp(v.total)}</small>` : ''}`, `s3-cartel s3-cartel--mesa es-${v.estado}`, 'n' + m.n); }).join('')}
  ${Object.entries(gente).map(([k, p]) => `<div class="s3-parado s3-persona es-${p.rol} ${p.y > 792 ? 'es-fuera' : ''}" style="${px(p.x, p.y)};transition-duration:${p.ms || 0}ms" data-k="p${k}"><div class="s3-parado__cara"><span class="s3-persona__cabeza"></span><span class="s3-persona__cuerpo">${p.rol === 'garzon' ? p.nombre.slice(-1) : ''}</span>${lleva[k] ? '<i class="s3-persona__plato"></i>' : ''}</div></div>`).join('')}
  </div><div class="sim-globos" aria-live="polite">${Object.entries(globo).map(([k, g]) => `<p class="sim-globo" data-k="g${g.id}" data-de="${k}">${gente[k].rol === 'garzon' ? ico('celular', 'ico--s') : ''}${esc(g.t)}</p>`).join('')}</div></div>`;
}
function vista() {
  T ||= P.T; const s = T.s;
  return `<main class="sim" data-k="sim"><section class="sim-lado"><header class="sim-cab">${sello('sello')}<div><p class="sim-sobre">Simulador · ${esc(L.nombre)}</p><h1>Así funcionaría en su local</h1></div>${botonModo()}</header>
  <div class="sim-paso" aria-live="polite" data-k="paso${paso.n}">${paso.n ? `<span class="sim-paso__n num">${paso.n}</span>` : ''}<h2>${esc(paso.t)}</h2><p>${esc(paso.s)}</p></div>
  <div class="sim-botones">${corriendo ? `<button class="btn btn--suave btn--grande" type="button" data-a="pausa">${pausa ? 'Seguir' : 'Pausa'}</button>` : `<button class="btn btn--principal btn--grande" type="button" data-a="empezar">${paso.n ? 'Ver de nuevo' : 'Empezar'}</button>`}</div>
  <h3 class="sim-sub">Lo que registra el sistema</h3><ol class="sim-registro grupo">${registro.slice(-6).reverse().map(r => `<li data-k="${r.id}"><span class="num">${r.h}</span>${r.i}<p>${r.t}</p></li>`).join('') || '<li class="sim-vacio"><p>Aquí aparece cada cosa que pasa, con su hora.</p></li>'}</ol>
  <p class="sim-nota">Según el plano dibujado en la visita. Las estaciones y las mesas se ajustan al local real.</p></section>
  <section class="sim-escena">${plano(s)}<p class="sim-leyenda"><span class="es-libre"></span>Mesa libre<span class="es-ocupada"></span>Con gente<span class="es-listo"></span>Plato listo<span class="es-garzon"></span>Garzón<span class="es-cliente"></span>Cliente</p></section></main>`;
}

// Los globos van en una capa plana sobre la escena y siguen la cabeza de cada persona, también mientras camina.
(function seguir() { const pl = document.querySelector('.sim-plano'); if (pl) { const b = pl.getBoundingClientRect(); for (const g of document.querySelectorAll('.sim-globo[data-de]')) { const c = document.querySelector(`[data-k="p${g.dataset.de}"] .s3-persona__cabeza`)?.getBoundingClientRect(); if (c) { const m = g.offsetWidth / 2 + 10; g.style.left = Math.min(b.width - m, Math.max(m, c.left + c.width / 2 - b.left)) + 'px'; g.style.top = c.top - b.top - 8 + 'px'; } } } requestAnimationFrame(seguir); })();
arrancar('simulador', {
  vista,
  hechos: { empezar() { if (!corriendo) guion(); }, pausa() { pausa = !pausa; repintar(); } },
  alCambiar(s, qq) { for (const o of qq.nuevos || []) { const c = contar(s, o); if (c) registro.push({ id: o.id, h: hora(o.ms), i: c[0], t: c[1] }); } },
});
