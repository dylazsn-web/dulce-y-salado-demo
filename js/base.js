// Piezas comunes de todas las pantallas.
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Pone la pantalla al día sin rehacerla: lo que no cambió no parpadea ni pierde el foco. data-k identifica elementos en listas.
export function pintar(nodo, html) {
  const t = document.createElement('template'); t.innerHTML = html; hijos(nodo, t.content);
}
function hijos(a, b) {
  const porLlave = new Map(); for (const n of a.children) if (n.dataset?.k) porLlave.set(n.dataset.k, n);
  let act = a.firstChild;
  for (const nb of [...b.childNodes]) {
    const k = nb.dataset?.k; let na = k ? porLlave.get(k) : act;
    if (!k) while (na && na.dataset?.k && na.nodeType === 1 && sigueViva(b, na.dataset.k)) na = na.nextSibling;
    if (na && mismo(na, nb)) { if (na !== act) a.insertBefore(na, act); else act = act.nextSibling; igualar(na, nb); }
    else { a.insertBefore(nb, act); }
  }
  while (act) { const s = act.nextSibling; act.remove(); act = s; }
}
const sigueViva = (b, k) => [...b.children].some(x => x.dataset.k === k);
const mismo = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.dataset?.k || '') === (b.dataset?.k || '');
function igualar(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeType !== 1) return;
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'open') a.removeAttribute(name);
  if (a.nodeName === 'INPUT' || a.nodeName === 'TEXTAREA') { if (document.activeElement !== a && b.hasAttribute('value') && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value'); if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked'); return; }
  if (a.hasAttribute('data-ajeno')) return; // su contenido lo maneja otro (por ejemplo, un QR o un iframe)
  hijos(a, b);
}

// Un solo oyente: los botones llevan data-a="nombreDeAccion" y sus datos en data-*.
export function acciones(mapa, raiz = document) {
  raiz.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    const f = mapa[b.dataset.a]; if (f) f(b.dataset, b, e); else console.error('Botón sin acción:', b.dataset.a);
  });
  raiz.addEventListener('input', e => { const i = e.target.closest('[data-i]'); if (i) mapa[i.dataset.i]?.(i.value, i, e); });
  raiz.addEventListener('keydown', e => { if (e.key === 'Escape') mapa.escapar?.(); });
}

