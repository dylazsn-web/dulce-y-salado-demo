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
const CAM0 = { gx: 50, gz: -26, z: 1.18, x: -40, y: 20 }; let camara = { ...CAM0 };
const aplicarCamara = () => { const m = document.querySelector('.s3-mundo'); if (m) m.style.cssText = `--gx:${camara.gx}deg;--gz:${camara.gz}deg;--zoom:${camara.z};--px:${camara.x}px;--py:${camara.y}px`; };
const zoom = (f) => { camara.z = Math.min(3.2, Math.max(0.55, camara.z * f)); aplicarCamara(); };
addEventListener('wheel', e => { if (!e.target.closest?.('.sim-plano')) return; e.preventDefault(); if (e.ctrlKey) zoom(Math.exp(-e.deltaY * 0.012)); else { camara.x -= e.deltaX; camara.y -= e.deltaY; aplicarCamara(); } }, { passive: false });
let gesto = 1; addEventListener('gesturestart', e => { if (e.target.closest?.('.sim-plano')) { e.preventDefault(); gesto = 1; } }); addEventListener('gesturechange', e => { if (e.target.closest?.('.sim-plano')) { e.preventDefault(); zoom(e.scale / gesto); gesto = e.scale; } });
let arrastre = null;
addEventListener('pointerdown', e => { if (e.target.closest?.('.sim-plano') && !e.target.closest('button')) { arrastre = { x: e.clientX, y: e.clientY, gx: camara.gx, gz: camara.gz }; document.documentElement.classList.add('girando'); } });
addEventListener('pointermove', e => { if (!arrastre) return; camara.gz = arrastre.gz + (e.clientX - arrastre.x) * 0.35; camara.gx = Math.min(78, Math.max(18, arrastre.gx - (e.clientY - arrastre.y) * 0.25)); aplicarCamara(); });
addEventListener('pointerup', () => { arrastre = null; document.documentElement.classList.remove('girando'); });
// El tamaño de la escena se ajusta al recuadro: así cabe entero en un notebook y en un monitor grande.
const ajustar = () => { const p = document.querySelector('.sim-plano'); if (p) document.documentElement.style.setProperty('--ajuste', Math.min(p.clientWidth / 1600, p.clientHeight / 1520).toFixed(3)); };
addEventListener('resize', ajustar);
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
  corriendo = true; T.reiniciar(); registro = []; for (const k in INICIO) Object.assign(gente[k], INICIO[k], { ms: 0 }); paso.n = 0; repintar(); await espera(400);
  narrar('Llega una familia', 'Se sientan en la mesa 6. Ahí encuentran la tarjeta con el código QR.'); await ir('c1', { x: M(6).x - 15, y: M(6).y + 36 }); await espera(900);
  narrar('Piden con el celular', 'Escanean el QR. Lo primero que ven es la promo del día y la de la semana. Eligen y mandan el pedido.'); dice('c1', 'Promo del día: Pizza Napolitana familiar', 3000); await espera(3200);
  const p1 = T.emitir('pedido', { canal: 'qr', mesa: 6, items: [item('a', 'sandwich.el-guameco', '', 'Sin mayo'), item('b', 'pizzas.napolitana', 'Familiar'), item('c', 'cafeteria.jugos-naturales')] }); sonar.enviar(); await espera(500);
  narrar('Cada estación imprime lo suyo', 'En sándwiches se imprime el Guameco. En pizzas sale la pizza y en bebidas, el jugo.'); await espera(4200);
  dice('g1', 'Mesa 6 pidió por QR'); await espera(2200);
  narrar('El garzón atiende la mesa 7', 'Anota el pedido en su celular. Cada estación recibe su parte.'); await ir('c2', { x: M(7).x - 15, y: M(7).y + 36 }); await ir('g2', { x: M(7).x + 50, y: M(7).y }); dice('g2', 'Mesa 7: dos tés y un kuchen'); await espera(1400);
  const p2 = T.emitir('pedido', { canal: 'mesa', mesa: 7, por: 'Garzón 2', items: [item('d', 'cafeteria.te'), item('e', 'cafeteria.te'), item('f', 'reposteria.kuchen-nuez', 'Trozo')] }); sonar.enviar(); await espera(2600);
  narrar('Bebidas termina primero', 'En la estación de bebidas marcan «listo». Al garzón le suena el celular con la mesa exacta.'); T.emitir('estacion', { pedido: p1.id, est: 'cafeteria', a: 'lista' }); sonar.listo(); dice('g1', '¡Jugo listo para la mesa 6!', 3200); await espera(1600);
  await ir('g1', { x: estPos.cafeteria.x, y: estPos.cafeteria.y }); lleva.g1 = 'jugo'; repintar(); await ir('g1', { x: M(6).x + 50, y: M(6).y }); T.emitir('estacion', { pedido: p1.id, est: 'cafeteria', a: 'entregada' }); delete lleva.g1; repintar(); await espera(900);
  narrar('Hay un té de más', 'El garzón pide anular un té de la mesa 7. En la caja deciden si lo anulan.'); dice('g2', 'Pedí anular un té'); T.emitir('pedirAnular', { pedido: p2.id, lid: 'e', por: 'Garzón 2' }); await espera(2400);
  dice('caja', 'Anulo un té. Se pidió dos veces.', 3000); await espera(1400); T.emitir('quitar', { pedido: p2.id, lid: 'e', por: 'Mostrador', motivo: 'Se pidió dos veces' }); sonar.quitar();
  narrar('Queda registrado', 'En su celular ustedes ven quién pidió anular el té, quién lo anuló, a qué hora y por qué.'); await espera(4400);
  narrar('Salen la pizza y el sándwich', 'Cada estación marca lo suyo. Cuando está todo, al garzón le avisa y lo lleva a la mesa 6.'); T.emitir('estacion', { pedido: p1.id, est: 'pizzas', a: 'lista' }); await espera(900); T.emitir('estacion', { pedido: p1.id, est: 'plancha', a: 'lista' }); sonar.listo(); dice('g1', '¡Mesa 6 lista!'); await espera(1000);
  await ir('g1', { x: estPos.pizzas.x, y: estPos.pizzas.y }); await ir('g1', { x: estPos.plancha.x, y: estPos.plancha.y }); lleva.g1 = 'pizza'; repintar(); await ir('g1', { x: M(6).x + 50, y: M(6).y });
  for (const e of ['pizzas', 'plancha']) T.emitir('estacion', { pedido: p1.id, est: e, a: 'entregada' }); delete lleva.g1; repintar(); await espera(1800);
  narrar('Piden la cuenta desde el celular', 'Sin levantar la mano. La caja marca el pago y la mesa queda libre. La boleta sigue en su sistema de siempre.'); T.emitir('aviso', { mesa: 6, tipo: 'cuenta', medio: 'tarjeta', partes: 1 }); sonar.llamado(); dice('c1', 'La cuenta, con tarjeta'); await espera(2400);
  const c = T.s.cuentas[T.s.mesas[6].cuenta]; await ir('g1', { ...caja }); dice('caja', 'Cobrado con tarjeta'); T.emitir('pagar', { cuenta: c.id, propina: 0, partes: 1, parte: 1, pagos: [{ medio: 'tarjeta', monto: totales(T.s, c).falta}] }); sonar.pagado(); await espera(1400);
  await ir('c1', { ...puerta }); narrar('Así se atendieron las dos mesas', 'Haga clic en «Ver de nuevo» para repetir la demostración.'); corriendo = false; repintar();
}

