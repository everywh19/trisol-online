'use strict';
// 모델, 질감, 그림을 내려받아 그래픽 카드에 올린다. 그림은 전부 Higgsfield 로 이 게임을 위해 만든 것이다
const AS = {
  B: 'assets/', G: {}, T: {}, got: 0, tot: 0, cap: 1, on: null,
  LAY: ['ash', 'lava', 'cliff0', 'reefsand', 'moss', 'cliff1', 'salt', 'gravel', 'cliff2', 'slab', 'floor0', 'floor1', 'floor2', 'porcelain', 'iron'],
  // 갈래별 질감 크기 상한 [색, 법선, 거칠기] : 낮음, 보통, 높음
  CAPS: { hero: [[512, 512, 256], [1024, 1024, 512], [2048, 1024, 1024]], big: [[512, 256, 256], [1024, 512, 256], [2048, 1024, 512]], mob: [[512, 256, 128], [1024, 512, 256], [1024, 1024, 512]], small: [[256, 256, 128], [512, 512, 256], [1024, 512, 512]] },
  KIND: { kardun: 'hero', mirka: 'hero', oselis: 'hero', col0: 'big', col1: 'big', col2: 'big', gate0: 'big', gate1: 'big', gate2: 'big', spire: 'big', meridian: 'big', crab: 'mob', manta: 'mob', hound: 'mob', strider: 'mob', golem: 'mob', hammer: 'small', seedgun: 'small', spear: 'small', pillar: 'small', crystal: 'small', coral: 'small', glass: 'small', basalt: 'small' },
  async get(u, k = 'blob') { for (let i = 0; ; i++) try { const r = await fetch(this.B + u); if (!r.ok) throw new Error(u + ' ' + r.status); return await r[k](); } catch (e) { if (i > 5) throw e; await new Promise(q => setTimeout(q, 400 * 2 ** i * rand(.75, 1.25))); } },
  step(n = 1) { this.got += n; this.on && this.on(this.got / this.tot); },
  async bmp(u, W, H) { // 상한보다 크면 줄여서 쓴다
    const b = await this.get(u), op = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let m; try { m = await createImageBitmap(b, op); } catch (e) { m = await createImageBitmap(b); }
    if (W && m.width > W) { H = H || Math.round(m.height * W / m.width); try { const q = await createImageBitmap(m, { ...op, resizeWidth: W, resizeHeight: H, resizeQuality: 'high' }); if (q.width === W) { m.close(); return q; } } catch (e) { } const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(m, 0, 0, W, H); m.close(); return c; } return m;
  },
  tex(img, o = {}) { const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = o.lin ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.an ?? 4; if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.wrapS) t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; if (img.close) setTimeout(() => img.close(), 0); }; if (Engine.R) Engine.R.initTexture(t); return t; },
  parse(j) { // 양자화한 정점을 푼다
    const s = atob(j.b64), n = s.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i); let o = 0; const V = j.v, rd = (T, k) => { const a = new T(b.buffer, o, k); o += a.byteLength; o = (o + 3) & ~3; return a; }, q = rd(Uint16Array, V * 3), nm = rd(Int8Array, V * 4), uv = rd(Uint16Array, V * 2), sk = j.bones && rd(Uint8Array, V * 4), sw = j.bones && rd(Uint8Array, V * 4), ix = rd(Uint16Array, j.n), P = new Float32Array(V * 3);
    for (let i = 0; i < V * 3; i++) { const a = i % 3; P[i] = j.lo[a] + q[i] / 65535 * (j.hi[a] - j.lo[a]); } const A = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(nm, 4, true), uv: new THREE.BufferAttribute(uv, 2, true) }; if (sk) { A.skinIndex = new THREE.BufferAttribute(sk, 4); A.skinWeight = new THREE.BufferAttribute(sw, 4, true); } const I = new THREE.BufferAttribute(ix, 1), c = new V3((j.lo[0] + j.hi[0]) / 2, (j.lo[1] + j.hi[1]) / 2, (j.lo[2] + j.hi[2]) / 2), sp = new THREE.Sphere(c, c.distanceTo(new V3(...j.hi)));
    const lod = j.lod.map(([a, k]) => { const g = new THREE.BufferGeometry(); for (const z in A) g.setAttribute(z, A[z]); g.setIndex(I); g.setDrawRange(a, k); g.boundingSphere = sp; return g; }); const bn = j.bones && j.bones.map(([name, p, x, y, z]) => ({ name, p, w: new V3(x, y, z) })); if (bn) bn.forEach(q => { q.l = q.p < 0 ? q.w.clone() : q.w.clone().sub(bn[q.p].w); }); return { lod, bones: bn, lo: j.lo, hi: j.hi };
  },
  async model(n) { this.G[n] = this.parse(await this.get(`m/${n}.json`, 'json')); this.step(2); },
  async skin(n) { const c = this.CAPS[this.KIND[n]][this.cap], T = this.T[n] = {}; await Promise.all([['c', 0], ['n', 1], ['m', 2]].map(async ([k, i]) => { T[k] = this.tex(await this.bmp(`x/${n}_${k}.webp`, c[i]), { lin: i > 0, wrap: true, an: i ? 2 : 4 }); this.step(); })); },
  // 층층이 쌓은 질감. three 를 거치지 않고 바로 올려 메모리를 아낀다
  async layers() {
    const gl = Engine.R.getContext(), L = this.LAY, mk = (s, f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(s) + 1 | 0, f, s, s, L.length); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, this.cap ? 4 : 2); return t; }, S = [512, 1024, 1024][this.cap], N = [256, 512, 512][this.cap], a = mk(S, gl.SRGB8_ALPHA8), b = mk(N, gl.RGBA8);
    const put = (t, i, m, s) => { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, s, s, 1, gl.RGBA, gl.UNSIGNED_BYTE, m); if (m.close) m.close(); };
    await Promise.all(L.map(async (n, i) => { put(a, i, await this.bmp(`t/${n}.webp`, S), S); this.step(); put(b, i, await this.bmp(`t/${n}_n.webp`, N), N); this.step(); }));
    for (const t of [a, b]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } const w = t => { const q = new THREE.DataArrayTexture(null, 1, 1, L.length), p = Engine.R.properties.get(q); p.__webglTexture = t; p.__webglInit = true; return q; }; SH.uTA.value = w(a); SH.uTN.value = w(b); Engine.R.resetState();
  },
  async sheet(k, u, W, o) { this.T[k] = this.tex(await this.bmp(u, W), o); this.step(); },
  async load() { // 전부 받기. 한 번에 여섯 개씩
    const M = Object.keys(this.KIND), q = [], c = this.cap; for (const n of M) { q.push(() => this.model(n)); q.push(() => this.skin(n)); } q.push(() => this.layers(), () => this.sheet('day', 't/skyday.webp', [1536, 2048, 3072][c], { wrapS: true, an: 2 }), () => this.sheet('ecl', 't/skyecl.webp', [1536, 2048, 3072][c], { wrapS: true, an: 2 }), () => this.sheet('mnt', 't/mounts.webp', [2048, 4096, 4096][c], { wrapS: true, an: 2 }), () => this.sheet('boom', 't/boom.webp', 1024, { an: 1 }), () => this.sheet('puff', 't/puff.webp', 1024, { an: 1 }), () => this.sheet('plant', 't/plant.webp', [1024, 2048, 2048][c], { an: 2 }));
    this.tot = M.length * 5 + this.LAY.length * 2 + 6; let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < q.length) await q[i++](); }));
  }
};
