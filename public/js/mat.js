'use strict';
// 공용 재질과 뼈대 인스턴스. 물리 기반 재질에 사진 질감, 넓은 그림자, 해 쪽으로 물드는 안개를 더한다
const SH = { // 모든 재질이 함께 쓰는 값
  uTime: { value: 0 }, uEcl: { value: 0 }, uNoise: { value: null }, uRim: { value: new THREE.Color(.5, .6, .8) }, uSun: { value: new THREE.Vector3(-.52, .74, -.43).normalize() },
  uTA: { value: null }, uTN: { value: null }, // 땅 질감 묶음과 그 법선
  uFar: { value: null }, uFarM: { value: new THREE.Matrix4() }, uFarK: { value: new THREE.Vector2(0, 1 / 2048) }, // 고정 구조물의 넓은 그림자
  uFogC: { value: new THREE.Color('#d9b48c') }, uFogS: { value: new THREE.Color('#ffd9a0') }, uFogP: { value: new THREE.Vector4(.0052, .02, 1.7, .97) }
};
SH.uFar.value = (() => { const t = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
function noiseTexture(n = 256) { // 이음매 없는 노이즈: 채널마다 주파수가 다르다
  const d = new Uint8Array(n * n * 4), r = mulberry(99);
  const ch = [4, 9, 19, 7].map((f, k) => {
    const oct = k === 3 ? 3 : 4, out = new Float32Array(n * n);
    for (let o = 0, a = .55, q = f; o < oct; o++, a *= .5, q *= 2) {
      const g = new Float32Array(q * q * 2); for (let i = 0; i < q * q; i++) { const t = r() * TAU; g[i * 2] = Math.cos(t); g[i * 2 + 1] = Math.sin(t); }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x / n * q, v = y / n * q, X = u | 0, Y = v | 0, fx = u - X, fy = v - Y, X1 = (X + 1) % q, Y1 = (Y + 1) % q;
        const s = t => t * t * t * (t * (t * 6 - 15) + 10), G = (i, j, dx, dy) => g[(j * q + i) * 2] * dx + g[(j * q + i) * 2 + 1] * dy;
        const A = G(X, Y, fx, fy), B = G(X1, Y, fx - 1, fy), C = G(X, Y1, fx, fy - 1), D = G(X1, Y1, fx - 1, fy - 1), U = s(fx), V = s(fy);
        out[y * n + x] += a * (A + (B - A) * U + ((C + (D - C) * U) - (A + (B - A) * U)) * V);
      }
    }
    return out;
  });
  for (let i = 0; i < n * n; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = clamp((ch[k][i] * 1.25 + .5) * 255, 0, 255);
  return dataTex(d, n);
}
function dataTex(d, n) { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; }

// ── 모든 재질에 끼워 넣는 조각
const GL_VD = `
varying vec3 vWP;`, GL_VB = `
{ vec4 w4=vec4(transformed,1.);
#ifdef USE_INSTANCING
 w4=instanceMatrix*w4;
#endif
 vWP=(modelMatrix*w4).xyz; }`;
const GL_FD = `
varying vec3 vWP; uniform float uTime,uEcl; uniform sampler2D uNoise; uniform vec3 uSun,uFogC,uFogS,uRim; uniform vec4 uFogP; uniform highp sampler2DShadow uFar; uniform mat4 uFarM; uniform vec2 uFarK;
float farShadow(vec3 p,vec3 n){ if(uFarK.x<.5) return 1.; vec4 c=uFarM*vec4(p+n*.3,1.); if(min(c.x,c.y)<0.||max(c.x,c.y)>1.) return 1.; float k=uFarK.y, z=c.z-.0006, s=texture(uFar,vec3(c.xy+vec2(-.85,-.35)*k,z))+texture(uFar,vec3(c.xy+vec2(.35,-.85)*k,z))+texture(uFar,vec3(c.xy+vec2(.85,.35)*k,z))+texture(uFar,vec3(c.xy+vec2(-.35,.85)*k,z)); return s*.25; }
vec3 airFog(vec3 c,vec3 p){ vec3 v=p-cameraPosition; float d=length(v); v/=max(d,.001); float a=uFogP.y*v.y, h=exp(-uFogP.y*max(cameraPosition.y,0.)), o=uFogP.x*h*(abs(a)>.0001?(1.-exp(-a*d))/a:d); float f=(1.-exp(-pow(max(o,0.),uFogP.z)))*uFogP.w; return mix(c,mix(uFogC,uFogS,pow(max(dot(v,uSun),0.),5.)*.75),f); }
mat3 frame(vec3 p,vec3 N,vec2 uv){ vec3 a=dFdx(p), b=dFdy(p); vec2 c=dFdx(uv), d=dFdy(uv); vec3 q=cross(b,N), r=cross(N,a), T=q*c.x+r*d.x, B=q*c.y+r*d.y; float k=max(dot(T,T),dot(B,B)); k=k<1e-12?0.:inversesqrt(k); return mat3(T*k,B*k,N); }`;
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=farSh;');
// 표준 재질에 조각을 끼운다. o: {key,uni,vd,vb,fd,color,rough,normal,emis,amb}
function patch(m, o) {
  m.fog = false; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, SH, o.uni || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + GL_VD + (o.vd || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vb || '')).replace('#include <project_vertex>', '#include <project_vertex>' + GL_VB);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>' + GL_FD + (o.fd || ''));
    if (o.color) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color); if (o.rough) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.rough); if (o.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
    s.fragmentShader = f.replace('#include <emissivemap_fragment>', (o.emis || '') + '\nvec3 wN=inverseTransformDirection(normal,viewMatrix); float farSh=farShadow(vWP,wN), ambK=1.;' + (o.amb || ''))
      .replace('#include <lights_fragment_begin>', LFB).replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ambK; reflectedLight.indirectSpecular*=ambK*(.35+.65*farSh);').replace('#include <fog_fragment>', 'gl_FragColor.rgb=airFog(gl_FragColor.rgb,vWP);');
  }; m.customProgramCacheKey = () => o.key; return m;
}
const RIGU = () => ({ uFlash: { value: 0 }, uDis: { value: 0 }, uWG: { value: 0 }, uWC: { value: new THREE.Color(1, .6, .2) }, uAdd: { value: new THREE.Color(0, 0, 0) } });
const GL_RIG = `uniform float uFlash,uDis,uWG; uniform vec3 uWC,uAdd; varying vec3 vLoc;`;
const GL_DIS = `float disE=0.; if(uDis>0.){ float n=texture2D(uNoise,vLoc.xy*.31+vLoc.z*.17).r*.8+.1; if(n<uDis) discard; disE=1.-smoothstep(0.,.09,n-uDis); }`;
const GL_HIT = `{ float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.), rim=pow(1.-nv,3.); totalEmissiveRadiance+=uRim*rim*(.05+.2*uEcl)*(.3+.7*max(0.,normal.y))+uAdd*(.2+rim)+vec3(1.,.8,.55)*uFlash*(.14+rim*.9)+vec3(1.,.5,.15)*disE*4.+diffuseColor.rgb*nv*nv*mix(.1,.3,uEcl)*(1.-metalnessFactor*.5); }`;

