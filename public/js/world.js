'use strict';
// 행성 '카엘': 가운데 분화구를 두고 세 땅이 맞닿아 있다
const HOME_R = 178, CRATER = 58, WORLD_R = 236;
const FAC = [
  { id: 'kardun', name: '카르둔', sun: '붉은 태양', col: '#ff7a2c', deep: '#7c2a12', land: '가마골', a: PI / 2 },
  { id: 'mirka', name: '미르카', sun: '초록 태양', col: '#3ddc84', deep: '#0c5340', land: '산호숲', a: PI / 2 + TAU / 3 },
  { id: 'oselis', name: '오셀리스', sun: '푸른 태양', col: '#57a8ff', deep: '#1d3b86', land: '유리벌', a: PI / 2 + TAU * 2 / 3 }
];
FAC.forEach(f => { f.x = Math.cos(f.a) * HOME_R; f.z = Math.sin(f.a) * HOME_R; f.c = new THREE.Color(f.col); f.gx = Math.cos(f.a) * 72; f.gz = Math.sin(f.a) * 72; });
const PILLARS = [0, 1, 2].map(i => { const a = PI / 2 + TAU / 6 + i * TAU / 3; return { i, x: Math.cos(a) * 35, z: Math.sin(a) * 35, name: ['새벽 기둥', '한낮 기둥', '황혼 기둥'][i], short: ['새벽', '한낮', '황혼'][i] }; });

