// Lógica pura: de una lista de hechos al estado del restaurante. Sin pantalla y sin red.
const EST = ['nueva', 'preparando', 'lista', 'entregada'];
export const clp = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+$)/g, '.');
export const minutos = (desde, ahora = Date.now()) => Math.max(0, Math.floor((ahora - desde) / 60000));

const indices = new WeakMap();
export function indice(L) {
  if (!indices.has(L)) {
    const m = new Map();
    for (const c of L.carta) for (const p of c.productos) m.set(p.id, { ...p, cat: c.id, catNombre: c.corto, img: c.img });
    indices.set(L, m);
  }
  return indices.get(L);
}

export function estadoInicial(L, base) {
  const s = {
    precios: {}, agotados: {}, promo: { ...L.promo }, promoSemana: L.promoSemana ? { ...L.promoSemana } : null, anular: {}, mesas: {}, cuentas: {}, pedidos: {}, avisos: {},
    cierre: null, cambios: {}, nPedido: 0, gastos: [], base, qrDirecto: L.qrDirecto !== false,
  };
  for (let i = 1; i <= L.mesas; i++) s.mesas[i] = { n: i, cuenta: null, vuelta: 0 };
  L.inicio.forEach((m, k) => {
    const ms = base - m.min * 60000;
    aplicar(s, L, {
      k: 'pedido', id: 'ini' + k, ms, canal: 'mesa', mesa: m.mesa, por: L.garzones[k % L.garzones.length],
      items: m.items.map(([pid, v, cant, nota], i) => ({ lid: 'i' + i, pid, var: v, cant, nota: nota || '' })),
    });
    const p = s.pedidos['ini' + k];
    for (const e in p.est) {
      const propios = m.items.filter(([pid]) => indice(L).get(pid).estacion === e);
      if (m.listo || propios.every(x => x[4])) p.est[e] = { a: 'entregada', ms };
      else if (m.min > 5) p.est[e] = { a: 'preparando', ms };
    }
  });
  return s;
}

export const precioBase = (L, pid, v = '') => indice(L).get(pid)?.precios[v];
export const precioDe = (s, L, pid, v = '') => s.precios[pid + '|' + v] ?? precioBase(L, pid, v);
// Dos promos: la del día y la de la semana. Vale la que esté activa, rebaje el precio y no esté agotada.
export const promoVigente = (s, L, p) => !!(p?.activa && !s.agotados[p.pid] && p.precio < precioDe(s, L, p.pid, p.var));
const promoDe = (s, L, pid, v) => [s.promo, s.promoSemana].find(p => p?.pid === pid && p.var === v && promoVigente(s, L, p));
export const promoVale = (s, L, pid, v = '') => !!promoDe(s, L, pid, v);
export const precioVenta = (s, L, pid, v = '') => promoDe(s, L, pid, v)?.precio ?? precioDe(s, L, pid, v);

const entero = n => Number.isFinite(n) && n >= 0 && Math.floor(n) === n;

function limpiarItems(s, L, items) {
  return (Array.isArray(items) ? items : []).slice(0, 60).flatMap(i => {
    const p = indice(L).get(i?.pid);
    if (!p || !(String(i.var ?? '') in p.precios)) return [];
    const cant = Math.min(50, Math.max(1, Math.floor(i.cant) || 1));
    // El precio queda fijo al pedir: si después cambia, la cuenta ya abierta no se mueve.
    return [{
      lid: String(i.lid), pid: p.id, var: i.var || '', cant, nota: String(i.nota || '').slice(0, 200),
      precio: entero(i.precio) ? i.precio : precioVenta(s, L, p.id, i.var || ''),
      nombre: p.nombre, cocina: p.cocina || p.nombre, estacion: p.estacion,
    }];
  });
}

