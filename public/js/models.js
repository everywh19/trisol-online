'use strict';
// 캐릭터, 거신, 괴수의 정의. 겉모습은 에셋에서 오고, 여기서는 뼈 이름과 덧붙일 부품을 잇는다
const PAL = [{ glow: '#ff6a1c' }, { glow: '#4dff8f' }, { glow: '#4aa4ff' }];
function adef(a, o = {}) {
  const A = AS.G[a], d = { name: a, a, bones: A.bones, map: {}, lod: A.lod, geo: A.lod[0], o: o.mat || {}, w: o.w, pads: o.pads, ts: o.ts, lo: A.lo, hi: A.hi };
  A.bones.forEach((b, i) => d.map[b.name] = i); d.inv = A.bones.map(q => new THREE.Matrix4().makeTranslation(-q.w.x, -q.w.y, -q.w.z));
  if (o.ext) { const b = new Bake(); o.ext((bn, g, m, t = [], mir) => { const M4 = mtx(...t), put = (n, x) => { const i = d.map[n], w = d.bones[i].w; b.add(g, m, new THREE.Matrix4().makeTranslation(w.x, w.y, w.z).multiply(x), i); }; put(bn, M4); if (mir) put(mir, new THREE.Matrix4().makeScale(-1, 1, 1).multiply(M4)); }); d.ext = b.geometry(true); }
  return d;
}
const PADS = [['padR', 'armR', .4], ['padL', 'armL', .4]];
// 세 세력의 전사
const defKardun = () => adef('kardun', { mat: { h: 2.38, em: 5 }, w: { a: 'hammer', b: 'wpn', em: 4 }, pads: PADS });
const defMirka = () => adef('mirka', { mat: { h: 2.47 }, w: { a: 'seedgun', b: 'wpn', em: 5 }, ext: add => { const g = M('#3dff8a', 3.2); for (const [x, y, z, r] of [[.117, 2.268, .216, .021], [.18, 2.281, .172, .018], [.242, 2.3, .095, .014]]) { const h = AS.G.mirka.bones.find(b => b.name === 'head').w; add('head', ball(r, r * 1.15, r), g, [x - h.x, y - h.y, z - h.z], 'head'); } } });
const defOselis = () => adef('oselis', { mat: { h: 2.61, em: 6 }, w: { a: 'spear', b: 'wpn', em: 1.6 } });
// 거신
const defColossus0 = () => adef('col0', { mat: { h: 5.6, em: 5 }, pads: PADS });
const defColossus1 = () => adef('col1', { mat: { h: 4.4 } });
const defColossus2 = () => adef('col2', { mat: { h: 7.1, em: 4.5 }, ts: .5, ext: add => { const gl = M('#cfe4ff', .12, .1, .08), bl = M('#4aa0ff', 2.6), sv = M('#dfe6f2', 0, .95, .22); for (let i = 0; i < 4; i++) { const u = i % 2; add('bl' + i, shard(.24, u ? 2.4 : 3.1, 4, .36), gl, [0, u ? .1 : -.5, 0, 0, 0, 0, 1, 1, .5]); add('bl' + i, shard(.09, u ? 2.5 : 3.2, 4, .36), bl, [0, u ? .1 : -.5, 0, 0, 0, 0, 1, 1, .9]); add('bl' + i, ring(.32, .04, 26, 6), sv, [0, u ? -.35 : -.85, 0, PI / 2]); } } });
// 괴수: 땅마다 색을 바꿔 칠한다
const defCrab = () => adef('crab', { mat: { em: 4, h: 1.1 } }), defManta = () => adef('manta', { mat: { em: 3.4 } }), defHound = () => adef('hound', { mat: { em: 3.4, h: 1.2 } }), defStrider = () => adef('strider', { mat: { em: 3.2 } }), defGolem = () => adef('golem', { mat: { em: 3.4, h: 3.2 }, pads: PADS });

function defBee() { // 미르카의 꽃벌
  const d = new RigDef('bee'), P = M('#ff6b66'), Q = M('#e4f2df', 0, .2, .3), D = M('#0c4b4d'), L = M('#5dff9a', 1.7), W = M('#bfffd8', .35, 0, .2);
  d.bone('root', null, 0, 0, 0).bone('chest', 'root', 0, 1.4, 0).bone('w1L', 'chest', .07, .1, 0).bone('w1R', 'chest', -.07, .1, 0);
  d.add('chest', ball(.13, .13, .17), D); d.add('chest', warp(ball(.14, .14, .24), v => { v.y -= Math.max(0, -v.z) * .4; }), P, [0, -.05, -.26]); d.add('chest', ball(.1), Q, [0, .03, .18]); d.add('chest', ball(.035), L, [.06, .06, .25], 'chest'); d.add('chest', shard(.035, .26, 4), L, [0, -.2, -.5, 2.0]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; d.add('chest', fin([[0, 0], [-.07, .06, 0, .19], [.07, .06, 0, 0]], .012, .008), Q, [Math.sin(a) * .06, Math.cos(a) * .06 - .02, -.12, -.5, 0, -a]); }
  const w = fin([[0, 0], [.2, .2, .5, .16], [.4, -.06, 0, -.03]], .008, .004); d.add('w1L', w, W, [0, 0, 0, -PI / 2]); d.add('w1R', w, W, [0, 0, 0, -PI / 2, 0, 0, -1, 1, 1]);
  return d.build();
}

