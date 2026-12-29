// 트라이솔 멀티 서버의 핵심. 방 안 사람들의 위치와 행동을 모아 서로에게 전한다.
// 어느 서버에서 돌든 같은 코드이고, 연결 하나는 send(글)과 close(번호, 까닭)을 가진 객체면 된다.
export const ROOMS = ['dawn', 'noon', 'dusk'];
export const CAP = 40; // 한 서버에 들어올 수 있는 사람
const R = 2700, FAR = 1300 * 1300, NEAR = 1100 * 1100; // 위치는 0.1m 단위의 정수
const LINK = /(?:https?:\/\/|www\.)\S+|(?<![a-z0-9])[a-z0-9][a-z0-9-]*\.(?:com|net|org|kr|co|io|me|gg|tv|xyz|shop|site|top|link|info|app|dev|ly)(?![a-z])\S*/gi;
const TEL = /0\s?1\s?[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/g;
const BAD = /(?<![가-힣])시[^가-힣\s]*발(?![점표사동견매행생급송전효탄])|씨[^가-힣\s]*[발팔벌빨]|ㅅ[^가-힣]{0,2}ㅂ|병[^가-힣]{0,2}신|ㅂ[^가-힣]{0,2}ㅅ|지[^가-힣]{0,2}랄|[좆좃][가-힣]?|개[^가-힣]{0,2}새[^가-힣]{0,2}끼|미친[놈년]|느[금검]마|니[애에]미|엠[^가-힣]{0,2}창|fuck\w*|shit\w*|bitch\w*|asshole/gi;
const CTRL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;
const hide = s => '*'.repeat(s.length);
export const cleanSay = t => String(t).replace(CTRL, ' ').replace(LINK, '[링크]').replace(TEL, '[번호]').replace(BAD, hide).replace(/\s+/g, ' ').trim().slice(0, 60);
export const cleanName = n => { const s = String(n).replace(CTRL, '').trim().slice(0, 10); BAD.lastIndex = LINK.lastIndex = 0; return !s || BAD.test(s) || LINK.test(s) ? '이름없음' : s; };
const fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const PROP = { n: v => typeof v === 'string' ? cleanName(v) : undefined, f: v => v === 0 || v === 1 || v === 2 ? v : undefined, l: v => fin(v, 1, 60) ? Math.round(v) : undefined, h: v => fin(v, 0, 1) ? Math.round(v * 100) / 100 : undefined, e: v => fin(v, 0, 10) ? Math.round(v) : undefined, s: v => v ? 1 : 0, d: v => v ? 1 : 0, c: v => v ? 1 : 0, b: v => fin(v, 0, 1e9) ? Math.round(v) : undefined };
const props = o => { const r = {}; if (o && typeof o === 'object') for (const k in PROP) if (k in o) { const v = PROP[k](o[k]); if (v !== undefined) r[k] = v; } return r; };
const spot = a => Array.isArray(a) && fin(a[0], -R, R) && fin(a[1], -R, R) && fin(a[2], -400, 400) ? [Math.round(a[0]), Math.round(a[1]), Math.round(a[2])] : null;
const EV = {
  cast: d => Number.isInteger(d.i) && d.i >= 0 && d.i < 4 && fin(d.x, -R, R) && fin(d.z, -R, R) ? { i: d.i, x: d.x, z: d.z } : null,
  hit: d => typeof d.to === 'string' && fin(d.r, 0, .35) ? { to: d.to, r: d.r } : null,
  die: d => ({ by: typeof d.by === 'string' ? d.by.slice(0, 16) : null }),
  say: d => { const t = typeof d.t === 'string' ? cleanSay(d.t) : ''; return t ? { t } : null; },
  boss: d => fin(d.d, 0, .2) ? { d: d.d } : null
};
const pace = n => n < 2 ? 0 : n < 7 ? 110 : n < 13 ? 160 : n < 25 ? 250 : 340; // 사람이 많을수록 드물게, 혼자면 보내지 않는다(0)

export class Hub {
  constructor({ now = () => Date.now(), rand = Math.random, grace = 6000 } = {}) { this.now = now; this.rand = rand; this.grace = grace; this.ids = new Map(); this.rooms = new Map(ROOMS.map(k => [k, { k, m: new Set(), no: 0, at: 0, tick: 0, rate: 0 }])); this.stat = { in: 0, out: 0 }; }
  newId() { const r = () => Math.floor(this.rand() * 36).toString(36); let id; do id = this.now().toString(36).padStart(9, '0') + r() + r() + r(); while (this.ids.has(id)); return id; } // 먼저 온 사람일수록 앞선다
  open(c) { Object.assign(c, { id: null, key: '', room: null, no: 0, P: {}, M: [0, 0, 0], W: null, dP: null, dM: false, mv: -99, tok: 70, say: 3, hit: 40, at: this.now(), seen: this.now(), act: this.now(), gone: 0 }); }
  put(c, a) { this.stat.out++; c.send(typeof a === 'string' ? a : JSON.stringify(a)); }
  counts() { return ROOMS.map(k => { let n = 0; for (const c of this.rooms.get(k).m) if (!c.gone) n++; return n; }); }
  size() { let n = 0; for (const c of this.ids.values()) if (!c.gone) n++; return n; }
  host(r) { let h = null; for (const c of r.m) if (!c.gone && (!h || c.id < h.id)) h = c; return h; }
  all(r, a, but) { const s = JSON.stringify(a); for (const c of r.m) if (c !== but && !c.gone) this.put(c, s); }
  view(c) { return [c.no, c.id, c.P, c.M, c.W || 0]; }
  msg(c, s) {
    const t = this.now(), dt = (t - c.at) / 1000; c.at = c.seen = t; if (s === '.') { this.put(c, '.'); return; } c.tok = Math.min(70, c.tok + dt * 28) - 1; c.say = Math.min(3, c.say + dt / 1.2); c.hit = Math.min(40, c.hit + dt * 15); this.stat.in++;
    if (c.tok < 0) { if (c.tok < -200) c.close(4008, 'flood'); return; } if (s.length > 900) { c.close(4009, 'size'); return; } let a; try { a = JSON.parse(s); } catch (e) { return; } if (!Array.isArray(a)) return;
    if (a[0] === 'h') return this.hello(c, a); if (!c.id) return; if (a[0] === 'j') return this.join(c, a); const r = c.room; if (!r) return;
    if (a[0] === 'm') { const m = spot([a[1], a[2], a[3]]); if (m) { c.M = m; c.dM = true; c.mv = r.tick; c.act = t; } }
    else if (a[0] === 'p') { const p = props(a[1]); delete p.f; if (Object.keys(p).length) { Object.assign(c.P, p); c.dP = Object.assign(c.dP || {}, p); if ('b' in p) c.act = t; } }
    else if (a[0] === 'W') { if (this.host(r) !== c) return; const w = Array.isArray(a[1]) && a[1].length <= 16 && a[1].every(v => fin(v, -1e13, 1e13)) ? a[1] : null; c.W = w; c.dP = Object.assign(c.dP || {}, { W: w || 0 }); }
    else if (a[0] === 'e') this.event(c, r, a[1], a[2]);
    else if (a[0] === 'q') this.leave(c);
  }
  hello(c, a) {
    if (c.id) return; const id = typeof a[2] === 'string' && /^[0-9a-z]{12}$/.test(a[2]) ? a[2] : null, key = typeof a[3] === 'string' ? a[3].slice(0, 40) : ''; const o = id && this.ids.get(id); let back = 0;
    if (o) { if (key.length < 16 || o.key !== key) c.id = this.newId(); else { Object.assign(c, { id, room: o.room, no: o.no, P: o.P, M: o.M, W: o.W, dP: o.dP, dM: o.dM, mv: o.mv }); if (o.room) { o.room.m.delete(o); o.room.m.add(c); back = 1; } o.room = null; o.id = null; if (!o.gone) o.close(4001, 'moved'); } } else c.id = id || this.newId();
    c.key = key; this.ids.set(c.id, c); this.put(c, ['w', c.id, back]); if (back) { this.put(c, ['r', c.room.rate]); this.put(c, ['s', [...c.room.m].filter(q => q !== c).map(q => this.view(q)), c.no]); }
  }
  join(c, a) {
    const r = this.rooms.get(a[1]), p = props(a[2]), m = spot(a[3]); if (!r || !m || p.f === undefined || !p.n) return; if (c.room) this.leave(c); let n = 0; for (const q of r.m) if (!q.gone) n++; if (n >= CAP) { this.put(c, ['x', 'full']); return; }
    c.P = p; c.M = m; c.W = null; c.dP = null; c.dM = false; c.no = r.no = r.no % 9999 + 1; c.room = r; this.pace(r, n + 1); this.put(c, ['r', r.rate]); this.put(c, ['s', [...r.m].map(q => this.view(q)), c.no]); this.all(r, ['+', this.view(c)]); r.m.add(c);
  }
  pace(r, n) { const v = pace(n); if (v !== r.rate) { r.rate = v; this.all(r, ['r', v]); } }
  leave(c) { const r = c.room; if (!r) return; r.m.delete(c); c.room = null; this.all(r, ['-', c.no]); this.pace(r, r.m.size); }
  close(c) { if (!c.id || this.ids.get(c.id) !== c) return; if (!c.room) { this.ids.delete(c.id); return; } c.gone = this.now(); } // 잠깐 끊긴 사람은 몇 초 기다려 준다
  event(c, r, t, d) {
    const f = Object.prototype.hasOwnProperty.call(EV, t) && EV[t]; if (!f || !d || typeof d !== 'object') return; if (t === 'say') { if (c.say < 1) return; c.say--; } if (t === 'hit') { if (c.hit < 1) return; c.hit--; } const v = f(d); if (!v) return; c.act = this.now(); const s = JSON.stringify(['e', c.no, t, v]);
    if (t === 'hit') { const q = this.ids.get(v.to); if (q && q !== c && q.room === r && !q.gone) this.put(q, s); } else if (t === 'boss') { const h = this.host(r); if (h && h !== c) this.put(h, s); } else for (const q of r.m) { if (q === c || q.gone) continue; if (t === 'cast') { const x = q.M[0] - c.M[0], z = q.M[1] - c.M[1]; if (x * x + z * z > NEAR) continue; } this.put(q, s); }
  }
  busy() { for (const c of this.ids.values()) if (c.gone || c.room && c.room.m.size > 1 && (c.dM || c.dP || c.mv > c.room.tick - 6)) return true; return false; } // 아직 전할 것이 남았는지
  tick() { // 바뀐 것만 모아서 한 번에. 먼 사람의 위치는 네 번에 한 번만
    const t = this.now(); for (const c of this.ids.values()) if (c.gone && t - c.gone > this.grace) { this.leave(c); this.ids.delete(c.id); }
    for (const r of this.rooms.values()) {
      if (r.m.size < 2) { for (const c of r.m) { c.dM = false; c.dP = null; } continue; } if (t < r.at) continue; r.at = t + (r.rate || 110) - 8; const k = ++r.tick, mv = [], pr = []; for (const c of r.m) { if (c.dM || c.mv > k - 6) mv.push([c, `[${c.no},${c.M}]`]); if (c.dP) pr.push([c, `[${c.no},${JSON.stringify(c.dP)}]`]); }
      if (mv.length || pr.length) for (const q of r.m) { if (q.gone) continue; let a = '', b = ''; for (const [c, s] of mv) { if (c === q) continue; const x = c.M[0] - q.M[0], z = c.M[1] - q.M[1]; if (x * x + z * z > FAR ? (k + c.no) % 4 : !c.dM) continue; a += a ? ',' + s : s; } for (const [c, s] of pr) if (c !== q) b += b ? ',' + s : s; if (a || b) this.put(q, `["t",[${a}],[${b}]]`); }
      for (const c of r.m) { c.dM = false; c.dP = null; }
    }
  }
}