// 손으로 조립한 형태의 재질: 정점 색에 발광·금속·거칠기를 담고, 질감 묶음에서 잔무늬를 가져온다
function actorMat(o = {}) {
  const { ts = .95, sway = 0, ...rest } = o, m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, ...rest }), u = m.u = { ...RIGU(), uTS: { value: ts }, uSway: { value: sway } };
  return patch(m, {
    key: 'proc', uni: u, vd: 'attribute vec4 aMat; varying vec4 vMat; varying vec3 vLoc,vLN; uniform float uTime,uSway;', vb: `vMat=aMat; vLoc=position; vLN=normal;
#ifdef USE_INSTANCING
 if(uSway>0.){ float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.27, sw=uSway*position.y*position.y; transformed.x+=sin(uTime*1.5+ph)*sw; transformed.z+=cos(uTime*1.1+ph*1.3)*sw*.7; }
#endif`,
    fd: GL_RIG + 'varying vec4 vMat; varying vec3 vLN; uniform float uTS; uniform highp sampler2DArray uTA,uTN;',
    color: GL_DIS + `vec3 an=abs(vLN); vec2 bu=(an.x>an.y&&an.x>an.z)?vLoc.zy:(an.y>an.z?vLoc.xz:vLoc.xy); float ph=step(.75,vMat.w), ly=ph>.5?floor(vMat.w+.5)-1.:vMat.y>.5?14.:vMat.z<.45?13.:9., us=ph>.5?.23:uTS*.6; vec3 tn=texture(uTN,vec3(bu*us,ly)).rgb; float gw=step(.5,vMat.x); if(ph>.5) diffuseColor.rgb*=texture(uTA,vec3(bu*us,ly)).rgb*(.72+.56*tn.b); else diffuseColor.rgb*=mix(.62+.76*tn.b,1.,gw);`,
    rough: 'metalnessFactor=vMat.y; roughnessFactor=clamp(vMat.z*(1.25-.5*tn.b),.06,1.);', normal: 'normal=normalize(frame(-vViewPosition,normal,bu)*vec3((tn.rg*2.-1.)*(vMat.y>.5?.5:.8)*(1.-gw),1.));',
    emis: `totalEmissiveRadiance=vColor.rgb*vMat.x*(1.1+.12*sin(uTime*2.6+vLoc.y*3.)); ` + GL_HIT
  });
}