// ---------- El dibujo ----------
const est = (s, id) => { const cs = comandas(s, id).filter(c => c.items.some(i => !i.quitado)); return { espera: cs.filter(c => c.estado !== 'lista').length, listas: cs.filter(c => c.estado === 'lista').length }; };
// ---------- El local en 3D: piso inclinado, muebles con volumen y personas de pie mirando a la cámara ----------
const px = (x, y) => `left:${(x / W) * 100}%;top:${(y / H) * 100}%`;
const rect = (x1, y1, x2, y2) => `left:${(x1 / W) * 100}%;top:${(y1 / H) * 100}%;width:${((x2 - x1) / W) * 100}%;height:${((y2 - y1) / H) * 100}%`;
// Una caja con volumen: la tapa a la altura h y los cuatro costados de pie. z la levanta del piso (un monitor sobre el escritorio).
const caja3 = (x1, y1, x2, y2, h, clase, dentro = '', k = '', z = 0) => `<div class="b3 ${clase}" style="${rect(x1, y1, x2, y2)};--h:${h}px${z ? `;transform:translateZ(${z}px)` : ''}" ${k ? `data-k="${k}"` : ''}><i class="b3-n"></i><i class="b3-o"></i><i class="b3-e"></i><i class="b3-s"></i><div class="b3-tapa">${dentro}</div></div>`;
const cartel = (x, y, html, clase = '', k = '') => `<div class="s3-parado ${clase}" style="${px(x, y)}" ${k ? `data-k="${k}"` : ''}><div class="s3-parado__cara">${html}</div></div>`;
const sombra = (x, y, r = 22) => `<i class="s3-sombra" style="${px(x, y)};--r:${r}px"></i>`;
const figura = (k, p) => `${sombra(p.x, p.y, 20)}<div class="s3-parado s3-persona es-${p.rol || 'cocina'} ${p.y > 1365 ? 'es-fuera' : ''} ${p.camina ? 'es-camina' : ''} ${p.mira < 0 ? 'es-izq' : ''}" style="${px(p.x, p.y)};transition-duration:${p.ms || 0}ms" data-k="p${k}"><div class="s3-parado__cara"><img class="s3-sprite" src="local/img/gente/${lleva[k] && p.rol === 'garzon' ? 'bandeja' : p.img}.webp" alt="" draggable="false">${p.rol === 'garzon' ? `<b class="s3-chapa">${p.nombre.slice(-1)}</b>` : ''}</div></div>`;
// Mesas negras con sillas rojas y negras, como en las fotos del local.
const sillas = m => [[-15, -32, -1], [15, -32, -1], [-15, 32, 1], [15, 32, 1]].map(([dx, dy, lado], i) => { const x = m.x + dx, y = m.y + dy, c = 's3-silla ' + ((i + m.n) % 2 ? 's3-silla--roja' : ''); return caja3(x - 9, y - 8, x + 9, y + 8, 4, c, '', '', 16) + caja3(x - 1, y - 1, x + 1, y + 1, 16, 's3-pata') + caja3(x - 9, lado < 0 ? y - 10 : y + 7, x + 9, lado < 0 ? y - 7 : y + 10, 20, c, '', '', 16); }).join('');
function plano(s) {
  const pend = anulacionesPendientes(s).length, c = camara;
  return `<div class="sim-plano" data-k="plano"><div class="s3-mundo" role="img" aria-label="El local en 3D. Arrastre para girar, pellizque para acercar." style="--gx:${c.gx}deg;--gz:${c.gz}deg;--zoom:${c.z};--px:${c.x}px;--py:${c.y}px">
  <div class="s3-piso"></div><div class="s3-terraza" style="${rect(0, 1360, 1000, 1500)}"></div>
  ${caja3(0, 0, 780, 10, 96, 's3-muro')}${caja3(900, 0, 1000, 10, 96, 's3-muro')}${caja3(0, 0, 10, 1360, 96, 's3-muro')}${caja3(990, 0, 1000, 1360, 96, 's3-muro')}
  ${caja3(0, 1350, 620, 1360, 34, 's3-muro s3-muro--frente')}${caja3(700, 1350, 1000, 1360, 34, 's3-muro s3-muro--frente')}<div class="s3-letrero" style="${rect(80, 1326, 580, 1361)}"><span>Dulce &amp; Salado</span></div>${caja3(590, 1346, 620, 1366, 96, 's3-pilar-piedra')}
  ${[180, 470, 760, 1050].map(y => caja3(10, y, 24, y + 18, 96, 's3-pilar')).join('')}${caja3(12, 1120, 44, 1166, 84, 's3-refri', '<i></i>')}${caja3(12, 1170, 44, 1216, 84, 's3-refri', '<i></i>')}
  ${[[110, 1440], [300, 1440], [490, 1440]].map(([x, y]) => `${caja3(x - 22, y - 22, x + 22, y + 22, 26, 's3-mesa-terraza')}<div class="s3-quitasol" style="${px(x, y)}"></div>`).join('')}
  ${caja3(20, 20, 520, 230, 74, 's3-sala', '<b>Baños</b>')}
  <div class="s3-piso-pc" style="${rect(20, 230, 520, 370)}"></div>${caja3(20, 364, 360, 370, 50, 's3-tabique')}${caja3(440, 364, 520, 370, 50, 's3-tabique')}${caja3(514, 230, 520, 370, 50, 's3-tabique')}
  ${caja3(50, 250, 210, 295, 30, 's3-escritorio')}${caja3(108, 255, 158, 259, 32, 's3-monitor', '', '', 30)}${caja3(95, 270, 175, 282, 2, 's3-teclado', '', '', 30)}${caja3(222, 255, 244, 292, 44, 's3-torre', '<i></i>')}${caja3(120, 305, 142, 325, 22, 's3-silla')}${caja3(420, 245, 500, 290, 92, 's3-rack', '<i></i>')}
  ${cartel(290, 345, '<b>Sala del servidor</b><small>PC con la boleta (SII)</small>', 's3-cartel s3-cartel--chico')}
  <div class="s3-zona-personal" style="${rect(740, 0, 1000, 400)}"></div>${cartel(840, 160, 'Pasillo del personal', 's3-cartel s3-cartel--chico')}${cartel(660, 1360, 'Entrada', 's3-cartel')}
  ${EST.map(([id, t]) => { const e = est(s, id), [y1, y2] = ZONA[id], m = (y1 + y2) / 2, imp = Array.from({ length: Math.min(e.espera, 3) }, (_, i) => `<i class="s3-papel" style="--i:${i}"></i>`).join(''); return `<div class="s3-zona-est ${e.listas ? 'es-lista' : ''}" style="${rect(740, y1, 990, y2)}"></div>${caja3(744, y1 + 14, 790, y2 - 14, 38, 's3-meson ' + (e.listas ? 'es-lista' : ''), '', 'm' + id)}${caja3(754, m - 18, 782, m + 18, 22, 's3-impresora', imp, 'i' + id, 38)}${cartel(940, m + 60, `<b>${t}</b><small>${esc(L.estaciones.find(x => x.id === id).nombre)}</small>${e.listas ? `<em class="ok">${ico('check', 'ico--s')}Lista</em>` : e.espera ? `<em>${e.espera} en cola</em>` : ''}`, 's3-cartel s3-cartel--est', 'c' + id)}`; }).join('')}
  <div class="s3-zona-est s3-zona-caja ${pend ? 'es-alerta' : ''}" style="${rect(740, ZONA.caja[0], 990, ZONA.caja[1])}"></div>${caja3(744, 1080, 790, 1300, 42, 's3-meson s3-meson--caja')}${caja3(754, 1170, 782, 1200, 14, 's3-pos', '', '', 42)}${cartel(940, 1290, `<b>Caja</b><small>Mostrador</small>${pend ? `<em class="mal">${ico('alerta', 'ico--s')}Piden anular</em>` : ''}`, 's3-cartel s3-cartel--est', 'ccaja')}
  ${mesas.map(m => { const v = vistaMesa(s, m.n); return sombra(m.x, m.y, 40) + sillas(m) + caja3(m.x - 4, m.y - 4, m.x + 4, m.y + 4, 28, 's3-pata') + caja3(m.x - 14, m.y - 10, m.x + 14, m.y + 10, 2, 's3-pata') + caja3(m.x - 30, m.y - 20, m.x + 30, m.y + 20, 4, `s3-mesa es-${v.estado}`, '', 's3-mesa' + m.n, 28) + cartel(m.x, m.y, `<b class="num">${m.n}</b>${v.total ? `<small class="num">${clp(v.total)}</small>` : ''}`, `s3-cartel s3-cartel--mesa es-${v.estado}`, 'n' + m.n); }).join('')}
  ${cocina.map((p, i) => figura('k' + i, p)).join('')}${Object.entries(gente).map(([k, p]) => figura(k, p)).join('')}
  </div><div class="sim-globos" aria-live="polite">${Object.entries(globo).map(([k, g]) => `<p class="sim-globo" data-k="g${g.id}" data-de="${k}">${gente[k].rol === 'garzon' ? ico('celular', 'ico--s') : ''}${esc(g.t)}</p>`).join('')}</div>
  <div class="sim-camara"><button type="button" data-a="acercar" aria-label="Acercar">${ico('mas')}</button><button type="button" data-a="alejar" aria-label="Alejar">${ico('menos')}</button><button type="button" data-a="centrar" aria-label="Volver a la vista inicial">${ico('reiniciar')}</button></div><p class="sim-ayuda">Arrastre para girar · pellizque para acercar · dos dedos para mover</p></div>`;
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
(function seguir() { ajustar(); const pl = document.querySelector('.sim-plano'); if (pl) { const b = pl.getBoundingClientRect(); for (const g of document.querySelectorAll('.sim-globo[data-de]')) { const c = document.querySelector(`[data-k="p${g.dataset.de}"] .s3-sprite`)?.getBoundingClientRect(); if (c) { const m = g.offsetWidth / 2 + 10; g.style.left = Math.min(b.width - m, Math.max(m, c.left + c.width / 2 - b.left)) + 'px'; g.style.top = c.top - b.top - 8 + 'px'; } } } requestAnimationFrame(seguir); })();
arrancar('simulador', {
  vista,
  hechos: { empezar() { if (!corriendo) guion(); }, acercar() { zoom(1.25); }, alejar() { zoom(0.8); }, centrar() { camara = { ...CAM0 }; aplicarCamara(); }, pausa() { pausa = !pausa; repintar(); } },
  alCambiar(s, qq) { for (const o of qq.nuevos || []) { const c = contar(s, o); if (c) registro.push({ id: o.id, h: hora(o.ms), i: c[0], t: c[1] }); } },
});
