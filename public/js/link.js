'use strict';
// 여러 사람이 함께 하는 연결. net.js는 방 하나만 알면 되고, 끊김과 다시 잇기는 여기서 맡는다
const Link = {
  URL: 'wss://trisol-relay.evereading.workers.dev/ws', ws: null, up: false, id: null, key: Array.from(crypto.getRandomValues(new Uint8Array(20)), b => (b % 36).toString(36)).join(''), H: new Map(), T: {}, sent: {}, rate: 0, want: null, tries: 0, tm: 0, tw: 0, th: 0, ping: 0, pw: false, miss: 0, act: 0, why: '', cb: null, S: null,
  on() { return /^wss?:/.test(this.URL); },
  use() { // 게임이 쓰는 방의 모양
    this.act = performance.now(); const wake = () => { this.act = performance.now(); if (this.why === 'idle' && this.want) this.open(); }; addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
    document.addEventListener('visibilitychange', () => { clearTimeout(this.hid); if (document.hidden) this.hid = setTimeout(() => { if (document.hidden && this.want) this.rest('hidden'); }, 40000); else if (this.want && !this.up) { this.tries = 0; this.open(); } else if (this.want) { this.beat(1); clearTimeout(this.vt); this.vt = setTimeout(() => { if (this.up && this.pw) this.drop(); }, 4000); } else this.pop(); });
    addEventListener('pagehide', e => { const w = this.ws; if (!w) return; this.ws = null; this.up = false; w.onclose = null; if (!e.persisted) try { w.send('["q"]'); } catch (x) { } w.close(1000); }); addEventListener('pageshow', e => { if (e.persisted && this.want && !this.up) { this.tries = 0; this.open(); } }); addEventListener('online', () => { if (this.want && !this.up) { this.tries = 0; this.open(); } });
    setInterval(() => this.beat(), 5000); return { presence: async () => { }, onPeers: cb => { this.pcb = cb; this.pop(); }, join: async n => this.join(n.replace('kael-', '')) };
  },
  async pop() { if (!this.pcb || this.want || document.hidden) return; try { const r = await fetch(this.URL.replace(/^ws/, 'http').replace(/\/ws$/, '/n')), n = (await r.json()).n, L = []; SERVERS.forEach(([k], i) => { for (let j = 0; j < Math.min(99, n[i] || 0); j++) L.push({ kind: 'viewer', presence: { sv: k } }); }); if (!this.want) this.pcb({ peers: L, left: [] }); } catch (e) { } },
  join(sv) { this.want = sv; this.open(); return { onPeers: cb => { this.cb = cb; this.tell([...this.H.values()]); }, on: (t, f) => { this.T[t] = f; }, emit: async (t, d) => this.out(['e', t, d]), presence: async o => this.state(o) }; },
  open() { // 새 줄을 놓는다. 이미 이어져 있으면 그대로 둔다
    clearTimeout(this.rt); if (!this.want || this.ws && this.ws.readyState < 2) return; this.why = ''; let w; try { w = new WebSocket(this.URL); } catch (e) { return this.again(); } this.ws = w; const slow = setTimeout(() => { if (!this.up && this.ws === w) this.drop(); }, 9000);
    w.onopen = () => w.send(JSON.stringify(['h', 1, this.id, this.key])); w.onmessage = e => { if (this.ws !== w) return; this.pw = false; try { this.got(e.data); } catch (x) { } }; w.onclose = e => { clearTimeout(slow); if (this.ws !== w) return; this.ws = null; const was = this.up; this.up = false; if (e.code === 4001) return this.rest('moved'); if (was) this.lost = performance.now(); if (this.why !== 'full' && this.why !== 'hidden' && this.why !== 'idle') this.again(); };
  },
  drop() { const w = this.ws; this.ws = null; this.up = false; this.pw = false; if (w) { w.onclose = null; try { w.close(); } catch (e) { } } this.again(); }, // 답이 없는 줄은 버리고 새로 놓는다
  again() { const d = Math.min(30000, 400 * 2 ** Math.min(7, this.tries++)) * (.7 + Math.random() * .6); clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), d); clearTimeout(this.gt); this.gt = setTimeout(() => { if (!this.up) this.empty(true); }, 5000); },
  rest(why) { this.why = why; clearTimeout(this.rt); const w = this.ws; this.ws = null; this.up = false; if (w) { w.onclose = null; try { w.send('["q"]'); } catch (e) { } w.close(1000); } this.empty(false); if (why === 'idle') UI.log('20분 동안 조작이 없어 혼자 하기로 바꿨습니다. 화면을 누르면 다시 이어집니다.', 'sys'); },
  empty(say) { const L = [...this.H.values()]; this.H.clear(); if (L.length && this.cb) this.cb({ peers: [], left: L }); if (say && this.said) { this.said = false; UI.log('서버와 연결이 끊겨 AI 전사들과 계속합니다. 다시 잇는 중입니다.', 'bad'); } },
  out(a) { if (this.up && this.ws && this.ws.readyState === 1 && this.ws.bufferedAmount < 40000) this.ws.send(JSON.stringify(a)); },
  spot(o) { const y = Math.atan2(Math.sin(o.y), Math.cos(o.y)); return [Math.round(o.x * 10), Math.round(o.z * 10), Math.round(y * 50)]; },
  all(o) { const p = {}; for (const k of 'nflhesdcb') p[k] = o[k]; return p; },
  enter() { const o = this.S; if (!o || !this.up) return; this.sent = this.all(o); this.m = this.spot(o); this.sw = ''; this.out(['j', this.want, this.sent, this.m]); this.inn = true; },
  state(o) { // 바뀐 것만, 방이 정한 빠르기로 보낸다. 혼자일 때(rate 0)는 보내지 않는다
    this.S = o; if (!this.up) return; if (!this.inn) return this.enter(); if (!this.rate) return; const t = performance.now(), p = {}; for (const k of 'nlhesdcb') if (o[k] !== this.sent[k] && (k !== 'h' || t - this.th > 240)) { p[k] = this.sent[k] = o[k]; if (k === 'h') this.th = t; } if (Object.keys(p).length) this.out(['p', p]);
    if (t - this.tm >= this.rate - 12) { const m = this.spot(o), q = this.m; if (Math.abs(m[0] - q[0]) + Math.abs(m[1] - q[1]) > 0 || Math.abs(m[2] - q[2]) > 2) { this.m = m; this.tm = t; this.out(['m', ...m]); } } const w = o.W ? JSON.stringify(o.W) : ''; if (w !== this.sw && t - this.tw > 450) { this.sw = w; this.tw = t; this.out(['W', o.W || 0]); }
  },
  peer(v) { const [no, id, p, m, W] = v, q = { peer: id, kind: 'viewer', sameTab: false, presence: { ...p, x: m[0] / 10, z: m[1] / 10, y: m[2] / 50, W: W || null } }; this.H.set(no, q); return q; },
  tell(L, left = []) { if (!this.cb) return; const me = this.id && this.id !== this.toldId ? (this.toldId = this.id, [{ peer: this.id, sameTab: true }]) : []; if (L.length || left.length || me.length) this.cb({ peers: [...me, ...L], left }); },
  got(s) {
    if (s === '.') { this.ping = Math.round(performance.now() - this.pt); return; } const a = JSON.parse(s), k = a[0];
    if (k === 't') { const C = new Set(); for (const [no, x, z, y] of a[1]) { const q = this.H.get(no); if (q) { const p = q.presence; p.x = x / 10; p.z = z / 10; p.y = y / 50; C.add(q); } } for (const [no, p] of a[2]) { const q = this.H.get(no); if (q) { Object.assign(q.presence, p); if ('W' in p) q.presence.W = p.W || null; C.add(q); } } this.tell([...C]); }
    else if (k === 'e') { const q = this.H.get(a[1]), f = this.T[a[2]]; if (q && f) f({ peer: q.peer, kind: 'viewer', sameTab: false, data: a[3] }); }
    else if (k === '+') this.tell([this.peer(a[1])]); else if (k === '-') { const q = this.H.get(a[1]); this.H.delete(a[1]); if (q) this.tell([], [q]); }
    else if (k === 'r') { const was = this.rate; this.rate = a[1]; if (a[1] && !was && this.S && this.inn) { this.sent = {}; this.m = [1e9, 0, 0]; this.sw = '?'; this.tm = this.th = this.tw = 0; this.state(this.S); } }
    else if (k === 'w') { const re = a[2]; this.id = a[1]; this.up = true; this.tries = 0; this.inn = !!re; this.tell([]); this.beat(1); if (!re) this.enter(); else { this.sent = {}; this.m = [1e9, 0, 0]; } }
    else if (k === 's') { const old = new Map([...this.H.values()].map(q => [q.peer, q])); this.H.clear(); const L = a[1].map(v => this.peer(v)); for (const q of L) old.delete(q.peer); this.tell(L, [...old.values()]); if (!this.said) { this.said = true; UI.log(L.length ? `실시간 연결됨. 이 서버에 나 말고 ${L.length}명이 있습니다.` : '실시간 연결됨. 아직 이 서버에는 나뿐입니다. 설정에서 친구를 부를 수 있습니다.', 'good'); } }
    else if (k === 'x') { this.why = a[1]; if (a[1] === 'full') { UI.log('이 서버는 정원이 찼습니다. AI 전사들과 진행합니다.', 'bad'); this.want = null; this.rest('full'); } }
  },
  beat(now) { if (!this.want) { if ((this.pn = (this.pn || 0) + 1) % 4 === 0) this.pop(); return; } const t = performance.now(); if (this.up && !now && this.pw && ++this.miss > 2) return this.drop(); if (this.up && (now || t - (this.pt || 0) > 24000)) { this.pt = t; this.pw = true; this.miss = 0; if (this.ws && this.ws.readyState === 1) this.ws.send('.'); } if (this.up && t - this.act > 1200000) this.rest('idle'); },
  note() { return !this.on() ? '' : this.up ? `이 서버에 나 포함 ${this.H.size + 1}명, 응답 ${this.ping}ms` : this.why === 'idle' ? '쉬는 중' : this.why === 'full' ? '정원이 차서 혼자 하는 중' : '연결하는 중'; }
};
window.Link = Link;