// 스캔한 듯한 모델의 재질. n: 에셋 이름, pal: 땅 색으로 다시 칠하기, tint: 결정 물들이기, weapon: 강화 광채
const PALC = [null, { b: '#2f8f7c', k: 3.4, g: '#3cff8c' }, { b: '#b9d2f2', k: 7.5, g: '#58a8ff' }];
function pbrMat(n, o = {}) {
  const T = AS.T[n], P = PALC[o.pal || 0], m = new THREE.MeshStandardMaterial({ map: T.c, normalMap: T.n, roughnessMap: T.m, metalnessMap: T.m, metalness: 1, roughness: 1, envMapIntensity: o.env || 1 });
  m.normalScale.setScalar(o.ns || 1); const u = m.u = { ...RIGU(), uEm: { value: o.em ?? 3 }, uTint: { value: new THREE.Color(o.tint || '#ffffff') } }; const D = []; if (P) { u.uPB = { value: new THREE.Color(P.b).multiplyScalar(P.k) }; u.uPG = { value: new THREE.Color(P.g) }; D.push('P'); } if (o.tint || o.inst) D.push('T'); if (o.inst) D.push('I'); if (o.weapon) D.push('W'); if (o.h) D.push('H' + o.h); if (o.tr) D.push('R');
  const has = k => D.includes(k); return patch(m, {
    key: 'pbr' + D.join(''), uni: u, vd: `varying vec3 vLoc;${has('I') ? 'attribute vec3 iTint; varying vec3 vTint;' : ''}`, vb: `vLoc=position;${has('I') ? 'vTint=iTint;' : ''}`,
    fd: GL_RIG + `uniform float uEm; uniform vec3 uTint;${P ? 'uniform vec3 uPB,uPG;' : ''}${has('I') ? 'varying vec3 vTint;' : ''}`,
    color: GL_DIS + `vec3 mk=texture2D(roughnessMap,vRoughnessMapUv).rgb; vec3 alb=diffuseColor.rgb;
${P ? 'float L=dot(alb,vec3(.3,.55,.15)), mx=max(alb.r,max(alb.g,alb.b)), sa=(mx-min(alb.r,min(alb.g,alb.b)))/(mx+.015), pw=smoothstep(.3,.72,sa); alb=mix(L*uPB,mx*uPG,pw); diffuseColor.rgb=min(alb,vec3(.9));' : ''}
${has('T') ? `vec3 tc=${has('I') ? 'vTint' : 'uTint'}; float hy=clamp(vLoc.y*1.15,0.,1.); diffuseColor.rgb=mix(alb,alb*mix(tc*tc*1.1,mix(tc,vec3(1.),.38),hy),mk.r);` : ''}`,
    emis: `float em=mk.r;${has('T') ? 'totalEmissiveRadiance=mix(tc*tc,tc,hy)*em*uEm*(mix(1.5,.25,hy)+.9*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2))*(.85+.15*sin(uTime*1.7+vWP.x+vWP.z)); roughnessFactor*=mix(1.,.4,em);' : 'totalEmissiveRadiance=alb*em*uEm*(.86+.14*sin(uTime*2.3+vLoc.y*4.+vLoc.x*3.));'}
${has('W') ? 'if(uWG>0.){ float nv=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.), a=texture2D(uNoise,vLoc.xy*.9+vec2(uTime*.12,-uTime*.4)).r, b=texture2D(uNoise,vLoc.zy*.7+vec2(-uTime*.2,-uTime*.16)).g; totalEmissiveRadiance+=uWC*uWC*uWG*(pow(a*b*2.3,3.)*.8+pow(nv,3.)*.75); }' : ''}` + GL_HIT,
    amb: o.h ? `ambK=mix(.42,1.,smoothstep(-.1,.75,vLoc.y/${o.h.toFixed(2)}));` : ''
  });
}