const hechos = {
  pedido(s, L, o) {
    if (s.pedidos[o.id]) return;
    const items = limpiarItems(s, L, o.items);
    if (!items.length) return;
    const deMesa = o.canal === 'mesa' || o.canal === 'qr';
    const mesa = deMesa ? s.mesas[o.mesa] : null;
    if (deMesa && !mesa) return;
    const p = {
      id: o.id, n: ++s.nPedido, ms: o.ms, canal: o.canal, mesa: deMesa ? o.mesa : null, por: o.por || '',
      nombre: String(o.nombre || '').slice(0, 40), hora: o.hora || '', tel: String(o.tel || '').slice(0, 20), nota: String(o.nota || '').slice(0, 120),
      estado: o.canal === 'qr' && !s.qrDirecto ? 'por-aprobar' : 'en-cocina', directo: o.canal === 'qr' && s.qrDirecto, items, est: {}, cuenta: null, agregado: false,
    };
    s.pedidos[o.id] = p;
    if (p.estado === 'en-cocina') aCocina(s, p, o.ms);
  },
  // Cambia solo los pedidos que vienen: los que ya esperaban siguen esperando.
  ajuste(s, L, o) { if (typeof o.qrDirecto === 'boolean') s.qrDirecto = o.qrDirecto; },
  aprobar(s, L, o) {
    const p = s.pedidos[o.pedido];
    if (!p || p.estado !== 'por-aprobar') return;
    p.estado = 'en-cocina'; p.por = o.por || p.por;
    aCocina(s, p, o.ms);
  },
  rechazar(s, L, o) {
    const p = s.pedidos[o.pedido];
    if (p?.estado === 'por-aprobar') { p.estado = 'rechazado'; p.cerradoMs = o.ms; }
  },
  estacion(s, L, o) {
    const e = s.pedidos[o.pedido]?.est[o.est];
    if (!e || !EST.includes(o.a)) return;
    // «atras» deshace un toque equivocado; si no, solo se avanza.
    if (!o.atras && EST.indexOf(o.a) <= EST.indexOf(e.a)) return;
    e.a = o.a; e.ms = o.ms;
    if (o.a === 'lista') e.listaMs ||= o.ms; else if (o.a !== 'entregada') delete e.listaMs; // para saber cuánto demora cada estación
  },
  quitar(s, L, o) {
    const p = s.pedidos[o.pedido], i = p?.items.find(x => x.lid === o.lid);
    const c = s.cuentas[p?.cuenta];
    if (!i || i.quitado || !c || c.cerrada) return;
    i.quitado = true; i.quitadoMs = o.ms; i.quitadoPor = o.por || ''; i.quitadoMotivo = String(o.motivo || '').slice(0, 60);
    const pide = (s.anular ||= {})[o.pedido + '|' + o.lid]; if (pide && !pide.fin) { pide.fin = o.ms; pide.hecho = true; }
    cerrarSiVacia(s, c, o.ms);
  },
  // Cambiar la preparación de algo ya enviado, mientras la cocina no lo tenga listo.
  editar(s, L, o) {
    const p = s.pedidos[o.pedido], i = p?.items.find(x => x.lid === o.lid), c = s.cuentas[p?.cuenta];
    if (!i || i.quitado || !c || c.cerrada || !['nueva', 'preparando'].includes(p.est[i.estacion]?.a)) return;
    const nota = String(o.nota || '').slice(0, 200);
    if (nota !== i.nota) { i.nota = nota; i.editadoMs = o.ms; }
  },
  // Los garzones no anulan: lo piden, y el mostrador decide.
  pedirAnular(s, L, o) {
    const p = s.pedidos[o.pedido], i = p?.items.find(x => x.lid === o.lid), k = o.pedido + '|' + o.lid;
    if (!i || i.quitado || s.cuentas[p.cuenta]?.cerrada || (s.anular[k] && !s.anular[k].fin)) return;
    s.anular[k] = { key: k, id: o.id, pedido: o.pedido, lid: o.lid, por: o.por || '', ms: o.ms, fin: 0 };
  },
  noAnular(s, L, o) { const a = s.anular?.[o.key]; if (a && !a.fin) { a.fin = o.ms; a.hecho = false; a.quien = o.por || ''; } },
  precio(s, L, o) {
    const antes = precioDe(s, L, o.pid, o.var || '');
    if (antes == null || !entero(o.precio) || o.precio > 9999999) return;
    s.precios[o.pid + '|' + (o.var || '')] = o.precio;
    if (antes !== o.precio) s.cambios[o.pid + '|' + (o.var || '')] = { antes, ahora: o.precio, ms: o.ms, id: o.id };
  },
  agotado(s, L, o) { if (indice(L).has(o.pid)) s.agotados[o.pid] = !!o.si; },
  promo(s, L, o) {
    if (!(precioBase(L, o.pid, o.var || '') > 0) || !entero(o.precio)) return;
    s[o.cual === 'semana' ? 'promoSemana' : 'promo'] = { activa: !!o.activa, pid: o.pid, var: o.var || '', precio: o.precio, titulo: String(o.titulo || '').slice(0, 40), texto: String(o.texto || '').slice(0, 90), ejemplo: false };
  },
  aviso(s, L, o) {
    if (!s.mesas[o.mesa]) return;
    const key = o.mesa + '|' + o.tipo, v = s.avisos[key];
    // Un solo aviso activo por motivo y mesa. Ya atendido, puede volver a llamar al minuto y medio.
    if (v && !v.fin && !(v.tomado && o.ms - v.tomado > 90000)) return;
    s.avisos[key] = { key, id: o.id, mesa: o.mesa, tipo: o.tipo, detalle: String(o.detalle || '').slice(0, 80), medio: o.medio || '', partes: o.partes || 1, ms: o.ms, tomado: 0, fin: 0 };
  },
  voy(s, L, o) {
    const a = s.avisos[o.key];
    if (a && a.id === o.aviso && !a.tomado) { a.tomado = o.ms; a.por = o.por || ''; respuestas(s).push(Math.max(1, Math.round((o.ms - a.ms) / 1000))); }
  },
  avisoListo(s, L, o) { const a = s.avisos[o.key]; if (a && a.id === o.aviso) a.fin = o.ms; },
  pagar(s, L, o) {
    const c = s.cuentas[o.cuenta];
    // Cada cobro es una parte. Si dos equipos cobran la misma parte a la vez, vale uno solo.
    if (!c || c.cerrada || (o.parte && o.parte !== c.pagadas + 1)) return;
    const pagos = (o.pagos || []).filter(p => entero(p.monto) && p.monto > 0 && L.medios.some(m => m.id === p.medio)).map(p => ({ medio: p.medio, monto: p.monto }));
    if (entero(o.propina)) c.propina = o.propina;
    if (!pagos.length) return;
    c.partes = Math.min(12, Math.max(1, o.partes || 1)); c.pagadas++;
    c.pagos.push(...pagos.map(p => ({ ...p, parte: c.pagadas })));
    cerrarSiPagada(s, c, o.ms);
  },
  gasto(s, L, o) { if (entero(o.monto) && o.monto > 0 && !s.gastos.some(g => g.id === o.id)) s.gastos.push({ id: o.id, ms: o.ms, monto: o.monto, motivo: String(o.motivo || 'Gasto').slice(0, 40), por: o.por || '' }); },
  quitarGasto(s, L, o) { const g = s.gastos.find(x => x.id === o.gasto); if (g) g.anulado = true; },
  // Corregir con qué se pagó, aun con la cuenta cerrada. Queda anotado.
  cambiarPago(s, L, o) {
    const p = s.cuentas[o.cuenta]?.pagos[o.i]; if (!p || p.medio === o.medio || !L.medios.some(m => m.id === o.medio)) return;
    (p.antes ||= []).push({ medio: p.medio, ms: o.ms, por: o.por || '' }); p.medio = o.medio;
  },
  cierre(s, L, o) { if (entero(o.contado)) s.cierre = { ms: o.ms, contado: o.contado, esperado: o.esperado }; },
};
const respuestas = s => (s.respuestas ||= []);

