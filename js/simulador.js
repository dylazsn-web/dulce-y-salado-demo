// El local visto desde arriba, funcionando con el mismo motor que las pantallas de la demo.
// Cada paso del guion emite un hecho real (pedido, «lista», anular, cobrar) y el plano dibuja lo que el motor dice.
const q = new URLSearchParams(location.search); if (!q.get('sala')) { q.set('sala', 'sim-' + Math.random().toString(36).slice(2, 8)); q.set('red', 'no'); history.replaceState(null, '', '?' + q); }
const P = await import('./piezas.js'), { L, esc, clp, ico, arrancar, repintar, sello, botonModo, enlace } = P;
const { vistaMesa, comandas, anulacionesPendientes, totales } = await import('./nucleo.js');
const { sonar, hora } = await import('./base.js');
let T; // el motor: se toma de piezas.js, que lo crea al arrancar

// ---------- El local (según el dibujo de Dylan, en 760×1040): baños y sala del servidor arriba a la izquierda,
// 3 estaciones y la caja por la derecha, 23 mesas en zigzag en el salón y la entrada abajo ----------
const W = 1000, H = 1360, EST = [['plancha', 'Estación 1'], ['pizzas', 'Estación 2'], ['cafeteria', 'Estación 3']];
const ZONA = { plancha: [400, 640], pizzas: [640, 830], cafeteria: [830, 1040], caja: [1040, 1350] };
const caja = { x: 712, y: 1190 }, estPos = { plancha: { x: 712, y: 520 }, pizzas: { x: 712, y: 735 }, cafeteria: { x: 712, y: 935 } }, puerta = { x: 660, y: 1430 }, pasillo = 700;
// 23 mesas en zigzag, con pasillos anchos entre ellas
const mesas = []; for (let f = 0; f < 9; f++) for (const x of f % 2 ? [240, 460] : [130, 350, 570]) mesas.push({ n: mesas.length + 1, x, y: 440 + f * 100 });
const M = n => mesas[n - 1];
const INICIO = { g1: { x: 700, y: 1010 }, g2: { x: 700, y: 470 }, caja: { x: 860, y: 1190 }, c1: { ...puerta }, c2: { ...puerta } };
const gente = { g1: { rol: 'garzon', nombre: 'Garzón 1', img: 'garzon' }, g2: { rol: 'garzon', nombre: 'Garzón 2', img: 'garzona' }, caja: { rol: 'caja', nombre: 'Mostrador', img: 'cajera' }, c1: { rol: 'cliente', nombre: 'Clientes', img: 'pareja' }, c2: { rol: 'cliente', nombre: 'Cliente', img: 'abuelo' } };
for (const k in INICIO) Object.assign(gente[k], INICIO[k]);
const cocina = [{ x: 870, y: 520, img: 'cocinero' }, { x: 870, y: 735, img: 'cocinera' }, { x: 870, y: 935, img: 'cocinero' }];
// ---------- La cámara: se gira arrastrando, se acerca pellizcando el trackpad y se mueve con dos dedos ----------
let v3 = null; // la escena 3D (sim3d.js), se monta cuando el recuadro existe
const enPlano = e => e.target.closest?.('.sim-plano') && !e.target.closest('button');
addEventListener('wheel', e => { if (!v3 || !enPlano(e)) return; e.preventDefault(); if (e.ctrlKey) v3.camara.zoom(Math.exp(-e.deltaY * 0.012)); else v3.camara.mover(e.deltaX, e.deltaY); }, { passive: false });
let gesto = 1; addEventListener('gesturestart', e => { if (enPlano(e)) { e.preventDefault(); gesto = 1; } }); addEventListener('gesturechange', e => { if (v3 && enPlano(e)) { e.preventDefault(); v3.camara.zoom(e.scale / gesto); gesto = e.scale; } });
let arrastre = null;
addEventListener('pointerdown', e => { if (enPlano(e)) { arrastre = { x: e.clientX, y: e.clientY }; document.documentElement.classList.add('girando'); } });
addEventListener('pointermove', e => { if (!arrastre || !v3) return; v3.camara.girar(e.clientX - arrastre.x, e.clientY - arrastre.y); arrastre = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { arrastre = null; document.documentElement.classList.remove('girando'); });
const servido = {}; // lo que ya está en cada mesa: jugo, pizza, sándwich
const globo = {}, lleva = {}; let paso = { n: 0, t: 'Así funcionaría en su local', s: 'Haga clic en «Empezar» para ver la demostración.' }, corriendo = false, pausa = false, registro = [];

// ---------- Caminar: por el pasillo entre las mesas y las estaciones, a paso tranquilo ----------
const espera = ms => new Promise(r => { const fin = Date.now() + ms; (function tic() { if (!corriendo) return r(); if (pausa) return setTimeout(tic, 120); Date.now() >= fin ? r() : setTimeout(tic, 60); })(); });
async function ir(k, a) {
  const p = gente[k], tramos = p.rol === 'garzon' && Math.abs(p.x - a.x) > 40 ? [{ x: pasillo, y: p.y }, { x: pasillo, y: a.y }, a] : [a];
  for (const t of tramos) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < 2) continue; p.mira = t.x < p.x - 2 ? -1 : t.x > p.x + 2 ? 1 : p.mira || 1; p.x = t.x; p.y = t.y; p.ms = Math.max(350, d / 0.15); p.camina = true; repintar(); await espera(p.ms + 80); } p.camina = false; repintar();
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
  corriendo = true; T.reiniciar(); registro = []; for (const k in servido) delete servido[k]; for (const k in INICIO) Object.assign(gente[k], INICIO[k], { ms: 0 }); paso.n = 0; repintar(); await espera(400);
  narrar('Llega una familia', 'Se sientan en la mesa 6. Ahí encuentran la tarjeta con el código QR.'); await ir('c1', { x: M(6).x - 15, y: M(6).y + 36 }); await espera(900);
  narrar('Piden con el celular', 'Escanean el QR. Lo primero que ven es la promo del día y la de la semana. Eligen y mandan el pedido.'); dice('c1', 'Promo del día: Pizza Napolitana familiar', 3000); await espera(3200);
  const p1 = T.emitir('pedido', { canal: 'qr', mesa: 6, items: [item('a', 'sandwich.el-guameco', '', 'Sin mayo'), item('b', 'pizzas.napolitana', 'Familiar'), item('c', 'cafeteria.jugos-naturales')] }); sonar.enviar(); await espera(500);
  narrar('Cada estación imprime lo suyo', 'En sándwiches se imprime el Guameco. En pizzas sale la pizza y en bebidas, el jugo.'); await espera(4200);
  dice('g1', 'Mesa 6 pidió por QR'); await espera(2200);
  narrar('El garzón atiende la mesa 7', 'Anota el pedido en su celular. Cada estación recibe su parte.'); await ir('c2', { x: M(7).x - 15, y: M(7).y + 36 }); await ir('g2', { x: M(7).x + 50, y: M(7).y }); dice('g2', 'Mesa 7: dos tés y un kuchen'); await espera(1400);
  const p2 = T.emitir('pedido', { canal: 'mesa', mesa: 7, por: 'Garzón 2', items: [item('d', 'cafeteria.te'), item('e', 'cafeteria.te'), item('f', 'reposteria.kuchen-nuez', 'Trozo')] }); sonar.enviar(); await espera(2600);
  narrar('Bebidas termina primero', 'En la estación de bebidas marcan «listo». Al garzón le suena el celular con la mesa exacta.'); T.emitir('estacion', { pedido: p1.id, est: 'cafeteria', a: 'lista' }); sonar.listo(); dice('g1', '¡Jugo listo para la mesa 6!', 3200); await espera(1600);
  await ir('g1', { x: estPos.cafeteria.x, y: estPos.cafeteria.y }); lleva.g1 = 'jugo'; repintar(); await ir('g1', { x: M(6).x + 50, y: M(6).y }); T.emitir('estacion', { pedido: p1.id, est: 'cafeteria', a: 'entregada' }); servido[6] = ['jugo']; delete lleva.g1; repintar(); await espera(900);
  narrar('Hay un té de más', 'El garzón pide anular un té de la mesa 7. En la caja deciden si lo anulan.'); dice('g2', 'Pedí anular un té'); T.emitir('pedirAnular', { pedido: p2.id, lid: 'e', por: 'Garzón 2' }); await espera(2400);
  dice('caja', 'Anulo un té. Se pidió dos veces.', 3000); await espera(1400); T.emitir('quitar', { pedido: p2.id, lid: 'e', por: 'Mostrador', motivo: 'Se pidió dos veces' }); sonar.quitar();
  narrar('Queda registrado', 'En su celular ustedes ven quién pidió anular el té, quién lo anuló, a qué hora y por qué.'); await espera(4400);
  narrar('Salen la pizza y el sándwich', 'Cada estación marca lo suyo. Cuando está todo, al garzón le avisa y lo lleva a la mesa 6.'); T.emitir('estacion', { pedido: p1.id, est: 'pizzas', a: 'lista' }); await espera(900); T.emitir('estacion', { pedido: p1.id, est: 'plancha', a: 'lista' }); sonar.listo(); dice('g1', '¡Mesa 6 lista!'); await espera(1000);
  await ir('g1', { x: estPos.pizzas.x, y: estPos.pizzas.y }); await ir('g1', { x: estPos.plancha.x, y: estPos.plancha.y }); lleva.g1 = 'pizza'; repintar(); await ir('g1', { x: M(6).x + 50, y: M(6).y });
  for (const e of ['pizzas', 'plancha']) T.emitir('estacion', { pedido: p1.id, est: e, a: 'entregada' }); servido[6] = ['jugo', 'pizza', 'sandwich']; delete lleva.g1; repintar(); await espera(1800);
  narrar('Piden la cuenta desde el celular', 'Sin levantar la mano. La caja marca el pago y la mesa queda libre. La boleta sigue en su sistema de siempre.'); T.emitir('aviso', { mesa: 6, tipo: 'cuenta', medio: 'tarjeta', partes: 1 }); sonar.llamado(); dice('c1', 'La cuenta, con tarjeta'); await espera(2400);
  const c = T.s.cuentas[T.s.mesas[6].cuenta]; await ir('g1', { ...caja }); dice('caja', 'Cobrado con tarjeta'); T.emitir('pagar', { cuenta: c.id, propina: 0, partes: 1, parte: 1, pagos: [{ medio: 'tarjeta', monto: totales(T.s, c).falta}] }); sonar.pagado(); await espera(1400); delete servido[6];
  await ir('c1', { ...puerta }); narrar('Así se atendieron las dos mesas', 'Haga clic en «Ver de nuevo» para repetir la demostración.'); corriendo = false; repintar();
}

