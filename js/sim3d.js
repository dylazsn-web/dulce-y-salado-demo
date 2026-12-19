// El local en 3D de verdad, con Three.js. Muebles de cocina de KayKit Restaurant Bits (CC0, app/modelos/)
// y los personajes ilustrados de la demo como figuras de pie. El plano usa las mismas coordenadas que simulador.js
// (en px del dibujo); aquí 40 px = 1 unidad, más o menos un metro.
import * as THREE from '../vendor/three-sim.js';

const S = 1 / 40;
const ROJO = 0xc4161c, ROJO_OSC = 0xa30f15, BLANCO = 0xf7f4ef, NEGRO = 0x1d1d1f;

export async function montar(host, P) {
  const { W, H } = P, A = P.anexo, F = A ? A.fondo : 0, X = x => (x - W / 2) * S, Z = y => (y - H / 2) * S;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.5, 500);

  // ---------- Luz de tarde: cielo cálido y un sol que deja sombras suaves ----------
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x9c8c78, 1.5));
  const sol = new THREE.DirectionalLight(0xfff0da, 2.2); sol.position.set(-16, 30, 14); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -21, right: 21, top: 22, bottom: -22, near: 1, far: 90 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; scene.add(sol, sol.target);

  // ---------- Ayudantes ----------
  const mats = {}, mat = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0, ...o });
  const plano = (c, o = {}) => mats['b' + c + JSON.stringify(o)] ||= new THREE.MeshBasicMaterial({ color: c, ...o });
  const tex = (w, h, dibujar, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const CUBO = new THREE.BoxGeometry(1, 1, 1), PISO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  // Una caja en coordenadas del dibujo: x1..x2, y1..y2 en px; alto y altura desde el piso en unidades.
  function caja(x1, y1, x2, y2, alto, m, desde = 0, padre = scene, sombra = true) {
    const me = new THREE.Mesh(CUBO, m); me.scale.set((x2 - x1) * S, alto, (y2 - y1) * S); me.position.set(X((x1 + x2) / 2), desde + alto / 2, Z((y1 + y2) / 2));
    me.castShadow = sombra; me.receiveShadow = true; padre.add(me); return me;
  }
  function suelo(x1, y1, x2, y2, m, alto = 0.004) { const me = new THREE.Mesh(PISO, m); me.scale.set((x2 - x1) * S, 1, (y2 - y1) * S); me.position.set(X((x1 + x2) / 2), alto, Z((y1 + y2) / 2)); me.receiveShadow = true; scene.add(me); return me; }
  const cilindro = (r1, r2, h, m, x, y, desde = 0, lados = 24) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, lados), m); me.position.set(X(x), desde + h / 2, Z(y)); me.castShadow = me.receiveShadow = true; scene.add(me); return me; };
  const halo = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.55, '#ffffffaa'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const sombraTex = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#0007'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

  // ---------- Los modelos (KayKit) y los personajes ----------
  const { GLTFLoader } = THREE, cargador = new GLTFLoader(), MOD = {};
  const nombres = ['chair_A', 'kitchencounter_straight_decorated', 'stove_multi_countertop', 'crate_tomatoes', 'crate_buns', 'crate_cheese', 'door_A', 'food_dinner', 'food_burger', 'plate', 'menu', 'ketchup', 'mustard', 'dishrack_plates', 'pot_A'];
  const PERS = {}; // personajes animados (Kenney Mini Characters, CC0): uno por archivo, con sus 32 animaciones
  const archivos = [...new Set(Object.values(P.reparto).flat().concat(P.cocina.map(c => c.modelo), P.relleno || []))];
  await Promise.all([
    ...nombres.map(n => cargador.loadAsync(P.modelos + n + '.gltf').then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); MOD[n] = g.scene; })),
    ...archivos.map(n => cargador.loadAsync(P.personas + n + '.glb').then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); PERS[n] = g; })),
    cargador.loadAsync(P.personas + 'baston.glb').then(g => { MOD.baston = g.scene; }),
  ]);
  // Pone un modelo con la base en el piso (o sobre un mueble a la altura «desde»).
  function poner(n, x, y, { s = 0.5, giro = 0, desde = 0, color } = {}) {
    const o = MOD[n].clone(true); o.scale.setScalar(s); o.rotation.y = giro; o.position.set(X(x), desde, Z(y));
    if (color != null) o.traverse(m => { if (m.isMesh) m.material = mat(color, { roughness: 0.55 }); });
    const b = new THREE.Box3().setFromObject(o); o.position.y += desde - b.min.y; scene.add(o); return o;
  }

  // ---------- El terreno: una maqueta flotando, con el local y la terraza ----------
  const piso = tex(512, 512, (g, w) => { const t = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 236 - ((i * 7 + j * 13) % 5) * 2; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(i * t, j * t, t, t); } g.strokeStyle = '#d4cab9'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, w); g.moveTo(0, i * t); g.lineTo(w, i * t); g.stroke(); } }, [W * S / 5, H * S / 5]);
  caja(-30, -30, W + 30, H + F + 180, 0.5, mat(0xcfc6b8), -0.5); // la base de la maqueta
  suelo(0, 0, W, H, new THREE.MeshStandardMaterial({ map: piso, roughness: 0.6 }), 0.002);
  const vereda = tex(256, 256, (g, w) => { g.fillStyle = '#d9d0c2'; g.fillRect(0, 0, w, w); g.strokeStyle = '#c7bcab'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, w); g.stroke(); } }, [8, 1.5]);
  suelo(-30, H, W + 30, H + F + 180, new THREE.MeshStandardMaterial({ map: vereda, roughness: 0.9 }), 0.001);

  // ---------- Muros: rojos abajo y blancos arriba, como el local. Los que tapan la vista se bajan solos ----------
  const muros = [];
  function muro(x1, y1, x2, y2, nx, nz, alto = 2.7) { const g = new THREE.Group(); caja(x1, y1, x2, y2, 1.1, mat(ROJO, { roughness: 0.55 }), 0, g); caja(x1, y1, x2, y2, alto - 1.1, mat(BLANCO), 1.1, g); scene.add(g); muros.push({ g, n: new THREE.Vector3(nx, 0, nz), alto: 1 }); }
  muro(0, -10, 780, 0, 0, -1); muro(900, -10, W, 0, 0, -1); muro(-10, -10, 0, H, -1, 0); muro(W, -10, W + 10, H, 1, 0);
  // La fachada. Con anexo: el frente de la izquierda sobresale (con mesas y su letrero) y la entrada queda atrás, bajo un toldo con reja.
  const vidrio = new THREE.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false });
  const frente = (x1, x2, y, conLetrero) => { // zócalo rojo, vidrios, viga y (si va) el letrero
    caja(x1, y, x2, y + 10, 0.8, mat(ROJO, { roughness: 0.55 })); caja(x1, y + 3, x2, y + 7, 1.9, vidrio, 0.8, scene, false); caja(x1, y - 2, x2, y + 12, 0.42, mat(ROJO, { roughness: 0.5 }), 2.7);
    if (conLetrero) { const ancho = Math.min(12, (x2 - x1) * S * 0.92), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho / 8), new THREE.MeshBasicMaterial({ map: letrero, toneMapped: false })); m.position.set(X((x1 + x2) / 2), 2.9, Z(y + 13)); scene.add(m); }
  };
  const letrero = tex(1024, 128, (g, w, h) => { g.fillStyle = '#c4161c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'italic 700 84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#0005'; g.shadowBlur = 6; g.fillText(P.nombre || '', w / 2, h / 2 + 4); });
  if (A) {
    suelo(0, H, A.x2, H + F, new THREE.MeshStandardMaterial({ map: piso, roughness: 0.6 }), 0.003);
    muro(-10, H, 0, H + F, -1, 0); muro(A.x2, H, A.x2 + 10, H + F, 1, 0);
    frente(0, A.x2 + 10, H + F, true); frente(A.x2 + 10, 620, H, false); frente(700, W, H, false);
    caja(590, H - 4, 622, H + 14, 2.7, mat(0x8b7d6e, { roughness: 0.95 })); // el pilar de piedra junto a la puerta
    // el toldo sobre la entrada y la reja de palos con su portón
    const toldo = caja(A.x2 + 10, H + 10, W, H + 110, 0.06, mat(0x8d9096, { roughness: 0.5, metalness: 0.3 }), 2.35); toldo.rotation.x = -0.12;
    for (const [a, b] of [[A.x2 + 10, 620], [700, W]]) { for (let x = a + 4; x < b; x += 9) caja(x, H + 106, x + 5, H + 112, 1.25, mat(0x6b4a33, { roughness: 0.8 })); caja(a, H + 105, b, H + 113, 0.06, mat(0x2a2a2c), 1.25); }
    for (const x of [810, 925]) { cilindro(0.38, 0.38, 0.04, mat(0xc9cdd2, { metalness: 0.3, roughness: 0.4 }), x, H + 55, 0.55); cilindro(0.04, 0.04, 0.55, mat(0x8d9197), x, H + 55); for (const dx of [-26, 26]) poner('chair_A', x + dx, H + 55, { s: 0.55, giro: dx < 0 ? Math.PI / 2 : -Math.PI / 2, color: 0x9aa0a6 }); }
  } else {
    frente(0, 620, H, true); frente(700, W, H, false); caja(590, H - 4, 622, H + 14, 2.7, mat(0x8b7d6e, { roughness: 0.95 }));
  }
  // Pilares rojos y refrigeradores de bebidas en el muro izquierdo
  for (let y = 180; y < H - 300; y += 290) caja(0, y, 16, y + 18, 2.7, mat(ROJO, { roughness: 0.5 }));
  for (const y of [H - 240, H - 188]) { caja(4, y, 40, y + 48, 2.05, mat(ROJO, { roughness: 0.4 })); caja(39, y + 5, 41, y + 43, 1.5, plano(0xbfe6f5), 0.3, scene, false); for (let i = 0; i < 4; i++) caja(30, y + 8, 38, y + 40, 0.03, mat(0xdddddd), 0.42 + i * 0.36); }

  // ---------- Terraza con quitasoles (solo si el local no tiene anexo al frente) ----------
  if (!A) for (const x of [110, 300, 490]) { const y = H + 80; cilindro(0.55, 0.55, 0.04, mat(0xc9cdd2, { metalness: 0.3, roughness: 0.4 }), x, y, 0.55); cilindro(0.05, 0.05, 0.55, mat(0x8d9197), x, y); cilindro(0.025, 0.025, 2.3, mat(0x8d9197), x, y); const q = cilindro(0.01, 0.95, 0.38, mat(ROJO, { roughness: 0.6 }), x, y, 2.05, 8); q.castShadow = true; for (const a of [0, 1.6, 3.2, 4.7]) poner('chair_A', x + Math.cos(a) * 34, y + Math.sin(a) * 34, { s: 0.6, giro: -a - Math.PI / 2, color: 0x9aa0a6 }); }

  // ---------- Baños y sala del servidor (arriba a la izquierda) ----------
  const tabique = mat(0xf4f1ec);
  suelo(10, 10, 520, 230, mat(0xe9eef0), 0.006);
  caja(10, 225, 240, 232, 2.3, tabique); caja(300, 225, 520, 232, 2.3, tabique); caja(514, 10, 521, 232, 2.3, tabique); caja(260, 10, 266, 225, 2.3, tabique);
  poner('door_A', 240, 228, { s: 0.68, giro: 0 });
  for (const x of [60, 380]) { caja(x, 30, x + 60, 70, 0.75, mat(0xffffff, { roughness: 0.3 })); caja(x + 10, 150, x + 70, 210, 0.42, mat(0xffffff, { roughness: 0.3 })); }
  suelo(10, 232, 520, 370, mat(0xd8d4cc), 0.006);
  caja(10, 364, 360, 371, 1.3, tabique); caja(440, 364, 520, 371, 1.3, tabique); caja(514, 232, 521, 371, 1.3, tabique);
  caja(50, 250, 210, 295, 0.76, mat(0x8a6a4b, { roughness: 0.6 })); // escritorio
  caja(104, 253, 162, 258, 0.5, mat(0x18181a), 0.79); caja(104, 258.5, 162, 259, 0.42, plano(0x7fb8ff), 0.83, scene, false); caja(126, 254, 140, 262, 0.05, mat(0x18181a), 0.76);
  caja(95, 268, 175, 282, 0.03, mat(0xd9d9db), 0.76);
  caja(222, 255, 244, 292, 1.05, mat(0x2b2b2e, { roughness: 0.4 })); caja(244, 262, 245, 266, 0.08, plano(0x2bd46a), 0.8, scene, false);
  poner('chair_A', 130, 318, { s: 0.6, giro: Math.PI, color: NEGRO });
  caja(420, 245, 500, 292, 2.1, mat(0x1a1a1c, { roughness: 0.35, metalness: 0.2 }));
  const leds = []; for (let i = 0; i < 6; i++) leds.push(caja(430, 292, 440, 293, 0.04, plano(0x2bd46a), 0.3 + i * 0.28, scene, false));

  // ---------- Pasillo del personal, con cajas de verduras ----------
  const rayas = tex(128, 128, (g, w) => { g.fillStyle = '#e3dccf'; g.fillRect(0, 0, w, w); g.strokeStyle = '#d3cab9'; g.lineWidth = 18; for (let i = -w; i < w * 2; i += 44) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + w, w); g.stroke(); } }, [6, 10]);
  suelo(740, 0, W, 400, new THREE.MeshStandardMaterial({ map: rayas, roughness: 0.8 }), 0.006);
  poner('crate_tomatoes', 960, 60, { s: 0.42 }); poner('crate_buns', 960, 120, { s: 0.42 }); poner('crate_cheese', 960, 60, { s: 0.42, desde: 0.39 }); poner('crate_tomatoes', 905, 60, { s: 0.42, giro: 0.3 });

  // ---------- Estaciones: mesón rojo con cubierta blanca, impresora y lo suyo arriba ----------
  const ESTS = {}, ALTO_MESON = 0.75, zonaMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  for (const [id, [y1, y2]] of Object.entries(P.ZONA)) {
    const zona = suelo(740, y1 + 4, 990, y2 - 4, zonaMat(id === 'caja' ? 0xd2c8b9 : 0xddd5c8), 0.008);
    const caja_ = id === 'caja';
    const a1 = caja_ ? H - 280 : y1 + 14, a2 = caja_ ? H - 60 : y2 - 14;
    caja(744, a1, 790, a2, ALTO_MESON - 0.05, mat(caja_ ? NEGRO : ROJO, { roughness: 0.5 })); caja(740, a1 - 3, 794, a2 + 3, 0.05, mat(caja_ ? 0x2c2c2e : 0xf2f2f2, { roughness: 0.35 }), ALTO_MESON - 0.05);
    const m = (y1 + y2) / 2, e = { zona, papeles: [], base: zona.material.color.clone() };
    if (caja_) { caja(752, H - 192, 782, H - 164, 0.12, mat(NEGRO, { roughness: 0.3 }), ALTO_MESON); caja(764, H - 188, 766, H - 168, 0.22, mat(0x222222), ALTO_MESON + 0.1); caja(763, H - 188, 764, H - 168, 0.18, plano(0x9fd0ff), ALTO_MESON + 0.13, scene, false); poner('menu', 767, H - 250, { s: 0.6, desde: ALTO_MESON, giro: -Math.PI / 2 }); }
    else {
      caja(752, m - 16, 784, m + 16, 0.2, mat(0x3a3a3c, { roughness: 0.4 }), ALTO_MESON); // la impresora de comandas
      for (let i = 0; i < 3; i++) { const p = caja(756, m - 12, 778, m + 6, 0.012, mat(0xffffff, { roughness: 0.9 }), ALTO_MESON + 0.21 + i * 0.03, scene, false); p.visible = false; p.userData.s = 0; e.papeles.push(p); }
      const arriba = { desde: ALTO_MESON, s: 0.5 };
      const tipoE = /pizza/i.test(id) ? 'pizza' : /caf|beb|barra|bar|trago|jugo/i.test(id) ? 'bebida' : 'cocina';
      if (tipoE === 'cocina') { poner('stove_multi_countertop', 767, y1 + 55, { ...arriba, s: 0.55 }); poner('plate', 767, y2 - 50, arriba); poner('food_burger', 767, y2 - 50, { ...arriba, s: 0.42 }); }
      if (tipoE === 'pizza') { poner('pot_A', 767, y1 + 45, { ...arriba, s: 0.4 }); poner('plate', 767, y2 - 45, arriba); cilindro(0.3, 0.3, 0.04, mat(0xe2a04a), 767, y2 - 45, ALTO_MESON + 0.05); }
      if (tipoE === 'bebida') { poner('dishrack_plates', 767, y1 + 50, { ...arriba, s: 0.45 }); poner('ketchup', 760, y2 - 50, { ...arriba, s: 0.45 }); poner('mustard', 775, y2 - 40, { ...arriba, s: 0.45 }); }
      // el mesón de atrás, donde trabaja la cocina
      caja(930, y1 + 20, 985, y2 - 20, 0.72, mat(0xe9e4dc, { roughness: 0.5 })); caja(928, y1 + 18, 987, y2 - 18, 0.04, mat(0xb9b4ac, { metalness: 0.4, roughness: 0.3 }), 0.72);
    }
    ESTS[id] = e;
  }

  // ---------- Las mesas: cubierta negra, pie central, sillas rojas y negras ----------
  const MESAS = {}, tapaMat = mat(0x18181a, { roughness: 0.35 }), pieMat = mat(0x2a2a2c, { metalness: 0.4, roughness: 0.4 });
  for (const me of P.mesas) {
    const { x, y } = me;
    caja(x - 34, y - 22, x + 34, y + 22, 0.05, tapaMat, 0.55); cilindro(0.06, 0.06, 0.55, pieMat, x, y); cilindro(0.32, 0.36, 0.04, pieMat, x, y);
    [[-16, -36, 0], [16, -36, 0], [-16, 36, Math.PI], [16, 36, Math.PI]].forEach(([dx, dy, g], i) => poner('chair_A', x + dx, y + dy, { s: 0.58, giro: g, color: (i + me.n) % 2 ? 0xd42027 : 0x2a2a2c }));
    const h = new THREE.Mesh(PISO, new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff })); h.scale.set(3.8, 1, 3.4); h.position.set(X(x), 0.012, Z(y)); scene.add(h);
    const platos = new THREE.Group(); platos.position.set(X(x), 0.6, Z(y)); scene.add(platos);
    MESAS[me.n] = { halo: h, platos, comida: '' };
  }
  // ---------- La comida sobre la mesa: un modelo por cada cosa pedida (pizza, sándwich, completo, café, jugo, bebida, helado, kuchen) ----------
  const M3 = (geo, m, y = 0) => { const me = new THREE.Mesh(geo, m); me.position.y = y; me.castShadow = true; return me; };
  const conPlato = (...cosas) => { const g = new THREE.Group(); const p = MOD.plate.clone(); p.scale.setScalar(0.5); g.add(p, ...cosas); return g; };
  const COMIDA = {
    pizza: () => { const g = conPlato(M3(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 28), mat(0xe2a04a), 0.05), M3(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 28), mat(0xc8402a), 0.07)); for (let i = 0; i < 5; i++) { const q = M3(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 10), mat(0xf4e3b5), 0.08); q.position.x = Math.cos(i * 1.3) * 0.11; q.position.z = Math.sin(i * 1.3) * 0.11; g.add(q); } return g; },
    burger: () => { const g = conPlato(); const b = MOD.food_burger.clone(); b.scale.setScalar(0.24); b.position.y = 0.03; g.add(b); return g; },
    completo: () => { const pan = M3(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 14), mat(0xd9a45c), 0.08); pan.rotation.z = Math.PI / 2; const v = M3(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 12), mat(0xb5432f), 0.12); v.rotation.z = Math.PI / 2; const t = M3(new THREE.BoxGeometry(0.28, 0.025, 0.06), mat(0x7cb342), 0.155); return conPlato(pan, v, t); },
    kuchen: () => { const k = M3(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16, 1, false, 0, 1.1), mat(0xe8c27a), 0.07); const t = M3(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16, 1, false, 0, 1.1), mat(0x8b3a3a), 0.12); return conPlato(k, t); },
    taza: () => { const g = new THREE.Group(); g.add(M3(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20), mat(0xffffff, { roughness: 0.3 }), 0.006), M3(new THREE.CylinderGeometry(0.065, 0.05, 0.09, 18), mat(0xffffff, { roughness: 0.3 }), 0.055), M3(new THREE.CylinderGeometry(0.058, 0.058, 0.005, 18), mat(0x5a3a22), 0.098)); return g; },
    jugo: () => { const g = new THREE.Group(); g.add(M3(new THREE.CylinderGeometry(0.06, 0.05, 0.2, 16), mat(0xf29a2e, { roughness: 0.2 }), 0.1)); const pa = M3(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), mat(0xffffff), 0.24); pa.rotation.z = 0.3; g.add(pa); return g; },
    lata: () => { const g = new THREE.Group(); g.add(M3(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 16), mat(0xc4161c, { metalness: 0.5, roughness: 0.3 }), 0.075)); return g; },
    botella: () => { const g = new THREE.Group(); g.add(M3(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 14), mat(0x7fc4e8, { roughness: 0.15 }), 0.1), M3(new THREE.CylinderGeometry(0.02, 0.04, 0.06, 12), mat(0x7fc4e8, { roughness: 0.15 }), 0.23)); return g; },
    helado: () => { const g = new THREE.Group(); g.add(M3(new THREE.CylinderGeometry(0.08, 0.03, 0.1, 16), mat(0xe8f2f7, { roughness: 0.1 }), 0.05)); [[0xf6d6e0, -0.03], [0x6b3e26, 0.03], [0xfff3c4, 0]].forEach(([c, x], i) => { const b = M3(new THREE.SphereGeometry(0.045, 14, 10), mat(c), 0.12 + (i === 2 ? 0.05 : 0)); b.position.x = x; g.add(b); }); return g; },
    plato: () => { const g = MOD.food_dinner.clone(); g.scale.setScalar(0.3); return g; },
  };
  // 8 lugares sobre la cubierta: cuatro por lado, frente a cada silla
  const lugares = [[-0.5, 0.25], [0.5, 0.25], [-0.5, -0.25], [0.5, -0.25], [-0.17, 0.27], [0.17, 0.27], [-0.17, -0.27], [0.17, -0.27]];

  // ---------- Las personas: personajes 3D animados. Caminan, se sientan, llevan el plato y cocinan ----------
  const GENTE = {}, BRAZOS = /^arm-/;
  const soloBrazos = (c, si) => { const k = c.clone(); k.tracks = k.tracks.filter(t => BRAZOS.test(t.name) === si); return k; };
  function cuerpo(modelo, nino) {
    // Todos miden 0,7 en el archivo; sin frustumCulled = false, Three los esconde antes de animarlos.
    const g = PERS[modelo], o = THREE.clonarEsqueleto(g.scene); o.scale.setScalar((nino ? 0.85 : 1.15) / 0.7); o.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); scene.add(o);
    const mixer = new THREE.AnimationMixer(o), clip = n => g.animations.find(a => a.name === n), acc = {};
    for (const n of ['idle', 'walk', 'sit', 'interact-right', 'emote-yes']) if (clip(n)) acc[n] = mixer.clipAction(clip(n)); acc.sostener = mixer.clipAction(clip('holding-both')); if (clip('fall')) acc.caer = mixer.clipAction(clip('fall'));
    acc.piernas = mixer.clipAction(soloBrazos(clip('walk'), false)); acc.llevar = mixer.clipAction(soloBrazos(clip('holding-both'), true));
    const torso = o.getObjectByName('torso'), bandeja = new THREE.Group(); // la bandeja con el plato, entre las manos
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 24), mat(0xd9d9db, { metalness: 0.5, roughness: 0.3 })), b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 20), mat(0xe2a04a)); b2.position.y = 0.014; bandeja.add(b1, b2); bandeja.position.set(0, 0.1, 0.16); bandeja.visible = false; torso.add(bandeja);
    const so = new THREE.Mesh(PISO, new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false })); so.scale.set(1, 1, 1); scene.add(so);
    return { o, mixer, acc, bandeja, so, ahora: null, giro: 0, quiere: 0 };
  }
  function animar(c, n, brazos) {
    const clave = n + (brazos ? '+' : ''); if (c.ahora === clave) return; c.ahora = clave;
    const nuevas = brazos ? [c.acc.piernas, c.acc.llevar] : [c.acc[n] || c.acc.idle];
    for (const a of Object.values(c.acc)) if (!nuevas.includes(a) && a.isRunning()) a.fadeOut(0.25);
    for (const a of nuevas) { a.reset().setEffectiveWeight(1).fadeIn(0.25).play(); }
  }
  function persona(k, p) {
    const lista = [].concat(p.modelo), g = GENTE[k] = { cuerpos: lista.map((m, i) => cuerpo(m, p.nino?.includes(i))), x: p.x, y: p.y, de: null, a: { x: p.x, y: p.y }, t0: 0, dur: 0 };
    if (p.baston) { const b = MOD.baston.clone(); const brazo = g.cuerpos[0].o.getObjectByName('arm-right'); b.position.set(-0.02, -0.2, 0.04); brazo.add(b); }
    return g;
  }
  // Un punto a cierta distancia detrás del primero del grupo, siguiendo su huella
  function atras(g, dist) { const h = g.huella; let d = 0; for (let j = 1; j < h.length; j++) { d += Math.hypot(h[j].x - h[j - 1].x, h[j].z - h[j - 1].z); if (d >= dist) return h[j]; } return h[h.length - 1] || { x: X(g.x), z: Z(g.y) }; }
  // Las sillas de cada mesa, para sentar a los clientes cuando llegan (frente a la mesa)
  const SILLAS = P.mesas.map(m => [[-16, 36, Math.PI], [16, 36, Math.PI], [-16, -36, 0], [16, -36, 0]].map(([dx, dy, giro]) => ({ x: m.x + dx, y: m.y + dy, giro, mesa: m })));
  // Las otras mesas con gente (las del ejemplo) también tienen comensales sentados
  const RELLENO = P.relleno || [], COMENSALES = {};
  function comensales(n, hay) {
    let c = COMENSALES[n]; if (!hay) { if (c) c.forEach(x => { x.o.visible = x.so.visible = false; }); return; }
    const sillas = SILLAS[n - 1];
    if (!c) { const cuantos = 2 + (n % 2); c = COMENSALES[n] = Array.from({ length: cuantos }, (_, i) => { const x = cuerpo(RELLENO[(n * 3 + i) % RELLENO.length]); const s = sillas[(i * 3 + n) % 4]; x.o.position.set(X(s.x), 0.3, Z(s.y)); x.o.rotation.y = x.giro = x.quiere = s.giro; animar(x, 'sit'); x.so.position.set(x.o.position.x, 0.015, x.o.position.z); return x; }); }
    c.forEach(x => { x.o.visible = x.so.visible = true; });
  }
  const sillaCerca = (x, y) => { let mejor = null, d0 = 30; for (const s of SILLAS) { const d = Math.hypot(s[0].x - x, s[0].y - y); if (d < d0) { d0 = d; mejor = s; } } return mejor; };

  // ---------- La cámara: gira, se acerca y se mueve con suavidad ----------
  const objetivo = new THREE.Vector3(), cam = { az: -0.5, el: 0.9, dist: 50, t: new THREE.Vector3() }, ahora = { az: -0.5, el: 0.9, dist: 50, t: new THREE.Vector3() };
  const centro0 = new THREE.Vector3(X(560), 0, Z((H + F) * 0.57));
  function encuadre() { const a = camera.aspect, v = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return Math.max(19 / v, 15 / (v * a)) * 1.02 * (H + F + 180) / 1540; }
  function centrar(ya) { cam.az = -0.42; cam.el = 0.94; cam.dist = encuadre() * 0.8; cam.t.copy(centro0); if (ya) { Object.assign(ahora, { az: cam.az, el: cam.el, dist: cam.dist }); ahora.t.copy(cam.t); } }
  const camara = {
    girar(dx, dy) { cam.az -= dx * 0.006; cam.el = Math.min(1.45, Math.max(0.28, cam.el + dy * 0.005)); },
    zoom(f) { const e = encuadre(); cam.dist = Math.min(e * 1.5, Math.max(e * 0.18, cam.dist / f)); },
    mover(dx, dy) { const k = cam.dist * 0.0013, s = Math.sin(cam.az), c = Math.cos(cam.az); cam.t.x += (dx * c + dy * s) * k; cam.t.z += (-dx * s + dy * c) * k; cam.t.x = Math.max(-16, Math.min(16, cam.t.x)); cam.t.z = Math.max(-H * S / 2 - 3, Math.min((H / 2 + F) * S + 5, cam.t.z)); },
    centrar: () => centrar(false),
    mirar(x, y, f = 0.3) { cam.t.set(X(x), 0, Z(y)); cam.dist = encuadre() * f; },
  };

  // ---------- Tamaño ----------
  const ajustar = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  ajustar(); centrar(true); new ResizeObserver(() => { const antes = encuadre(); ajustar(); cam.dist *= encuadre() / antes; }).observe(host);

  // ---------- Todo conectado: el sistema (el PC de la sala del servidor) une mesas, estaciones, garzones, caja y el celular del dueño.
  // Cada hecho viaja como una luz por un arco: de quien lo hace al sistema y del sistema a quien le toca. ----------
  const brillo = new THREE.SpriteMaterial({ map: halo, color: 0x8fd3ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const nucleo = new THREE.Sprite(brillo.clone()); nucleo.scale.setScalar(1.6); nucleo.position.set(X(233), 1.75, Z(273)); scene.add(nucleo);
  const nucleoBola = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshBasicMaterial({ color: 0xbfe8ff })); nucleoBola.position.copy(nucleo.position); scene.add(nucleoBola);
  // El celular del dueño, flotando afuera del local: le llega todo lo que pasa
  const DUENO = { x: W + 90, y: 420 }, cel = new THREE.Group();
  const celCuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.15, 0.07), mat(0x1d1d1f, { roughness: 0.3, metalness: 0.4 })), celPantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.02), new THREE.MeshBasicMaterial({ color: 0x2a6fd6 }));
  celPantalla.position.z = 0.04; cel.add(celCuerpo, celPantalla); cel.position.set(X(DUENO.x), 2.6, Z(DUENO.y)); scene.add(cel);
  const donde = (q, alto) => {
    if (q.servidor) return nucleo.position.clone();
    if (q.dueno) return cel.position.clone();
    if (q.mesa) { const m = P.mesas[q.mesa - 1]; return new THREE.Vector3(X(m.x), 0.95, Z(m.y)); }
    if (q.est) { const [y1, y2] = P.ZONA[q.est]; return new THREE.Vector3(X(768), 1.15, Z((y1 + y2) / 2)); }
    if (q.caja) return new THREE.Vector3(X(767), 1.1, Z(H - 178));
    if (q.gente) { const g = GENTE[q.gente]; return g ? new THREE.Vector3(X(g.x), 1.45, Z(g.y)) : nucleo.position.clone(); }
    return nucleo.position.clone();
  };
  // Los hechos viajan por arcos (sin dibujar la red, para que la escena se vea limpia)
  const arco = (a, b) => { const m = a.clone().lerp(b, 0.5); m.y += 1.6 + a.distanceTo(b) * 0.12; return new THREE.QuadraticBezierCurve3(a, m, b); };
  const BOLA = new THREE.SphereGeometry(0.16, 16, 12), VIAJES = [], COLOR_F = { pedido: 0xf2ae30, listo: 0x34d26a, aviso: 0xff5a4f, pago: 0x5aa9ff };
  // Un hecho que viaja: ruta = [desde, ..., hasta]; cada tramo dura ~0,8 s y el que sigue parte al llegar
  function flujo(ruta, tipo = 'pedido') {
    const color = COLOR_F[tipo] || 0xffffff, bola = new THREE.Mesh(BOLA, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35) }));
    const luz = new THREE.Sprite(brillo.clone()); luz.material.color.setHex(color); luz.scale.setScalar(2.2);
    const estela = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(BOLA, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 * (1 - i / 8), depthWrite: false })); m.scale.setScalar(0.85 * (1 - i / 9)); scene.add(m); return m; });
    scene.add(bola, luz); VIAJES.push({ ruta, i: 0, t0: performance.now(), bola, luz, estela, color });
  }
  const ondas = [];
  function onda(p, color) { const o = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.36, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.position.copy(p); o.userData.t0 = performance.now(); scene.add(o); ondas.push(o); }
  function moverViajes(t) {
    const pulso = 1 + Math.sin(t / 380) * 0.08; nucleo.scale.setScalar(1.6 * pulso + (nucleo.userData.extra || 0)); nucleo.userData.extra = (nucleo.userData.extra || 0) * 0.93;
    cel.rotation.y = Math.sin(t / 1400) * 0.35; celPantalla.material.color.lerp(new THREE.Color(0x2a6fd6), 0.04);
    for (let k = VIAJES.length - 1; k >= 0; k--) {
      const v = VIAJES[k], dur = 1000, u = Math.min(1, (t - v.t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const c = arco(donde(v.ruta[v.i]), donde(v.ruta[v.i + 1])), p = c.getPoint(e);
      v.bola.position.copy(p); v.luz.position.copy(p); v.estela.forEach((m, i) => m.position.copy(c.getPoint(Math.max(0, e - (i + 1) * 0.035))));
      if (u >= 1) {
        const fin = donde(v.ruta[v.i + 1]); onda(fin, v.color);
        if (v.ruta[v.i + 1].servidor) nucleo.userData.extra = 0.9;
        if (v.ruta[v.i + 1].dueno) celPantalla.material.color.setHex(v.color);
        v.i++; v.t0 = t;
        if (v.i >= v.ruta.length - 1) { scene.remove(v.bola, v.luz, ...v.estela); VIAJES.splice(k, 1); }
      }
    }
    for (let k = ondas.length - 1; k >= 0; k--) { const o = ondas[k], u = (t - o.userData.t0) / 700; o.scale.setScalar(1 + u * 5); o.material.opacity = Math.max(0, 1 - u); if (u >= 1) { scene.remove(o); ondas.splice(k, 1); } }
  }

  // ---------- Lo que pide el simulador ----------
  const COLOR = { ocupada: 0xf2ae30, listo: 0x1fc455, cuenta: 0xd92d20, llamando: 0xd92d20 };
  function actualizar(d) {
    for (const m of d.mesas) { const o = MESAS[m.n]; if (!o) continue; o.quiere = COLOR[m.estado] != null ? 1 : 0; if (o.quiere) o.halo.material.color.setHex(COLOR[m.estado]);
      const sv = (m.comida || []).join(); if (sv !== o.comida) { o.comida = sv; o.platos.clear(); (m.comida || []).slice(0, 8).forEach((n, k) => { const p = (COMIDA[n] || COMIDA.plato)(); p.position.set(lugares[k][0], 0, lugares[k][1]); p.rotation.y = k * 1.7; o.platos.add(p); }); } }
    const delGuion = new Set(Object.values(d.gente).filter(p => p.rol === 'cliente').map(p => sillaCerca(p.x, p.y)?.[0].mesa.n));
    for (const m of d.mesas) comensales(m.n, m.estado !== 'libre' && !delGuion.has(m.n));
    for (const [id, e] of Object.entries(ESTS)) { const v = d.est[id] || {}; e.quiere = id === 'caja' ? (d.cajaAlerta ? 0xf2b7b1 : null) : v.listas ? 0xbfe8cb : null; e.cola = Math.min(v.espera || 0, 3); }
    const t = performance.now();
    for (const [k, p] of Object.entries(d.gente)) {
      const g = GENTE[k] || persona(k, p); g.rol = p.rol; g.siempre = !!p.siempre; if (g.arrastrado) continue; g.lleva = !!p.lleva; g.trabaja = p.est ? (d.est[p.est]?.espera || 0) > 0 : false; g.asiente = !!p.asiente;
      if (p.ms === 0 && (g.a.x !== p.x || g.a.y !== p.y)) { g.x = p.x; g.y = p.y; g.a = { x: p.x, y: p.y }; g.dur = 0; }
      else if (g.a.x !== p.x || g.a.y !== p.y) { g.de = { x: g.x, y: g.y }; g.a = { x: p.x, y: p.y }; g.t0 = t; g.dur = p.ms || 600; }
    }
  }

  // ---------- Cada cuadro ----------
  const dirCam = new THREE.Vector3(); let antes = performance.now();
  function cuadro(t) {
    requestAnimationFrame(cuadro); if (document.hidden) return;
    const dt = Math.min(0.05, (t - antes) / 1000); antes = t; const f = 1 - Math.pow(0.0008, dt);
    ahora.az += (cam.az - ahora.az) * f; ahora.el += (cam.el - ahora.el) * f; ahora.dist += (cam.dist - ahora.dist) * f; ahora.t.lerp(cam.t, f);
    camera.position.set(ahora.t.x + Math.sin(ahora.az) * Math.cos(ahora.el) * ahora.dist, ahora.t.y + Math.sin(ahora.el) * ahora.dist, ahora.t.z + Math.cos(ahora.az) * Math.cos(ahora.el) * ahora.dist);
    camera.lookAt(ahora.t);
    dirCam.set(Math.sin(ahora.az), 0, Math.cos(ahora.az));
    for (const m of muros) { const quiere = m.n.dot(dirCam) > 0.2 ? 0.4 : 1; m.alto += (quiere - m.alto) * Math.min(1, dt * 6); m.g.scale.y = m.alto; }
    for (const o of Object.values(MESAS)) { const op = o.halo.material.opacity, q = (o.quiere || 0) * 0.85; o.halo.material.opacity = op + (q - op) * Math.min(1, dt * 5); }
    for (const e of Object.values(ESTS)) { const c = e.quiere != null ? new THREE.Color(e.quiere) : e.base; e.zona.material.color.lerp(c, Math.min(1, dt * 4));
      e.papeles.forEach((p, i) => { const q = i < e.cola ? 1 : 0; p.userData.s += (q - p.userData.s) * Math.min(1, dt * 7); p.visible = p.userData.s > 0.02; p.scale.z = Math.max(0.001, p.userData.s * 18 * S); }); }
    for (const l of leds) l.material.color.setHSL(0.38, 0.7, 0.35 + 0.2 * Math.abs(Math.sin(t / 300 + l.position.y * 9)));
    for (const g of Object.values(GENTE)) {
      let anda = false, dx = 0, dy = 0;
      if (g.dur && g.de) { const k = Math.min(1, (t - g.t0) / g.dur); const nx = g.de.x + (g.a.x - g.de.x) * k, ny = g.de.y + (g.a.y - g.de.y) * k; dx = g.a.x - g.de.x; dy = g.a.y - g.de.y; g.x = nx; g.y = ny; anda = k < 1; if (!anda) g.dur = 0; }
      const h = g.huella ||= []; const ult = h[0]; if (!ult || Math.hypot(ult.x - X(g.x), ult.z - Z(g.y)) > 0.05) { h.unshift({ x: X(g.x), z: Z(g.y) }); h.length = Math.min(h.length, 200); }
      const fuera = g.y > H + F + 40 && !g.siempre, silla = !anda && g.rol === 'cliente' ? sillaCerca(g.x, g.y) : null;
      g.cuerpos.forEach((c, i) => {
        c.o.visible = c.so.visible = !fuera;
        if (g.arrastrado) { c.o.position.set(X(g.x), 0.55 + Math.sin(t / 160) * 0.05, Z(g.y)); c.quiere = c.giro + 0.02; animar(c, c.acc.caer ? 'caer' : 'idle'); }
        else if (silla) { const s = silla[i % 4]; c.o.position.set(X(s.x), 0.3, Z(s.y)); c.quiere = s.giro; animar(c, 'sit'); }
        else {
          // en grupo caminan en fila: cada uno pisa por donde pasó el de adelante
          const q = i ? atras(g, i * 0.95) : { x: X(g.x), z: Z(g.y) }; c.o.position.set(q.x, 0, q.z);
          if (anda) { const pv = c.previo || q; if (Math.hypot(q.x - pv.x, q.z - pv.z) > 0.002) c.quiere = Math.atan2(q.x - pv.x, q.z - pv.z); c.previo = { ...q }; animar(c, 'walk', g.lleva); c.acc.piernas.timeScale = c.acc.walk.timeScale = 1.5; }
          else animar(c, g.lleva ? 'sostener' : g.trabaja ? 'interact-right' : g.asiente ? 'emote-yes' : 'idle');
          if (!anda && g.rol === 'cocina') c.quiere = -Math.PI / 2; // de frente a su mesón
        }
        let d = c.quiere - c.giro; d = Math.atan2(Math.sin(d), Math.cos(d)); c.giro += d * Math.min(1, dt * 10); c.o.rotation.y = c.giro;
        c.bandeja.visible = g.lleva; c.so.position.set(c.o.position.x, 0.015, c.o.position.z); c.mixer.update(dt);
      });
    }
    for (const c of Object.values(COMENSALES)) for (const x of c) if (x.o.visible) x.mixer.update(dt);
    moverViajes(t);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(cuadro);

  // Para los carteles y globos en HTML: dónde cae en pantalla un punto del dibujo (x, y en px; alto en unidades).
  const v = new THREE.Vector3();
  function aPantalla(x, y, alto) { v.set(X(x), alto, Z(y)).project(camera); return { x: (v.x + 1) / 2 * host.clientWidth, y: (1 - v.y) / 2 * host.clientHeight, ve: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 }; }
  function cabeza(k) { const g = GENTE[k]; if (!g) return null; const p = aPantalla(g.x, g.y, 1.4); p.ve = p.ve && (g.y <= H + F + 40 || g.siempre); return p; }
  // Tocar y arrastrar a una persona con el mouse o el dedo
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), piso0 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), cruce = new THREE.Vector3();
  function alPiso(cx, cy) { const r = host.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(piso0, cruce) ? { x: cruce.x / S + W / 2, y: cruce.z / S + H / 2 } : null; }
  function tocar(k, cx, cy) { const g = GENTE[k]; if (!g) return false; const r = host.getBoundingClientRect(), pie = aPantalla(g.x, g.y, 0), cab = aPantalla(g.x, g.y, 1.3), cx0 = (pie.x + cab.x) / 2, cy0 = (pie.y + cab.y) / 2, radio = Math.max(34, Math.hypot(pie.x - cab.x, pie.y - cab.y) * 0.8); return Math.hypot(cx - r.left - cx0, cy - r.top - cy0) < radio; }
  function arrastrar(k, pos) { const g = GENTE[k]; if (!g) return; g.arrastrado = !!pos; if (pos) { g.x = pos.x; g.y = pos.y; g.a = { x: pos.x, y: pos.y }; g.dur = 0; g.de = null; } }
  return { actualizar, camara, aPantalla, cabeza, flujo, tocar, alPiso, arrastrar, escena: scene };
}