function aCocina(s, p, ms) {
  let c;
  if (p.mesa) {
    const m = s.mesas[p.mesa];
    if (!m.cuenta) {
      m.vuelta++;
      c = s.cuentas[`m${p.mesa}-${m.vuelta}`] = { id: `m${p.mesa}-${m.vuelta}`, mesa: p.mesa, canal: 'mesa', nombre: '', hora: '', abierta: ms, pedidos: [], pagos: [], partes: 1, pagadas: 0, propina: 0, cerrada: 0 };
      m.cuenta = c.id;
    } else c = s.cuentas[m.cuenta];
  } else {
    c = s.cuentas['c-' + p.id] = { id: 'c-' + p.id, mesa: null, canal: p.canal, nombre: p.nombre, hora: p.hora, abierta: ms, pedidos: [], pagos: [], partes: 1, pagadas: 0, propina: 0, cerrada: 0 };
  }
  p.agregado = c.pedidos.length > 0;
  p.enviadoMs = ms; p.cuenta = c.id; c.pedidos.push(p.id);
  for (const i of p.items) p.est[i.estacion] ||= { a: 'nueva', ms };
}
function cerrar(s, c, ms) {
  c.cerrada = ms;
  if (!c.mesa) return;
  s.mesas[c.mesa].cuenta = null;
  for (const a of Object.values(s.avisos)) if (a.mesa === c.mesa && !a.fin) a.fin = ms;
}
function cerrarSiPagada(s, c, ms) { const t = totales(s, c); if (t.consumo > 0 && t.falta <= 0) cerrar(s, c, ms); }
function cerrarSiVacia(s, c, ms) { const t = totales(s, c); if (t.consumo === 0 && !c.pagos.length) { c.anulada = true; cerrar(s, c, ms); } }

