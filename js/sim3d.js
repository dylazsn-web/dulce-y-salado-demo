// El local en 3D de verdad, con Three.js. Muebles de cocina de KayKit Restaurant Bits (CC0, app/modelos/)
// y los personajes ilustrados de la demo como figuras de pie. El plano usa las mismas coordenadas que simulador.js
// (en px del dibujo); aquí 40 px = 1 unidad, más o menos un metro.
import * as THREE from '../vendor/three-sim.js';

const S = 1 / 40;
const ROJO = 0xc4161c, ROJO_OSC = 0xa30f15, BLANCO = 0xf7f4ef, NEGRO = 0x1d1d1f;

export async function montar(host, P) {
  const { W, H } = P, X = x => (x - W / 2) * S, Z = y => (y - H / 2) * S;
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
  const IMGS = ['garzon', 'garzona', 'bandeja', 'cajera', 'cocinero', 'cocinera', 'pareja', 'abuelo'], TEX = {};
  const tl = new THREE.TextureLoader();
  await Promise.all([
    ...nombres.map(n => cargador.loadAsync(P.modelos + n + '.gltf').then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); MOD[n] = g.scene; })),
    ...IMGS.map(n => tl.loadAsync(P.gente + n + '.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX[n] = t; })),
  ]);
  // Pone un modelo con la base en el piso (o sobre un mueble a la altura «desde»).
  function poner(n, x, y, { s = 0.5, giro = 0, desde = 0, color } = {}) {
    const o = MOD[n].clone(true); o.scale.setScalar(s); o.rotation.y = giro; o.position.set(X(x), desde, Z(y));
    if (color != null) o.traverse(m => { if (m.isMesh) m.material = mat(color, { roughness: 0.55 }); });
    const b = new THREE.Box3().setFromObject(o); o.position.y += desde - b.min.y; scene.add(o); return o;
  }

  // ---------- El terreno: una maqueta flotando, con el local y la terraza ----------
  const piso = tex(512, 512, (g, w) => { const t = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 236 - ((i * 7 + j * 13) % 5) * 2; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(i * t, j * t, t, t); } g.strokeStyle = '#d4cab9'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, w); g.moveTo(0, i * t); g.lineTo(w, i * t); g.stroke(); } }, [W * S / 5, H * S / 5]);
  caja(-30, -30, W + 30, 1540, 0.5, mat(0xcfc6b8), -0.5); // la base de la maqueta
  suelo(0, 0, W, H, new THREE.MeshStandardMaterial({ map: piso, roughness: 0.6 }), 0.002);
  const vereda = tex(256, 256, (g, w) => { g.fillStyle = '#d9d0c2'; g.fillRect(0, 0, w, w); g.strokeStyle = '#c7bcab'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, w); g.stroke(); } }, [8, 1.5]);
  suelo(-30, H, W + 30, 1540, new THREE.MeshStandardMaterial({ map: vereda, roughness: 0.9 }), 0.001);

  // ---------- Muros: rojos abajo y blancos arriba, como el local. Los que tapan la vista se bajan solos ----------
  const muros = [];
  function muro(x1, y1, x2, y2, nx, nz, alto = 2.7) { const g = new THREE.Group(); caja(x1, y1, x2, y2, 1.1, mat(ROJO, { roughness: 0.55 }), 0, g); caja(x1, y1, x2, y2, alto - 1.1, mat(BLANCO), 1.1, g); scene.add(g); muros.push({ g, n: new THREE.Vector3(nx, 0, nz), alto: 1 }); }
  muro(0, -10, 780, 0, 0, -1); muro(900, -10, W, 0, 0, -1); muro(-10, -10, 0, H, -1, 0); muro(W, -10, W + 10, H, 1, 0);
  // La fachada: zócalo rojo, vidrios y la viga con el letrero
  for (const [a, b] of [[0, 620], [700, W]]) caja(a, H, b, H + 10, 0.8, mat(ROJO, { roughness: 0.55 }));
  const vidrio = new THREE.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false });
  for (const [a, b] of [[0, 590], [700, W]]) caja(a, H + 3, b, H + 7, 1.9, vidrio, 0.8, scene, false);
  caja(590, H - 4, 622, H + 14, 2.7, mat(0x8b7d6e, { roughness: 0.95 })); // el pilar de piedra
  const viga = caja(0, H - 2, W, H + 12, 0.42, mat(ROJO, { roughness: 0.5 }), 2.7);
  const letrero = tex(1024, 128, (g, w, h) => { g.fillStyle = '#c4161c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'italic 700 84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#0005'; g.shadowBlur = 6; g.fillText('Dulce & Salado', w / 2, h / 2 + 4); });
  const cartelFrente = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), new THREE.MeshBasicMaterial({ map: letrero, toneMapped: false })); cartelFrente.position.set(X(330), 3.1, Z(H + 13)); scene.add(cartelFrente);
  // Pilares rojos y refrigeradores de bebidas en el muro izquierdo
  for (const y of [180, 470, 760, 1050]) caja(0, y, 16, y + 18, 2.7, mat(ROJO, { roughness: 0.5 }));
  for (const y of [1120, 1172]) { caja(4, y, 40, y + 48, 2.05, mat(ROJO, { roughness: 0.4 })); caja(39, y + 5, 41, y + 43, 1.5, plano(0xbfe6f5), 0.3, scene, false); for (let i = 0; i < 4; i++) caja(30, y + 8, 38, y + 40, 0.03, mat(0xdddddd), 0.42 + i * 0.36); }

  // ---------- Terraza con quitasoles ----------
  for (const x of [110, 300, 490]) { const y = 1440; cilindro(0.55, 0.55, 0.04, mat(0xc9cdd2, { metalness: 0.3, roughness: 0.4 }), x, y, 0.72); cilindro(0.05, 0.05, 0.72, mat(0x8d9197), x, y); cilindro(0.025, 0.025, 2.3, mat(0x8d9197), x, y); const q = cilindro(0.01, 0.95, 0.38, mat(ROJO, { roughness: 0.6 }), x, y, 2.05, 8); q.castShadow = true; for (const a of [0, 1.6, 3.2, 4.7]) poner('chair_A', x + Math.cos(a) * 34, y + Math.sin(a) * 34, { s: 0.6, giro: -a - Math.PI / 2, color: 0x9aa0a6 }); }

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
  const ESTS = {}, ALTO_MESON = 0.95, zonaMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  for (const [id, [y1, y2]] of Object.entries(P.ZONA)) {
    const zona = suelo(740, y1 + 4, 990, y2 - 4, zonaMat(id === 'caja' ? 0xd2c8b9 : 0xddd5c8), 0.008);
    const caja_ = id === 'caja';
    const a1 = caja_ ? 1080 : y1 + 14, a2 = caja_ ? 1300 : y2 - 14;
    caja(744, a1, 790, a2, ALTO_MESON - 0.05, mat(caja_ ? NEGRO : ROJO, { roughness: 0.5 })); caja(740, a1 - 3, 794, a2 + 3, 0.05, mat(caja_ ? 0x2c2c2e : 0xf2f2f2, { roughness: 0.35 }), ALTO_MESON - 0.05);
    const m = (y1 + y2) / 2, e = { zona, papeles: [], base: zona.material.color.clone() };
    if (caja_) { caja(752, 1168, 782, 1196, 0.12, mat(NEGRO, { roughness: 0.3 }), ALTO_MESON); caja(764, 1172, 766, 1192, 0.22, mat(0x222222), ALTO_MESON + 0.1); caja(763, 1172, 764, 1192, 0.18, plano(0x9fd0ff), ALTO_MESON + 0.13, scene, false); poner('menu', 767, 1110, { s: 0.6, desde: ALTO_MESON, giro: -Math.PI / 2 }); }
    else {
      caja(752, m - 16, 784, m + 16, 0.2, mat(0x3a3a3c, { roughness: 0.4 }), ALTO_MESON); // la impresora de comandas
      for (let i = 0; i < 3; i++) { const p = caja(756, m - 12, 778, m + 6, 0.012, mat(0xffffff, { roughness: 0.9 }), ALTO_MESON + 0.21 + i * 0.03, scene, false); p.visible = false; p.userData.s = 0; e.papeles.push(p); }
      const arriba = { desde: ALTO_MESON, s: 0.5 };
      if (id === 'plancha') { poner('stove_multi_countertop', 767, y1 + 55, { ...arriba, s: 0.55 }); poner('plate', 767, y2 - 50, arriba); poner('food_burger', 767, y2 - 50, { ...arriba, s: 0.42 }); }
      if (id === 'pizzas') { poner('pot_A', 767, y1 + 45, { ...arriba, s: 0.4 }); poner('plate', 767, y2 - 45, arriba); cilindro(0.3, 0.3, 0.04, mat(0xe2a04a), 767, y2 - 45, ALTO_MESON + 0.05); }
      if (id === 'cafeteria') { poner('dishrack_plates', 767, y1 + 50, { ...arriba, s: 0.45 }); poner('ketchup', 760, y2 - 50, { ...arriba, s: 0.45 }); poner('mustard', 775, y2 - 40, { ...arriba, s: 0.45 }); }
      // el mesón de atrás, donde trabaja la cocina
      caja(930, y1 + 20, 985, y2 - 20, 0.9, mat(0xe9e4dc, { roughness: 0.5 })); caja(928, y1 + 18, 987, y2 - 18, 0.04, mat(0xb9b4ac, { metalness: 0.4, roughness: 0.3 }), 0.9);
    }
    ESTS[id] = e;
  }

  // ---------- Las mesas: cubierta negra, pie central, sillas rojas y negras ----------
  const MESAS = {}, tapaMat = mat(0x18181a, { roughness: 0.35 }), pieMat = mat(0x2a2a2c, { metalness: 0.4, roughness: 0.4 });
  for (const me of P.mesas) {
    const { x, y } = me;
    caja(x - 30, y - 20, x + 30, y + 20, 0.05, tapaMat, 0.72); cilindro(0.06, 0.06, 0.72, pieMat, x, y); cilindro(0.32, 0.36, 0.04, pieMat, x, y);
    [[-15, -34, 0], [15, -34, 0], [-15, 34, Math.PI], [15, 34, Math.PI]].forEach(([dx, dy, g], i) => poner('chair_A', x + dx, y + dy, { s: 0.58, giro: g, color: (i + me.n) % 2 ? 0xd42027 : 0x2a2a2c }));
    const h = new THREE.Mesh(PISO, new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff })); h.scale.set(3.2, 1, 2.9); h.position.set(X(x), 0.012, Z(y)); scene.add(h);
    const platos = new THREE.Group(); platos.position.set(X(x), 0.77, Z(y)); scene.add(platos);
    MESAS[me.n] = { halo: h, platos, servido: '' };
  }
  const plato = { jugo: () => { const g = new THREE.Group(); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.22, 16), mat(0xf29a2e, { roughness: 0.2 })); v.position.y = 0.11; g.add(v); return g; },
    te: () => { const g = new THREE.Group(); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.1, 16), mat(0xffffff, { roughness: 0.3 })); v.position.y = 0.05; g.add(v); return g; },
    pizza: () => { const g = new THREE.Group(); const p = MOD.plate.clone(); p.scale.setScalar(0.62); g.add(p); const z = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 24), mat(0xe2a04a)); z.position.y = 0.05; g.add(z); return g; },
    sandwich: () => { const g = MOD.food_dinner.clone(); g.scale.setScalar(0.38); return g; } };
  const lugares = [[-0.35, -0.12], [0.35, 0.1], [0, 0.18], [-0.1, -0.2], [0.4, -0.18]];

  // ---------- Las personas: figuras ilustradas de pie, con su sombra ----------
  const GENTE = {}, ALTO = { pareja: 2.05, abuelo: 2.05, cocinero: 2.1, cocinera: 2.1 };
  function persona(k, img) {
    const m = new THREE.SpriteMaterial({ map: TEX[img], alphaTest: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 1 }); m.alphaToCoverage = true;
    const sp = new THREE.Sprite(m); sp.center.set(0.5, 0.02); scene.add(sp);
    const so = new THREE.Mesh(PISO, new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false })); so.scale.set(1.1, 1, 0.7); scene.add(so);
    return GENTE[k] = { sp, so, img: '', x: 0, y: 0, de: null, a: null, t0: 0, dur: 0, mira: 1, camina: false, fase: Math.random() * 6 };
  }
  function vestir(g, img) { if (g.img === img) return; g.img = img; const t = TEX[img], a = ALTO[img] || 2.2; g.sp.material.map = t; g.sp.material.needsUpdate = true; g.alto = a; g.ancho = a * t.image.width / t.image.height; }

  // ---------- La cámara: gira, se acerca y se mueve con suavidad ----------
  const objetivo = new THREE.Vector3(), cam = { az: -0.5, el: 0.9, dist: 50, t: new THREE.Vector3() }, ahora = { az: -0.5, el: 0.9, dist: 50, t: new THREE.Vector3() };
  const centro0 = new THREE.Vector3(X(560), 0, Z(780));
  function encuadre() { const a = camera.aspect, v = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return Math.max(19 / v, 15 / (v * a)) * 1.02; }
  function centrar(ya) { cam.az = -0.42; cam.el = 0.94; cam.dist = encuadre() * 0.8; cam.t.copy(centro0); if (ya) { Object.assign(ahora, { az: cam.az, el: cam.el, dist: cam.dist }); ahora.t.copy(cam.t); } }
  const camara = {
    girar(dx, dy) { cam.az -= dx * 0.006; cam.el = Math.min(1.45, Math.max(0.28, cam.el + dy * 0.005)); },
    zoom(f) { const e = encuadre(); cam.dist = Math.min(e * 1.5, Math.max(e * 0.18, cam.dist / f)); },
    mover(dx, dy) { const k = cam.dist * 0.0013, s = Math.sin(cam.az), c = Math.cos(cam.az); cam.t.x += (-dx * c - dy * s) * k; cam.t.z += (dx * s - dy * c) * k; cam.t.x = Math.max(-16, Math.min(16, cam.t.x)); cam.t.z = Math.max(-20, Math.min(22, cam.t.z)); },
    centrar: () => centrar(false),
  };

  // ---------- Tamaño ----------
  const ajustar = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  ajustar(); centrar(true); new ResizeObserver(() => { const antes = encuadre(); ajustar(); cam.dist *= encuadre() / antes; }).observe(host);

  // ---------- Lo que pide el simulador ----------
  const COLOR = { ocupada: 0xf2ae30, listo: 0x1fc455, cuenta: 0xd92d20, llamando: 0xd92d20 };
  function actualizar(d) {
    for (const m of d.mesas) { const o = MESAS[m.n]; if (!o) continue; o.quiere = COLOR[m.estado] != null ? 1 : 0; if (o.quiere) o.halo.material.color.setHex(COLOR[m.estado]);
      const sv = (d.servido[m.n] || []).join(); if (sv !== o.servido) { o.servido = sv; o.platos.clear(); (d.servido[m.n] || []).forEach((n, i) => { const p = plato[n]?.(); if (p) { p.position.set(lugares[i % 5][0], 0, lugares[i % 5][1]); o.platos.add(p); } }); } }
    for (const [id, e] of Object.entries(ESTS)) { const v = d.est[id] || {}; e.quiere = id === 'caja' ? (d.cajaAlerta ? 0xf2b7b1 : null) : v.listas ? 0xbfe8cb : null; e.cola = Math.min(v.espera || 0, 3); }
    const t = performance.now();
    for (const [k, p] of Object.entries(d.gente)) {
      const g = GENTE[k] || persona(k, p.img); vestir(g, p.img); g.rol = p.rol;
      if (!g.a || p.ms === 0 && (g.a.x !== p.x || g.a.y !== p.y)) { g.x = p.x; g.y = p.y; g.a = { x: p.x, y: p.y }; g.dur = 0; }
      else if (g.a.x !== p.x || g.a.y !== p.y) { g.de = { x: g.x, y: g.y }; g.a = { x: p.x, y: p.y }; g.t0 = t; g.dur = p.ms || 600; }
      if (p.mira) g.mira = p.mira; g.fuera = p.y > 1365;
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
      let anda = false;
      if (g.dur && g.de) { const k = Math.min(1, (t - g.t0) / g.dur); g.x = g.de.x + (g.a.x - g.de.x) * k; g.y = g.de.y + (g.a.y - g.de.y) * k; anda = k < 1; if (!anda) g.dur = 0; }
      const salto = anda ? Math.abs(Math.sin(t / 130 + g.fase)) * 0.07 : 0;
      g.sp.position.set(X(g.x), salto, Z(g.y)); g.sp.scale.set(g.ancho * (g.mira < 0 ? -1 : 1), g.alto, 1); g.sp.material.rotation = anda ? Math.sin(t / 130 + g.fase) * 0.035 : 0;
      const op = g.sp.material.opacity, q = g.fuera ? 0 : 1; g.sp.material.opacity = op + (q - op) * Math.min(1, dt * 6); g.so.material.opacity = g.sp.material.opacity;
      g.so.position.set(X(g.x), 0.015, Z(g.y)); g.sp.visible = g.sp.material.opacity > 0.02;
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(cuadro);

  // Para los carteles y globos en HTML: dónde cae en pantalla un punto del dibujo (x, y en px; alto en unidades).
  const v = new THREE.Vector3();
  function aPantalla(x, y, alto) { v.set(X(x), alto, Z(y)).project(camera); return { x: (v.x + 1) / 2 * host.clientWidth, y: (1 - v.y) / 2 * host.clientHeight, ve: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 }; }
  function cabeza(k) { const g = GENTE[k]; if (!g) return null; const p = aPantalla(g.x, g.y, (g.alto || 1.7) + 0.08); p.ve = p.ve && !g.fuera; return p; }
  return { actualizar, camara, aPantalla, cabeza };
}
