// El local visto desde arriba, funcionando con el mismo motor que las pantallas de la demo.
// Cada paso del guion emite un hecho real (pedido, «lista», anular, cobrar) y el plano dibuja lo que el motor dice.
// Cada simulador abre su propia sala, con internet: así el celular (QR de la mesa) y la app del garzón ven lo mismo.
const q = new URLSearchParams(location.search); if (!q.get('sala')) { q.set('sala', 'sim-' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('')); history.replaceState(null, '', '?' + q); }
const P = await import('./piezas.js'), { L, esc, clp, ico, arrancar, repintar, sello, botonModo, enlace } = P;
const { vistaMesa, comandas, anulacionesPendientes, totales, itemsDe } = await import('./nucleo.js');
const { sonar, hora } = await import('./base.js');
const { svgQR } = await import('./qr.js');
let T; // el motor: se toma de piezas.js, que lo crea al arrancar

// ---------- El local: se arma solo con los datos de cada local (cuántas mesas, qué estaciones, cuántos garzones).
// Baños y sala del servidor arriba a la izquierda, las estaciones y la caja por la derecha, las mesas en zigzag y la entrada abajo.
// Un local puede afinarlo con L.simulador (mesas del guion y qué piden). Las medidas son px de un dibujo de 1000 de ancho. ----------
const CFG = L.simulador || {};
// El frente que sobresale (como en Dulce & Salado: a la izquierda, con mesas; la entrada queda más adentro, bajo un toldo)
const ANEXO = CFG.anexo ? { x2: 560, fondo: 150, mesas: 3, ...CFG.anexo } : null;
const enSalon = L.mesas - (ANEXO?.mesas || 0), mesas = []; let filas = 0;
for (; mesas.length < enSalon; filas++) for (const x of filas % 2 ? [240, 460] : [130, 350, 570]) if (mesas.length < enSalon) mesas.push({ n: mesas.length + 1, x, y: 440 + filas * 100 });
const NE = L.estaciones.length, W = 1000, H = Math.max(440 + filas * 100 + 20, 400 + NE * 180 + 320);
if (ANEXO) for (let i = 0; i < ANEXO.mesas; i++) mesas.push({ n: mesas.length + 1, x: Math.round(ANEXO.x2 * (i + 0.5) / ANEXO.mesas), y: H + Math.round(ANEXO.fondo / 2) - 8 });
const FONDO = ANEXO ? ANEXO.fondo : 0; // hasta dónde llega el local hacia la calle
const EST = L.estaciones.map((e, i) => [e.id, 'Estación ' + (i + 1)]), ZONA = { caja: [H - 320, H - 10] };
L.estaciones.forEach((e, i) => { const h = (H - 320 - 400) / NE; ZONA[e.id] = [400 + i * h, 400 + (i + 1) * h]; });
const medio = id => (ZONA[id][0] + ZONA[id][1]) / 2, estPos = Object.fromEntries(L.estaciones.map(e => [e.id, { x: 712, y: medio(e.id) }]));
const caja = { x: 712, y: H - 170 }, puerta = { x: 660, y: H + FONDO + 70 }, pasillo = 700;
const M = n => mesas[n - 1];
const G2 = (L.garzones || []).length > 1 ? 'g2' : 'g1';
const INICIO = { g1: { x: 700, y: H - 350 }, ...(G2 === 'g2' ? { g2: { x: 700, y: 470 } } : {}), caja: { x: 860, y: H - 170 }, c1: { ...puerta }, c2: { ...puerta }, yo: ANEXO ? { x: 790, y: H + 62 } : { x: 760, y: H + 45 } };
// Quién es quién (personajes de Kenney Mini Characters): garzones de traje, cocineros de blanco, una familia y un abuelito con bastón
const nombreGarzon = i => L.garzones?.[i] || 'Garzón ' + (i + 1);
const gente = { g1: { rol: 'garzon', nombre: nombreGarzon(0), chapa: '1', modelo: 'male-d' }, ...(G2 === 'g2' ? { g2: { rol: 'garzon', nombre: nombreGarzon(1), chapa: '2', modelo: 'female-d' } } : {}), caja: { rol: 'caja', nombre: 'Mostrador', modelo: 'female-a' }, c1: { rol: 'cliente', nombre: 'Clientes', modelo: ['female-f', 'female-b', 'male-f'], nino: [2] }, c2: { rol: 'cliente', nombre: 'Cliente', modelo: 'male-b', baston: true }, yo: { rol: 'cliente', nombre: 'Usted', chapa: 'Usted', modelo: 'male-a', siempre: true } };
for (const k in INICIO) Object.assign(gente[k], INICIO[k]);
const COCINEROS = ['male-e', 'female-e', 'female-c', 'male-a'], cocina = L.estaciones.map((e, i) => ({ x: 870, y: medio(e.id), modelo: COCINEROS[i % COCINEROS.length], est: e.id }));
// ---------- La cámara: se gira arrastrando, se acerca pellizcando el trackpad y se mueve con dos dedos ----------
let v3 = null; // la escena 3D (sim3d.js), se monta cuando el recuadro existe
const enPlano = e => e.target.closest?.('.sim-plano') && !e.target.closest('button');
addEventListener('wheel', e => { if (!v3 || !enPlano(e)) return; e.preventDefault(); if (e.ctrlKey) v3.camara.zoom(Math.exp(-e.deltaY * 0.012)); else v3.camara.mover(e.deltaX, e.deltaY); }, { passive: false });
let gesto = 1; addEventListener('gesturestart', e => { if (enPlano(e)) { e.preventDefault(); gesto = 1; } }); addEventListener('gesturechange', e => { if (v3 && enPlano(e)) { e.preventDefault(); v3.camara.zoom(e.scale / gesto); gesto = e.scale; } });
let arrastre = null;
// Arrastrar su personaje («Usted») a una mesa: esa mesa pasa a ser la del QR
let arrastroYo = false;
const mesaCerca = (x, y) => mesas.reduce((m, t) => { const d = Math.hypot(t.x - x, t.y - y); return d < 80 && vistaMesa(T.s, t.n).estado === 'libre' && (!m || d < m.d) ? { n: t.n, d } : m; }, null);
addEventListener('pointerdown', e => {
  if (!enPlano(e)) return;
  if (v3?.tocar('yo', e.clientX, e.clientY) && !enVivo) { arrastroYo = true; e.target.setPointerCapture?.(e.pointerId); document.documentElement.classList.add('girando'); v3.arrastrar('yo', { x: gente.yo.x, y: gente.yo.y }); return; }
  arrastre = { x: e.clientX, y: e.clientY }; document.documentElement.classList.add('girando');
});
addEventListener('pointermove', e => { if (!arrastroYo) return; const p = v3.alPiso(e.clientX, e.clientY); if (p) { p.x = Math.max(20, Math.min(W - 20, p.x)); p.y = Math.max(20, Math.min(H + FONDO + 120, p.y)); v3.arrastrar('yo', p); gente.yo.x = p.x; gente.yo.y = p.y; } });
addEventListener('pointerup', e => {
  if (!arrastroYo) return; arrastroYo = false; document.documentElement.classList.remove('girando'); v3.arrastrar('yo', null);
  const m = mesaCerca(gente.yo.x, gente.yo.y); gente.yo.ms = 0;
  if (m) { VIVO = m.n; const s = silla(m.n); gente.yo.x = s.x; gente.yo.y = s.y; narrar(`Usted se sentó en la mesa ${m.n}`, `Escanee el código «Mesa ${m.n}» con su celular. Pida algo y mire cómo reacciona el local.`); sonar.toque?.(); }
  else { Object.assign(gente.yo, INICIO.yo); }
  repintar();
});
addEventListener('pointermove', e => { if (!arrastre || !v3) return; v3.camara.girar(e.clientX - arrastre.x, e.clientY - arrastre.y); arrastre = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { arrastre = null; document.documentElement.classList.remove('girando'); });
const servido = {}; // lo que ya está en cada mesa: jugo, pizza, sándwich
const globo = {}, lleva = {}; let enVivo = 0, paso = { n: 0, t: 'Así funcionaría en su local', s: 'Haga clic en «Empezar» para ver la demostración.' }, corriendo = false, pausa = false, registro = [];

// ---------- Caminar: por el pasillo entre las mesas y las estaciones, a paso tranquilo ----------
const espera = ms => new Promise(r => { const fin = Date.now() + ms; (function tic() { if (!corriendo && !enVivo) return r(); if (pausa) return setTimeout(tic, 120); Date.now() >= fin ? r() : setTimeout(tic, 60); })(); });
// Por dónde se puede caminar: una grilla de 10 px con muebles, muros y cocina bloqueados. El camino rodea las mesas.
const PASO = 10, GW = W / PASO + 1, GH = Math.ceil((H + FONDO + 160) / PASO);
const libre = (() => {
  const g = new Uint8Array(GW * GH).fill(1), tapar = (x1, y1, x2, y2) => { for (let y = Math.max(0, Math.floor(y1 / PASO)); y <= Math.min(GH - 1, Math.ceil(y2 / PASO)); y++) for (let x = Math.max(0, Math.floor(x1 / PASO)); x <= Math.min(GW - 1, Math.ceil(x2 / PASO)); x++) g[y * GW + x] = 0; };
  const r = 9; // medio cuerpo
  tapar(0, 0, W, 14); tapar(0, 0, 14, H + FONDO); tapar(W - 14, 0, W, H); tapar(0, 0, 525 + r, 375 + r); // muros, baños y sala del servidor
  tapar(740 - r, 380, W, H - 10); // estaciones y caja (el personal de cocina no camina)
  for (const m of mesas) tapar(m.x - 36 - r, m.y - 46 - r, m.x + 36 + r, m.y + 46 + r);
  if (ANEXO) { tapar(ANEXO.x2 - r, H - 2, ANEXO.x2 + 12 + r, H + FONDO + 12); tapar(0, H + FONDO - r, ANEXO.x2 + 12, H + FONDO + 14); }
  tapar(ANEXO ? ANEXO.x2 : 0, H - 2, 620 - r, H + 12); tapar(700 + r, H - 2, W, H + 12); // fachada con la puerta (620 a 700)
  if (ANEXO) { tapar(ANEXO.x2, H + 105, 620 - r, H + 115); tapar(700 + r, H + 105, W, H + 115); } // la reja del frente, con su portón
  return g;
})();
const celda = (x, y) => [Math.max(0, Math.min(GW - 1, Math.round(x / PASO))), Math.max(0, Math.min(GH - 1, Math.round(y / PASO)))];
const sePuede = (x, y) => { const [i, j] = celda(x, y); return libre[j * GW + i] === 1; };
const aLaVista = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 4); for (let i = 1; i < n; i++) if (!sePuede(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
function ruta(a, b) {
  const [ax, ay] = celda(a.x, a.y), [bx, by] = celda(b.x, b.y), ini = ay * GW + ax, fin = by * GW + bx;
  const ok = i => libre[i] === 1 || i === ini || i === fin;
  // salir de una silla o llegar a ella: se permite atravesar lo bloqueado solo cerca del inicio y del final
  const cerca = (i, c) => Math.abs(i % GW - c % GW) <= 5 && Math.abs(((i / GW) | 0) - ((c / GW) | 0)) <= 5;
  const g = new Float32Array(GW * GH).fill(Infinity), de = new Int32Array(GW * GH).fill(-1), abiertos = [ini]; g[ini] = 0;
  const h = i => Math.hypot(i % GW - bx, ((i / GW) | 0) - by);
  while (abiertos.length) {
    let k = 0; for (let i = 1; i < abiertos.length; i++) if (g[abiertos[i]] + h(abiertos[i]) < g[abiertos[k]] + h(abiertos[k])) k = i;
    const c = abiertos.splice(k, 1)[0]; if (c === fin) break;
    const cx = c % GW, cy = (c / GW) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx; if (!ok(n) && !cerca(n, ini) && !cerca(n, fin)) continue;
      const v = g[c] + (dx && dy ? 1.414 : 1) + (ok(n) ? 0 : 6); if (v < g[n]) { if (g[n] === Infinity) abiertos.push(n); g[n] = v; de[n] = c; }
    }
  }
  if (de[fin] < 0) return [b];
  const pts = []; for (let i = fin; i !== ini && i >= 0; i = de[i]) pts.unshift({ x: (i % GW) * PASO, y: ((i / GW) | 0) * PASO }); pts[pts.length - 1] = b;
  // Alisar: de cada punto, saltar al más lejano que se vea sin chocar
  const lisa = [a]; let i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !aLaVista(lisa.at(-1), pts[j])) j--; lisa.push(pts[j]); i = j; }
  if (lisa.at(-1) !== b) lisa.push(b); return lisa.slice(1);
}
async function ir(k, a) {
  const p = gente[k];
  for (const t of ruta({ x: p.x, y: p.y }, a)) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < 2) continue; p.mira = t.x < p.x - 2 ? -1 : t.x > p.x + 2 ? 1 : p.mira || 1; p.x = t.x; p.y = t.y; p.ms = Math.max(250, d / 0.15); p.camina = true; repintar(); await espera(p.ms + 30); } p.camina = false; repintar();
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
  const { qr, gz, a: A, b: B } = elegir(); atiende[A] = 'g1'; atiende[B] = G2; const cuantos = n => n === 1 ? 'un' : n === 2 ? 'dos' : n;
  narrar('Llega una familia', `Se sientan en la mesa ${A}. Ahí encuentran la tarjeta con el código QR.`); await ir('c1', silla(A)); await espera(900);
  narrar('Piden con el celular', 'Escanean el QR, miran la carta con fotos y las promos, eligen y mandan el pedido.'); dice('c1', CFG.promo || (L.promo?.titulo ? 'Promo del día: ' + L.promo.titulo : 'Pedimos desde la mesa'), 3000); await espera(3200);
  const p1 = T.emitir('pedido', { canal: 'qr', mesa: A, items: qr.map(([pid, v, nota], i) => item('q' + i, pid, v, nota)) }); sonar.enviar(); await espera(500);
  const estQR = [...new Set(qr.map(([pid]) => prod(pid).estacion))], nomEst = id => L.estaciones.find(e => e.id === id).nombre.toLowerCase();
  narrar('Cada estación imprime lo suyo', lista(estQR.map(id => `en ${nomEst(id)} sale ${lista(qr.filter(([pid]) => prod(pid).estacion === id).map(([pid]) => nom(pid)))}`)).replace(/^./, c => c.toUpperCase()) + '.'); await espera(4200);
  dice('g1', `Mesa ${A} pidió por QR`); await espera(2200);
  narrar(`El garzón atiende la mesa ${B}`, 'Anota el pedido en su celular. Cada estación recibe su parte.'); await ir('c2', silla(B)); await ir(G2, alLado(B));
  dice(G2, `Mesa ${B}: ${cuantos(2)} ${nom(gz[0][0])} y ${nom(gz[2][0])}`); await espera(1400);
  const p2 = T.emitir('pedido', { canal: 'mesa', mesa: B, por: gente[G2].nombre, items: gz.map(([pid, v], i) => item('g' + i, pid, v)) }); sonar.enviar(); await espera(2600);
  // La estación que termina primero: la última del pedido QR (normalmente, bebidas)
  const e1 = estQR.at(-1), resto = estQR.slice(0, -1), lo1 = qr.filter(([pid]) => prod(pid).estacion === e1).map(([pid]) => nom(pid));
  narrar(`${L.estaciones.find(e => e.id === e1).nombre} termina primero`, 'Marcan «listo» y al garzón le suena el celular con la mesa exacta.'); T.emitir('estacion', { pedido: p1.id, est: e1, a: 'lista' }); sonar.listo(); dice('g1', `¡${lista(lo1).replace(/^./, c => c.toUpperCase())} listo para la mesa ${A}!`, 3200); await espera(1600);
  await ir('g1', { ...estPos[e1] }); lleva.g1 = true; repintar(); await ir('g1', alLado(A)); T.emitir('estacion', { pedido: p1.id, est: e1, a: 'entregada' }); servido[A] = [tipo(e1)]; delete lleva.g1; repintar(); await espera(900);
  const dup = nom(gz[1][0]);
  narrar(`Hay ${dup.endsWith('a') ? 'una' : 'un'} ${dup} de más`, `El garzón pide anular ${dup} de la mesa ${B}. En la caja deciden si lo anulan.`); dice(G2, `Pedí anular ${dup}`); T.emitir('pedirAnular', { pedido: p2.id, lid: 'g1', por: gente[G2].nombre }); await espera(2400);
  dice('caja', `Anulo ${dup}. Se pidió dos veces.`, 3000); await espera(1400); T.emitir('quitar', { pedido: p2.id, lid: 'g1', por: 'Mostrador', motivo: 'Se pidió dos veces' }); sonar.quitar();
  narrar('Queda registrado', `En su celular ustedes ven quién pidió anular ${dup}, quién lo anuló, a qué hora y por qué.`); await espera(4400);
  if (resto.length) {
    narrar(`Sale ${lista(resto.flatMap(id => qr.filter(([pid]) => prod(pid).estacion === id).map(([pid]) => nom(pid))))}`, `Cada estación marca lo suyo. Cuando está todo, al garzón le avisa y lo lleva a la mesa ${A}.`);
    for (const id of resto) { T.emitir('estacion', { pedido: p1.id, est: id, a: 'lista' }); await espera(900); } sonar.listo(); dice('g1', `¡Mesa ${A} lista!`); await espera(1000);
    for (const id of [...resto].reverse()) await ir('g1', { ...estPos[id] }); lleva.g1 = true; repintar(); await ir('g1', alLado(A));
    for (const id of resto) T.emitir('estacion', { pedido: p1.id, est: id, a: 'entregada' }); servido[A] = [tipo(e1), ...resto.map(tipo)]; delete lleva.g1; repintar(); await espera(1800);
  }
  narrar('Piden la cuenta desde el celular', 'Sin levantar la mano. La caja marca el pago y la mesa queda libre. La boleta sigue en su sistema de siempre.'); T.emitir('aviso', { mesa: A, tipo: 'cuenta', medio: 'tarjeta', partes: 1 }); sonar.llamado(); dice('c1', 'La cuenta, con tarjeta'); await espera(2400);
  const c = T.s.cuentas[T.s.mesas[A].cuenta]; await ir('g1', { ...caja }); dice('caja', 'Cobrado con tarjeta'); T.emitir('pagar', { cuenta: c.id, propina: 0, partes: 1, parte: 1, pagos: [{ medio: 'tarjeta', monto: totales(T.s, c).falta }] }); sonar.pagado(); await espera(1400); delete servido[A];
  await ir('c1', { ...puerta }); narrar('Así se atendieron las dos mesas', 'Haga clic en «Ver de nuevo» para repetir la demostración.'); corriendo = false; repintar();
}

