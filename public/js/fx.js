'use strict';
// 이펙트: 입자, 바닥 문양, 빛기둥, 광선, 무기 궤적, 숫자, 이름표, 렌즈 플레어
const TILE = { glow: 0, streak: 1, smoke: 2, ring: 3, star: 4, flame: 5, shard: 6, petal: 7, swirl: 8, bolt: 9, dust: 10, rune: 11, plus: 12, dot: 13, leafy: 14, hex: 15 };
function fxAtlas() {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n * 4; const g = c.getContext('2d'), r = mulberry(12);
  const at = (i, f) => { g.save(); g.beginPath(); g.rect((i % 4) * n, (i / 4 | 0) * n, n, n); g.clip(); g.translate((i % 4) * n + n / 2, (i / 4 | 0) * n + n / 2); f(); g.restore(); };
  const rad = (R, st, x = 0, y = 0) => { const q = g.createRadialGradient(x, y, 0, x, y, R); st.forEach(([t, a, v = 255]) => q.addColorStop(t, `rgba(${v},${v},${v},${a})`)); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); };
  at(0, () => rad(31, [[0, 1], [.18, .75], [.45, .25], [1, 0]]));
  at(1, () => { g.scale(1, .16); rad(31, [[0, 1], [.4, .7], [1, 0]]); });
  at(2, () => { for (let i = 0; i < 16; i++) { const a = r() * TAU, d = r() * 14, R = 7 + r() * 9; const q = g.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, R); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); } });
  at(3, () => rad(31, [[0, 0], [.68, 0], [.82, .9], [.9, .35], [1, 0]]));
  at(4, () => { rad(12, [[0, 1], [1, 0]]); for (const a of [0, PI / 2]) { g.save(); g.rotate(a); g.scale(1, .07); rad(31, [[0, 1], [.5, .55], [1, 0]]); g.restore(); } for (const a of [PI / 4, -PI / 4]) { g.save(); g.rotate(a); g.scale(.55, .05); rad(31, [[0, .8], [1, 0]]); g.restore(); } });
  at(5, () => { for (let i = 0; i < 9; i++) { const y = 18 - i * 5, w = 15 * (1 - i / 10); const q = g.createRadialGradient(Math.sin(i * 1.3) * 4, y, 0, Math.sin(i * 1.3) * 4, y, w); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); } });
  at(6, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -27); g.lineTo(9, 4); g.lineTo(0, 27); g.lineTo(-9, 4); g.fill(); g.fillStyle = 'rgba(120,120,120,.6)'; g.beginPath(); g.moveTo(0, -27); g.lineTo(9, 4); g.lineTo(0, 27); g.fill(); });
  at(7, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(18, -4, 0, 24); g.quadraticCurveTo(-18, -4, 0, -24); g.fill(); g.strokeStyle = 'rgba(90,90,90,.6)'; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 20); g.stroke(); });
  at(8, () => { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.4; for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 40; i++) { const a = k * TAU / 3 + i * .1, d = 3 + i * .64; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } g.stroke(); } });
  at(9, () => { g.strokeStyle = '#fff'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); let x = 0, y = 0; g.moveTo(0, 0); const a = k * PI / 2 + .4; for (let i = 0; i < 6; i++) { x += Math.cos(a) * 5 + (r() - .5) * 9; y += Math.sin(a) * 5 + (r() - .5) * 9; g.lineTo(x, y); } g.stroke(); } rad(10, [[0, .9], [1, 0]]); });
  at(10, () => rad(30, [[0, .5], [.6, .22], [1, 0]]));
  at(11, () => { g.strokeStyle = '#fff'; g.lineWidth = 1.6; for (const R of [29, 25, 15]) { g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); } for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = k * TAU / 9 + i * TAU / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 25, Math.sin(a) * 25); } g.stroke(); } });
  at(12, () => { g.fillStyle = '#fff'; g.fillRect(-5, -20, 10, 40); g.fillRect(-20, -5, 40, 10); });
  at(13, () => rad(12, [[0, 1], [.6, 1], [1, 0]]));
  at(14, () => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 8, 20, .5, 0, TAU); g.fill(); });
  at(15, () => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 7; i++) g[i ? 'lineTo' : 'moveTo'](Math.cos(i * PI / 3) * 24, Math.sin(i * PI / 3) * 24); g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const BBV = `attribute vec3 iPos; attribute vec4 iCol,iDat; attribute vec3 iVel; varying vec2 vUv; varying vec4 vC; varying float vF;
void main(){ vec4 mv=viewMatrix*vec4(iPos,1.); vec2 p=position.xy; float s=iDat.x;
 if(iDat.w>0.){ vec2 v=(viewMatrix*vec4(iVel,0.)).xy; float l=length(v); vec2 d=l>.001?v/l:vec2(1.,0.); mv.xy+=d*p.x*s*(1.+iDat.w*l)+vec2(-d.y,d.x)*p.y*s; }
 else { float c=cos(iDat.y), n=sin(iDat.y); mv.xy+=vec2(c*p.x-n*p.y,n*p.x+c*p.y)*s; }
 float t=iDat.z; vec2 u=position.xy+.5; u=clamp(u,.02,.98); u.y=1.-u.y; vUv=(vec2(mod(t,4.),floor(t/4.))+u)/4.; vC=iCol; vF=1.-smoothstep(120.,260.,-mv.z); gl_Position=projectionMatrix*mv; }`;
