'use strict';
// 공용 수학, 난수, 노이즈, 서식 도구
const PI = Math.PI, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.random() * a.length | 0];
const dist2 = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return x * x + z * z; };
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const V3 = THREE.Vector3;
const COL = h => new THREE.Color(h);

function mulberry(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// 2차원 기울기 노이즈 (-1..1)
const Noise = (() => {
  const p = new Uint8Array(512), r = mulberry(70331), base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  const gx = [], gy = [];
  for (let i = 0; i < 16; i++) { gx.push(Math.cos(i / 16 * TAU)); gy.push(Math.sin(i / 16 * TAU)); }
  const f = t => t * t * t * (t * (t * 6 - 15) + 10);
  function n2(x, y) {
    const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, xi = X & 255, yi = Y & 255;
    const h00 = p[p[xi] + yi] & 15, h10 = p[p[xi + 1] + yi] & 15, h01 = p[p[xi] + yi + 1] & 15, h11 = p[p[xi + 1] + yi + 1] & 15;
    const a = gx[h00] * u + gy[h00] * v, b = gx[h10] * (u - 1) + gy[h10] * v;
    const c = gx[h01] * u + gy[h01] * (v - 1), d = gx[h11] * (u - 1) + gy[h11] * (v - 1);
    const U = f(u), V = f(v);
    return (a + (b - a) * U + ((c + (d - c) * U) - (a + (b - a) * U)) * V) * 1.5;
  }
  function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; }
  function ridge(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(n2(x, y))); x = x * 2.03 + 5.3; y = y * 2.03 - 3.1; a *= .5; } return s; }
  return { n2, fbm, ridge };
})();

const fmt = n => { n = Math.round(n); return n >= 1e8 ? (n / 1e8).toFixed(1) + '억' : n >= 1e5 ? (n / 1e4).toFixed(1) + '만' : n.toLocaleString('ko-KR'); };
const mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
const $ = id => document.getElementById(id);

// 받침에 맞춰 조사를 고른다: josa('카르둔','이/가') -> '카르둔이'
function josa(w, pair) {
  const [a, b] = pair.split('/'), c = w.charCodeAt(w.length - 1);
  if (c < 0xAC00 || c > 0xD7A3) return w + b;
  const jong = (c - 0xAC00) % 28;
  if (pair === '으로/로') return w + (jong && jong !== 8 ? a : b);
  return w + (jong ? a : b);
}