// ---------- En vivo: usted escanea el QR de una mesa, pide desde su celular y el local entero reacciona ----------
let VIVO = CFG.vivo || mesas.at(-4)?.n || 1; const GV = G2, sala = q.get('sala');
const base = L.publicada && !/^(localhost|127\.)/.test(location.hostname) ? L.publicada : new URL('.', location.href).href;
const urlDe = pag => new URL(pag + (pag.includes('?') ? '&' : '?') + 'sala=' + encodeURIComponent(sala), base).href;
const urlMesa = () => urlDe('mesa.html?mesa=' + VIVO), URL_GARZON = urlDe('garzon.html');
let qrGrande = '', atendidos = new Set();
const silla = n => ({ x: M(n).x - 16, y: M(n).y + 36 }), alLado = n => ({ x: M(n).x + 56, y: M(n).y });
async function vivo(f) { enVivo++; try { await f(); } finally { enVivo--; repintar(); } }
async function sentarme() { if (Math.hypot(gente.yo.x - silla(VIVO).x, gente.yo.y - silla(VIVO).y) < 5) return; await ir('yo', silla(VIVO)); }
// Llega su pedido: cada estación lo prepara, el garzón lo retira y se lo lleva a la mesa
const pedidoVivo = p => vivo(async () => { atiende[VIVO] = GV;
  narrar('¡Llegó su pedido!', `La mesa ${VIVO} pidió por QR. Cada estación recibe e imprime solo lo suyo.`); sentarme();
  if (p.estado === 'por-aprobar') { await espera(1500); T.emitir('aprobar', { pedido: p.id, por: gente[GV].nombre }); }
  const ests = [...new Set(p.items.map(i => i.estacion))];
  await espera(3500);
  for (const id of ests) {
    const lo = p.items.filter(i => i.estacion === id).map(i => (i.cocina || i.nombre).toLowerCase());
    narrar(`${L.estaciones.find(e => e.id === id).nombre}: listo`, `Marcan «listo» y al garzón le avisa en su celular. Lo retira y se lo lleva.`);
    T.emitir('estacion', { pedido: p.id, est: id, a: 'lista' }); sonar.listo(); dice(GV, `¡${lista(lo).replace(/^./, c => c.toUpperCase())} para la mesa ${VIVO}!`, 3000); await espera(1200);
    await ir(GV, { ...estPos[id] }); lleva[GV] = true; repintar(); await ir(GV, alLado(VIVO));
    T.emitir('estacion', { pedido: p.id, est: id, a: 'entregada' }); servido[VIVO] = [...(servido[VIVO] || []), tipo(id)]; delete lleva[GV]; repintar(); await espera(1500);
  }
  narrar('Ya está servido', 'Cuando quiera, pida la cuenta desde su celular: «Llamar», «Pedir la cuenta» y elija cómo paga.');
});
// Pide la cuenta (o llama al garzón): el garzón toma el aviso, va a la mesa y cobra en la caja
const avisoVivo = o => vivo(async () => { atiende[VIVO] = GV;
  const a = T.s.avisos[o.mesa + '|' + o.tipo]; if (!a) return;
  T.emitir('voy', { key: a.key, aviso: a.id, por: gente[GV].nombre });
  const medio = L.medios.find(m => m.id === a.medio)?.nombre.toLowerCase() || 'efectivo';
  narrar(o.tipo === 'cuenta' ? 'Pidió la cuenta' : 'Llamó al garzón', o.tipo === 'cuenta' ? `Paga con ${medio}. Al garzón le llega el aviso con la mesa y el monto.` : 'Al garzón le llega el aviso con la mesa exacta.');
  dice(GV, o.tipo === 'cuenta' ? `Mesa ${VIVO}: la cuenta, ${medio}` : `Mesa ${VIVO} me llama`); await ir(GV, alLado(VIVO)); await espera(1200);
  if (o.tipo !== 'cuenta') { T.emitir('avisoListo', { key: a.key, aviso: a.id }); return; }
  const c = T.s.cuentas[T.s.mesas[VIVO].cuenta]; if (!c) return;
  await ir(GV, { ...caja }); dice('caja', `Cobrado: ${clp(totales(T.s, c).falta)} en ${medio}`, 3000);
  T.emitir('pagar', { cuenta: c.id, propina: 0, partes: 1, parte: c.pagadas + 1, pagos: [{ medio: a.medio && L.medios.some(m => m.id === a.medio) ? a.medio : 'efectivo', monto: totales(T.s, c).falta }] });
  T.emitir('avisoListo', { key: a.key, aviso: a.id }); sonar.pagado(); await espera(1500); delete servido[VIVO];
  narrar('Pagado y registrado', 'La caja cuadra sola y el dueño lo ve en su celular. La mesa queda libre.'); await espera(2500); await ir('yo', { ...INICIO.yo });
});
// ---------- Todo conectado: cada hecho del motor viaja como luz por la red del local (ver sim3d.js, flujo) ----------
const atiende = {}; // qué garzón lleva cada mesa
const quien = nombre => Object.keys(gente).find(k => gente[k].nombre === nombre) || 'g1';
function verFlujo(s, qq) {
  if (!v3 || qq.reinicio) return;
  const SV = { servidor: 1 }, DU = { dueno: 1 }, gz = mesa => ({ gente: atiende[mesa] || 'g1' });
  for (const o of qq.nuevos || []) {
    const p = s.pedidos[o.pedido || o.id];
    if (o.k === 'pedido' && p) { const desde = o.canal === 'qr' ? { mesa: o.mesa } : o.canal === 'mesa' ? { gente: quien(o.por) } : SV; for (const est of new Set(p.items.map(i => i.estacion))) v3.flujo([desde, SV, { est }], 'pedido'); v3.flujo([desde, SV, DU], 'pedido'); }
    if (o.k === 'aprobar' && p) for (const est of new Set(p.items.map(i => i.estacion))) v3.flujo([SV, { est }], 'pedido');
    if (o.k === 'estacion' && o.a === 'lista' && p) v3.flujo([{ est: o.est }, SV, p.mesa ? gz(p.mesa) : { caja: 1 }], 'listo');
    if (o.k === 'aviso') v3.flujo([{ mesa: o.mesa }, SV, gz(o.mesa)], 'aviso');
    if (o.k === 'voy') { const a = Object.values(s.avisos).find(x => x.id === o.aviso); if (a) v3.flujo([{ gente: quien(o.por) }, SV, { mesa: a.mesa }], 'listo'); }
    if (o.k === 'pedirAnular') v3.flujo([{ gente: quien(o.por) }, SV, { caja: 1 }], 'aviso');
    if (o.k === 'quitar' && p) { const i = p.items.find(x => x.lid === o.lid); v3.flujo([{ caja: 1 }, SV, i ? { est: i.estacion } : DU], 'aviso'); v3.flujo([{ caja: 1 }, SV, DU], 'aviso'); }
    if (o.k === 'pagar') v3.flujo([{ caja: 1 }, SV, DU], 'pago');
  }
}
function enVivoVer(s, qq) {
  for (const o of qq.nuevos || []) {
    if (atendidos.has(o.id)) continue;
    if (o.k === 'pedido' && o.mesa === VIVO && s.pedidos[o.id]) { atendidos.add(o.id); pedidoVivo(s.pedidos[o.id]); }
    if (o.k === 'aviso' && o.mesa === VIVO) { atendidos.add(o.id); avisoVivo(o); }
  }
  // Abrió la mesa en su celular: entra al local y se sienta
  if (T.pantallas?.().includes('mesa') && gente.yo.y > H + FONDO && !enVivo && !arrastroYo) vivo(async () => { narrar(`Usted llegó a la mesa ${VIVO}`, 'En su celular ya ve la carta de esta mesa. Pida lo que quiera.'); await sentarme(); });
}
const tarjetaVivo = () => `<section class="sim-vivo" data-k="vivo"><h3>Pruébelo usted</h3><p>Arrastre a «Usted» (afuera, junto a la entrada) hasta una mesa. Después escanee el código: se abre esa mesa en su celular. Pida algo y mire cómo reacciona el local.</p>
  <div class="sim-vivo__qrs"><button type="button" class="sim-qr ${qrGrande === 'mesa' ? 'es-grande' : ''}" data-a="qrMesa" aria-label="Agrandar el código de la mesa ${VIVO}">${svgQR(urlMesa())}<span>Mesa ${VIVO}</span></button>
  <button type="button" class="sim-qr ${qrGrande === 'garzon' ? 'es-grande' : ''}" data-a="qrGarzon" aria-label="Agrandar el código de la app del garzón">${svgQR(URL_GARZON)}<span>App del garzón</span></button></div></section>`;

