// El local visto desde arriba, funcionando con el mismo motor que las pantallas de la demo.
// Cada paso del guion emite un hecho real (pedido, «lista», anular, cobrar) y el plano dibuja lo que el motor dice.
const q = new URLSearchParams(location.search); if (!q.get('sala')) { q.set('sala', 'sim-' + Math.random().toString(36).slice(2, 8)); q.set('red', 'no'); history.replaceState(null, '', '?' + q); }
const P = await import('./piezas.js'), { L, esc, clp, ico, arrancar, repintar, sello, botonModo, enlace } = P;
const { vistaMesa, comandas, anulacionesPendientes, totales } = await import('./nucleo.js');
const { sonar, hora } = await import('./base.js');
let T; // el motor: se toma de piezas.js, que lo crea al arrancar

// ---------- El local: se arma solo con los datos de cada local (cuántas mesas, qué estaciones, cuántos garzones).
// Baños y sala del servidor arriba a la izquierda, las estaciones y la caja por la derecha, las mesas en zigzag y la entrada abajo.
// Un local puede afinarlo con L.simulador (mesas del guion y qué piden). Las medidas son px de un dibujo de 1000 de ancho. ----------
const CFG = L.simulador || {};
const mesas = []; let filas = 0; for (; mesas.length < L.mesas; filas++) for (const x of filas % 2 ? [240, 460] : [130, 350, 570]) if (mesas.length < L.mesas) mesas.push({ n: mesas.length + 1, x, y: 440 + filas * 100 });
const NE = L.estaciones.length, W = 1000, H = Math.max(440 + filas * 100 + 20, 400 + NE * 180 + 320);
const EST = L.estaciones.map((e, i) => [e.id, 'Estación ' + (i + 1)]), ZONA = { caja: [H - 320, H - 10] };
L.estaciones.forEach((e, i) => { const h = (H - 320 - 400) / NE; ZONA[e.id] = [400 + i * h, 400 + (i + 1) * h]; });
const medio = id => (ZONA[id][0] + ZONA[id][1]) / 2, estPos = Object.fromEntries(L.estaciones.map(e => [e.id, { x: 712, y: medio(e.id) }]));
const caja = { x: 712, y: H - 170 }, puerta = { x: 660, y: H + 70 }, pasillo = 700;
const M = n => mesas[n - 1];
const G2 = (L.garzones || []).length > 1 ? 'g2' : 'g1';
const INICIO = { g1: { x: 700, y: H - 350 }, ...(G2 === 'g2' ? { g2: { x: 700, y: 470 } } : {}), caja: { x: 860, y: H - 170 }, c1: { ...puerta }, c2: { ...puerta } };
// Quién es quién (personajes de Kenney Mini Characters): garzones de traje, cocineros de blanco, una familia y un abuelito con bastón
const nombreGarzon = i => L.garzones?.[i] || 'Garzón ' + (i + 1);
const gente = { g1: { rol: 'garzon', nombre: nombreGarzon(0), chapa: '1', modelo: 'male-d' }, ...(G2 === 'g2' ? { g2: { rol: 'garzon', nombre: nombreGarzon(1), chapa: '2', modelo: 'female-d' } } : {}), caja: { rol: 'caja', nombre: 'Mostrador', modelo: 'female-a' }, c1: { rol: 'cliente', nombre: 'Clientes', modelo: ['male-a', 'female-b', 'male-f'], nino: [2] }, c2: { rol: 'cliente', nombre: 'Cliente', modelo: 'male-b', baston: true } };
for (const k in INICIO) Object.assign(gente[k], INICIO[k]);
const COCINEROS = ['male-e', 'female-e', 'female-c', 'male-a'], cocina = L.estaciones.map((e, i) => ({ x: 870, y: medio(e.id), modelo: COCINEROS[i % COCINEROS.length], est: e.id }));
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
  const p = gente[k], entra = { x: 660, y: H - 30 };
  // Garzones por el pasillo de las estaciones; clientes desde la puerta por el pasillo y entre las filas de mesas, sin cruzar muebles
  const tramos = p.rol === 'garzon' && Math.abs(p.x - a.x) > 40 ? [{ x: pasillo, y: p.y }, { x: pasillo, y: a.y }, a]
    : p.rol === 'cliente' && p.y > H - 60 ? [entra, { x: pasillo, y: a.y + 14 }, { x: a.x, y: a.y + 14 }, a]
    : p.rol === 'cliente' && a.y > H - 60 ? [{ x: p.x, y: p.y + 14 }, { x: pasillo, y: p.y + 14 }, entra, a] : [a];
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