// ---------- Sonido, vibración y destello ----------
// Todo se sintetiza aquí: no hay archivos que cargar y suena igual sin internet. Cortos, suaves y en la misma escala (do mayor),
// para que varios seguidos suenen bien. Los de trabajo (comanda, llamado) son más fuertes que los de toque.
let ctx, vol, sala, mudo = false; try { mudo = localStorage.getItem('demo:mudo') === '1'; } catch {}
export const audio = {
  activo: () => ctx?.state === 'running', mudo: () => mudo,
  silenciar(v) { mudo = v; try { localStorage.setItem('demo:mudo', v ? '1' : '0'); } catch {} },
  despertar() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!ctx) {
      // En iPhone, sin esto el interruptor de silencio apaga hasta la campana de la cocina.
      try { if (navigator.audioSession) navigator.audioSession.type = ['garzon', 'cocina', 'caja'].includes(document.body.dataset.pantalla) ? 'playback' : 'ambient'; } catch {}
      ctx = new C(); vol = ctx.createGain(); vol.gain.value = 0.85; const l = ctx.createDynamicsCompressor(); vol.connect(l).connect(ctx.destination);
      // Un eco corto les da cuerpo, como si sonaran en una pieza y no dentro del parlante.
      const n = ctx.sampleRate * 0.28, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.5; }
      const eco = ctx.createConvolver(); eco.buffer = b; sala = ctx.createGain(); sala.gain.value = 0.16; sala.connect(eco).connect(vol);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  },
};
['pointerdown', 'keydown', 'touchend'].forEach(t => addEventListener(t, () => audio.despertar(), { passive: true, capture: true }));
function nota(f, cuando, dura, fuerza = 0.5, { tipo = 'sine', hasta, ataque = 0.006 } = {}) {
  if (mudo || ctx?.state !== 'running') return; const t = ctx.currentTime + cuando, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dura * 0.7);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g); g.connect(vol); g.connect(sala); o.start(t); o.stop(t + dura + 0.05);
}
function soplo(cuando, dura, fuerza, de, a) { // aire filtrado: hojas que suben, pedido que sale
  if (mudo || ctx?.state !== 'running') return; const t = ctx.currentTime + cuando, n = Math.ceil(ctx.sampleRate * dura), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + dura * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(f).connect(g).connect(vol); s.start(t);
}
const campana = (f, c, fz = 0.5) => { nota(f, c, 1.1, fz); nota(f * 2.76, c, 0.45, fz * 0.35); nota(f * 5.4, c, 0.18, fz * 0.18); };
const marimba = (f, c, fz = 0.4) => { nota(f, c, 0.34, fz); nota(f * 3.98, c, 0.07, fz * 0.3); };
const DO = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]; let paso = 0, ultimo = 0;
export const sonar = {
  toque() { nota(1150, 0, 0.028, 0.1, { tipo: 'triangle' }); },
  // Cada producto que se agrega sube un peldaño: el pedido se va armando al oído. Tras 4 segundos quieto, parte de nuevo.
  agregar() { const a = Date.now(); paso = a - ultimo > 4000 ? 0 : Math.min(paso + 1, DO.length - 1); ultimo = a; marimba(DO[paso], 0, 0.42); },
  quitar() { paso = Math.max(0, paso - 1); nota(440, 0, 0.13, 0.22, { hasta: 262 }); },
  interruptor(si) { nota(si ? 660 : 880, 0, 0.05, 0.16, { tipo: 'triangle' }); nota(si ? 990 : 587, 0.055, 0.08, 0.16, { tipo: 'triangle' }); },
  abrir() { soplo(0, 0.2, 0.05, 500, 1700); }, cerrar() { soplo(0, 0.15, 0.035, 1400, 480); },
  enviar() { soplo(0, 0.32, 0.12, 400, 3200); [0, 2, 3, 5].forEach((n, i) => marimba(DO[n], 0.12 + i * 0.065, 0.4)); },
  listo() { marimba(DO[3], 0, 0.42); marimba(DO[5], 0.09, 0.46); },
  pagado() { nota(2093, 0, 0.05, 0.16, { tipo: 'square' }); campana(1567.98, 0.05, 0.3); campana(2093, 0.13, 0.36); [0, 2, 3, 5, 7].forEach((n, i) => marimba(DO[n], 0.2 + i * 0.055, 0.28)); },
  precio() { nota(1760, 0, 0.05, 0.22, { tipo: 'triangle' }); marimba(1318.51, 0.05, 0.34); marimba(1760, 0.13, 0.34); },
  comanda() { campana(1318.51, 0, 0.62); campana(1318.51, 0.17, 0.62); },
  llamado() { campana(880, 0, 0.5); campana(1174.66, 0.16, 0.5); campana(1567.98, 0.32, 0.52); },
  error() { nota(233, 0, 0.12, 0.26, { tipo: 'triangle' }); nota(196, 0.11, 0.18, 0.26, { tipo: 'triangle' }); },
  tic() { nota(2400, 0, 0.012, 0.035, { tipo: 'triangle' }); },
};
export const vibrar = p => { try { navigator.vibrate?.(p); } catch {} };
export function destello() { const b = document.body; b.classList.remove('destello'); void b.offsetWidth; b.classList.add('destello'); setTimeout(() => b.classList.remove('destello'), 1200); }

// La pantalla de cocina no se apaga sola.
export function noApagar() {
  const pedir = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').catch(() => {});
  addEventListener('pointerdown', pedir, { once: true }); document.addEventListener('visibilitychange', pedir); pedir();
}
export const hoy = () => new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
export const hora = ms => new Date(ms).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });
export const sinTildes = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