// ── 정오의 수문장 '메리디안': 세 겹의 고리로 된 천구의 병기
function defMeridian() {
  const d = new RigDef('meridian'); d.ts = .3;
  const bz = M('#a8763e', 0, .92, .32), stone = M('#d9d2c4', 0, 0, .7), dk = M('#241f2b', 0, .7, .4), g = [M('#ff6a18', 2.2), M('#38e07d', 1.9), M('#3f9bff', 2.1)], eye = M('#fff3d0', 2.6);
  d.bone('root', null, 0, 0, 0).bone('chest', 'root', 0, 5.4, 0).bone('r0', 'chest', 0, 0, 0).bone('r1', 'chest', 0, 0, 0).bone('r2', 'chest', 0, 0, 0).bone('head', 'chest', 0, 0, 0);
  for (let i = 0; i < 6; i++) d.bone('sp' + i, 'chest', 0, 0, 0); d.bone('base', 'root', 0, .9, 0);
  [[4.3, .3, 48], [3.35, .26, 40], [2.45, .22, 30]].forEach(([R, w, n], k) => {
    d.add('r' + k, band(R - w, R + w, .34, 64), k === 1 ? stone : bz, []); d.add('r' + k, band(R - w * .35, R + w * .35, .4, 64), g[k], []); d.add('r' + k, band(R + w, R + w + .08, .46, 64), dk, []);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, L = i % 4 ? .1 : .26; d.add('r' + k, rbox(L, .42, .06, .01), dk, [Math.cos(a) * (R - w + L / 2), 0, Math.sin(a) * (R - w + L / 2), 0, -a, 0]); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; d.add('r' + k, ball(w * 1.15), stone, [Math.cos(a) * R, 0, Math.sin(a) * R]); d.add('r' + k, ball(w * .8, w * 1.35, w * .8), g[k], [Math.cos(a) * R, 0, Math.sin(a) * R]); }
  });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; d.add('sp' + i, shard(.3, 3.4, 4, .3), stone, [Math.cos(a) * 5.5, 0, Math.sin(a) * 5.5, 0, -a, -PI / 2]); d.add('sp' + i, shard(.16, 3.6, 4, .3), g[i % 3], [Math.cos(a) * 5.5, 0, Math.sin(a) * 5.5, 0, -a, -PI / 2]); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; d.add('base', rock(.45 + (i % 3) * .16, 30 + i, 1, .7), stone, [Math.cos(a) * 1.9, Math.sin(i * 2) * .3, Math.sin(a) * 1.9]); } d.add('base', shard(.35, 2.4, 6, .75), bz, [0, .8, 0]);
  d.build(); d.w = { a: 'meridian', b: 'head', s: 1.42, em: 4 }; return d;
}
function defDrill() { // 볕돌 채굴기
  const d = new RigDef('drill'), ir = M('#33343c', 0, .8, .4), yl = M('#e6b54a', 0, .5, .4), gl = M('#ffd27a', 2.2), wh = M('#ece8df', 0, .1, .4);
  d.bone('root', null, 0, 0, 0).bone('chest', 'root', 0, 1.15, 0).bone('spin', 'chest', 0, -.1, 0);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; d.add('root', tube([[Math.sin(a) * .16, 1.15, Math.cos(a) * .16], [Math.sin(a) * .55, .85, Math.cos(a) * .55], [Math.sin(a) * .72, 0, Math.cos(a) * .72]], .06, .045, 7, 7), ir); d.add('root', cyl(.12, .16, .07, 10), yl, [Math.sin(a) * .72, .03, Math.cos(a) * .72]); }
  d.add('chest', cyl(.24, .28, .42, 14, .04), wh, [0, .05, 0]); d.add('chest', cyl(.29, .29, .08, 14), yl, [0, -.05, 0]); d.add('chest', cyl(.14, .2, .2, 12), ir, [0, .34, 0]); d.add('chest', ball(.09), gl, [0, .48, 0]);
  d.add('spin', cyl(.07, .07, .5, 8), ir, [0, -.35, 0]); d.add('spin', lathe([[0, -1.05], [.06, -.9], [.16, -.62], [.17, -.55], [0, -.52]], 10), yl); for (let i = 0; i < 4; i++) d.add('spin', fin([[.05, 0], [.2, .08], [.05, .3]], .03, .01), ir, [0, -.95, 0, 0, i * PI / 2, .1]);
  return d.build();
}