// ---------- El dibujo ----------
const est = (s, id) => { const cs = comandas(s, id).filter(c => c.items.some(i => !i.quitado)); return { espera: cs.filter(c => c.estado !== 'lista').length, listas: cs.filter(c => c.estado === 'lista').length }; };
// ---------- Los carteles en HTML, encima de la escena 3D: cada uno sabe a qué punto del local pertenece ----------
const etq = (x, y, alto, html, clase = '', k = '') => `<div class="sim-etq ${clase}" data-p="${x},${y},${alto}" ${k ? `data-k="${k}"` : ''}>${html}</div>`;
function plano(s) {
  const pend = anulacionesPendientes(s).length;
  const carteles = [
    etq(140, 120, 2.6, '<b>Baños</b>', 'sim-etq--chico', 'eb'), etq(290, 300, 1.9, '<b>Sala del servidor</b><small>PC con la boleta (SII)</small>', 'sim-etq--chico', 'es'),
    etq(860, 200, 1.4, 'Pasillo del personal', 'sim-etq--chico', 'ep'), etq(660, 1390, 1.3, 'Entrada', '', 'ee'),
    ...EST.map(([id, t]) => { const e = est(s, id), [y1, y2] = ZONA[id]; return etq(870, (y1 + y2) / 2, 2.3, `<b>${t}</b><small>${esc(L.estaciones.find(x => x.id === id).nombre)}</small>${e.listas ? `<em class="ok">${ico('check', 'ico--s')}Lista</em>` : e.espera ? `<em>${e.espera} en cola</em>` : ''}`, 'sim-etq--est', 'c' + id); }),
    etq(870, 1190, 2.3, `<b>Caja</b><small>Mostrador</small>${pend ? `<em class="mal">${ico('alerta', 'ico--s')}Piden anular</em>` : ''}`, 'sim-etq--est', 'ccaja'),
    ...mesas.map(m => { const v = vistaMesa(s, m.n); return etq(m.x, m.y, 1.15, `<b class="num">${m.n}</b>${v.total ? `<small class="num">${clp(v.total)}</small>` : ''}`, `sim-etq--mesa es-${v.estado}`, 'n' + m.n); }),
    ...Object.entries(gente).filter(([, p]) => p.rol === 'garzon').map(([k, p]) => `<b class="sim-chapa" data-de="${k}" data-k="ch${k}">${p.nombre.slice(-1)}</b>`),
  ].join('');
  return `<div class="sim-plano" data-k="plano"><div class="sim-lienzo" data-k="lienzo" data-ajeno role="img" aria-label="El local en 3D. Arrastre para girar, pellizque para acercar."></div>
  <div class="sim-etqs" data-k="etqs">${carteles}</div>
  <div class="sim-globos" aria-live="polite">${Object.entries(globo).map(([k, g]) => `<p class="sim-globo" data-k="g${g.id}" data-de="${k}">${gente[k].rol === 'garzon' ? ico('celular', 'ico--s') : ''}${esc(g.t)}</p>`).join('')}</div>
  ${v3 ? '' : '<p class="sim-cargando" data-k="cargando">Armando el local…</p>'}
  <div class="sim-camara"><button type="button" data-a="acercar" aria-label="Acercar">${ico('mas')}</button><button type="button" data-a="alejar" aria-label="Alejar">${ico('menos')}</button><button type="button" data-a="centrar" aria-label="Volver a la vista inicial">${ico('reiniciar')}</button></div><p class="sim-ayuda">Arrastre para girar · pellizque para acercar · dos dedos para mover</p></div>`;
}
// Lo que la escena 3D necesita saber del momento: estado de mesas y estaciones, la gente y lo servido.
const datos3d = s => ({ mesas: mesas.map(m => ({ n: m.n, estado: vistaMesa(s, m.n).estado })), est: Object.fromEntries(EST.map(([id]) => [id, est(s, id)])), cajaAlerta: anulacionesPendientes(s).length > 0,
  gente: Object.fromEntries([...cocina.map((p, i) => ['k' + i, { ...p, rol: 'cocina' }]), ...Object.entries(gente).map(([k, p]) => [k, { ...p, img: lleva[k] && p.rol === 'garzon' ? 'bandeja' : p.img }])]), servido });
