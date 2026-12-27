'use strict';
const LOW = .56, sg = n => Math.max(5, Math.round(n * LOW)); // 2004년식 저폴리곤 분할
// 절차적 형태 도구: 모든 모델과 건물은 이 함수들로 조립한다
function weld(g) {
  const P = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length : P.count;
  const map = new Map(), out = [], ind = [];
  for (let i = 0; i < n; i++) {
    const k = idx ? idx[i] : i, x = P.getX(k), y = P.getY(k), z = P.getZ(k);
    const key = Math.round(x * 2e3) + ',' + Math.round(y * 2e3) + ',' + Math.round(z * 2e3);
    let v = map.get(key);
    if (v === undefined) { v = out.length / 3; out.push(x, y, z); map.set(key, v); }
    ind.push(v);
  }
  const q = [];
  for (let i = 0; i < ind.length; i += 3) if (ind[i] !== ind[i + 1] && ind[i + 1] !== ind[i + 2] && ind[i] !== ind[i + 2]) q.push(ind[i], ind[i + 1], ind[i + 2]);
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); r.setIndex(q); r.computeVertexNormals();
  return r;
}
function flat(g) { const r = g.index ? g.toNonIndexed() : g; r.computeVertexNormals(); return r; }
function warp(g, fn, hard) {
  const P = g.attributes.position, v = new V3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); fn(v); P.setXYZ(i, v.x, v.y, v.z); }
  return hard ? flat(g) : weld(g);
}
// 모서리를 굴린 상자
function rbox(w, h, d, r = .05) {
  r = Math.min(r, w * .49, h * .49, d * .49);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, hx = w / 2, hy = h / 2, hz = d / 2;
  const m = (t, q) => Math.abs(t) > .4 ? Math.sign(t) * q : Math.sign(t) * (q - r);
  for (let i = 0; i < P.count; i++) {
    const x = m(P.getX(i), hx), y = m(P.getY(i), hy), z = m(P.getZ(i), hz);
    const ix = clamp(x, r - hx, hx - r), iy = clamp(y, r - hy, hy - r), iz = clamp(z, r - hz, hz - r);
    const dx = x - ix, dy = y - iy, dz = z - iz, l = Math.hypot(dx, dy, dz) || 1;
    P.setXYZ(i, ix + dx / l * r, iy + dy / l * r, iz + dz / l * r);
  }
  return weld(g);
}
// 위아래 폭이 다른 상자 (tx,tz: 윗면 배율)
const tbox = (w, h, d, tx, tz, r = .05, sx = 0, sz = 0) => warp(rbox(w, h, d, r), v => { const t = v.y / h + .5; v.x = v.x * lerp(1, tx, t) + sx * t; v.z = v.z * lerp(1, tz, t) + sz * t; });
function outward(g) { // 부피가 음수면 면을 뒤집어 바깥을 향하게 한다
  const P = g.attributes.position, I = g.index.array; let v = 0;
  for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), bx = P.getX(b), by = P.getY(b), bz = P.getZ(b), cx = P.getX(c), cy = P.getY(c), cz = P.getZ(c); v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx); }
  if (v < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.computeVertexNormals(); }
  return g;
}
const lathe = (pts, seg = 14, hard) => { const g = outward(weld(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), sg(seg)))); return hard ? flat(g) : g; };
const cyl = (r1, r2, h, seg = 10, b = .02) => lathe([[0, -h / 2], [r2 - b, -h / 2], [r2, -h / 2 + b], [r1, h / 2 - b], [Math.max(0, r1 - b), h / 2], [0, h / 2]], seg);
const ball = (rx, ry = rx, rz = rx, ws = 14, hs = 10) => { const g = new THREE.SphereGeometry(1, sg(ws + 1), sg(hs)); g.scale(rx, ry, rz); return weld(g); };
const shard = (r, h, seg = 4, up = .5) => { // 위아래로 뾰족한 결정
  const g = new THREE.BufferGeometry(), p = [], y0 = -h / 2, y1 = h / 2, ym = lerp(y0, y1, up);
  for (let i = 0; i < seg; i++) {
    const a = i / seg * TAU, b = (i + 1) / seg * TAU, ax = Math.cos(a) * r, az = Math.sin(a) * r, bx = Math.cos(b) * r, bz = Math.sin(b) * r;
    p.push(ax, ym, az, 0, y1, 0, bx, ym, bz, ax, ym, az, bx, ym, bz, 0, y0, 0);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
};
const crystal = (r, h, seg = 6, tip = .35, base = .8) => { // 바닥이 있는 육각 결정
  const g = new THREE.BufferGeometry(), p = [], y = h * (1 - tip);
  for (let i = 0; i < seg; i++) {
    const a = i / seg * TAU, b = (i + 1) / seg * TAU, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)], k = r * base;
    p.push(A[0] * k, 0, A[1] * k, A[0] * r, y, A[1] * r, B[0] * r, y, B[1] * r, A[0] * k, 0, A[1] * k, B[0] * r, y, B[1] * r, B[0] * k, 0, B[1] * k);
    p.push(A[0] * r, y, A[1] * r, r * .15, h, 0, B[0] * r, y, B[1] * r);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
};
function tube(pts, r0, r1, n = 10, seg = 7, mid) { // 굵기가 변하는 관
  n = Math.max(2, Math.round(n * .6)); seg = Math.max(4, Math.round(seg * .72));
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(c, n, 1, seg), P = g.attributes.position, q = new V3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = mid === undefined ? lerp(r0, r1, t) : (t < .5 ? lerp(r0, mid, t * 2) : lerp(mid, r1, t * 2 - 1));
    c.getPointAt(t, q);
    for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; P.setXYZ(k, q.x + (P.getX(k) - q.x) * r, q.y + (P.getY(k) - q.y) * r, q.z + (P.getZ(k) - q.z) * r); }
  }
  return weld(g);
}
const ring = (R, r, seg = 28, tseg = 6, arc = TAU) => weld(new THREE.TorusGeometry(R, r, Math.max(4, Math.round(tseg * .7)), Math.max(8, Math.round(seg * .62)), arc));
// 납작한 고리판 (안쪽/바깥 반지름, 두께)
function band(r0, r1, h, seg = 40, arc = TAU) {
  const full = arc > TAU - .01, pts = [[r0, -h / 2], [r1, -h / 2], [r1, h / 2], [r0, h / 2], [r0, -h / 2]], p = [];
  for (let i = 0; i < seg; i++) for (let k = 0; k < 4; k++) {
    const a = i / seg * arc, b = (i + 1) / seg * arc, A = pts[k], B = pts[k + 1];
    const q = (P, t) => [Math.cos(t) * P[0], P[1], Math.sin(t) * P[0]], v0 = q(A, a), v1 = q(B, a), v2 = q(B, b), v3 = q(A, b);
    p.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
  }
  if (!full) for (const a of [0, arc]) { const q = P => [Math.cos(a) * P[0], P[1], Math.sin(a) * P[0]], v = pts.map(q), o = a ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const i of o) p.push(...v[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
// 윤곽선을 두께 있는 판으로 (xy 평면)
function fin(pts, d = .05, b = .02) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const q = pts[i]; q.length > 3 ? s.quadraticCurveTo(q[0], q[1], q[2], q[3]) : s.lineTo(q[0], q[1]); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -d / 2); return flat(g);
}

// 정점 재질: 색, 발광, 금속, 거칠기, 무기 여부
const M = (c, glow = 0, metal = 0, rough = .6, wpn = 0) => ({ c: new THREE.Color(c), glow, metal, rough, wpn });

// 여러 형태를 한 덩어리로 합친다
class Bake {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.s = []; this.nv = 0; }
  add(g, mat, mtx, bone = 0) {
    const P = g.attributes.position, N = g.attributes.normal, v = new V3(), nm = new THREE.Matrix3().getNormalMatrix(mtx), flip = mtx.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(mtx); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(mat.c.r, mat.c.g, mat.c.b); this.m.push(mat.glow, mat.metal, mat.rough, mat.wpn); this.s.push(bone);
    }
    const I = g.index ? g.index.array : null, cnt = I ? I.length : P.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = (I ? I[i] : i) + this.nv, b = (I ? I[i + 1] : i + 1) + this.nv, c = (I ? I[i + 2] : i + 2) + this.nv;
      flip ? this.i.push(a, c, b) : this.i.push(a, b, c);
    }
    this.nv += P.count;
  }
  geometry(skin) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 4));
    if (skin) {
      const si = new Uint8Array(this.nv * 4), sw = new Uint8Array(this.nv * 4);
      for (let i = 0; i < this.nv; i++) { si[i * 4] = this.s[i]; sw[i * 4] = 255; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    }
    g.setIndex(this.nv > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); return g;
  }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const mtx = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz));

