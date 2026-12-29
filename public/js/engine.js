'use strict';
// 렌더러와 후처리(빛 번짐, 빛줄기, 필름 톤, 색 보정), 화질 자동 조절
const QUAL = [ // 화소 수, 계단 완화, 빛 번짐 단계, 그림자 크기
  { px: 700000, msaa: 0, bloom: 4, shadow: 1024, part: .6, name: '낮음' },
  { px: 1250000, msaa: 4, bloom: 5, shadow: 2048, part: 1, name: '보통' },
  { px: 2400000, msaa: 4, bloom: 6, shadow: 2048, part: 1, name: '높음' }
];
const FSV = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const Engine = {
  q: 1, scale: 1, bloom: .8, hurt: 0, fade: 1, auto: true, crt: 0,
  init(canvas) {
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!window.__TEST });
    R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = false; R.info.autoReset = false;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
    this.S = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .3, 1100);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.fsq = new THREE.Mesh(g, null); this.fsq.frustumCulled = false; this.fs = new THREE.Scene(); this.fs.add(this.fsq); this.oc = new THREE.Camera();
    const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    const T = () => ({ value: null });
    this.mBright = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.); vec3 s=min(texture2D(t,vUv+o*px).rgb,vec3(24.)); float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(1.15,3.2,l)/(1.+l*.1); } gl_FragColor=vec4(c*.25,1.); }`, { t: T(), px: { value: new THREE.Vector2() } });
    this.mDown = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv-px).rgb+texture2D(t,vUv+px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`, { t: T(), px: { value: new THREE.Vector2() } });
    this.mUp = mk(`varying vec2 vUv; uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,vUv+vec2(-px.x*2.,0.)).rgb+texture2D(t,vUv+vec2(px.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y*2.)).rgb+texture2D(t,vUv+vec2(0.,-px.y*2.)).rgb; c+=(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb)*2.; gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*k,1.); }`, { t: T(), b: T(), px: { value: new THREE.Vector2() }, k: { value: .9 } });
    // 해에서 뻗는 빛줄기: 밝은 곳만 남긴 작은 그림을 해 쪽으로 끌어당겨 겹친다
    this.mRay = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 s; uniform float a,j; void main(){ vec2 d=(s-vUv)*.038, u=vUv+d*fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(j*7.)*5.588238,vec2(.06711056,.00583715)))); vec3 c=vec3(0.); float w=1.; for(int i=0;i<24;i++){ c+=min(texture2D(t,u).rgb,vec3(5.))*w; u+=d; w*=.945; } gl_FragColor=vec4(c*a/14.,1.); }`, { t: T(), s: { value: new THREE.Vector2() }, a: { value: 0 }, j: { value: 0 } });
    this.mOut = mk(`varying vec2 vUv; uniform sampler2D t,b,r; uniform float uB,uH,uE,uF,uT,uC,uY,uR,uS; uniform vec2 px;