function vista() {
  T ||= P.T; const s = T.s; v3?.actualizar(datos3d(s));
  return `<main class="sim" data-k="sim"><section class="sim-lado"><header class="sim-cab">${sello('sello')}<div><p class="sim-sobre">Simulador · ${esc(L.nombre)}</p><h1>Así funcionaría en su local</h1></div>${botonModo()}</header>
  <div class="sim-paso" aria-live="polite" data-k="paso${paso.n}">${paso.n ? `<span class="sim-paso__n num">${paso.n}</span>` : ''}<h2>${esc(paso.t)}</h2><p>${esc(paso.s)}</p></div>
  <div class="sim-botones">${corriendo ? `<button class="btn btn--suave btn--grande" type="button" data-a="pausa">${pausa ? 'Seguir' : 'Pausa'}</button>` : `<button class="btn btn--principal btn--grande" type="button" data-a="empezar">${paso.n ? 'Ver de nuevo' : 'Empezar'}</button>`}</div>
  <h3 class="sim-sub">Lo que registra el sistema</h3><ol class="sim-registro grupo">${registro.slice(-6).reverse().map(r => `<li data-k="${r.id}"><span class="num">${r.h}</span>${r.i}<p>${r.t}</p></li>`).join('') || '<li class="sim-vacio"><p>Aquí aparece cada cosa que pasa, con su hora.</p></li>'}</ol>
  <p class="sim-nota">Según el plano dibujado en la visita. Las estaciones y las mesas se ajustan al local real.</p></section>
  <section class="sim-escena">${plano(s)}<p class="sim-leyenda"><span class="es-libre"></span>Mesa libre<span class="es-ocupada"></span>Con gente<span class="es-listo"></span>Plato listo<span class="es-garzon"></span>Garzón<span class="es-cliente"></span>Cliente</p></section></main>`;
}