// 뼈대가 있는 모델 정의
class RigDef {
  constructor(name) { this.name = name; this.bones = []; this.map = {}; this.parts = []; }
  bone(name, parent, x, y, z) {
    const p = parent ? this.map[parent] : -1, w = new V3(x, y, z); if (p >= 0) w.add(this.bones[p].w);
    this.map[name] = this.bones.length; this.bones.push({ name, p, l: new V3(x, y, z), w }); return this;
  }
  // 뼈 기준 좌표로 형태를 붙인다. mir: x축 대칭 복제할 반대쪽 뼈
  add(bone, g, mat, t = [], mir) {
    const m = mtx(...t); this.parts.push([bone, g, mat, m]);
    if (mir) { const f = new THREE.Matrix4().makeScale(-1, 1, 1).multiply(m); this.parts.push([mir, g, mat, f]); }
    return this;
  }
  build() {
    const b = new Bake();
    for (const [bn, g, mat, m] of this.parts) { const i = this.map[bn], w = this.bones[i].w; b.add(g, mat, new THREE.Matrix4().makeTranslation(w.x, w.y, w.z).multiply(m), i); }
    for (const [k, set] of [['wpnGeo', ['wpn', 'orb']], ['cstGeo', ['chest', 'capeL', 'capeR', 'finL', 'finR']]]) { const q = new Bake(), base = this.map[set[0]]; if (base === undefined) continue; for (const [bn, g, mat, m] of this.parts) if (set.includes(bn)) { const w = this.bones[this.map[bn]].w, o = this.bones[base].w; q.add(g, mat, new THREE.Matrix4().makeTranslation(w.x - o.x, w.y - o.y, w.z - o.z).multiply(m)); } this[k] = q; }
    this.geo = b.geometry(true); this.tris = b.i.length / 3; this.parts = null;
    this.inv = this.bones.map(q => new THREE.Matrix4().makeTranslation(-q.w.x, -q.w.y, -q.w.z));
    return this;
  }
}
// 울퉁불퉁한 바위
function rock(r, seed = 1, det = 1, sy = 1, amp = .28) {
  const g = weld(new THREE.IcosahedronGeometry(r, det));
  return warp(g, v => { const n = 1 + Noise.n2(v.x / r * 1.1 + seed * 7.3, v.y / r * 1.1 + v.z / r * .9 + seed * 3.1) * amp + Noise.n2(v.z / r * 2.1 - seed, v.x / r * 2.3) * amp * .4; v.multiplyScalar(n); v.y *= sy; }, true);
}
