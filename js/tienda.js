// Junta los hechos de todos los equipos y avisa a la pantalla cuando algo cambia.
import { reducir } from './nucleo.js';
import { canalEquipo, canalNotebook, canalInternet, hayCifrado } from './canales.js';

const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const azar = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
// Sin reinicio manual, la demo parte de cero cada día a la misma hora en todos los equipos (09:00 UTC, 06:00 en Chile).
const alba = () => { const d = 864e5, h = 9 * 36e5; return Math.floor((Date.now() - h) / d) * d + h; };

export function crearTienda(L, { pantalla, internet = true, notebook = false, guardar = true } = {}) {
  const q = new URLSearchParams(location.search);
  const sala = q.get('sala') || L.sala, llave = 'demo:' + sala;
  const eq = guardar ? (localStorage.getItem('demo:equipo') || (() => { const e = azar(8); localStorage.setItem('demo:equipo', e); return e; })()) : azar(8);
  const oyentes = new Set(), canales = [], vistos = new Map();
  let ops = new Map(), epoca = 0, t = 0, estado, estadoUltimo = 0, guardado, carga = Date.now();

  const base = () => (epoca === alba() || !epoca ? carga : epoca);
  const recalcular = () => { estado = reducir(L, [...ops.values()], base()); };
  const avisar = (que = {}) => oyentes.forEach(f => f(estado, que));
  const foto = () => ({ q: 'foto', eq, ep: epoca, ops: [...ops.values()] });
  const persistir = () => { if (guardar) try { localStorage.setItem(llave, JSON.stringify({ ep: epoca, ops: [...ops.values()] })); } catch {} };
  const repartir = (o, salvo) => canales.forEach(c => c !== salvo && c.enviar(o));
  let espera; const guardarRemoto = (ms = 500) => { clearTimeout(espera); espera = setTimeout(() => canales.forEach(c => c.guardar(foto())), ms); };

  function nuevaEpoca(ep) { epoca = ep; ops = new Map(); t = 0; carga = Date.now(); }
  function juntar(lista) {
    const nuevos = [];
    for (const o of lista) if (o && typeof o.id === 'string' && Number.isFinite(o.t) && !ops.has(o.id)) { ops.set(o.id, o); t = Math.max(t, o.t); nuevos.push(o); }
    return nuevos;
  }
  let sanar; const sanarLuego = () => { clearTimeout(sanar); sanar = setTimeout(() => repartir(foto()), 150 + Math.random() * 400); };
  function recibir(m, canal, retenido) {
    if (!m || typeof m !== 'object') return;
    if (m.q === 'aqui') {
      const nuevo = !vistos.has(m.id); vistos.set(m.id, { p: m.p, ms: Date.now() });
      if (nuevo) presencia();
      // Cada saludo dice cuánto sabe el otro; si le falta algo, se lo mando.
      if (m.ep < epoca || (m.ep === epoca && m.n < ops.size)) sanarLuego();
      oyentes.forEach(f => f(estado, { presencia: true })); return;
    }
    if (m.q === 'adios') { vistos.delete(m.id); oyentes.forEach(f => f(estado, { presencia: true })); return; }
    if (!Number.isFinite(m.ep) || !Array.isArray(m.ops)) return;
    if (m.ep > Date.now() + 864e5) return; // reloj roto
    const reinicio = m.ep > epoca;
    if (reinicio) nuevaEpoca(m.ep);
    const atrasado = m.ep < epoca;
    const nuevos = atrasado ? [] : juntar(m.ops);
    if (nuevos.length || reinicio) {
      recalcular(); persistir(); avisar({ nuevos, reinicio, remoto: true });
      // Puente entre caminos: lo que llega por uno sale por los otros. Se corta solo, porque únicamente pasa lo nuevo.
      repartir({ q: 'delta', eq, ep: epoca, ops: nuevos }, canal);
      guardarRemoto(1500);
    }
    // El otro equipo no sabe algo que yo sí: le mando todo, con un retraso al azar para no contestar todos a la vez.
    if (!retenido && m.eq !== eq && (atrasado || (m.q === 'foto' && m.ops.length < ops.size))) {
      sanarLuego();
    }
  }

  const id = azar(6);
  const saludo = () => ({ q: 'aqui', id, p: pantalla, ep: epoca, n: ops.size });
  const presencia = () => repartir(saludo());
  function conexion() {
    const c = n => canales.filter(x => x.nombre === n && x.listo()).length;
    return { internet: c('internet'), notebook: c('notebook'), brokers: canales.filter(x => x.nombre === 'internet').length };
  }
  const alConectar = canal => { if (canal.listo()) { canal.enviar(foto()); canal.enviar(saludo()); canal.guardar(foto()); } oyentes.forEach(f => f(estado, { conexion: true })); };

  function emitir(k, datos = {}) {
    const o = { ...datos, k, id: datos.id || `${eq}${azar(5)}`, t: ++t, ms: Date.now() };
    if (!epoca) epoca = alba();
    ops.set(o.id, o); recalcular(); persistir();
    repartir({ q: 'delta', eq, ep: epoca, ops: [o] }); guardarRemoto();
    avisar({ nuevos: [o], remoto: false });
    return o;
  }
  function reiniciar() {
    nuevaEpoca(Math.max(epoca + 1, Date.now())); recalcular(); persistir();
    repartir(foto()); guardarRemoto(50); avisar({ reinicio: true, remoto: false });
  }

  // Arranque
  try { const g = guardar && JSON.parse(localStorage.getItem(llave)); if (g && g.ep >= alba()) { epoca = g.ep; juntar(g.ops); } } catch {}
  epoca ||= alba(); recalcular();
  const sumar = (f, ...a) => { const c = f(...a, (m, r) => recibir(m, c, r), () => alConectar(c)); canales.push(c); return c; };
  sumar(canalEquipo, sala);
  if (notebook) sumar(canalNotebook, sala).abrir();
  if (internet && hayCifrado() && q.get('red') !== 'no')
    BROKERS.forEach(async u => { let c; c = await canalInternet(u, sala, eq, (m, r) => recibir(m, c, r), () => c && alConectar(c)); canales.push(c); if (c.listo()) alConectar(c); });
  setTimeout(() => { repartir(foto()); presencia(); }, 60);
  setInterval(() => { presencia(); for (const [k, v] of vistos) if (Date.now() - v.ms > 50000) vistos.delete(k); oyentes.forEach(f => f(estado, { presencia: true })); }, 20000);
  const revivir = () => canales.forEach(c => c.revivir());
  addEventListener('online', revivir);
  addEventListener('pageshow', e => e.persisted && revivir());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) revivir(); });
  addEventListener('pagehide', () => repartir({ q: 'adios', id }));

  return {
    L, eq, sala, get s() { return estado; }, get epoca() { return epoca; }, get hechos() { return ops.size; },
    emitir, reiniciar, conexion, pantallas: () => [...vistos.values()].map(v => v.p), suscribir: f => (oyentes.add(f), () => oyentes.delete(f)),
  };
}