// Monta la escena cuando el recuadro existe y, en cada cuadro, pone carteles y globos sobre su punto del local.
let montando = false;
(function seguir() {
  requestAnimationFrame(seguir);
  const pl = document.querySelector('.sim-plano'); if (!pl) return;
  if (!v3 && !montando) { montando = true; import('./sim3d.js').then(m => m.montar(pl.querySelector('.sim-lienzo'), { W, H, ZONA, mesas, modelos: 'modelos/', gente: 'local/img/gente/' })).then(a => { v3 = a; repintar(); }).catch(e => { console.error(e); const c = document.querySelector('.sim-cargando'); if (c) c.textContent = 'Este equipo no pudo mostrar el 3D.'; }); }
  if (!v3) return;
  for (const el of pl.querySelectorAll('.sim-etq[data-p]')) { const [x, y, a] = el.dataset.p.split(',').map(Number), p = v3.aPantalla(x, y, a); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`; el.style.visibility = p.ve ? '' : 'hidden'; }
  for (const el of pl.querySelectorAll('.sim-chapa[data-de]')) { const p = v3.cabeza(el.dataset.de); if (p) { el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; el.style.visibility = p.ve ? '' : 'hidden'; } }
  const b = pl.getBoundingClientRect();
  for (const g of pl.querySelectorAll('.sim-globo[data-de]')) { const p = v3.cabeza(g.dataset.de); if (p) { const m = g.offsetWidth / 2 + 10; g.style.left = Math.min(b.width - m, Math.max(m, p.x)) + 'px'; g.style.top = p.y - 14 + 'px'; } }
})();
arrancar('simulador', {
  vista,
  hechos: { empezar() { if (!corriendo) guion(); }, acercar() { v3?.camara.zoom(1.3); }, alejar() { v3?.camara.zoom(0.77); }, centrar() { v3?.camara.centrar(); }, pausa() { pausa = !pausa; repintar(); } },
  alCambiar(s, qq) { for (const o of qq.nuevos || []) { const c = contar(s, o); if (c) registro.push({ id: o.id, h: hora(o.ms), i: c[0], t: c[1] }); } },
});
