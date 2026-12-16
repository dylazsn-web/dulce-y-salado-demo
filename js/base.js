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
    const b = e.target.closest('[data-a]'); if (!b && e.target.closest('a[href^="#"]')) sonar.toque(); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    const f = mapa[b.dataset.a]; if (!f) return console.error('Botón sin acción:', b.dataset.a); const n = sonados; f(b.dataset, b, e); if (n === sonados) sonar.toque(); // ningún toque queda mudo
  });
  raiz.addEventListener('input', e => { const i = e.target.closest('[data-i]'); if (i) mapa[i.dataset.i]?.(i.value, i, e); });
  raiz.addEventListener('keydown', e => { if (e.key === 'Escape') mapa.escapar?.(); });
}

// ---------- Sonido, vibración y destello ----------
// Todo se sintetiza aquí: no hay archivos que cargar y suena igual sin internet. Son burbujas: cortas, redondas y en la misma escala
// (do mayor), para que varias seguidas suenen bien. Los de trabajo (comanda, llamado) son más fuertes que los de toque.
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
  sonados++;   if (mudo || ctx?.state !== 'running') return; const t = ctx.currentTime + cuando, o = ctx.createOscillator(), g = ctx.createGain();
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
// Una burbuja: el tono sube rápido mientras se achica, y al final revienta. «f» es la nota donde termina; con sube < 1 se hunde.
function burbuja(f, cuando = 0, fuerza = 0.4, { dura = 0.11, sube = 2.1, gota = 0 } = {}) {
  sonados++; if (mudo || ctx?.state !== 'running') return;
  const t = ctx.currentTime + cuando, o = ctx.createOscillator(), g = ctx.createGain(), de = f / sube;
  o.type = 'sine'; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(de * Math.sqrt(sube) * (sube > 1 ? 0.88 : 1.12), t + dura * 0.45); o.frequency.exponentialRampToValueAtTime(f, t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + 0.007); g.gain.setTargetAtTime(fuerza * 0.55, t + 0.012, dura * 0.4); g.gain.setTargetAtTime(0.0001, t + dura * 0.82, dura * 0.16);
  o.connect(g); g.connect(vol); g.connect(sala); o.start(t); o.stop(t + dura * 2.2);
  if (gota) burbuja(f * 1.5, cuando + dura * 0.72, fuerza * gota, { dura: dura * 0.5, sube: 1.7 }); // la burbujita que sale detrás
}
const azar = (a, b) => a + Math.random() * (b - a);
const espuma = (cuando, n, largo, fz) => { for (let i = 0; i < n; i++) burbuja(azar(1100, 2600), cuando + (i / n) * largo + azar(0, 0.025), fz * azar(0.4, 1), { dura: azar(0.03, 0.06), sube: azar(1.5, 2.2) }); };
const DO = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]; let paso = 0, ultimo = 0, sonados = 0;
export const cuantosSonidos = () => sonados;
export const sonar = {
  toque() { burbuja(azar(1180, 1320), 0, 0.32, { dura: 0.05, sube: 1.8 }); },
  // Cada producto que se agrega sube un peldaño: el pedido se va armando al oído. Tras 4 segundos quieto, parte de nuevo.
  agregar() { const a = Date.now(); paso = a - ultimo > 4000 ? 0 : Math.min(paso + 1, DO.length - 1); ultimo = a; burbuja(DO[paso] * 1.5, 0, 0.5, { dura: 0.12, sube: 2.4, gota: 0.45 }); },
  quitar() { paso = Math.max(0, paso - 1); burbuja(330, 0, 0.42, { dura: 0.13, sube: 0.42 }); },
  interruptor(si) { const [a, b] = si ? [784, 1175] : [988, 587]; burbuja(a, 0, 0.3, { dura: 0.06, sube: si ? 1.8 : 0.7 }); burbuja(b, 0.07, 0.36, { dura: 0.08, sube: si ? 2 : 0.6 }); },
  abrir() { burbuja(880, 0, 0.26, { dura: 0.15, sube: 2.8 }); soplo(0, 0.2, 0.025, 500, 1700); }, cerrar() { burbuja(392, 0, 0.24, { dura: 0.12, sube: 0.48 }); },
  enviar() { soplo(0, 0.34, 0.06, 400, 3000); [0, 2, 3, 5, 7].forEach((n, i) => burbuja(DO[n] * 1.25, i * 0.068, 0.4, { dura: 0.1, sube: 2.2 })); espuma(0.36, 6, 0.24, 0.14); },
  listo() { burbuja(1175, 0, 0.46, { dura: 0.1, sube: 2.2 }); burbuja(1568, 0.11, 0.52, { dura: 0.13, sube: 2.2, gota: 0.4 }); },
  pagado() { [0, 2, 3, 5, 7, 8].forEach((n, i) => burbuja(DO[n] * 1.2, i * 0.07, 0.42, { dura: 0.11, sube: 2.2 })); campana(1567.98, 0.46, 0.2); espuma(0.4, 14, 0.75, 0.2); },
  precio() { burbuja(1318, 0, 0.36, { dura: 0.08 }); burbuja(1976, 0.09, 0.42, { dura: 0.1, gota: 0.45 }); },
  // Los de trabajo llevan además una campana: en una cocina con ruido, la burbuja sola se pierde.
  comanda() { [0, 0.2].forEach(c => { burbuja(1318.51, c, 0.85, { dura: 0.15, sube: 2.6 }); campana(1318.51, c + 0.12, 0.42); }); espuma(0.42, 5, 0.22, 0.2); },
  llamado() { [880, 1174.66, 1567.98].forEach((f, i) => { burbuja(f, i * 0.17, 0.75, { dura: 0.14, sube: 2.5 }); campana(f, i * 0.17 + 0.11, 0.34); }); },
  error() { burbuja(262, 0, 0.5, { dura: 0.13, sube: 0.55 }); burbuja(196, 0.15, 0.5, { dura: 0.18, sube: 0.55 }); },
  tic() { burbuja(azar(1500, 1900), 0, 0.1, { dura: 0.035, sube: 1.7 }); },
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