export const itemsDe = (s, c) => c.pedidos.flatMap(id => s.pedidos[id].items.map(i => ({ ...i, pedido: id, estado: s.pedidos[id].est[i.estacion]?.a, ms: s.pedidos[id].enviadoMs })));
export function totales(s, c) {
  const consumo = itemsDe(s, c).reduce((t, i) => t + (i.quitado ? 0 : i.cant * i.precio), 0);
  const pagado = c.pagos.reduce((t, p) => t + p.monto, 0);
  return { consumo, propina: c.propina, total: consumo + c.propina, pagado, falta: consumo + c.propina - pagado };
}

// Si entra o sale plata después de cerrar, el cierre deja de valer y hay que contar de nuevo.
const MUEVE_PLATA = new Set(['pagar', 'gasto', 'quitarGasto', 'cambiarPago']);
export function aplicar(s, L, o) { if (Object.hasOwn(hechos, o.k)) { if (MUEVE_PLATA.has(o.k)) s.cierre = null; hechos[o.k](s, L, o); } return s; }
export const ordenar = ops => [...ops].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
export function reducir(L, ops, base) {
  const s = estadoInicial(L, base);
  for (const o of ordenar(ops)) { try { aplicar(s, L, o); } catch (e) { console.warn('hecho ignorado', o, e); } }
  return s;
}

// Lo que paga cada parte que falta. Si la mesa pidió algo más después de dividir, se reparte entre las que quedan.
export function partesPendientes(s, c, n = c.partes) {
  const t = totales(s, c); if (t.falta <= 0) return [];
  return dividir(t.falta, Math.max(1, (c.pagadas ? c.partes : n) - c.pagadas));
}

// Divide sin perder pesos: la diferencia va en las primeras partes.
export function dividir(total, n) {
  const b = Math.floor(total / n), r = total - b * n;
  return Array.from({ length: n }, (_, i) => b + (i < r ? 1 : 0));
}

// ---------- Miradas para cada pantalla ----------
export const avisosActivos = s => Object.values(s.avisos).filter(a => !a.fin).sort((a, b) => (!!a.tomado - !!b.tomado) || a.ms - b.ms);
export const porAprobar = s => Object.values(s.pedidos).filter(p => p.estado === 'por-aprobar').sort((a, b) => a.ms - b.ms);
export const avisoAtrasado = (a, ahora = Date.now()) => !a.tomado && ahora - a.ms >= 120000;
export function textoAviso(L, a) {
  if (a.tipo === 'cuenta') {
    const m = L.medios.find(x => x.id === a.medio)?.nombre.toLowerCase();
    return 'cuenta' + (m ? (a.medio === 'efectivo' ? ' en ' : ' con ') + m : '') + (a.partes > 1 ? `, dividida en ${a.partes}` : '');
  }
  return a.tipo === 'algo' ? a.detalle.toLowerCase() : 'pide que vaya el garzón';
}
export function vistaMesa(s, n, ahora = Date.now()) {
  const c = s.cuentas[s.mesas[n].cuenta];
  const avisos = avisosActivos(s).filter(a => a.mesa === n), qr = porAprobar(s).filter(p => p.mesa === n);
  const listos = c ? c.pedidos.flatMap(id => Object.entries(s.pedidos[id].est).filter(([, e]) => e.a === 'lista').map(([est]) => ({ pedido: id, est }))) : [];
  const pend = avisos.find(a => !a.tomado);
  const estado = pend ? (pend.tipo === 'cuenta' ? 'cuenta' : 'llamando') : qr.length ? 'por-aprobar' : listos.length ? 'listo' : avisos.some(a => a.tipo === 'cuenta') ? 'cuenta' : c ? 'ocupada' : 'libre';
  return { n, cuenta: c || null, ...(c ? totales(s, c) : { total: 0, consumo: 0 }), min: c ? minutos(c.abierta, ahora) : 0, avisos, qr, listos, estado };
}
// Comandas de una estación. Las listas quedan a la vista hasta que el garzón las entrega.
export function comandas(s, est) {
  return Object.values(s.pedidos)
    .filter(p => p.est[est] && p.est[est].a !== 'entregada')
    .map(p => ({ pedido: p, estado: p.est[est].a, desde: p.enviadoMs, items: p.items.filter(i => i.estacion === est) }))
    .filter(c => c.items.some(i => !i.quitado) || c.items.some(i => i.quitadoMs && Date.now() - i.quitadoMs < 120000))
    .sort((a, b) => (a.estado === 'lista') - (b.estado === 'lista') || a.desde - b.desde);
}