vec3 film(vec3 x){ x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
vec3 K(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
void main(){ vec2 z=vUv-.5; float v=dot(z,z); vec2 w=vUv; if(uC>0.){ w=.5+z*(1.+v*.09*uC); if(w.x<0.||w.x>1.||w.y<0.||w.y>1.){ gl_FragColor=vec4(0.,0.,0.,1.); return; } } vec3 c=texture2D(t,w).rgb;
 if(uS>0.){ vec3 a=K(texture2D(t,w+vec2(px.x,0.)).rgb)+K(texture2D(t,w-vec2(px.x,0.)).rgb)+K(texture2D(t,w+vec2(0.,px.y)).rgb)+K(texture2D(t,w-vec2(0.,px.y)).rgb), k=K(c); k=clamp(k+(k-a*.25)*uS,0.,.985); c=max(k/(1.-max(k.r,max(k.g,k.b))),0.); }
 if(uC>0.) c=vec3(texture2D(t,w+vec2(.0011*uC,0.)).r,c.g,texture2D(t,w-vec2(.0011*uC,0.)).b); c+=texture2D(b,w).rgb*uB; if(uR>0.) c+=(texture2D(r,w+px*vec2(4.4,3.9)).rgb+texture2D(r,w+px*vec2(-3.9,4.4)).rgb+texture2D(r,w-px*vec2(4.4,3.9)).rgb+texture2D(r,w+px*vec2(3.9,-4.4)).rgb)*.25*uR;
 c*=mix(1.02,1.28,uE); float l=dot(c,vec3(.25,.6,.15)); c=mix(c,c*mix(vec3(.93,.97,1.1),vec3(.95,.95,1.08),uE),1.-smoothstep(0.,.35,l)); c=film(c*1.12); float g=dot(c,vec3(.25,.6,.15)); c=mix(vec3(g),c,1.16);
 c*=1.-smoothstep(.12,.62,v)*(.5+.3*uE); c=mix(c,vec3(.5,.02,.015),uH*smoothstep(.12,.5,v)*.8); c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
 if(uC>0.){ float sl=.5+.5*cos(w.y*uY*6.28318); c*=mix(1.,.72+.42*sl,uC); float tr=mod(floor(gl_FragCoord.x),3.); c*=mix(vec3(1.),vec3(tr<.5?1.12:.93,tr>.5&&tr<1.5?1.1:.94,tr>1.5?1.14:.93),uC*.8); }
 c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/160.; gl_FragColor=vec4(c*uF,1.); }`, { t: T(), b: T(), r: T(), px: { value: new THREE.Vector2() }, uB: { value: .8 }, uR: { value: 0 }, uS: { value: .5 }, uH: { value: 0 }, uE: SH.uEcl, uF: { value: 1 }, uT: { value: 0 }, uC: { value: 0 }, uY: { value: 480 } });
    this.blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.blank.needsUpdate = true; this.rts = [];
  },
  setQ(q) { this.q = clamp(q, 0, 2); const s = QUAL[this.q]; this.R.shadowMap.enabled = s.shadow > 0; if (this.sun) { this.sun.castShadow = s.shadow > 0; if (s.shadow && this.sun.shadow.mapSize.x !== s.shadow) { this.sun.shadow.mapSize.set(s.shadow, s.shadow); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } } this.onq && this.onq(s); this.resize(); },
  resize() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight), s = QUAL[this.q], pr = Math.min(window.devicePixelRatio || 1, Math.sqrt(s.px / (w * h))) * this.scale;
    this.R.setPixelRatio(pr); this.R.setSize(w, h, false); const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr));
    this.rts.forEach(r => r.dispose()); this.rts = [];
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: s.msaa }); this.rts.push(this.main);
    this.dn = []; this.up = []; let a = W >> 1, b = H >> 1;
    for (let i = 0; i < s.bloom; i++) { a = Math.max(2, a); b = Math.max(2, b); this.dn.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < s.bloom - 1) this.up.push(new THREE.WebGLRenderTarget(a, b, o)); a >>= 1; b >>= 1; }
    this.ray = new THREE.WebGLRenderTarget(Math.max(2, W >> 2), Math.max(2, H >> 2), o); this.rts.push(this.ray, ...this.dn, ...this.up);
    const c = this.cam, as = w / h; c.aspect = as; c.fov = as < .8 ? 62 : as < 1.2 ? 56 : 48; c.updateProjectionMatrix(); this.mOut.uniforms.px.value.set(1 / W, 1 / H); this.w = w; this.h = h;
  },
  pass(m, rt) { this.fsq.material = m; this.R.setRenderTarget(rt); this.R.render(this.fs, this.oc); },
  render() {
    const R = this.R; R.info.reset(); R.setRenderTarget(this.main); R.clear(); R.render(this.S, this.cam); this.calls = R.info.render.calls; this.tris = R.info.render.triangles;
    const D = this.dn, U = this.up; let m = this.mBright; m.uniforms.t.value = this.main.texture; m.uniforms.px.value.set(.75 / this.main.width, .75 / this.main.height); this.pass(m, D[0]);
    m = this.mDown; for (let i = 1; i < D.length; i++) { m.uniforms.t.value = D[i - 1].texture; m.uniforms.px.value.set(1 / D[i - 1].width, 1 / D[i - 1].height); this.pass(m, D[i]); }
    m = this.mUp; let s = D[D.length - 1]; for (let i = D.length - 2; i >= 0; i--) { m.uniforms.t.value = s.texture; m.uniforms.b.value = D[i].texture; m.uniforms.px.value.set(.5 / s.width, .5 / s.height); this.pass(m, U[i]); s = U[i]; }
    { const q = this._s || (this._s = new THREE.Vector3()), c = this.cam, d = World.su.uS.value, r = this.mRay.uniforms, e = SH.uEcl.value; q.copy(d[0]).lerp(World.sc, e * .5).multiplyScalar(300).add(c.position).project(c); const on = q.z < 1 ? 1 - smooth(.9, 1.7, Math.max(Math.abs(q.x), Math.abs(q.y))) : 0; this.rk = on * lerp(.62, .8, e); if (on > .01) { r.t.value = D[1].texture; r.s.value.set(q.x * .5 + .5, q.y * .5 + .5); r.a.value = 1; r.j.value = (r.j.value + .37) % 6; this.pass(this.mRay, this.ray); } }
    m = this.mOut; const u = m.uniforms; u.r.value = this.ray.texture; u.uR.value = this.rk; u.t.value = this.main.texture; u.b.value = s.texture; u.uB.value = this.bloom * (.34 + .22 * SH.uEcl.value); u.uH.value = this.hurt; u.uF.value = this.fade; u.uT.value = (u.uT.value + 1.7) % 97; u.uC.value = this.crt; u.uY.value = Math.min(this.h * .62, 520); this.pass(m, null);
  },
  // 프레임이 밀리면 해상도와 화질을 낮춘다
  tune(ms) {
    if (!this.auto) return; this.acc = (this.acc || 0) + ms; this.cnt = (this.cnt || 0) + 1; if (this.acc < 2500) return;
    const a = this.acc / this.cnt; this.acc = this.cnt = 0; if (document.hidden) return; const T = this.try, set = (q, z) => { this.scale = z; this.calm = 0; q !== this.q ? this.setQ(q) : this.resize(); };
    if (this.rose) { const z = this.rose; this.rose = 0; if (a > 20) { this.top = z; set(this.q, z); return; } } // 올렸더니 다시 밀리면 되돌리고 거기서 멈춘다
    if (T && a > T.a * .92 && a < 40) { // 낮췄는데 빨라지지 않았다. 가장 가벼운 설정까지 한 번 내려 보고, 그래도 같으면 화면 주사율 탓이니 처음 화질로 되돌린다
      if (T.n < 2 && (this.q > 0 || this.scale > .72)) { T.n = 2; set(0, .7); return; } this.try = null; this.cap = 40; set(T.q, T.s); return;
    }
    this.try = null; if (a > (this.cap || 25)) { // 걸린 시간에 맞춰 한 번에 알맞은 만큼 낮춘다
      const k = this.scale * Math.sqrt(19 / a); if (this.q < 1 && this.scale <= .7) return; this.try = { a, q: this.q, s: this.scale, n: 1 }; if (this.scale > .72 && (k > .64 || this.q < 1)) set(this.q, Math.max(.7, k)); else set(this.q - 1, 1);
    } else if (a < 17.6 && this.scale < (this.top || 1) - .01 && ++this.calm > 6) { this.rose = this.scale; set(this.q, Math.min(1, this.scale + .08)); }
  }
};