class Sprites {
  constructor(max, add, tex) {
    this.max = max; this.n = 0; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.P = A('iPos', 3); this.C = A('iCol', 4); this.D = A('iDat', 4); this.V = A('iVel', 3);
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add === 2 ? THREE.CustomBlending : add ? THREE.AdditiveBlending : THREE.NormalBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: tex } }, vertexShader: BBV, fragmentShader: `varying vec2 vUv; varying vec4 vC; varying float vF; uniform sampler2D t; void main(){ vec4 c=texture2D(t,vUv); ${add === 2 ? 'float w=clamp((max(vC.g,vC.b)-vC.r)*1.6,0.,1.), h=c.g; vec3 q=mix(c.rgb*vC.rgb,vC.rgb*(.21*c.r+.27*h+.75*h*h*h)+vec3(1.1)*h*h*h*h*h,w)*c.a*vC.a*vF*.78; gl_FragColor=vec4(q,clamp(max(c.r,c.g)*c.a*vC.a*vF*.9,0.,1.));' : add ? 'gl_FragColor=vec4(c.rgb*c.a*vC.rgb*vC.a*vF*.72,1.);' : 'gl_FragColor=vec4(c.rgb*vC.rgb,c.a*vC.a*vF);'} }` })); m.frustumCulled = false; m.renderOrder = add ? 6 : 5;
  }
  put(x, y, z, s, r, g, b, a, tile, rot = 0, st = 0, vx = 0, vy = 0, vz = 0) { const i = this.n; if (i >= this.max) return; this.n++; let k = i * 3; const P = this.P.array, V = this.V.array; P[k] = x; P[k + 1] = y; P[k + 2] = z; V[k] = vx; V[k + 1] = vy; V[k + 2] = vz; k = i * 4; const C = this.C.array, D = this.D.array; C[k] = r; C[k + 1] = g; C[k + 2] = b; C[k + 3] = a; D[k] = s; D[k + 1] = rot; D[k + 2] = tile; D[k + 3] = st; }
  flush() { this.g.instanceCount = this.n; for (const [a, s] of [[this.P, 3], [this.C, 4], [this.D, 4], [this.V, 3]]) { if (this.n) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * s); a.needsUpdate = true; } } this.m.visible = this.n > 0; this.n = 0; }
}
const PUFF = [0, 5, 10, 11, 12, 14, 2, 8];
const FX = {
  parts: [], pool: [], q: 1,
  init(S) {
    this.S = S; const t = this.tex = fxAtlas(); this.A = new Sprites(1500, true, t); this.N = new Sprites(420, false, AS.T.puff || t); this.F = new Sprites(90, 2, AS.T.boom || t); S.add(this.A.m, this.N.m, this.F.m); this.bs = []; this.N.m.material.uniforms.uLit = { value: 1 };
    this.initDecals(); this.initColumns(); this.initBeams(); this.initTrails(); this.initBlobs(); this.initFlare();
  },
  // 입자 하나: o {x,y,z,vx,vy,vz,life,s0,s1,c:Color,a,tile,rot,vr,g 중력,drag,st 늘임,alpha 일반 혼합}
  add(o) { if (this.parts.length > 1700) return; o.t = 0; this.parts.push(o); },
  burst(x, y, z, o) {
    const n = Math.max(1, Math.round((o.n || 10) * this.q)), c = o.c;
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), u = o.flat ? rand(-.1, .25) : rand(-1, 1), k = Math.sqrt(1 - u * u), s = rand(o.v0 ?? (o.v || 4) * .4, o.v || 4), R = o.r || 0;
      this.add({ x: x + Math.cos(a) * k * R, y: y + (o.flat ? 0 : u * R), z: z + Math.sin(a) * k * R, vx: Math.cos(a) * k * s, vy: u * s + (o.up || 0), vz: Math.sin(a) * k * s, life: rand(.6, 1) * (o.life || .6), s0: rand(.6, 1.2) * (o.s || .3), s1: o.s1 ?? 0, c: Array.isArray(c) ? pick(c) : c, a: o.a ?? 1, tile: o.tile ?? 0, rot: rand(TAU), vr: rand(-1, 1) * (o.vr || 0), g: o.g || 0, drag: o.drag ?? 2, st: o.st || 0, al: o.al });
    }
  },
  update(dt) {
    const P = this.parts; let w = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) continue; P[w++] = p; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
      const f = p.t / p.life, a = p.a * (f < .12 ? f / .12 : 1 - Math.pow((f - .12) / .88, 1.6)); (p.al ? this.N : this.A).put(p.x, p.y, p.z, lerp(p.s0, p.s1, f) * (p.al ? 1.35 : 1), p.c.r, p.c.g, p.c.b, a, p.al ? (p.pf ?? (p.pf = pick(PUFF))) : p.tile, p.rot, p.st, p.vx, p.vy, p.vz);
    }
    P.length = w; this.upFire(dt); this.upDecals(dt); this.upColumns(dt); this.upBeams(dt); this.upTrails(dt);
  },
  spr(x, y, z, s, c, a = 1, tile = 0, rot = 0) { this.A.put(x, y, z, s, c.r, c.g, c.b, a, tile, rot); },
  flush() { this.A.flush(); this.N.flush(); this.F.flush(); this.flushBlobs(); },
  fire(x, y, z, s, life, c, k = 1.6) { if (this.bs.length < 40) this.bs.push({ x, y, z, s, life, t: 0, c, k, rot: rand(-.25, .25), f: rand(1) < .5 ? -1 : 1 }); }, // 폭발 연속 그림 한 덩이
  upFire(dt) { const B = this.bs; for (let i = 0; i < B.length; i++) { const b = B[i]; b.t += dt; if (b.t >= b.life) { B.splice(i--, 1); continue; } const f = b.t / b.life, q = Math.pow(f, .72) * 15.99, a = q | 0, m = q - a, s = b.s * (.72 + .5 * Math.sqrt(f)), y = b.y + s * .16 + f * b.s * .22, k = b.k * (1 - smooth(.86, 1, f)); this.F.put(b.x, y, b.z, s, b.c.r, b.c.g, b.c.b, k * (1 - m), a, b.rot); if (a < 15) this.F.put(b.x, y, b.z, s, b.c.r, b.c.g, b.c.b, k * m, a + 1, b.rot); } },

  // ── 바닥 문양: 지형을 따라 휘는 판
  initDecals() {
    this.dec = []; const n = 10, uv = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) uv.push(i / n * 2 - 1, j / n * 2 - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
    const frag = `varying vec2 u; uniform vec3 c; uniform float a,f,k,t; float ln(float x,float w){ return smoothstep(w,0.,abs(x)); }
void main(){ float r=length(u), th=atan(u.y,u.x), v=0.; if(r>1.&&k!=3.) discard;
 if(k<.5) v=ln(r-f*.92,.09)*(1.-f)+smoothstep(f*.92,0.,r)*.0+ln(r-f*.7,.04)*(1.-f)*.5;
 else if(k<1.5){ float fl=step(r,f); v=.16+fl*.26+ln(r-.97,.035)*1.2+ln(r-f,.03)*.7; }
 else if(k<2.5){ float A=th+t*.8, B=th-t*.5; v=ln(r-.96,.03)+ln(r-.84,.018)+ln(r-.5,.02); v+=ln(abs(fract(A/6.28318*24.)-.5)-.5,.16)*step(.84,r)*step(r,.96)*.8; for(int i=0;i<2;i++){ float o=float(i)*1.0472; vec2 q=mat2(cos(B+o-th),-sin(B+o-th),sin(B+o-th),cos(B+o-th))*u; float s=max(abs(q.x)*.866+q.y*.5,-q.y); v+=ln(s-.42,.018); } v+=smoothstep(.5,0.,r)*.25; v*=smoothstep(0.,.15,f)*(1.-smoothstep(.75,1.,f)); }
 else if(k<3.5){ float w=.11*(1.-u.y*.5*0.)*smoothstep(1.,.7,abs(u.y)); float x=u.x+sin(u.y*13.+t)*.035+sin(u.y*31.)*.02, m=step(u.y,f*2.6-1.); v=(ln(x,w)*1.6+ln(x,w*3.)*.5)*m*(1.-smoothstep(.55,1.,f)); }
 else if(k<4.5){ v=(ln(r-(1.-f)*.85,.1)+ln(r-(1.-f)*.45,.08))*(1.-f*f)*1.3; }
 else if(k<5.5){ v=(ln(fract(th/6.28318*3.+r*1.3-t*1.1)-.5,.24)*smoothstep(1.,.2,r)+smoothstep(.35,0.,r)*.8+ln(r-.96,.03))*smoothstep(0.,.1,f)*(1.-smoothstep(.85,1.,f)); }
 else if(k<6.5){ float s=step(.5,fract(th/6.28318*4.+t*.18)); v=ln(r-.9,.09)*(.35+.65*s)+ln(r-.72,.03)*.4; }
 else { v=smoothstep(1.,.15,r)*(1.-f); gl_FragColor=vec4(c,v*a); return; }
 gl_FragColor=vec4(c*v*a*.62,1.); }`;
    for (let i = 0; i < 34; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(121 * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const dark = i >= 26, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 }, f: { value: 0 }, k: { value: 0 }, t: SH.uTime }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: frag })); m.frustumCulled = false; m.visible = false; m.renderOrder = dark ? 2 : 3; this.S.add(m); this.dec.push({ m, t: 0, life: 0, free: true, dark }); }
  },
  lay(d, x, z, R, ry = 0, L = 0) { const p = d.m.geometry.attributes.position, c = Math.cos(ry), s = Math.sin(ry), sy = L ? L / 2 : R; for (let j = 0, k = 0; j <= 10; j++) for (let i = 0; i <= 10; i++, k++) { const a = (i / 5 - 1) * R, b = (j / 5 - 1) * sy, X = x + a * c + b * s, Z = z - a * s + b * c; p.setXYZ(k, X, World.h(X, Z) + .09, Z); } p.needsUpdate = true; },
  // k: ring wave tele rune crack click swirl target scorch
  decal(kind, x, z, R, c, life, a = 1, ry = 0, L = 0) { const K = { ring: 0, tele: 1, rune: 2, crack: 3, click: 4, swirl: 5, target: 6, scorch: 7 }[kind], dk = K === 7; let d = this.dec.find(q => q.free && q.dark === dk) || this.dec.filter(q => q.dark === dk && !q.hold).sort((p, q) => q.t / q.life - p.t / p.life)[0]; if (!d) return null; d.free = false; d.t = 0; d.life = life; d.hold = false; d.R = R; d.fol = null; const u = d.m.material.uniforms; u.k.value = K; u.c.value.copy(c); u.a.value = a; d.a = a; u.f.value = 0; this.lay(d, x, z, R, ry, L); d.m.visible = true; return d; },
  upDecals(dt) { for (const d of this.dec) { if (d.free) continue; d.t += dt; const f = d.t / d.life; if (f >= 1 && !d.hold) { d.free = true; d.m.visible = false; continue; } d.m.material.uniforms.f.value = d.hold ? 1 : f; if (d.fol) this.lay(d, d.fol.pos.x, d.fol.pos.z, d.R); } },

  // ── 빛기둥
  initColumns() { const g = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true); g.translate(0, .5, 0); this.col = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 }, t: SH.uTime, n: SH.uNoise }, vertexShader: 'varying vec2 u; varying vec3 N,V; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); N=vec3(normal.x,0.,normal.z); V=cameraPosition-w.xyz; V.y=0.; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 u; varying vec3 N,V; uniform vec3 c; uniform float a,t; uniform sampler2D n; void main(){ float f=abs(dot(normalize(N),normalize(V))), s=texture2D(n,vec2(u.x*3.,u.y*.5-t*.3)).r*texture2D(n,vec2(u.x*7.+.3,u.y*.3-t*.17)).r; gl_FragColor=vec4(c*a*(.18+2.6*s)*f*f*pow(clamp(1.-u.y,0.,1.),1.7)*.62,1.); }' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; this.S.add(m); return { m, t: 1, life: 0 }; }); },
  column(x, z, r, h, c, life, o) { const q = this.col.find(v => v.t >= v.life) || this.col[0]; q.t = 0; q.life = life; q.r = r; q.fol = o; q.m.visible = true; q.m.position.set(x, World.h(x, z) - .2, z); q.h = h; q.m.material.uniforms.c.value.copy(c); return q; },
  upColumns(dt) { for (const q of this.col) { if (q.t >= q.life) { q.m.visible = false; continue; } q.t += dt; const f = q.t / q.life; if (q.fol) q.m.position.set(q.fol.pos.x, q.fol.pos.y - .2, q.fol.pos.z); q.m.scale.set(q.r * (1.15 - f * .5), q.h * smooth(0, .18, f), q.r * (1.15 - f * .5)); q.m.material.uniforms.a.value = 1 - smooth(.45, 1, f); } },

  // ── 광선 (십자 판 두 장)
  initBeams() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 0, 1, -.5, 0, 1, 0, -.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); this.bm = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 }, t: SH.uTime, n: SH.uNoise, L: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float a,t,L; uniform sampler2D n; void main(){ float x=abs(u.x-.5)*2.; float s=texture2D(n,vec2(u.x*.12,u.y*L*.04-t*1.6)).r; float v=exp(-x*x*9.)*(.5+s)+exp(-x*x*70.)*1.6; v*=smoothstep(0.,.03,u.y)*smoothstep(1.,.93,u.y); gl_FragColor=vec4((c+vec3(.5)*exp(-x*x*60.))*v*a*1.1,1.); }' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; this.S.add(m); return { m, t: 1, life: 0 }; }); },
  beam(a, b, w, c, life) { const q = this.bm.find(v => v.t >= v.life) || this.bm[0], m = q.m; q.t = 0; q.life = life; q.w = w; m.position.copy(a); m.lookAt(b); const L = a.distanceTo(b); m.scale.set(w, w, L); m.material.uniforms.L.value = L; m.material.uniforms.c.value.copy(c); m.visible = true; return q; },
  upBeams(dt) { for (const q of this.bm) { if (q.t >= q.life) { q.m.visible = false; continue; } q.t += dt; const f = q.t / q.life, w = q.w * (f < .15 ? f / .15 : 1 - (f - .15) / .85 * .8); q.m.scale.x = q.m.scale.y = w; q.m.material.uniforms.a.value = 1 - smooth(.5, 1, f); } },

  // ── 무기 궤적
  initTrails() { this.tr = Array.from({ length: 8 }, () => { const n = 14, g = new THREE.BufferGeometry(), ix = [], uv = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); for (let i = 0; i < n; i++) { uv.push(i / (n - 1), 0, i / (n - 1), 1); if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float a; void main(){ float v=pow(1.-u.x,1.4)*(.25+.75*smoothstep(0.,.9,u.y)+smoothstep(.86,.97,u.y)*1.4); gl_FragColor=vec4(c*v*a*.8,1.); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; this.S.add(m); return { m, n, h: [], t: 0, life: 0 }; }); this._a = new V3(); this._b = new V3(); },
  trail(rig, bone, y0, y1, c, life) { const i = rig ? rig.B[bone] : undefined; if (i === undefined) return; const q = this.tr.find(v => v.t >= v.life) || null; if (!q) return; q.rig = rig; q.bone = rig.bones[i]; q.y0 = y0; q.y1 = y1; q.t = 0; q.life = life; q.h.length = 0; q.m.material.uniforms.c.value.copy(c); },
  upTrails(dt) { for (const q of this.tr) { if (q.t >= q.life) { if (q.m.visible) q.m.visible = false; continue; } q.t += dt; const a = this._a.set(0, q.y0, 0).applyMatrix4(q.bone.matrixWorld), b = this._b.set(0, q.y1, 0).applyMatrix4(q.bone.matrixWorld); if (q.t < q.life * .72) q.h.unshift([a.x, a.y, a.z, b.x, b.y, b.z]); else q.h.pop(); if (q.h.length > q.n) q.h.length = q.n; if (q.h.length < 2) { q.m.visible = false; continue; } const p = q.m.geometry.attributes.position.array; for (let i = 0; i < q.n; i++) { const v = q.h[Math.min(i, q.h.length - 1)]; for (let k = 0; k < 6; k++) p[i * 6 + k] = v[k]; } q.m.geometry.attributes.position.needsUpdate = true; q.m.visible = true; q.m.material.uniforms.a.value = 1 - smooth(.7, 1, q.t / q.life); } },

  // ── 발밑 그림자 (먼 거리, 낮은 화질용)
  initBlobs() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 2, 16, 16, 15); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.6, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); const m = this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 110); m.frustumCulled = false; m.count = 0; m.renderOrder = 1; this.S.add(m); this.bn = 0; this._m = new THREE.Matrix4(); this._u = new V3(0, 1, 0); this._nn = new V3(); this._qq = new THREE.Quaternion(); this._ss = new V3(); this._pp = new V3(); },
  shadow(x, z, r) { if (this.bn >= 110) return; const e = 1, h = World.h(x, z); this._nn.set(World.h(x - e, z) - World.h(x + e, z), 2 * e, World.h(x, z - e) - World.h(x, z + e)).normalize(); this._qq.setFromUnitVectors(this._u, this._nn); this.blob.setMatrixAt(this.bn++, this._m.compose(this._pp.set(x, h + .06, z), this._qq, this._ss.set(r * 2, 1, r * 2))); },
  flushBlobs() { this.blob.count = this.bn; this.blob.instanceMatrix.needsUpdate = true; this.bn = 0; },

  // ── 렌즈 플레어: 2004년의 상징
  initFlare() { const S = this.fS = new THREE.Scene(), g = new THREE.PlaneGeometry(1, 1), mk = (tile, c) => { const m = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ map: this.tex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })), u = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (tile % 4 + clamp(u.getX(i), .03, .97)) / 4, ((tile / 4 | 0) + clamp(1 - u.getY(i), .03, .97)) / 4); S.add(m); return m; }; this.fE = [[0, 1.5, 4, '#ffd8b0', .55], [0, .75, 0, '#ff9a5a', .5], [.35, .12, 15, '#7effb0', .16], [.62, .2, 3, '#6ab4ff', .2], [.86, .08, 0, '#ff8a4a', .3], [1.18, .32, 3, '#9affc4', .12], [1.5, .15, 15, '#6ab4ff', .2], [1.85, .52, 3, '#ffb070', .1]].map(q => ({ d: q[0], s: q[1], a: q[4], m: mk(q[2], q[3]) })); this.fO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fV = 0; this._f = new V3(); },
  flare(dt) { // 해가 화면 안에 있고 지형에 가리지 않을 때만
    const c = Engine.cam, d = World.su.uS.value[0], p = this._f.copy(c.position).addScaledVector(d, 300).project(c); let on = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 ? 1 : 0; if (on) for (let k = 4; k < 150; k += 9) if (World.h(c.position.x + d.x * k, c.position.z + d.z * k) > c.position.y + d.y * k) { on = 0; break; }
    this.fV = damp(this.fV, on * (1 - SH.uEcl.value), 8, dt); if (this.fV < .01) return; const as = Engine.w / Engine.h; for (const q of this.fE) { const k = 1 - q.d; q.m.position.set(p.x * k, p.y * k, 0); q.m.scale.set(q.s / Math.min(1, as), q.s * as / Math.min(1, as), 1); q.m.material.opacity = q.a * this.fV * .38; } Engine.R.setRenderTarget(null); Engine.R.render(this.fS, this.fO);
  }
};