const ejemplos = new WeakMap();
export function ventasEjemplo(L) {
  if (ejemplos.has(L)) return ejemplos.get(L);
  let x = L.ejemplo.semilla; const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const peso = { sandwich: 6, hamburguesas: 4, lomitos: 2, completos: 5, pizzas: 2, cafeteria: 6, helados: 1, reposteria: 3 };
  const bolsa = L.carta.flatMap(c => Array(peso[c.id] ?? 2).fill(c));
  const horas = [10, 11, 12, 13, 13, 14, 15, 16, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 20, 20];
  const r = Array.from({ length: L.ejemplo.cuentas }, () => {
    const items = Array.from({ length: 2 + Math.floor(rnd() * 2) }, () => {
      const c = bolsa[Math.floor(rnd() * bolsa.length)], p = c.productos[Math.floor(rnd() ** 2.2 * c.productos.length)];
      const v = Object.keys(p.precios)[0];
      return { pid: p.id, nombre: p.cocina || p.nombre, cant: rnd() > 0.75 ? 2 : 1, precio: p.precios[v] };
    });
    const total = items.reduce((t, i) => t + i.cant * i.precio, 0), m = rnd();
    return { hora: horas[Math.floor(rnd() * horas.length)], items, total, pagos: [{ medio: m < 0.28 ? 'efectivo' : m < 0.83 ? 'tarjeta' : 'transferencia', monto: total }], propina: 0 };
  });
  // Quién atendió y por dónde entró cada cuenta de ejemplo: se reparte por orden, sin tocar el azar de arriba.
  const n = L.garzones.length; r.forEach((c, i) => { c.canal = ['mesa', 'mesa', 'qr', 'mesa', 'mostrador', 'mesa', 'qr', 'mesa', 'telefono', 'web'][i % 10]; c.por = ['mesa', 'qr'].includes(c.canal) ? L.garzones[(i * 3) % 7 < 4 ? 0 : 1 % n] : ''; });
  ejemplos.set(L, r); return r;
}
export function reporte(s, L) {
  const vivas = Object.values(s.cuentas).filter(c => c.cerrada && !c.anulada).map(c => ({
    hora: new Date(c.cerrada).getHours(), items: itemsDe(s, c).filter(i => !i.quitado).map(i => ({ ...i, nombre: i.cocina })), total: totales(s, c).consumo, pagos: c.pagos, propina: c.propina, canal: s.pedidos[c.pedidos[0]]?.canal || 'mesa', por: s.pedidos[c.pedidos[0]]?.por || '',
  }));
  const todas = [...ventasEjemplo(L), ...vivas];
  const horas = {}, medios = Object.fromEntries(L.medios.map(m => [m.id, 0])), prod = {}, canales = {}, garzones = Object.fromEntries(L.garzones.map(g => [g, { nombre: g, total: 0, cuentas: 0 }]));
  let ventas = 0, propinas = 0;
  for (const c of todas) {
    ventas += c.total; propinas += c.propina; horas[c.hora] = (horas[c.hora] || 0) + c.total;
    canales[c.canal] = (canales[c.canal] || 0) + c.total; if (garzones[c.por]) { garzones[c.por].total += c.total; garzones[c.por].cuentas++; }
    for (const i of c.items) { const k = (prod[i.pid] ||= { pid: i.pid, nombre: i.nombre, cant: 0, total: 0 }); k.cant += i.cant; k.total += i.cant * i.precio; }
  }
  // La plata recibida cuenta aunque la cuenta siga abierta (pago a medias).
  for (const c of [...ventasEjemplo(L), ...Object.values(s.cuentas)]) for (const p of c.pagos) medios[p.medio] += p.monto;
  const resp = [...L.ejemplo.respuestas, ...(s.respuestas || [])];
  // Minutos que demora cada estación en dejar listo un pedido, y lo que se quitó después de enviado.
  const cocina = L.estaciones.map(e => { const ej = L.ejemplo.cocina?.[e.id] || { n: 0, min: 0 }, v = Object.values(s.pedidos).map(p => p.est[e.id]?.listaMs && (p.est[e.id].listaMs - p.enviadoMs) / 60000).filter(x => x > 0), n = ej.n + v.length; return { id: e.id, nombre: e.nombre, n, min: n ? (ej.n * ej.min + v.reduce((a, b) => a + b, 0)) / n : 0 }; });
  const quitados = [...(L.ejemplo.quitados || []).map(([pid, v, g, hora, motivo]) => ({ motivo: motivo || '', por: 'Mostrador', pidio: L.garzones[g] || '', nombre: indice(L).get(pid).cocina || indice(L).get(pid).nombre, monto: precioBase(L, pid, v), hora })),
    ...Object.values(s.pedidos).flatMap(p => p.items.filter(i => i.quitado).map(i => ({ nombre: i.cocina, monto: i.cant * i.precio, por: i.quitadoPor || '', ms: i.quitadoMs, motivo: i.quitadoMotivo || '', mesa: p.mesa, pidio: s.anular?.[p.id + '|' + i.lid]?.por || '' })))];
  const cat = L.acompana, sinAcompanar = cat ? todas.filter(c => !c.items.some(i => indice(L).get(i.pid)?.cat === cat)).length : 0;
  return {
    canales, garzones: Object.values(garzones).sort((a, b) => b.total - a.total), cocina, quitados, sinAcompanar,
    ventas, propinas, cuentas: todas.length, promedio: Math.round(ventas / todas.length), horas, medios,
    top: Object.values(prod).sort((a, b) => b.cant - a.cant || b.total - a.total),
    gastos: s.gastos.filter(g => !g.anulado).reduce((t, g) => t + g.monto, 0), abiertas: Object.values(s.cuentas).filter(c => !c.cerrada).length,
    efectivoEsperado: L.fondoCaja + medios.efectivo - s.gastos.filter(g => !g.anulado).reduce((t, g) => t + g.monto, 0), respuesta: Math.round(resp.reduce((a, b) => a + b, 0) / resp.length), vivas: vivas.length,
    porCobrar: Object.values(s.cuentas).filter(c => !c.cerrada).reduce((t, c) => t + totales(s, c).falta, 0),
  };
}