// ---------- El guion: una mesa por QR, otra con garzón, una anulación y el cobro. Los platos salen de la carta del local ----------
const item = (lid, pid, v = '', nota = '') => ({ lid, pid, var: v, cant: 1, nota });
const prod = pid => P.producto(pid), nom = pid => { const p = prod(pid); return (p.cocina || p.nombre).toLowerCase(); };
const primera = p => Object.keys(p.precios || { '': 0 })[0];
const deLaEstacion = id => L.carta.flatMap(c => c.productos).filter(p => p.estacion === id && !p.agotado);
// Lo que se ve servido en la mesa, según el tipo de estación
const tipo = id => /pizza/i.test(id) ? 'pizza' : /caf|beb|barra|bar|trago|jugo/i.test(id) ? 'jugo' : 'sandwich';
const lista = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs.at(-1) : xs[0] || '';
function elegir() {
  // Pedido por QR: lo que diga el local o un plato de cada estación (máx. 3). Pedido del garzón: dos iguales de la última estación (uno se anula) y uno más.
  const qr = (CFG.qr || L.estaciones.slice(0, 3).map(e => { const p = deLaEstacion(e.id)[0]; return p && [p.id, primera(p), '']; }).filter(Boolean));
  const ult = L.estaciones.at(-1).id, otra = L.estaciones.find(e => e.id !== ult)?.id || ult, beb = deLaEstacion(ult);
  const gz = CFG.garzon || [[beb[1]?.id || beb[0].id, primera(beb[1] || beb[0])], [beb[1]?.id || beb[0].id, primera(beb[1] || beb[0])], [deLaEstacion(otra).at(-1).id, primera(deLaEstacion(otra).at(-1))]];
  const [a, b] = CFG.mesas || (() => { const libres = mesas.map(m => m.n).filter(n => vistaMesa(T.s, n).estado === 'libre'); return [libres[Math.floor(libres.length / 3)], libres[Math.floor(libres.length / 3) + 1]]; })();
  return { qr, gz, a, b };
}
async function guion() {
  corriendo = true; T.reiniciar(); registro = []; for (const k in servido) delete servido[k]; for (const k in INICIO) Object.assign(gente[k], INICIO[k], { ms: 0 }); paso.n = 0; repintar(); await espera(400);
  const { qr, gz, a: A, b: B } = elegir(), cuantos = n => n === 1 ? 'un' : n === 2 ? 'dos' : n;
  narrar('Llega una familia', `Se sientan en la mesa ${A}. Ahí encuentran la tarjeta con el código QR.`); await ir('c1', { x: M(A).x - 15, y: M(A).y + 36 }); await espera(900);
  narrar('Piden con el celular', 'Escanean el QR, miran la carta con fotos y las promos, eligen y mandan el pedido.'); dice('c1', CFG.promo || (L.promo?.titulo ? 'Promo del día: ' + L.promo.titulo : 'Pedimos desde la mesa'), 3000); await espera(3200);
  const p1 = T.emitir('pedido', { canal: 'qr', mesa: A, items: qr.map(([pid, v, nota], i) => item('q' + i, pid, v, nota)) }); sonar.enviar(); await espera(500);
  const estQR = [...new Set(qr.map(([pid]) => prod(pid).estacion))], nomEst = id => L.estaciones.find(e => e.id === id).nombre.toLowerCase();
  narrar('Cada estación imprime lo suyo', lista(estQR.map(id => `en ${nomEst(id)} sale ${lista(qr.filter(([pid]) => prod(pid).estacion === id).map(([pid]) => nom(pid)))}`)).replace(/^./, c => c.toUpperCase()) + '.'); await espera(4200);
  dice('g1', `Mesa ${A} pidió por QR`); await espera(2200);
  narrar(`El garzón atiende la mesa ${B}`, 'Anota el pedido en su celular. Cada estación recibe su parte.'); await ir('c2', { x: M(B).x - 15, y: M(B).y + 36 }); await ir(G2, { x: M(B).x + 50, y: M(B).y });
  dice(G2, `Mesa ${B}: ${cuantos(2)} ${nom(gz[0][0])} y ${nom(gz[2][0])}`); await espera(1400);
  const p2 = T.emitir('pedido', { canal: 'mesa', mesa: B, por: gente[G2].nombre, items: gz.map(([pid, v], i) => item('g' + i, pid, v)) }); sonar.enviar(); await espera(2600);
  // La estación que termina primero: la última del pedido QR (normalmente, bebidas)
  const e1 = estQR.at(-1), resto = estQR.slice(0, -1), lo1 = qr.filter(([pid]) => prod(pid).estacion === e1).map(([pid]) => nom(pid));
  narrar(`${L.estaciones.find(e => e.id === e1).nombre} termina primero`, 'Marcan «listo» y al garzón le suena el celular con la mesa exacta.'); T.emitir('estacion', { pedido: p1.id, est: e1, a: 'lista' }); sonar.listo(); dice('g1', `¡${lista(lo1).replace(/^./, c => c.toUpperCase())} listo para la mesa ${A}!`, 3200); await espera(1600);
  await ir('g1', { ...estPos[e1] }); lleva.g1 = true; repintar(); await ir('g1', { x: M(A).x + 50, y: M(A).y }); T.emitir('estacion', { pedido: p1.id, est: e1, a: 'entregada' }); servido[A] = [tipo(e1)]; delete lleva.g1; repintar(); await espera(900);
  const dup = nom(gz[1][0]);
  narrar(`Hay ${dup.endsWith('a') ? 'una' : 'un'} ${dup} de más`, `El garzón pide anular ${dup} de la mesa ${B}. En la caja deciden si lo anulan.`); dice(G2, `Pedí anular ${dup}`); T.emitir('pedirAnular', { pedido: p2.id, lid: 'g1', por: gente[G2].nombre }); await espera(2400);
  dice('caja', `Anulo ${dup}. Se pidió dos veces.`, 3000); await espera(1400); T.emitir('quitar', { pedido: p2.id, lid: 'g1', por: 'Mostrador', motivo: 'Se pidió dos veces' }); sonar.quitar();
  narrar('Queda registrado', `En su celular ustedes ven quién pidió anular ${dup}, quién lo anuló, a qué hora y por qué.`); await espera(4400);
  if (resto.length) {
    narrar(`Sale ${lista(resto.flatMap(id => qr.filter(([pid]) => prod(pid).estacion === id).map(([pid]) => nom(pid))))}`, `Cada estación marca lo suyo. Cuando está todo, al garzón le avisa y lo lleva a la mesa ${A}.`);
    for (const id of resto) { T.emitir('estacion', { pedido: p1.id, est: id, a: 'lista' }); await espera(900); } sonar.listo(); dice('g1', `¡Mesa ${A} lista!`); await espera(1000);
    for (const id of [...resto].reverse()) await ir('g1', { ...estPos[id] }); lleva.g1 = true; repintar(); await ir('g1', { x: M(A).x + 50, y: M(A).y });
    for (const id of resto) T.emitir('estacion', { pedido: p1.id, est: id, a: 'entregada' }); servido[A] = [tipo(e1), ...resto.map(tipo)]; delete lleva.g1; repintar(); await espera(1800);
  }
  narrar('Piden la cuenta desde el celular', 'Sin levantar la mano. La caja marca el pago y la mesa queda libre. La boleta sigue en su sistema de siempre.'); T.emitir('aviso', { mesa: A, tipo: 'cuenta', medio: 'tarjeta', partes: 1 }); sonar.llamado(); dice('c1', 'La cuenta, con tarjeta'); await espera(2400);
  const c = T.s.cuentas[T.s.mesas[A].cuenta]; await ir('g1', { ...caja }); dice('caja', 'Cobrado con tarjeta'); T.emitir('pagar', { cuenta: c.id, propina: 0, partes: 1, parte: 1, pagos: [{ medio: 'tarjeta', monto: totales(T.s, c).falta }] }); sonar.pagado(); await espera(1400); delete servido[A];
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
    etq(860, 200, 1.4, 'Pasillo del personal', 'sim-etq--chico', 'ep'), etq(660, H + 30, 1.3, 'Entrada', '', 'ee'),
    ...EST.map(([id, t]) => { const e = est(s, id), [y1, y2] = ZONA[id]; return etq(870, (y1 + y2) / 2, 2.3, `<b>${t}</b><small>${esc(L.estaciones.find(x => x.id === id).nombre)}</small>${e.listas ? `<em class="ok">${ico('check', 'ico--s')}Lista</em>` : e.espera ? `<em>${e.espera} en cola</em>` : ''}`, 'sim-etq--est', 'c' + id); }),
    etq(870, H - 170, 2.3, `<b>Caja</b><small>Mostrador</small>${pend ? `<em class="mal">${ico('alerta', 'ico--s')}Piden anular</em>` : ''}`, 'sim-etq--est', 'ccaja'),
    ...mesas.map(m => { const v = vistaMesa(s, m.n); return etq(m.x, m.y, 1.15, `<b class="num">${m.n}</b>${v.total ? `<small class="num">${clp(v.total)}</small>` : ''}`, `sim-etq--mesa es-${v.estado}`, 'n' + m.n); }),
    ...Object.entries(gente).filter(([, p]) => p.rol === 'garzon').map(([k, p]) => `<b class="sim-chapa" data-de="${k}" data-k="ch${k}">${p.chapa}</b>`),
  ].join('');
  return `<div class="sim-plano" data-k="plano"><div class="sim-lienzo" data-k="lienzo" data-ajeno role="img" aria-label="El local en 3D. Arrastre para girar, pellizque para acercar."></div>
  <div class="sim-etqs" data-k="etqs">${carteles}</div>
  <div class="sim-globos" aria-live="polite">${Object.entries(globo).map(([k, g]) => `<p class="sim-globo" data-k="g${g.id}" data-de="${k}">${gente[k].rol === 'garzon' ? ico('celular', 'ico--s') : ''}${esc(g.t)}</p>`).join('')}</div>
  ${v3 ? '' : '<p class="sim-cargando" data-k="cargando">Armando el local…</p>'}
  <div class="sim-camara"><button type="button" data-a="acercar" aria-label="Acercar">${ico('mas')}</button><button type="button" data-a="alejar" aria-label="Alejar">${ico('menos')}</button><button type="button" data-a="centrar" aria-label="Volver a la vista inicial">${ico('reiniciar')}</button></div><p class="sim-ayuda">Arrastre para girar · pellizque para acercar · dos dedos para mover</p></div>`;
}
// Lo que la escena 3D necesita saber del momento: estado de mesas y estaciones, la gente y lo servido.
const datos3d = s => ({ mesas: mesas.map(m => ({ n: m.n, estado: vistaMesa(s, m.n).estado })), est: Object.fromEntries(EST.map(([id]) => [id, est(s, id)])), cajaAlerta: anulacionesPendientes(s).length > 0,
  gente: Object.fromEntries([...cocina.map((p, i) => ['k' + i, { ...p, rol: 'cocina' }]), ...Object.entries(gente).map(([k, p]) => [k, { ...p, lleva: !!lleva[k], asiente: !!globo[k] && p.rol === 'caja' }])]), servido });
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
  if (!v3 && !montando) { montando = true; import('./sim3d.js').then(m => m.montar(pl.querySelector('.sim-lienzo'), { W, H, ZONA, mesas, cocina, nombre: L.nombre, reparto: Object.fromEntries(Object.entries(gente).map(([k, p]) => [k, p.modelo])), relleno: ['female-f', 'male-a', 'female-b', 'female-c', 'male-f', 'female-a', 'male-b'], modelos: 'modelos/', personas: 'modelos/gente/' })).then(a => { v3 = globalThis.simulador3d = a; repintar(); }).catch(e => { console.error(e); const c = document.querySelector('.sim-cargando'); if (c) c.textContent = 'Este equipo no pudo mostrar el 3D.'; }); }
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