// ── 묶음 이펙트
const _w = (h) => { const c = new THREE.Color(h); return c; };
const FC = { fire: ['#ff7a22', '#ffb04a', '#ff4a12'].map(_w), green: ['#5dff9a', '#c8ff8a', '#ff8a84'].map(_w), blue: ['#7cc4ff', '#d4ecff', '#3f8bff'].map(_w), white: _w('#fff2d8'), gold: _w('#ffd070'), red: _w('#ff3a2a'), smoke: _w('#5a4a44'), dust: _w('#c9a98a'), purple: _w('#b48aff') };
const FK = [FC.fire, FC.green, FC.blue];
Object.assign(FX, {
  hit(p, f, crit) { const c = FK[f] || [FC.white, FC.gold]; this.add({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, life: .16, s0: crit ? 2.6 : 1.5, s1: crit ? 3.8 : 2.1, c: c[1], a: .9, tile: TILE.star, rot: rand(TAU), vr: 0, g: 0, drag: 0, st: 0 }); this.burst(p.x, p.y, p.z, { n: crit ? 14 : 7, v: crit ? 10 : 7, life: .32, s: .16, c, tile: TILE.streak, st: .16, g: 9, drag: 3 }); },
  boom(x, y, z, R, f) { // 화염과 폭발
    const c = FK[f] || FC.fire, T = BT[f] || BT[0]; World.flash(x, y, z, c[0], clamp(R / 3, .4, 2.4)); if (GT - (this.lb || 0) > .12) this.add({ x, y: y + .6, z, vx: 0, vy: 0, vz: 0, life: .2, s0: R * 2.6, s1: R * 3.4, c: c[1], a: .32, tile: TILE.glow, rot: 0, vr: 0, g: 0, drag: 0, st: 0 }); this.lb = GT;
    this.fire(x, y + R * .35, z, R * 2.3, rand(.85, 1.05), T, 1.35); const n = Math.round((R > 2 ? 4 : 2) * this.q); for (let i = 0; i < n; i++) { const a = rand(TAU), d = R * rand(.4, .85); later(rand(0, .16), () => this.fire(x + Math.cos(a) * d, y + rand(0, R * .4), z + Math.sin(a) * d, R * rand(1, 1.6), rand(.7, 1), T, 1.05)); }
    this.burst(x, y + .4, z, { n: 16, v: R * 4.8, life: .9, s: .17, c, tile: TILE.streak, st: .16, g: 14, drag: 1.2, up: 6 }); this.burst(x, y + .3, z, { n: 9, v: R * 1.5, life: 2.2, s: R * .7, s1: R * 1.7, c: SMK[f] || SMK[0], a: .62, tile: TILE.smoke, al: true, drag: 1.8, up: 1.9, vr: .5 }); this.burst(x, y + .15, z, { n: 8, v: R * 3.2, life: 1.1, s: R * .4, s1: R * 1.1, c: FC.dust, a: .4, tile: TILE.smoke, al: true, flat: true, drag: 3.4, vr: .5 });
    this.decal('ring', x, z, R * 1.5, c[0], .4, 1.1); this.decal('scorch', x, z, R * .95, _dk, 9, .8);
  },
  dust(x, z, R) { this.burst(x, World.h(x, z) + .2, z, { n: 9, v: R * 2, life: .8, s: .7, s1: 1.5, c: FC.dust, a: .4, tile: TILE.smoke, al: true, flat: true, drag: 3, vr: .5 }); },
  levelUp(a) { const c = FC.gold; this.column(a.pos.x, a.pos.z, 1.5, 13, c, 1.7, a); this.column(a.pos.x, a.pos.z, .8, 17, FC.white, 1.3, a); const d = this.decal('rune', a.pos.x, a.pos.z, 3.4, c, 1.9, 1.5); if (d) d.fol = a; for (let k = 0; k < 3; k++) later(k * .22, () => this.decal('ring', a.pos.x, a.pos.z, 4.4, c, .7, 1.3)); for (let i = 0; i < 26; i++) { const t = i / 26 * TAU * 2; this.add({ x: a.pos.x + Math.cos(t) * 1.4, y: a.pos.y + .2, z: a.pos.z + Math.sin(t) * 1.4, vx: Math.cos(t + 1.6) * 1.6, vy: 3 + i * .14, vz: Math.sin(t + 1.6) * 1.6, life: 1.5, s0: .5, s1: .1, c, a: 1, tile: TILE.star, rot: 0, vr: 2, g: 0, drag: .5, st: 0 }); } },
  heal(a) { this.burst(a.pos.x, a.pos.y + .8, a.pos.z, { n: 8, v: 1, life: .9, s: .32, c: FC.green[0], tile: TILE.plus, up: 2.2, drag: 1, r: .6 }); }
});
const _dk = new THREE.Color('#0a0606'), BT = [_w('#ffffff'), new THREE.Color(.24, 1.3, .42), new THREE.Color(.26, .9, 2.1)], SMK = [_w('#4a403a'), _w('#4d5a4e'), _w('#7d8894')];