const World = {
  N: 240, STEP: 2.5, block: [], cells: new Map(), nodes: [], pools: [], blobs: [],
  bio(x, z) { // 세 땅의 섞임 비율
    const r = Math.hypot(x, z) || 1, w = FAC.map(f => Math.pow(Math.max(0, (x * Math.cos(f.a) + z * Math.sin(f.a)) / r * .5 + .5), 9)); const s = w[0] + w[1] + w[2]; return w.map(v => v / s);
  },
  road(x, z) { // 기지에서 분화구로 가는 길
    let m = 0; const r = Math.hypot(x, z); for (const f of FAC) { const c = Math.cos(f.a), s = Math.sin(f.a), al = x * c + z * s; if (al < 0) continue; const d = Math.abs(-x * s + z * c + Math.sin(al * .055) * 5 * smooth(60, 90, al) * smooth(170, 140, al)); m = Math.max(m, smooth(6.5, 2.6, d) * smooth(54, 60, r) * smooth(HOME_R + 4, HOME_R - 6, al)); } return m;
  },
  height(x, z) {
    const r = Math.hypot(x, z), b = this.bio(x, z), A = Math.atan2(z, x);
    const base = Noise.fbm(x * .0105 + 3, z * .0105 - 7, 4) * 15 + 4.5;
    let e = base * .9 + Math.pow(Noise.ridge(x * .017, z * .017, 3), 3) * 9; const q = 2.6, st = Math.floor(e / q) * q + smooth(.55, .95, e / q - Math.floor(e / q)) * q; e = lerp(e, st, .7);
    const v = base * .75 + Noise.fbm(x * .035 + 40, z * .035, 3) * 5 + Math.pow(Math.max(0, Noise.n2(x * .021 + 9, z * .021)), 2) * 13;
    const g = base * .3 + 1.5 + Math.pow(Math.max(0, Noise.ridge(x * .013 + 80, z * .013, 3) - .62), 1.4) * 62;
    let h = e * b[0] + v * b[1] + g * b[2];
    let gap = 0, rd = 0; for (const f of FAC) gap = Math.max(gap, smooth(.21, .1, Math.abs(angDiff(A, f.a))));
    // 길과 기지를 고르게
    for (const f of FAC) { const c = Math.cos(f.a), s = Math.sin(f.a), al = x * c + z * s; if (al < 0) continue; const d = Math.abs(-x * s + z * c); rd = Math.max(rd, smooth(24, 7, d) * smooth(52, 64, r)); }
    h = lerp(h, lerp(.5, 5, smooth(70, 160, r)) + Noise.n2(x * .03, z * .03) * .8, rd * .9);
    for (const f of FAC) { const d = Math.hypot(x - f.x, z - f.z); h = lerp(h, 5, smooth(54, 34, d)); }
    h += Math.exp(-Math.pow((r - 72) / 8.5, 2)) * (12 + Noise.n2(x * .06, z * .06) * 5) * (1 - gap);
    h = lerp(h, 0, smooth(64, CRATER - 2, r));
    const o = clamp(r - (WORLD_R - 8), 0, 64); h += Math.pow(o, 1.2) * .12 * (.35 + 1.1 * Noise.ridge(x * .016, z * .016, 4)) + smooth(0, 9, o) * 5;
    for (const p of this.pools) { const d = Math.hypot(x - p.x, z - p.z), R = p.r * (1 + .22 * Noise.n2(Math.atan2(z - p.z, x - p.x) * 1.3 + p.x, p.z)); if (d < R * 2.6) { const k = smooth(R * 2.5, R * 1.45, d); h = lerp(h, p.y + .35, k); if (d < R) h -= (.35 + p.dp) * smooth(R, R * .72, d); } } return h;
  },
  basins() { // 땅마다 용암 못, 얕은 물, 언 호수
    const L = [[160, .42, 9.5], [170, -.46, 11], [122, .66, 9.5], [127, -.7, 8.5], [193, .72, 12], [90, -.62, 7.5], [200, -.76, 10], [150, .93, 8]], P = [];
    for (let f = 0; f < 3; f++) for (const [r, a, R] of L) { const x = Math.cos(FAC[f].a + a) * r, z = Math.sin(FAC[f].a + a) * r, q = R * [.86, 1.2, 1.35][f]; let y = 0; for (let k = 0; k < 10; k++) y += this.height(x + Math.cos(k * .628) * q * 1.2, z + Math.sin(k * .628) * q * 1.2) / 10; P.push({ x, z, r: q, f, y, dp: [1.1, .75, .05][f] }); } this.pools = P;
  },
  h(x, z) { // 격자에서 높이 읽기 (그려진 삼각형과 일치)
    const n = this.N, u = clamp(x / this.STEP + n / 2, 0, n - .001), v = clamp(z / this.STEP + n / 2, 0, n - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, w = n + 1, k = j * w + i;
    return a + b <= 1 ? H[k] + a * (H[k + 1] - H[k]) + b * (H[k + w] - H[k]) : H[k + w + 1] + (1 - a) * (H[k + w] - H[k + w + 1]) + (1 - b) * (H[k + 1] - H[k + w + 1]);
  },
  addCol(x, z, r) { const c = { x, z, r }; for (let i = Math.floor((x - r - 2) / 10); i <= Math.floor((x + r + 2) / 10); i++) for (let j = Math.floor((z - r - 2) / 10); j <= Math.floor((z + r + 2) / 10); j++) { const k = i * 1000 + j; let a = this.cells.get(k); if (!a) this.cells.set(k, a = []); a.push(c); } return c; },
  collide(p, rad) { // 원형 장애물과 세계 경계
    const a = this.cells.get(Math.floor(p.x / 10) * 1000 + Math.floor(p.z / 10)); let hit = false;
    if (a) for (const c of a) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m) { hit = true; if (d > .001) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } else p.x += m; } }
    const r = Math.hypot(p.x, p.z), M = WORLD_R - 4; if (r > M) { p.x *= M / r; p.z *= M / r; hit = true; } return hit;
  },
  zone(x, z) { const r = Math.hypot(x, z); if (r < 66) return { f: -1, name: '정오의 분화구' }; const b = this.bio(x, z), i = b.indexOf(Math.max(...b)); return { f: i, name: b[i] < .72 ? '경계 지대' : FAC[i].land, home: Math.hypot(x - FAC[i].x, z - FAC[i].z) < 32 }; },

  build(S) {
    this.S = S; this.g = new THREE.Group(); S.add(this.g); const n = this.N, w = n + 1, st = this.STEP, H = this.H = new Float32Array(w * w), half = n * st / 2; this.basins();
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) H[j * w + i] = this.height(i * st - half, j * st - half);
    this.sky(); this.terrain(); this.liquids(); this.props(); this.bases(); this.crater(); this.ores(); this.contact(); this.plants();
  },
  still(m, o = {}) { m.layers.enable(1); m.matrixAutoUpdate = !!o.move; m.updateMatrix(); m.receiveShadow = true; m.castShadow = false; this.g.add(m); return m; }, // 움직이지 않는 것: 넓은 그림자를 드리운다
  terrain() {
    const n = this.N, w = n + 1, st = this.STEP, half = n * st / 2, H = this.H, C = 40, lo = AS.cap === 0;
    const U = this.tu = { uBase: { value: FAC.map(f => new THREE.Vector3(f.x, f.z, f.ry)) }, uFC: { value: FAC.map(f => f.c) }, uPil: { value: PILLARS.map(p => new THREE.Vector2(p.x, p.z)) }, uSec: { value: [0, 1, 2].map(() => new THREE.Color('#e8c48a')) }, uWar: { value: 0 }, uAO: { value: null } };
    const mat = this.tmat = patch(new THREE.MeshStandardMaterial({ metalness: 0, roughness: 1 }), {
      key: 'land' + (lo ? 0 : 1), uni: U, vd: 'attribute vec4 aBio; varying vec4 vBio; varying vec3 vWN;', vb: 'vBio=aBio; vWN=normal;',
      fd: `varying vec4 vBio; varying vec3 vWN; uniform float uWar; uniform vec3 uBase[3]; uniform vec2 uPil[3]; uniform vec3 uFC[3],uSec[3]; uniform highp sampler2DArray uTA,uTN; uniform sampler2D uAO;
float ln(float x,float w){ return smoothstep(w,w*.35,abs(x)); } vec2 gx,gy;
vec3 TA(float l,vec2 u,float s){ return textureGrad(uTA,vec3(u*s,l),gx*s,gy*s).rgb; }
vec3 TN(float l,vec2 u,float s){ return textureGrad(uTN,vec3(u*s,l),gx*s,gy*s).rgb; }`,
      color: `vec2 q=vWP.xz; vec3 gn=normalize(vWN), alb=vec3(0.), dn=vec3(0.), em=vec3(0.); float rgh=0., R=length(q), slope=1.-gn.y, road=vBio.w; vec4 n0=texture2D(uNoise,q*.0127), n1=texture2D(uNoise,q*.051+.31), n2=texture2D(uNoise,q*.233);
vec3 bw=max(vBio.xyz+(vec3(n1.r,n1.g,n1.b)-.5)*.42*step(.02,vBio.xyz)-.12,0.); bw=pow(bw,vec3(2.)); bw/=bw.x+bw.y+bw.z+1e-5; float cl=smoothstep(.09,.24,slope+(n1.r-.5)*.1)*step(59.,R);
vec2 dqx=dFdx(q), dqy=dFdy(q); bool side=abs(gn.x)>abs(gn.z); vec2 cq=side?vec2(vWP.z,-vWP.y):vec2(vWP.x,-vWP.y), dcx=dFdx(cq), dcy=dFdy(cq); vec3 cT=side?vec3(0.,0.,1.):vec3(1.,0.,0.);
for(int i=0;i<3;i++){ float w=bw[i]; if(w<.02) continue; float L=float(i)*3.; vec3 a=vec3(0.), m=vec3(0.); float r=.9;
 if(cl<.99){ gx=dqx; gy=dqy; float sA=i==2?.17:.24, sB=i==1?.2:.26; vec3 hA=TN(L,q,sA), hB=TN(L+1.,q,sB); float k=n0.g*.75+n1.b*.25+(i==1?.03:i==0?-.02:-.05)-road*.35; k=smoothstep(-.06,.06,k-.5+(hB.b-hA.b)*.16); vec3 A=TA(L,q,sA)*(.7+.6*hA.b), B=TA(L+1.,q,sB)*(.66+.68*hB.b); ${lo ? '' : 'A=mix(A,TA(L,q.yx+7.3,sA*.31),.42); B=mix(B,TA(L+1.,q.yx+3.1,sB*.37),.35);'}
  a=mix(A,B,k); vec3 h=mix(hA,hB,k); m=vec3(h.r*2.-1.,0.,h.g*2.-1.)*mix(.95,1.1,k)*(1.-road*.35); r=mix(i==2?.5:.93,i==0?.72:.85,k)+(h.b-.5)*.2;
  if(i==0){ float hot=smoothstep(.56,.68,n0.b*.7+n1.a*.3)*k*(1.-road); em+=w*vec3(2.6,.5,.045)*smoothstep(.36,.14,hB.b)*hot*(1.7+.7*sin(uTime*.8+q.x*.21+n1.r*9.)); }
  if(i==2){ em+=w*vec3(.7,.85,1.)*smoothstep(.93,.99,texture2D(uNoise,q*1.7).b*.75+n2.r*.35)*(.4+.6*sin(uTime*2.1+n2.g*50.)); } }
 if(cl>.01){ gx=dcx; gy=dcy; float s=i==1?.13:.12; vec3 c=TA(L+2.,cq,s), h=TN(L+2.,cq,s); ${lo ? '' : 'c=mix(c,TA(L+2.,cq.yx+1.7,s*.37),.35);'} c*=(.5+h.b)*(.74+.6*texture2D(uNoise,vec2(q.x*.017+q.y*.013,vWP.y*.09)).r); a=mix(a,c,cl); m=mix(m,cT*(h.r*2.-1.)*1.2-vec3(0.,1.,0.)*(h.g*2.-1.)*1.2,cl); r=mix(r,i==2?.42:.86,cl); }
 alb+=a*w; dn+=m*w; rgh+=r*w; }
alb*=mix(vec3(.74,.77,.84),vec3(1.24,1.19,1.08),n0.r*.65+n1.g*.35); alb*=1.+road*.12;
if(R<63.){ gx=dqx; gy=dqy; float fl=smoothstep(60.5,57.,R+(n2.r-.5)*3.); if(fl>0.){ vec3 A=TA(9.,q,.17), h=TN(9.,q,.17); float dirt=smoothstep(.52,.7,n1.r*.6+n0.b*.4+(.5-h.b)*.25); alb=mix(alb,mix(A*mix(.72,1.12,n1.b),alb,dirt*.55),fl); dn=mix(dn,vec3(h.r*2.-1.,0.,h.g*2.-1.)*1.1,fl); rgh=mix(rgh,.68+(h.b-.5)*.2,fl);
 float th=atan(q.y,q.x), eg=ln(R-14.,.085)+ln(R-14.5,.04)+ln(R-54.,.1)+ln(R-50.5,.05), hr=abs(fract(th/6.28318*36.+.5)-.5)*R*6.28/36.; eg+=smoothstep(.075,.03,hr)*step(50.5,R)*step(R,54.); float h3=abs(fract(th/6.28318*12.+.5)-.5)*R*6.28/12.; eg+=smoothstep(.06,.025,h3)*step(15.,R)*step(R,50.5)*.7;
 vec3 sc=vec3(0.); float bd=1e9, gl=0.; for(int i=0;i<3;i++){ float d=length(q-uPil[i]); eg+=ln(d-9.,.08)+ln(d-8.6,.035); if(d<bd){ bd=d; sc=uSec[i]; } gl+=smoothstep(9.,2.,d)*.12; } eg=min(eg,1.)*(.35+.65*n2.g)*smoothstep(-.1,.25,n1.g-.2); alb*=1.-eg*fl*.5; sc*=sc; em+=sc*(eg*(.12+.55*uEcl+uWar*(1.9+.8*sin(uTime*2.-R*.35)))+gl*uWar)*fl; } }
for(int i=0;i<3;i++){ vec2 p=q-uBase[i].xy; float d=length(p); if(d<33.){ gx=dqx; gy=dqy; float c=cos(uBase[i].z), s=sin(uBase[i].z); mat2 M=mat2(c,s,-s,c); vec2 u=M*p; gx=M*dqx; gy=M*dqy; float sF=i==0?.14:i==1?.2:.17, l=10.+float(i), f=smoothstep(29.,26.,d+(n2.g-.5)*2.4); if(f<=0.) continue; vec3 A=TA(l,u,sF), h=TN(l,u,sF); float dirt=smoothstep(.56,.74,n1.g*.6+n0.r*.4); alb=mix(alb,mix(A*mix(.8,1.1,n1.r),alb,dirt*.35),f); vec2 t=(h.rg*2.-1.)*M; dn=mix(dn,vec3(t.x,0.,t.y)*.8,f); rgh=mix(rgh,(i==0?.5:i==1?.3:.2)+dirt*.4+(.5-h.b)*.15,f); float g=ln(d-22.,.08)+ln(d-9.,.07)+ln(d-22.5,.035); em+=uFC[i]*g*f*(.7+uEcl*2.); } }
diffuseColor.rgb=alb;`,
      rough: 'roughnessFactor=clamp(rgh,.08,1.);', normal: 'normal=normalize((viewMatrix*vec4(normalize(gn+dn*' + (lo ? '.7' : '1.') + '),0.)).xyz);', emis: 'totalEmissiveRadiance=em;', amb: 'ambK=texture2D(uAO,vWP.xz/600.+.5).r; farSh*=mix(.72,1.,ambK);'
    });
    for (let cj = 0; cj < n / C; cj++) for (let ci = 0; ci < n / C; ci++) {
      const m = C + 1, P = new Float32Array(m * m * 3), Nn = new Float32Array(m * m * 3), B = new Float32Array(m * m * 4), I = [];
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
        const gi = ci * C + i, gj = cj * C + j, k = j * m + i, x = gi * st - half, z = gj * st - half, G = (a, b) => H[clamp(b, 0, n) * w + clamp(a, 0, n)], h = G(gi, gj);
        P.set([x, h, z], k * 3); const nx = G(gi - 1, gj) - G(gi + 1, gj), nz = G(gi, gj - 1) - G(gi, gj + 1), l = Math.hypot(nx, 2 * st, nz); Nn.set([nx / l, 2 * st / l, nz / l], k * 3);
        const b = this.bio(x, z), r = Math.hypot(x, z); B.set([b[0], b[1], b[2], Math.max(this.road(x, z), smooth(74, 60, r))], k * 4); if (i < C && j < C) I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('aBio', new THREE.BufferAttribute(B, 4)); g.setIndex(I); g.computeBoundingSphere(); this.still(new THREE.Mesh(g, mat));
    }
  },
  liquids() { // 못마다 원판 하나. 깊이를 정점에 담아 물가를 부드럽게 한다
    const mk = (f) => { const o = { key: 'liq' + f, vd: 'attribute float aDep; varying float vDep;', vb: 'vDep=aDep;', fd: 'varying float vDep; uniform highp sampler2DArray uTA,uTN;', normal: '', emis: '' };
      if (f === 0) { o.color = 'vec2 q=vWP.xz, fl=vec2(uTime*.012,uTime*.007); vec4 n=texture2D(uNoise,q*.03+fl), n2=texture2D(uNoise,q*.09-fl*1.7); vec2 wq=q*.13+(n.rg-.5)*.5+fl; vec3 c=texture(uTA,vec3(wq,1.)).rgb, h=texture(uTN,vec3(wq,1.)).rgb; float ho=smoothstep(.6,.2,h.b+(n2.r-.5)*.9)*smoothstep(.02,.6,vDep+(n2.g-.5)*.5); diffuseColor.rgb=c*.8;'; o.rough = 'roughnessFactor=.75;'; o.emis = 'totalEmissiveRadiance=mix(vec3(.5,.03,.0),vec3(4.,.95,.09),ho*ho)*(ho*1.25+.03)*(.9+.1*sin(uTime*1.3+q.x));'; }
      else if (f === 1) { o.color = 'vec2 q=vWP.xz; float dp=smoothstep(0.,1.1,vDep); diffuseColor.rgb=mix(vec3(.035,.17,.15),vec3(.008,.06,.075),dp); diffuseColor.a=smoothstep(.0,.16,vDep)*mix(.5,.93,dp);'; o.rough = 'roughnessFactor=.05;'; o.normal = 'vec3 wv=vec3(0.,1.,0.); { vec2 a=q*.11+uTime*vec2(.021,.013), b=q*.23-uTime*vec2(.017,.029); wv.xz+=(texture2D(uNoise,a).rg-.5)*.22+(texture2D(uNoise,b).gb-.5)*.16; } normal=normalize((viewMatrix*vec4(normalize(wv),0.)).xyz);'; }
      else { o.color = 'vec2 q=vWP.xz; vec3 h=texture(uTN,vec3(q*.09,6.)).rgb, h2=texture(uTN,vec3(q*.21+.4,8.)).rgb; float cr=smoothstep(.36,.12,h.b), fr=smoothstep(.5,.72,texture2D(uNoise,q*.045).g); diffuseColor.rgb=mix(mix(vec3(.10,.25,.36),vec3(.3,.5,.62),cr*.8),vec3(.72,.8,.88),fr*.55); diffuseColor.a=smoothstep(.0,.055,vDep+(h2.b-.5)*.05);'; o.rough = 'roughnessFactor=mix(.035,.5,fr);'; o.normal = 'normal=normalize((viewMatrix*vec4(normalize(vec3((h.r-.5)*.16*cr+(h2.r-.5)*.05*(1.+fr*4.),1.,(h.g-.5)*.16*cr+(h2.g-.5)*.05*(1.+fr*4.))),0.)).xyz);'; }
      return patch(new THREE.MeshStandardMaterial({ transparent: f > 0, metalness: 0, roughness: 1, depthWrite: f === 0, envMapIntensity: f ? 1.25 : .3 }), o); };
    const M = [0, 1, 2].map(mk); for (const p of this.pools) { const n = 40, m = 9, P = [], D = [], I = [], y = p.y + [.02, .02, .33][p.f], R = p.r * 1.2; P.push(0, 0, 0); D.push(y - this.h(p.x, p.z)); for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, r = R * j / m, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(x, 0, z); D.push(y - this.h(p.x + x, p.z + z)); } for (let i = 0; i < n; i++) I.push(0, 1 + (i + 1) % n, 1 + i); for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) { const a = 1 + (j - 1) * n + i, b = 1 + (j - 1) * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aDep', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); g.computeBoundingSphere(); const q = new THREE.Mesh(g, M[p.f]); q.position.set(p.x, y, p.z); q.receiveShadow = true; q.renderOrder = -4; q.matrixAutoUpdate = false; q.updateMatrix(); this.g.add(q); if (p.f === 0) { this.addCol(p.x, p.z, p.r * .8); p.hot = true; } }
  },
  sky() {
    const dir = (az, el) => new V3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); FAC.forEach(F => { F.ry = Math.atan2(-F.x, -F.z); });
    this.sd = [dir(-2.2, .36), dir(-1.86, .6), dir(-2.62, .66)]; this.sc = dir(-2.2, .72);
    const u = this.su = { uS: { value: this.sd.map(v => v.clone()) }, uTime: SH.uTime, uEcl: SH.uEcl, uNoise: SH.uNoise, uFogC: SH.uFogC, uFogS: SH.uFogS, uSun: SH.uSun, tD: { value: AS.T.day }, tE: { value: AS.T.ecl }, uEnv: { value: 0 }, uGnd: { value: new THREE.Color('#5a4a3c') }, uTone: { value: new THREE.Color(1, 1, 1) } };
    const frag = `varying vec3 vD; uniform vec3 uS[3],uFogC,uFogS,uSun,uGnd,uTone; uniform float uEcl,uTime,uEnv; uniform sampler2D uNoise,tD,tE;
void main(){ vec3 d=normalize(vD); float az=atan(d.z,d.x)/3.14159265+uTime*.00035, el=asin(clamp(d.y,-1.,1.))/1.5707963, v=1.-clamp(el*1.13,0.,1.); v=mix(.02,.985,v); vec3 a=textureLod(tD,vec2(az+.12,v),uEnv*3.).rgb, b=textureLod(tE,vec2(az+.3,v),uEnv*3.).rgb; float hi=smoothstep(.68,.9,el); a=mix(a,vec3(.004,.06,.1),hi); b=mix(b,vec3(.004,.004,.007),hi);
 a=(a*1.15+pow(a,vec3(2.2))*1.1)*uTone; float bl=dot(b,vec3(.4,.4,.2)); b=mix(b,bl*vec3(1.05,.86,1.5),mix(.25,.62,smoothstep(.1,.55,el)))*1.9+vec3(.006,.007,.014);
 float sg=max(dot(d,uSun),0.); a+=vec3(1.,.72,.42)*(pow(sg,18.)*.5+pow(sg,3.)*.13); vec3 c=mix(a,b,uEcl); float hz=exp(-max(d.y,0.)*mix(17.,19.,uEcl)); c=mix(c,mix(uFogC,uFogS,pow(sg,5.)*.75),hz*.9);
 if(uEnv>.5){ c=mix(c,uGnd,smoothstep(.02,-.12,d.y)); gl_FragColor=vec4(c,1.); return; }
 vec3 K[3]; K[0]=vec3(1.,.42,.14); K[1]=vec3(.42,1.,.5); K[2]=vec3(.36,.66,1.); float r[3]; r[0]=.075; r[1]=.031; r[2]=.023; float day=1.-uEcl, cl=1.-smoothstep(.35,.95,dot(a,vec3(.33)));
 for(int i=0;i<3;i++){ float l=length(d-uS[i]); c+=K[i]*(smoothstep(r[i],r[i]*.94,l)*(16.-float(i)*4.)*(.35+.65*cl)+exp(-l/r[i]*1.25)*1.3+exp(-l*5.)*.16)*day; }
 vec3 m0=(uS[0]+uS[1]+uS[2])/3.; vec3 D=normalize(m0), X=normalize(cross(vec3(0.,1.,0.),D)), Y=cross(D,X); vec2 p=vec2(dot(d-D,X),dot(d-D,Y)); float l=length(p), an=atan(p.y,p.x), R=.105;
 vec3 tc=vec3(1.,.36,.1)*(.5+.5*cos(an))+vec3(.3,1.,.5)*(.5+.5*cos(an-2.094))+vec3(.3,.58,1.)*(.5+.5*cos(an+2.094)); float ray=texture2D(uNoise,vec2(an*.318,l*.35-uTime*.006)).r, ry2=texture2D(uNoise,vec2(an*.955,.3+uTime*.003)).g;
 vec3 co=tc*(exp(-abs(l-R)*80.)*7.+exp(-(max(l-R,0.))*(8.+12.*ray))*1.5*smoothstep(R*.95,R*1.03,l)*(.5+ry2))+vec3(1.,.95,.9)*exp(-abs(l-R*1.01)*280.)*9.; c=mix(c,vec3(.002,.0015,.005),smoothstep(R*1.01,R*.97,l)*uEcl); c+=co*uEcl*uEcl;
 vec3 sp=d*170., g=floor(sp); float st=fract(sin(dot(g,vec3(12.98,78.23,37.72)))*43758.5), sr=length(fract(sp)-.5); c+=vec3(.85,.88,1.)*step(.9965,st)*smoothstep(.34,.05,sr)*2.2*uEcl*smoothstep(.12,.5,d.y)*(1.-smoothstep(.02,.1,bl))*(.6+.5*sin(uTime*2.+st*900.)); gl_FragColor=vec4(c,1.); }`;
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: frag });
    const s = this.skyM = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), m); s.frustumCulled = false; s.renderOrder = 10; this.g.add(s);
    // 멀리 둘러선 산맥
    const N = 96, P = [], UV = [], I = []; for (let i = 0; i <= N; i++) { const t = i / N, a = FAC[0].a - 1.05 + t * TAU, q = [[-.1667, -.05], [.1667, .15], [.5, .58], [.8333, .95], [1.1667, 1.15]]; let j = 0; while (j < 3 && t > q[j + 1][0]) j++; const tu = lerp(q[j][1], q[j + 1][1], (t - q[j][0]) / (q[j + 1][0] - q[j][0])); for (const k of [0, 1]) { P.push(Math.cos(a) * 520, k ? 205 : -30, Math.sin(a) * 520); UV.push(tu, 1 - k); } if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); this.mnt = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { t: { value: AS.T.mnt }, uFogC: SH.uFogC, uFogS: SH.uFogS, uSun: SH.uSun, uEcl: SH.uEcl }, vertexShader: 'varying vec2 u; varying vec3 p; void main(){ u=uv; p=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; varying vec3 p; uniform sampler2D t; uniform vec3 uFogC,uFogS,uSun; uniform float uEcl; void main(){ vec4 c=texture2D(t,u); if(c.a<.02) discard; vec3 v=normalize(p-cameraPosition); float sg=max(dot(v,uSun),0.); vec3 f=mix(uFogC,uFogS,pow(sg,5.)*.75); vec3 k=c.rgb*c.rgb*1.1*mix(vec3(1.15,.98,.8),vec3(.17,.12,.26),uEcl); float h=smoothstep(0.,120.,p.y); gl_FragColor=vec4(mix(f,k,mix(.12,.62,h)*(1.-uEcl*.25)),c.a); }` })); this.mnt.renderOrder = -10; this.mnt.frustumCulled = false; this.g.add(this.mnt);
    const S = this.S; S.fog = null; this.fogC = [COL('#c69a7c'), COL('#a3c4b4'), COL('#b9cfe4'), COL('#cbb39c')]; this.fogS = [COL('#ffc27a'), COL('#ffe3a8'), COL('#fff0d8'), COL('#ffd296')]; this.fogE = COL('#241c26'); this.fogE2 = COL('#d8683a'); this.gndC = [COL('#57463a'), COL('#6d7a5c'), COL('#a9b2bd'), COL('#8a7a68')]; this.toneC = [COL('#ffeadb'), COL('#e6fff2'), COL('#dcecff'), COL('#fff8f0')];
    const L = Engine.sun = this.sun = new THREE.DirectionalLight('#fff', 5); L.castShadow = true; const c = L.shadow.camera; c.left = c.bottom = -25; c.right = c.top = 25; c.near = 10; c.far = 190; L.shadow.bias = -.0006; L.shadow.normalBias = .05; L.shadow.radius = 1.6; S.add(L, L.target);
    this.hem = new THREE.HemisphereLight('#fff', '#fff', 1); S.add(this.hem); this.k = { day: COL('#ffe2bd'), ecl: COL('#ffe6d2'), hs: COL('#bfe0ff'), hg: COL('#c08a62'), es: COL('#8088b0'), eg: COL('#6e4c3a') };
    this.fire = [0, 1].map(() => { const p = new THREE.PointLight('#ff8a3a', 0, 26, 1.6); p.position.y = -50; S.add(p); return p; }); // 폭발이 둘레를 비춘다
    this.envS = new THREE.Scene(); const em = m.clone(); em.uniforms = { ...u, uEnv: { value: 1 } }; em.vertexShader = 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'; this.envS.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), em)); this.pm = new THREE.PMREMGenerator(Engine.R); this.envK = '';
  },
  flash(x, y, z, c, k = 1) { const p = this.fire[this.fi = ((this.fi || 0) + 1) % 2]; p.position.set(x, y + 1.6, z); p.color.copy(c); p.intensity = 200 * k; p.k = p.intensity; },
  env(f) { // 하늘을 반사 지도로 굽는다. 땅이나 일식 정도가 바뀔 때만
    const k = f + ':' + Math.round(SH.uEcl.value * 4); if (k === this.envK || this.envT > GT && this.envK) return; this.envK = k; this.envT = GT + 1.2; const o = this.envR; this.envR = this.pm.fromScene(this.envS, 0, .1, 100); this.S.environment = this.envR.texture; if (o) o.dispose();
  },
  light(p, dt) { // 플레이어 위치와 일식에 따라 빛과 안개를 바꾼다
    const e = SH.uEcl.value, b = this.bio(p.x, p.z), cw = smooth(95, 55, Math.hypot(p.x, p.z)), T = this._t || (this._t = [0, 1, 2, 3].map(() => new THREE.Color())), mix = (o, L) => { o.setRGB(0, 0, 0); for (let i = 0; i < 3; i++) { o.r += L[i].r * b[i]; o.g += L[i].g * b[i]; o.b += L[i].b * b[i]; } return o.lerp(L[3], cw); }, k = 1 - Math.exp(-dt * 2.2);
    SH.uFogC.value.lerp(mix(T[0], this.fogC).lerp(this.fogE, e), k); SH.uFogS.value.lerp(mix(T[1], this.fogS).lerp(this.fogE2, e), k); this.su.uGnd.value.copy(mix(T[2], this.gndC)).multiplyScalar(lerp(1.1, .3, e)); this.su.uTone.value.lerp(mix(T[3], this.toneC), k);
    const F = SH.uFogP.value, d1 = lerp(lerp(.0047, .0056, b[1]), .0036, b[2]); F.x = damp(F.x, lerp(d1, .0052, e) * (1 - .22 * cw), 2, dt); F.y = .024; F.z = 1.55;
    this.sun.color.copy(this.k.day).lerp(this.k.ecl, e); this.sun.intensity = lerp(5.4, 2.3, e); this.hem.color.copy(this.k.hs).lerp(this.k.es, e); this.hem.groundColor.copy(this.k.hg).lerp(this.k.eg, e); this.hem.intensity = lerp(.55, 1.05, e); SH.uRim.value.setRGB(lerp(.9, .8, e), lerp(.8, .55, e), lerp(.7, 1.2, e));
    for (let i = 0; i < 3; i++) this.su.uS.value[i].copy(this.sd[i]).lerp(this.sc, smooth(0, 1, e)).normalize(); this.env(cw > .5 ? 3 : b.indexOf(Math.max(...b)));
    const g = 50 / (QUAL[Engine.q].shadow || 1024), d = SH.uSun.value, x = Math.round(p.x / g) * g, z = Math.round(p.z / g) * g; this.sun.target.position.set(x, p.y, z); this.sun.position.set(x + d.x * 95, p.y + d.y * 95, z + d.z * 95); this.skyM.position.copy(Engine.cam.position);
    for (const q of this.fire) if (q.intensity > .01) q.intensity *= Math.exp(-dt * 6.5);
  },
  // 구조물 전체의 그림자를 한 장에 굽는다. 해가 움직이지 않으므로 탑이 떠오를 때만 다시 굽는다
  bake() {
    const R = Engine.R, n = [2048, 3072, 4096][AS.cap], d = SH.uSun.value, c = this.fc || (this.fc = new THREE.OrthographicCamera(-262, 262, 215, -215, 10, 720)); c.position.copy(d).multiplyScalar(380); c.lookAt(0, 0, 0); c.updateMatrixWorld(); c.layers.set(1);
    if (!this.frt) { const t = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; this.frt = new THREE.WebGLRenderTarget(n, n, { depthTexture: t, depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.dm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); this.dm.colorWrite = false; }
    const full = (this.groves || []).map(q => q.all()), o = this.S.overrideMaterial, bg = R.shadowMap.enabled; full.forEach(m => m && this.g.add(m)); this.S.overrideMaterial = this.dm; R.shadowMap.enabled = false; R.setRenderTarget(this.frt); R.clear(); R.render(this.S, c); R.setRenderTarget(null); R.shadowMap.enabled = bg; this.S.overrideMaterial = o; full.forEach(m => { if (m) { this.g.remove(m); m.dispose(); } });
    SH.uFar.value = this.frt.depthTexture; SH.uFarM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); SH.uFarK.value.set(1, 1 / n);
  },
  contact() { // 구조물이 땅에 닿는 자리의 옅은 그늘
    const n = 1024, c = document.createElement('canvas'), k = n / 600; c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); for (const [x, z, r, a] of this.blobs) { const X = (x / 600 + .5) * n, Y = (z / 600 + .5) * n, R = Math.max(1.5, r * k), q = g.createRadialGradient(X, Y, R * .25, X, Y, R); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - R, Y - R, R * 2, R * 2); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.tu.uAO.value = t;
  }
};