class Rig {
  constructor(def, scale = 1, pal = 0) {
    this.def = def; this.g = new THREE.Group(); this.B = def.map; this.L = 0; this.ms = [];
    this.bones = def.bones.map(b => { const o = new THREE.Bone(); o.position.copy(b.l); return o; });
    def.bones.forEach((b, i) => { if (b.p >= 0) this.bones[b.p].add(this.bones[i]); });
    this.mat = def.a ? pbrMat(def.a, { pal, ...def.o }) : actorMat({ ts: def.ts || .95 }); const u = this.u = { ...this.mat.u };
    const m = this.mesh = new THREE.SkinnedMesh(def.geo, this.mat), sk = new THREE.Skeleton(this.bones, def.inv), I = new THREE.Matrix4(), s = def.geo.boundingSphere;
    m.add(this.bones[0]); m.bind(sk, I); m.boundingSphere = new THREE.Sphere(s.center.clone(), s.radius * 1.35); this.ms.push(m); this.g.add(m);
    if (def.ext) { const q = this.ext = new THREE.SkinnedMesh(def.ext, actorMat({ ts: def.ts || .95 })); for (const k of ['uFlash', 'uDis', 'uAdd']) q.material.u[k] = u[k]; q.bind(sk, I); q.boundingSphere = m.boundingSphere; this.ms.push(q); this.g.add(q); }
    if (def.w) { const W = def.w, q = this.wm = new THREE.Mesh(AS.G[W.a].lod[0], pbrMat(W.a, { weapon: 1, em: W.em ?? 3, env: 1.2 })); for (const k of ['uFlash', 'uDis', 'uAdd']) q.material.u[k] = u[k]; u.uWG = q.material.u.uWG; u.uWC = q.material.u.uWC; if (W.p) q.position.set(...W.p); if (W.r) q.rotation.set(...W.r); if (W.s) q.scale.setScalar(W.s); this.ms.push(q); this.bones[def.map[W.b]].add(q); }
    this.shadow(true); this.g.scale.setScalar(scale); this.P = new Float32Array(def.bones.length * 6);
  }
  shadow(v) { if (this.cs === v) return; this.cs = v; for (const m of this.ms) m.castShadow = v; for (const m of this.ms) m.receiveShadow = true; }
  lod(k) { if (!this.def.lod || k === this.L) return; this.L = k; this.mesh.geometry = this.def.lod[k]; if (this.wm) this.wm.geometry = AS.G[this.def.w.a].lod[Math.min(2, k)]; }
  // 회전 더하기 / 위치 더하기
  r(n, x, y = 0, z = 0) { const i = this.B[n]; if (i === undefined) return; const P = this.P, k = i * 6; P[k] += x; P[k + 1] += y; P[k + 2] += z; }
  p(n, x, y = 0, z = 0) { const i = this.B[n]; if (i === undefined) return; const P = this.P, k = i * 6 + 3; P[k] += x; P[k + 1] += y; P[k + 2] += z; }
  // w만큼 다른 자세로 덮어쓰기
  o(n, w, x, y = 0, z = 0) { const i = this.B[n]; if (i === undefined) return; const P = this.P, k = i * 6; P[k] += (x - P[k]) * w; P[k + 1] += (y - P[k + 1]) * w; P[k + 2] += (z - P[k + 2]) * w; }
  apply() {
    const P = this.P, D = this.def.bones; const c = this.def.pads; if (c) for (const [p, a, k] of c) { const i = this.B[p] * 6, j = this.B[a] * 6; for (let q = 0; q < 3; q++) P[i + q] += P[j + q] * k; } // 어깨 갑옷은 팔을 조금 따라간다
    for (let i = 0; i < D.length; i++) { const b = this.bones[i], k = i * 6, l = D[i].l; b.rotation.set(P[k], P[k + 1], P[k + 2]); b.position.set(l.x + P[k + 3], l.y + P[k + 4], l.z + P[k + 5]); }
  }
  dispose() { for (const m of this.ms) m.material.dispose(); this.mesh.skeleton.dispose(); }
}
