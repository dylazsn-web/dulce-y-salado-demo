// Los tres caminos de sincronización. Cada uno: enviar(obj), guardar(obj), y avisa con alRecibir(obj, retenido).
const enc = new TextEncoder(), dec = new TextDecoder();

// 1) Mismo equipo: pestañas y ventanas del mismo navegador. No usa internet.
export function canalEquipo(sala, alRecibir) {
  const bc = new BroadcastChannel('demo-' + sala);
  bc.onmessage = e => alRecibir(e.data);
  return { nombre: 'equipo', listo: () => true, enviar: o => bc.postMessage(o), guardar() {}, revivir() {} };
}

// 2) Notebook con servidor.mjs: celulares en el mismo wifi, aunque no haya internet.
export function canalNotebook(sala, alRecibir, alCambiar) {
  let es, ok = false;
  const abrir = () => {
    es?.close();
    es = new EventSource('/_sala/' + sala);
    es.onopen = () => { ok = true; alCambiar(); };
    es.onerror = () => { ok = false; alCambiar(); };
    es.onmessage = e => { const m = JSON.parse(e.data); alRecibir(m.d, m.r); };
  };
  const post = (o, r) => ok && fetch('/_sala/' + sala + (r ? '?guardar=' + o.eq : ''), { method: 'POST', body: JSON.stringify(o) }).catch(() => {});
  return { nombre: 'notebook', abrir, listo: () => ok, enviar: o => post(o), guardar: o => post(o, 1), revivir() { if (es && es.readyState === 2) abrir(); } };
}

// 3) Internet: cliente MQTT 3.1.1 mínimo (solo QoS 0) sobre WebSocket. Todo va cifrado con la clave de la sala.
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function paquete(tipo, ...partes) {
  let n = partes.reduce((t, p) => t + p.length, 0); const cab = [tipo];
  let l = n; do { let d = l % 128; l = Math.floor(l / 128); if (l) d |= 128; cab.push(d); } while (l);
  const r = new Uint8Array(cab.length + n); r.set(cab); let o = cab.length;
  for (const p of partes) { r.set(p, o); o += p.length; }
  return r;
}
export const hayCifrado = () => !!globalThis.crypto?.subtle;

export async function canalInternet(url, sala, eq, alRecibir, alCambiar) {
  const h = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)));
  const clave = await crypto.subtle.importKey('raw', await h('clave:' + sala), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const raiz = 'r' + [...(await h('tema:' + sala)).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
  let ws, ok = false, espera = 400, latido, ultimo = 0, reloj, buf = new Uint8Array(0);
  const cifrar = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, enc.encode(JSON.stringify(o)))); const r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; };
  const abrirMsg = async b => JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, clave, b.slice(12))));
  const publicar = async (tema, o, retener) => { if (!ok) return; const c = await cifrar(o); if (ok && ws.readyState === 1) ws.send(paquete(retener ? 0x31 : 0x30, str(raiz + tema), c)); };

  function leer(dato) {
    const t = new Uint8Array(buf.length + dato.length); t.set(buf); t.set(dato, buf.length); buf = t;
    while (buf.length >= 2) {
      let n = 0, mul = 1, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * mul; mul *= 128; } while (b & 128);
      if (buf.length < i + n) return;
      const tipo = buf[0] >> 4, retenido = buf[0] & 1, cuerpo = buf.slice(i, i + n); buf = buf.slice(i + n);
      if (tipo === 2) { if (cuerpo[1] === 0) ws.send(paquete(0x82, [0, 1], str(raiz + '/#'), [0])); else ws.close(); }
      else if (tipo === 9) { ok = true; espera = 400; alCambiar(true); }
      else if (tipo === 3) { const l = (cuerpo[0] << 8) | cuerpo[1]; const m = cuerpo.slice(2 + l); if (m.length > 12) abrirMsg(m).then(o => alRecibir(o, !!retenido), () => {}); }
    }
  }
  function conectar() {
    clearTimeout(reloj); clearInterval(latido); buf = new Uint8Array(0);
    const w = (ws = new WebSocket(url, 'mqtt')); w.binaryType = 'arraybuffer'; ultimo = Date.now();
    w.onopen = () => w.send(paquete(0x10, str('MQTT'), [4, 2, 0, 40], str('d' + Math.random().toString(36).slice(2, 14))));
    w.onmessage = e => { if (w !== ws) return; ultimo = Date.now(); leer(new Uint8Array(e.data)); };
    w.onclose = () => { if (w !== ws) return; clearInterval(latido); if (ok) { ok = false; alCambiar(); } reloj = setTimeout(conectar, espera); espera = Math.min(espera * 1.8, 8000); };
    w.onerror = () => {};
    latido = setInterval(() => {
      if (Date.now() - ultimo > 24000) { w.onclose?.(); w.onclose = null; try { w.close(); } catch {} return; }
      if (w.readyState === 1 && ok) w.send(new Uint8Array([0xc0, 0]));
    }, 10000);
  }
  // Al volver del bloqueo de pantalla, el celular suele dejar la conexión muerta sin avisar.
  const revivir = () => { if (!ok || ws.readyState !== 1 || Date.now() - ultimo > 14000) { espera = 400; const v = ws; ok = false; conectar(); v.onclose = null; try { v.close(); } catch {} alCambiar(); } };
  conectar();
  return { nombre: 'internet', listo: () => ok, enviar: o => publicar('/v', o), guardar: o => publicar('/g/' + eq, o, true), revivir };
}