// ── 이름표, 체력 막대, 말풍선, 타격 숫자: 화면을 향하는 판을 한 번에 그린다
const FONT = "Galmuri11, Gulim, '굴림', 'Apple SD Gothic Neo', sans-serif";
const Tags = {
  W: 1024, H: 1024, CW: 256, RH: 32, slot: new Map(), nums: [],
  init(S) {
    const c = this.c = document.createElement('canvas'); c.width = this.W; c.height = this.H; this.g = c.getContext('2d'); this.free = []; for (let r = 31; r >= 5; r--) for (let k = 3; k >= 0; k--) this.free.push(r * 4 + k); this.drawDigits();
    const t = this.t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
    const max = 640, g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.P = A('iPos', 3); this.O = A('iOff', 4); this.U = A('iUV', 4); this.C = A('iCol', 4); this.max = max; this.n = 0;
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, uniforms: { t: { value: t }, r: { value: new THREE.Vector2() } }, vertexShader: 'attribute vec3 iPos; attribute vec4 iOff,iUV,iCol; uniform vec2 r; varying vec2 vU; varying vec4 vC; void main(){ vec4 p=projectionMatrix*viewMatrix*vec4(iPos,1.); vec2 o=(iOff.xy+position.xy*iOff.zw)/r*2.; p.xy+=o*p.w; p.z-=.004*p.w; gl_Position=p; vU=iUV.xy+(vec2(position.x,-position.y)+.5)*iUV.zw; vC=iCol; }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; varying vec4 vC; void main(){ if(vU.x<0.){ gl_FragColor=vec4(vC.rgb,vC.a); return; } vec4 c=texture2D(t,vU); if(c.a*vC.a<.02) discard; gl_FragColor=vec4(pow(c.rgb,vec3(2.2))*vC.rgb,c.a*vC.a); }' })); m.frustumCulled = false; m.renderOrder = 20; S.add(m);
  },
  drawDigits() { // 0~4행: 숫자 다섯 색 + 글자
    const g = this.g, st = [['#fffbe0', '#ffc838', '#5a1e00'], ['#fff0a0', '#ff3a10', '#3a0000'], ['#ffd0d8', '#e0205a', '#30000c'], ['#eaffd0', '#3ad03a', '#003008'], ['#dff2ff', '#3a90ff', '#001a40']]; g.textBaseline = 'middle'; g.textAlign = 'center';
    st.forEach(([a, b, o], r) => { g.font = "italic 900 27px 'Arial Black', 'Helvetica Neue', Arial, sans-serif"; const q = g.createLinearGradient(0, r * 32 + 3, 0, r * 32 + 29); q.addColorStop(0, a); q.addColorStop(1, b); for (let i = 0; i < 12; i++) { const x = i * 24 + 12, y = r * 32 + 16, ch = i < 10 ? String(i) : '+-'[i - 10]; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = o; g.strokeText(ch, x - 1, y, 24); g.fillStyle = q; g.fillText(ch, x - 1, y, 22); } });
    [['CRITICAL!', '#fff6a0', '#ff4a10', '#3a0000'], ['MISS', '#ffffff', '#9aa4b0', '#1a1e26'], ['LEVEL UP!', '#fffbe0', '#ffb020', '#5a2a00'], ['BLOCK', '#dff2ff', '#5aa0ff', '#001a40'], ['막타!', '#fff', '#ffb0ff', '#3a0040']].forEach(([s, a, b, o], i) => { const x = 320 + (i % 2) * 200, y = (i >> 1) * 32 + 16, q = g.createLinearGradient(0, y - 12, 0, y + 12); q.addColorStop(0, a); q.addColorStop(1, b); g.font = "italic 900 25px 'Arial Black', 'Helvetica Neue', Arial, sans-serif"; g.lineWidth = 5; g.strokeStyle = o; g.strokeText(s, x + 90, y); g.fillStyle = q; g.fillText(s, x + 90, y); });
  },
  // 글자 줄을 그려 칸 번호를 돌려준다. 같은 글은 같은 칸을 쓴다
  text(s, col = '#fff', kind = 'name') {
    const key = kind + col + s; let v = this.slot.get(key); if (v) { v.used = GT; return v; }
    if (!this.free.length) { let old = null; for (const [k, q] of this.slot) if (!old || q.used < old[1].used) old = [k, q]; if (GT - old[1].used < 1) return null; this.slot.delete(old[0]); this.free.push(old[1].i); }
    const i = this.free.pop(), x = (i % 4) * 256, y = (i >> 2) * 32, g = this.g; g.clearRect(x, y, 256, 32); g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round'; let w;
    if (kind === 'say' || kind === 'shop') { g.font = `20px ${FONT}`; w = Math.min(244, g.measureText(s).width + 20); g.fillStyle = kind === 'shop' ? '#5a2c14' : '#fdfaf0'; g.strokeStyle = kind === 'shop' ? '#f0b27a' : '#2a3a3a'; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(x + 128 - w / 2 + 1, y + 2, w - 2, 28, 5) : g.rect(x + 128 - w / 2 + 1, y + 2, w - 2, 28); g.fill(); g.stroke(); g.fillStyle = kind === 'shop' ? '#ffe9c8' : '#1a2424'; g.fillText(s, x + 128, y + 17, 232); }
    else { g.font = `${kind === 'big' ? 'bold 24' : '22'}px ${FONT}`; w = Math.min(252, g.measureText(s).width + 8); g.lineWidth = 5; g.strokeStyle = 'rgba(8,10,12,.92)'; g.strokeText(s, x + 128, y + 17, 244); g.fillStyle = col; g.fillText(s, x + 128, y + 17, 244); }
    v = { i, w, u: (x + 128 - w / 2) / this.W, v: y / this.H, uw: w / this.W, uh: 32 / this.H, used: GT }; this.slot.set(key, v); this.dirty = true; return v;
  },
  put(x, y, z, ox, oy, w, h, u, v, uw, uh, r = 1, g = 1, b = 1, a = 1) { const i = this.n; if (i >= this.max) return; this.n++; this.P.setXYZ(i, x, y, z); this.O.setXYZW(i, ox, oy, w, h); this.U.setXYZW(i, u, v, uw, uh); this.C.setXYZW(i, r, g, b, a); },
  label(p, dy, s, ox, oy, k = .5, a = 1) { if (s) this.put(p.x, p.y + dy, p.z, ox, oy, s.w * k, 32 * k, s.u, s.v, s.uw, s.uh, 1, 1, 1, a); },
  bar(p, dy, oy, w, h, f, c, a = 1) { this.put(p.x, p.y + dy, p.z, 0, oy, w + 2, h + 2, -9, -9, 0, 0, .01, .012, .014, .85 * a); const q = w * clamp(f, 0, 1); if (q > .5) this.put(p.x, p.y + dy, p.z, -(w - q) / 2, oy, q, h, -9, -9, 0, 0, c.r, c.g, c.b, a); },
  num(p, dy, val, style, crit) { if (this.nums.length > 46) this.nums.shift(); this.nums.push({ x: p.x + rand(-.3, .3), y: p.y + dy, z: p.z + rand(-.3, .3), s: typeof val === 'number' ? String(Math.max(0, Math.round(val))) : null, word: typeof val === 'string' ? val : null, k: style, t: 0, life: crit ? 1.15 : .85, crit, dx: rand(-26, 26) }); },
  update(dt) {
    let w = 0; const N = this.nums; for (const q of N) { q.t += dt; if (q.t >= q.life) continue; N[w++] = q; const f = q.t / q.life, sc = (q.crit ? 1.35 : .92) * (f < .12 ? 2.1 - f / .12 * 1.1 : 1) * TS, a = 1 - smooth(.6, 1, f), oy = (18 + 52 * (1 - Math.pow(1 - f, 2.4))) * TS, ox = q.dx * f * TS;
      if (q.s) { const n = q.s.length, cw = 15 * sc; for (let i = 0; i < n; i++) this.put(q.x, q.y, q.z, ox + (i - (n - 1) / 2) * cw, oy, 24 * sc * .92, 32 * sc * .92, (+q.s[i]) * 24 / 1024, q.k * 32 / 1024, 24 / 1024, 32 / 1024, 1, 1, 1, a); if (q.crit) this.put(q.x, q.y, q.z, ox, oy + 24 * sc, 104 * sc, 18 * sc, 324 / 1024, 1 / 1024, 176 / 1024, 30 / 1024, 1, 1, 1, a); }
      else { const i = { crit: 0, miss: 1, level: 2, block: 3, last: 4 }[q.word]; this.put(q.x, q.y, q.z, ox, oy, 120 * sc, 21 * sc, (322 + (i % 2) * 200) / 1024, ((i >> 1) * 32 + 1) / 1024, 180 / 1024, 30 / 1024, 1, 1, 1, a); }
    } N.length = w;
  },
  flush() { this.geo.instanceCount = this.n; for (const [a, s] of [[this.P, 3], [this.O, 4], [this.U, 4], [this.C, 4]]) { if (this.n) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * s); a.needsUpdate = true; } } this.m.material.uniforms.r.value.set(Engine.w, Engine.h); if (this.dirty && GT - (this.up || -1) > .12) { this.t.needsUpdate = true; this.dirty = false; this.up = GT; } this.n = 0; },
  redraw() { for (const [, v] of this.slot) this.free.push(v.i); this.slot.clear(); this.dirty = true; }
};
let TS = 1; // 화면 크기에 따른 글자 배율
// 게임 시간과 예약 실행
let GT = 0, _oops = 0; const oops = e => { if (_oops++ < 5) console.error(e); }; const _later = []; function later(s, f) { _later.push({ t: GT + s, f }); } function runLater() { for (let i = 0; i < _later.length; i++) if (_later[i].t <= GT) { const q = _later[i]; _later.splice(i--, 1); try { q.f(); } catch (e) { oops(e); } } }