// ---------- El dibujo ----------
const est = (s, id) => { const cs = comandas(s, id).filter(c => c.items.some(i => !i.quitado)); return { espera: cs.filter(c => c.estado !== 'lista').length, listas: cs.filter(c => c.estado === 'lista').length }; };
// ---------- Los carteles en HTML, encima de la escena 3D: cada uno sabe a qué punto del local pertenece ----------
const etq = (x, y, alto, html, clase = '', k = '') => `<div class="sim-etq ${clase}" data-p="${x},${y},${alto}" ${k ? `data-k="${k}"` : ''}>${html}</div>`;
function plano(s) {
  const pend = anulacionesPendientes(s).length;
  const carteles = [
    etq(140, 120, 2.6, '<b>Baños</b>', 'sim-etq--chico', 'eb'), etq(233, 273, 2.35, '<b>El sistema</b><small>PC de la sala del servidor</small>', 'sim-etq--chico sim-etq--sistema', 'es'), etq(W + 90, 420, 3.35, '<b>Celular del dueño</b><small>Ve todo en vivo</small>', 'sim-etq--chico', 'edu'),
    etq(860, 200, 1.4, 'Pasillo del personal', 'sim-etq--chico', 'ep'), etq(660, H + 60, 1.3, 'Entrada', '', 'ee'),
    ...EST.map(([id, t]) => { const e = est(s, id), [y1, y2] = ZONA[id]; return etq(870, (y1 + y2) / 2, 2.3, `<b>${t}</b><small>${esc(L.estaciones.find(x => x.id === id).nombre)}</small>${e.listas ? `<em class="ok">${ico('check', 'ico--s')}Lista</em>` : e.espera ? `<em>${e.espera} en cola</em>` : ''}`, 'sim-etq--est', 'c' + id); }),
    etq(870, H - 170, 2.3, `<b>Caja</b><small>Mostrador</small>${pend ? `<em class="mal">${ico('alerta', 'ico--s')}Piden anular</em>` : ''}`, 'sim-etq--est', 'ccaja'),
    ...mesas.map(m => { const v = vistaMesa(s, m.n); return etq(m.x, m.y, 1.0, `<b class="num">${m.n}</b>${v.total ? `<small class="num">${clp(v.total)}</small>` : ''}`, `sim-etq--mesa es-${v.estado}`, 'n' + m.n); }),
    ...Object.entries(gente).filter(([, p]) => p.chapa).map(([k, p]) => `<b class="sim-chapa ${p.rol === 'cliente' ? 'sim-chapa--yo' : ''}" data-de="${k}" data-k="ch${k}">${p.chapa}</b>`),
  ].join('');
  return `<div class="sim-plano" data-k="plano"><div class="sim-lienzo" data-k="lienzo" data-ajeno role="img" aria-label="El local en 3D. Arrastre para girar, pellizque para acercar."></div>
  <div class="sim-etqs" data-k="etqs">${carteles}</div>
  <div class="sim-globos" aria-live="polite">${Object.entries(globo).map(([k, g]) => `<p class="sim-globo" data-k="g${g.id}" data-de="${k}">${gente[k].rol === 'garzon' ? ico('celular', 'ico--s') : ''}${esc(g.t)}</p>`).join('')}</div>
  ${v3 ? '' : '<p class="sim-cargando" data-k="cargando">Armando el local…</p>'}
  <div class="sim-camara"><button type="button" data-a="acercar" aria-label="Acercar">${ico('mas')}</button><button type="button" data-a="alejar" aria-label="Alejar">${ico('menos')}</button><button type="button" data-a="centrar" aria-label="Volver a la vista inicial">${ico('reiniciar')}</button></div><p class="sim-ayuda">Arrastre para girar · pellizque para acercar · dos dedos para mover</p></div>`;
}
// Lo que la escena 3D necesita saber del momento: estado de mesas y estaciones, la gente y lo servido.
// Qué modelo de comida corresponde a cada producto (por su categoría y nombre)
const comidaDe = i => { const id = i.pid, c = id.split('.')[0];
  if (c === 'pizzas') return 'pizza'; if (c === 'completos') return 'completo'; if (c === 'reposteria') return 'kuchen'; if (c === 'helados') return 'helado';
  if (/sandwich|hamburguesa|lomito/.test(c)) return 'burger';
  if (/jugo|batido|limonada/.test(id)) return 'jugo'; if (/bebida|aquarius|lata/.test(id)) return 'lata'; if (/mineral/.test(id)) return 'botella';
  if (c === 'cafeteria' || /cafe|te|tragos/.test(c)) return 'taza'; return 'plato'; };
