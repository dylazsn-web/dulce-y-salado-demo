// Genera un QR (modo bytes, corrección M, versiones 1 a 10) como SVG. Sin librerías, para que funcione sin internet.
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BL = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5], TOT = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const ALIN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
function resto(d, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = [...d, ...Array(n).fill(0)]; for (let i = 0; i < d.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => (r[i + j] ^= mul(c, f))); } return r.slice(d.length);
}
export function matrizQR(texto) {
  const b = [...new TextEncoder().encode(texto)]; let v = 1; const cabe = v => TOT[v] - EC[v] * BL[v];
  while (v <= 10 && b.length + (v > 9 ? 3 : 2) > cabe(v)) v++; if (v > 10) throw Error('Texto muy largo para el QR');
  let bits = '0100' + b.length.toString(2).padStart(v > 9 ? 16 : 8, '0') + b.map(x => x.toString(2).padStart(8, '0')).join('') + '0000';
  bits = bits.slice(0, cabe(v) * 8); bits += '0'.repeat((8 - (bits.length % 8)) % 8); const d = bits.match(/.{8}/g).map(x => parseInt(x, 2)); for (let i = 0; d.length < cabe(v); i++) d.push(i % 2 ? 17 : 236);
  const bl = [], nb = BL[v], corto = Math.floor(cabe(v) / nb), largos = cabe(v) % nb; let o = 0;
  for (let i = 0; i < nb; i++) { const l = corto + (i >= nb - largos ? 1 : 0); bl.push(d.slice(o, o + l)); o += l; }
  const ec = bl.map(x => resto(x, EC[v])), todo = []; for (let i = 0; i <= corto; i++) bl.forEach(x => i < x.length && todo.push(x[i])); for (let i = 0; i < EC[v]; i++) ec.forEach(x => todo.push(x[i]));
  const n = 17 + 4 * v, M = Array.from({ length: n }, () => Array(n).fill(null)), F = M.map(f => f.map(() => false)); const pon = (y, x, c) => { if (y >= 0 && x >= 0 && y < n && x < n) { M[y][x] = !!c; F[y][x] = true; } };
  for (const [y, x] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const m = Math.max(Math.abs(i - 3), Math.abs(j - 3)); pon(y + i, x + j, m !== 2 && m !== 4); }
  for (let i = 8; i < n - 8; i++) { pon(6, i, i % 2 === 0); pon(i, 6, i % 2 === 0); }
  const a = ALIN[v]; for (const y of a) for (const x of a) if (!(F[y][x] && (y === 6 || x === 6) && (y < 9 || x < 9) && ((y === 6 && x === 6) || (y === 6 && x === a.at(-1)) || (x === 6 && y === a.at(-1))))) for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) pon(y + i, x + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  const formato = m => { let f = m, r = f << 10; for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 1335 << (i - 10); f = ((f << 10) | r) ^ 21522; for (let i = 0; i < 15; i++) { const c = (f >> i) & 1; if (i < 6) pon(i, 8, c); else if (i < 8) pon(i + 1, 8, c); else pon(n - 15 + i, 8, c); if (i < 8) pon(8, n - 1 - i, c); else if (i < 9) pon(8, 7, c); else pon(8, 14 - i, c); } pon(n - 8, 8, 1); };
  formato(0); if (v > 6) { let r = v << 12; for (let i = 17; i >= 12; i--) if ((r >> i) & 1) r ^= 7973 << (i - 12); const t = (v << 12) | r; for (let i = 0; i < 18; i++) { const c = (t >> i) & 1; pon(Math.floor(i / 3), n - 11 + (i % 3), c); pon(n - 11 + (i % 3), Math.floor(i / 3), c); } }
  const flujo = todo.map(x => x.toString(2).padStart(8, '0')).join(''); let k = 0, arriba = true;
  for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let i = 0; i < n; i++) { const y = arriba ? n - 1 - i : i; for (const c of [x, x - 1]) if (!F[y][c]) M[y][c] = flujo[k++] === '1'; } arriba = !arriba; }
  const masc = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2, (y, x) => ((y * x) % 2) + ((y * x) % 3), (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2, (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2];
  let mejor, menor = Infinity;
  masc.forEach((f, m) => { const A = M.map((r, y) => r.map((c, x) => (F[y][x] ? c : c !== (f(y, x) === 0)))); let p = 0; for (const G of [A, A[0].map((_, x) => A.map(r => r[x]))]) for (const r of G) { let l = 1; for (let i = 1; i <= n; i++) if (i < n && r[i] === r[i - 1]) l++; else { if (l > 4) p += l - 2; l = 1; } p += 40 * (r.map(Number).join('').match(/10111010000|00001011101/g) || []).length; } for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (A[y][x] === A[y - 1][x] && A[y][x] === A[y][x - 1] && A[y][x] === A[y - 1][x - 1]) p += 3; const osc = A.flat().filter(Boolean).length / n / n; p += Math.floor(Math.abs(osc * 100 - 50) / 5) * 10; if (p < menor) { menor = p; mejor = [A, m]; } });
  M.splice(0, n, ...mejor[0]); formato(mejor[1]); return M;
}
export function svgQR(texto) { const m = matrizQR(texto), n = m.length; let d = ''; m.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="Código QR" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#000" d="${d}"/></svg>`; }