// Los 13 días anteriores, inventados a partir del día de ejemplo. El último de la lista es ayer; hace 7 días está el mismo día de la semana pasada.
export function diasEjemplo(L) {
  const base = ventasEjemplo(L).reduce((t, c) => t + c.total, 0), f = L.ejemplo.dias || [0.8, 0.9, 1.1, 1.2, 0.7, 0.8, 0.9, 0.85, 1, 1.15, 1.25, 0.75, 0.85];
  return f.map(x => Math.round((base * x) / 100) * 100);
}
export function horasEjemplo(L) { // ventas por hora del mismo día de la semana pasada
  const h = {}, t = diasEjemplo(L).at(-7); let s = 0; for (const c of ventasEjemplo(L)) h[c.hora] = (h[c.hora] || 0) + c.total;
  const k = Object.keys(h); k.forEach((x, i) => { h[x] *= [1.2, 0.8, 0.95, 1.3, 0.7, 1.6, 1.4, 0.72, 0.9, 1.1, 1.3][i % 11]; s += h[x]; }); for (const x of k) h[x] = (h[x] * t) / s; return h;
}
// Lo que pasa en este minuto. Esto no es ejemplo: sale de las mesas y comandas abiertas.
export function ahoraMismo(s, L, ahora = Date.now(), atraso = 15) {
  const vs = Object.keys(s.mesas).map(n => vistaMesa(s, +n, ahora)), cs = L.estaciones.flatMap(e => comandas(s, e.id)).filter(c => c.estado !== 'lista' && c.items.some(i => !i.quitado));
  return { mesas: vs.length, ocupadas: vs.filter(v => v.cuenta).length, comandas: cs.length, atrasadas: cs.filter(c => minutos(c.desde, ahora) >= atraso), llamando: avisosActivos(s).filter(a => !a.tomado).length, porAprobar: porAprobar(s).length, porCobrar: Object.values(s.cuentas).filter(c => !c.cerrada).reduce((t, c) => t + totales(s, c).falta, 0) };
}
export const anulacionesPendientes = s => Object.values(s.anular || {}).filter(a => !a.fin).sort((a, b) => a.ms - b.ms);