const comidaMesa = (s, n) => { const c = s.cuentas[s.mesas[n]?.cuenta]; if (!c) return []; const ahora = Date.now();
  return itemsDe(s, c).filter(i => !i.quitado && (i.estado === 'entregada' || ahora - i.ms > 5 * 60000)).flatMap(i => Array(Math.min(i.cant || 1, 4)).fill(comidaDe(i))); };
const datos3d = s => ({ mesas: mesas.map(m => ({ n: m.n, estado: vistaMesa(s, m.n).estado, comida: comidaMesa(s, m.n) })), est: Object.fromEntries(EST.map(([id]) => [id, est(s, id)])), cajaAlerta: anulacionesPendientes(s).length > 0,
  gente: Object.fromEntries([...cocina.map((p, i) => ['k' + i, { ...p, rol: 'cocina' }]), ...Object.entries(gente).map(([k, p]) => [k, { ...p, lleva: !!lleva[k], asiente: !!globo[k] && p.rol === 'caja' }])]), servido });
function vista() {
  T ||= P.T; const s = T.s; v3?.actualizar(datos3d(s));
  return `<main class="sim" data-k="sim"><section class="sim-lado"><header class="sim-cab">${sello('sello')}<div><p class="sim-sobre">Simulador · ${esc(L.nombre)}</p><h1>Así funcionaría en su local</h1></div>${botonModo()}</header>
  <div class="sim-paso" aria-live="polite" data-k="paso${paso.n}">${paso.n ? `<span class="sim-paso__n num">${paso.n}</span>` : ''}<h2>${esc(paso.t)}</h2><p>${esc(paso.s)}</p></div>
  <div class="sim-botones">${corriendo ? `<button class="btn btn--suave btn--grande" type="button" data-a="pausa">${pausa ? 'Seguir' : 'Pausa'}</button>` : `<button class="btn btn--principal btn--grande" type="button" data-a="empezar">${paso.n ? 'Ver de nuevo' : 'Empezar'}</button>`}</div>
  ${tarjetaVivo()}
  <h3 class="sim-sub">Lo que registra el sistema</h3><ol class="sim-registro grupo">${registro.slice(-6).reverse().map(r => `<li data-k="${r.id}"><span class="num">${r.h}</span>${r.i}<p>${r.t}</p></li>`).join('') || '<li class="sim-vacio"><p>Aquí aparece cada cosa que pasa, con su hora.</p></li>'}</ol>
  <p class="sim-nota">Según el plano dibujado en la visita. Las estaciones y las mesas se ajustan al local real.</p></section>
  <section class="sim-escena">${plano(s)}<p class="sim-leyenda"><span class="es-libre"></span>Mesa libre<span class="es-ocupada"></span>Con gente<span class="es-listo"></span>Plato listo<span class="es-garzon"></span>Garzón<span class="es-cliente"></span>Cliente</p></section></main>`;
}

// Monta la escena cuando el recuadro existe y, en cada cuadro, pone carteles y globos sobre su punto del local.
let montando = false;
(function seguir() {
  requestAnimationFrame(seguir);
  const pl = document.querySelector('.sim-plano'); if (!pl) return;
  if (!v3 && !montando) { montando = true; import('./sim3d.js').then(m => m.montar(pl.querySelector('.sim-lienzo'), { W, H, ZONA, mesas, cocina, nombre: L.nombre, anexo: ANEXO, reparto: Object.fromEntries(Object.entries(gente).map(([k, p]) => [k, p.modelo])), relleno: ['female-f', 'male-a', 'female-b', 'female-c', 'male-f', 'female-a', 'male-b'], modelos: 'modelos/', personas: 'modelos/gente/' })).then(a => { v3 = globalThis.simulador3d = a; repintar(); }).catch(e => { console.error(e); const c = document.querySelector('.sim-cargando'); if (c) c.textContent = 'Este equipo no pudo mostrar el 3D.'; }); }
  if (!v3) return;
  for (const el of pl.querySelectorAll('.sim-etq[data-p]')) { const [x, y, a] = el.dataset.p.split(',').map(Number), p = v3.aPantalla(x, y, a); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`; el.style.visibility = p.ve ? '' : 'hidden'; }
  for (const el of pl.querySelectorAll('.sim-chapa[data-de]')) { const p = v3.cabeza(el.dataset.de); if (p) { el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; el.style.visibility = p.ve ? '' : 'hidden'; } }
  const b = pl.getBoundingClientRect();
  for (const g of pl.querySelectorAll('.sim-globo[data-de]')) { const p = v3.cabeza(g.dataset.de); if (p) { const m = g.offsetWidth / 2 + 10; g.style.left = Math.min(b.width - m, Math.max(m, p.x)) + 'px'; g.style.top = p.y - 14 + 'px'; } }
})();
arrancar('simulador', {
  vista,
  hechos: { empezar() { if (!corriendo) guion(); }, acercar() { v3?.camara.zoom(1.3); }, alejar() { v3?.camara.zoom(0.77); }, centrar() { v3?.camara.centrar(); }, pausa() { pausa = !pausa; repintar(); }, qrMesa() { qrGrande = qrGrande === 'mesa' ? '' : 'mesa'; repintar(); }, qrGarzon() { qrGrande = qrGrande === 'garzon' ? '' : 'garzon'; repintar(); } },
  alCambiar(s, qq) { if (qq.reinicio) atendidos = new Set(); verFlujo(s, qq); enVivoVer(s, qq); for (const o of qq.nuevos || []) { const c = contar(s, o); if (c) registro.push({ id: o.id, h: hora(o.ms), i: c[0], t: c[1] }); } },
});
