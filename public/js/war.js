'use strict';
// 삼합전: 세 태양이 겹치는 동안 기둥 셋을 두고 벌이는 세력 전쟁
const War = {
  CYCLE: 480, LEN: 150, GOAL: 260, on: false, t: 0, score: [0, 0, 0], boss: null, order: null, manual: -1e9, said: {}, my: null, art: 4, joined: false,
  // 실제 시계로 돌아가므로 접속한 사람은 모두 같은 시각에 싸운다
  clock() { const c = (Date.now() / 1000) % this.CYCLE, s = this.CYCLE - this.LEN; return c >= s ? { on: true, t: c - s, id: Math.floor(Date.now() / 1000 / this.CYCLE) } : { on: false, left: s - c, id: Math.floor(Date.now() / 1000 / this.CYCLE) }; },
  near: () => Math.hypot(G.me.pos.x, G.me.pos.z) < 90,
  left() { return this.on ? this.LEN - this.t : this.clock().left ?? 0; },
  practice() { if (this.on) return; this.manual = GT; UI.log('모의전을 시작합니다. AI 전사들이 분화구로 모입니다.', 'sys'); },
  update(dt) {
    const c = this.clock(), man = GT - this.manual < this.LEN; if (!this.on) { if ((c.on && this.doneId !== c.id && c.t < this.LEN - 12) || man) this.begin(c.on && !man ? c.t : 0, c.id, man); else if (!c.on) for (const s of [60, 30, 10]) if (c.left < s && c.left > s - 2 && this.said[c.id] !== s) { this.said[c.id] = s; UI.log(`${s === 60 ? '1분' : s + '초'} 뒤 삼합전이 시작됩니다. 전사들은 분화구로 모여 주십시오.`, 'world'); Snd.play('notice'); } }
    const e = this.on ? 1 : clamp(1 - (c.left ?? 99) / 24, 0, 1) * .85; SH.uEcl.value = damp(SH.uEcl.value, e, this.on ? .9 : .5, dt); World.tu.uWar.value = damp(World.tu.uWar.value, this.on ? 1 : 0, 1.5, dt); if (!this.on) return;
    this.t += dt; const me = G.me, net = Net.guest(); if (Math.hypot(me.pos.x, me.pos.z) < 66 && !me.dead) { this.my.time += dt; if (!this.joined) { this.joined = true; me.save.wars++; Quest.emit('war'); UI.log('삼합전에 참가했습니다!', 'war'); } }
    // 기둥 점령
    PILLARS.forEach((P, i) => {
      const n = [0, 0, 0]; for (const a of G.actors) if (a.human && !a.dead && !a.hidden && !a.npc && a.fac < 3 && distXZ(a.pos, P) < 9) n[a.fac] += a.col > 0 ? 2 : 1; P.n = n; const m = Math.max(...n), f = n.indexOf(m), s = n.slice().sort((a, b) => b - a); P.fight = s[1] > 0; if (net) return;
      if (m > 0 && s[0] > s[1]) { const v = .13 * Math.min(3, s[0] - s[1]) * dt; if (P.own === f) { P.cap = f; P.prog = Math.min(1, P.prog + v); } else if (P.cap === f) { P.prog += v; if (P.prog >= 1) { P.prog = 1; this.take(i, f); } } else { P.prog -= v * 1.5; if (P.prog <= 0) { P.prog = 0; P.cap = f; if (P.own >= 0) { P.own = -1; } } } }
      if (P.own >= 0) this.score[P.own] += dt;
    });
    if (!this.bossDone && this.t > 44.6) World.raise(1); if (!this.boss && this.t > 48 && !this.bossDone) this.wake(); if (this.boss) this.bossAI(dt);
    // 각 세력 진지에서 날아오는 포격
    if ((this.art -= dt) <= 0) { this.art = rand(3.2, 5.6); const f = irand(0, 2), T = PILLARS.filter(p => p.own !== f), P = pick(T.length ? T : PILLARS), p = { x: P.x + rand(-7, 7), z: P.z + rand(-7, 7) }; if (distXZ(p, me.pos) < 90) { FX.decal('tele', p.x, p.z, 5, FAC[f].c, 1.7, .75); Snd.at('incoming', p, .5); fall(p, 44, 1.7, 1.7, f, () => { FX.boom(p.x, World.h(p.x, p.z), p.z, 3.2, f); quake(p, .7); Snd.at('boom', p, 1); const g = { fac: f, lvl: me.lvl, atk: 24 + me.lvl * 7, crit: .05, buff: {}, kind: 'gun', human: false, hp: 0, pos: new V3(FAC[f].gx, 0, FAC[f].gz), name: `${FAC[f].name} 포대` }; for (const a of G.actors) if (a.fac !== f && a.kind !== 'mob' && !a.npc && !a.dead && !a.hidden && distXZ(a.pos, p) < 5) { hurt(g, a, a.kind === 'boss' ? 1 : 1.5, { sure: true }); push(a, p, 8); } }); } }
    if (this.t >= this.LEN || Math.max(...this.score) >= this.GOAL) this.end();
  },
  begin(t, id, man) {
    this.on = true; this.t = t; this.t0 = GT; this.id = id; this.man = man; if (!man) this.doneId = id; this.score = [0, 0, 0]; this.boss = null; this.bossDone = false; this.joined = false; this.my = { k: 0, d: 0, cap: 0, boss: 0, time: 0 }; this.order = null; PILLARS.forEach(P => { P.own = -1; P.prog = 0; P.cap = -1; }); G.right = -1; if (t > 6) this.score = this.score.map(() => rand(.2, .5) * t);
    Snd.play('siren'); Snd.music('war'); UI.big('삼합전 개시', '세 태양이 겹쳤다. 분화구의 기둥을 점령하라', 4.2, 'war'); UI.log('삼합전이 시작되었습니다! 분화구의 세 기둥을 차지하십시오.', 'world'); Bots.warStart(); UI.war(true);
  },
  take(i, f) {
    const P = PILLARS[i]; P.own = f; P.cap = f; FX.column(P.x, P.z, 5, 40, FAC[f].c, 1.8); for (let k = 0; k < 3; k++) FX.decal('ring', P.x, P.z, 10 + k * 5, FAC[f].c, .7 + k * .2, 1.6); Snd.at('capture', P, 1.3); quake(P, .5); UI.log(`${josa(FAC[f].name, '이/가')} ${josa(P.name, '을/를')} 점령했습니다!`, f === G.me.fac ? 'good' : 'bad'); if (!Net.guest()) this.score[f] += 6;
    if (f === G.me.fac && distXZ(G.me.pos, P) < 11 && !G.me.dead) { this.my.cap++; G.me.save.merit += 12; Quest.emit('capture'); UI.log('기둥 점령에 기여했습니다. (공적 +12)', 'war'); }
  },
  kill(by, a) { if (!this.on) return; if (!Net.guest() && Math.hypot(a.pos.x, a.pos.z) < 80) this.score[by.fac] += 3; if (mine(by)) this.my.k++; if (a === G.me) this.my.d++; if (by.kind === 'bot' && (mine(by) || Math.random() < .3)) UI.log(`${by.name} ▶ ${a.name}`, 'kill'); },
  wake() { // 수문장 등장
    const me = G.me; this.boss = new Actor({ kind: 'boss', fac: 3, lvl: me.lvl + 3, name: '수문장 메리디안', x: 0, z: 0 }); const b = this.boss; b.stats(); b.maxHp = b.hp = Math.round((22 + 6.2 * me.lvl) * 1.7 * 150); b.bcd = 4; b.dmgF = [0, 0, 0]; FX.column(0, 0, 6, 60, FC.white, 2.4); for (let k = 0; k < 4; k++) later(k * .3, () => FX.decal('ring', 0, 0, 20, FC.gold, 1, 1.6)); quake(b.pos, 1.3); Snd.play('boss'); if (this.near()) Snd.music('boss'); if (this.near()) UI.big('수문장 메리디안', '정오의 탑 아래에서 고리가 돌기 시작한다', 3.4, 'boss'); UI.log('수문장 메리디안이 깨어났습니다!', 'world');
  },
  bossAI(dt) {
    const b = this.boss; if (b.dead) { if (b.deadT > 3.2) { b.remove(); this.boss = null; World.raise(0); Snd.music('war'); } return; } b.rage = b.hp < b.maxHp * .4 ? 1 : 0; const near = G.actors.filter(a => a.human && !a.npc && !a.dead && !a.hidden && distXZ(a.pos, b.pos) < 26); if (near.length) { const t = near[(GT / 3 | 0) % near.length]; b.ty = Math.atan2(t.pos.x, t.pos.z); }
    if (b.sw > 0) { b.sw -= dt; b.swA += dt * (b.rage ? 1.5 : 1.15); if (b.sw < 3) for (let k = 0; k < 3; k++) { const a = b.swA + k * TAU / 3, c = FAC[k].c, A = b._A || (b._A = [new V3(), new V3()]); A[0].set(0, 3.4, 0); A[1].set(Math.sin(a) * 24, 1.3, Math.cos(a) * 24); if (!b.bq) b.bq = []; if (!b.bq[k] || b.bq[k].t >= b.bq[k].life) b.bq[k] = FX.beam(A[0], A[1], 2.2, c, 3.2); else { const m = b.bq[k].m; m.position.copy(A[0]); m.lookAt(A[1]); } if (Math.random() < .5) FX.burst(A[1].x * rand(.3, 1), .3, A[1].z * rand(.3, 1), { n: 1, v: 3, life: .4, s: .6, c, tile: TILE.star, up: 2 }); for (const e of near) { if ((e.swT || 0) > GT) continue; const al = e.pos.x * Math.sin(a) + e.pos.z * Math.cos(a), pp = Math.abs(e.pos.x * Math.cos(a) - e.pos.z * Math.sin(a)); if (al > 1 && al < 25 && pp < 1.5) { e.swT = GT + .8; this.bossHit(b, e, .17); push(e, b.pos, 9); } } } return; }
    b.bcd -= dt; if (b.bcd > 0 || !near.length) return; b.bcd = b.rage ? 2.9 : 4; const r = Math.random();
    if (r < .34) { b.play('sweep'); b.lockT = 0; b.sw = 3.7; b.swA = rand(TAU); FX.decal('tele', 0, 0, 24, FC.gold, .75, .5); Snd.at('charge', b.pos, 1.2); later(.7, () => Snd.at('laser', b.pos, 1.2)); b.bcd += 3.7; }
    else if (r < .68) { b.play('slam'); FX.decal('tele', 0, 0, 13, FC.red, .75, 1); Snd.at('charge', b.pos, 1); later(.75, () => { if (b.dead) return; FX.boom(0, .2, 0, 7, 0); for (let k = 0; k < 3; k++) FX.decal('ring', 0, 0, 14 + k * 4, FC.gold, .5 + k * .14, 1.6); quake(b.pos, 1.4); Snd.at('meteor', b.pos); for (const e of near) if (!e.dead && distXZ(e.pos, b.pos) < 13) { this.bossHit(b, e, .3); push(e, b.pos, 17); } }); }
    else for (let k = 0; k < (b.rage ? 7 : 5); k++) later(k * .22, () => { const t = pick(near); if (!t || b.dead) return; const p = { x: t.pos.x + rand(-1.5, 1.5), z: t.pos.z + rand(-1.5, 1.5) }, f = k % 3; FX.decal('tele', p.x, p.z, 3.6, FAC[f].c, 1, .9); fall(p, 26, 1, 1.2, f, () => { FX.boom(p.x, World.h(p.x, p.z), p.z, 2.2, f); Snd.at('boom', p, .8); quake(p, .4); for (const e of near) if (!e.dead && distXZ(e.pos, p) < 3.6) this.bossHit(b, e, .16); }); });
  },
  bossHit(b, e, k) { hurt(b, e, 1, { sure: true, raw: e.maxHp * k * rand(.85, 1.15) * (e.fac === 0 ? .8 : 1) }); },
  bossDown(b, by) {
    this.bossDone = true; const f = [0, 0, 0]; let mineD = 0; for (const [a, d] of b.dmgBy) { if (a.fac < 3) f[a.fac] += d; if (a === G.me || a.owner === G.me) mineD += d; } const w = this.wf = b.wf ?? f.indexOf(Math.max(...f)); if (!Net.guest()) this.score[w] += 45; for (let k = 0; k < 9; k++) later(k * .22, () => { FX.boom(rand(-5, 5), rand(1, 8), rand(-5, 5), rand(2.4, 4), k % 3); quake(b.pos, .7); Snd.at('boom', b.pos, 1); }); later(2, () => { FX.column(0, 0, 9, 70, FAC[w].c, 2.6); FX.decal('ring', 0, 0, 34, FAC[w].c, 1.2, 2); Snd.at('meteor', b.pos, 1.3); });
    if (this.near()) UI.big('수문장 격파', `${josa(FAC[w].name, '이/가')} 가장 많은 피해를 입혔다 (+45점)`, 3.6, 'boss'); UI.log(b.wf === undefined ? `${by.name}님이 수문장 메리디안에게 막타를 날렸습니다!` : '수문장 메리디안이 쓰러졌습니다!', 'world'); this.my.boss = mineD / b.maxHp; if (mineD > 0) { Quest.emit('boss'); G.me.save.merit += 20; for (let k = 0; k < 7; k++) dropLoot(k < 3 ? { ore: k, n: irand(3, 7) } : k < 5 ? { gold: 200 + G.me.lvl * 60 } : { gear: mkGear(pick(['w', 'a', 'c']), G.me.lvl, Math.random() < .3 ? 3 : 2, G.me.fac) }, { x: clamp(G.me.pos.x, -12, 12), z: clamp(G.me.pos.z, -12, 12) }); }
  },
  command(i) { const me = G.me; if (!this.on) return UI.toast('삼합전 중에만 집결 명령을 내릴 수 있습니다.'); if (this.order && GT < this.order.next) return UI.toast(`다음 명령까지 ${Math.ceil(this.order.next - GT)}초`); this.order = { i, f: me.fac, e: GT + 26, next: GT + 14 }; const s = `전원 ${josa(PILLARS[i].name, '으로/로')} 집결!`; UI.chat('명령', me.name, s); Snd.play('order'); FX.column(PILLARS[i].x, PILLARS[i].z, 7, 50, FAC[me.fac].c, 2.2); Bots.list.forEach(b => { if (b.fac === me.fac) b.wpT = 0; }); for (let k = 0; k < 2; k++) later(rand(.7, 2.4), () => Bots.chat(pick(['넵!!', '갑니다', 'ㅇㅋㅇㅋ', '출발~', '뭉쳐요']), me.fac)); },
  end() {
    this.on = false; World.raise(0); this.manual = -1e9; this.doneId = this.clock().on ? this.clock().id : this.doneId; const me = G.me, s = this.score.map(v => Math.round(v)), w = s.indexOf(Math.max(...s)), rk = [0, 1, 2].sort((a, b) => s[b] - s[a]), place = rk.indexOf(me.fac), my = this.my; G.right = w; G.rightEnd = GT + (this.clock().left || 330); if (this.boss && !this.boss.dead) { FX.column(0, 0, 6, 60, FC.white, 1.8); this.boss.remove(); this.boss = null; } Snd.music('field'); Snd.play(w === me.fac ? 'win' : 'lose'); World.nodes.forEach(n => { if (n.kind === 3) { n.t = 0; } });
    const pt = Math.round(my.k * 6 + my.cap * 22 + my.time * .3 + my.boss * 160), rw = { place, pt, exp: 0, gold: 0, ore: 0, merit: 0 }; if (this.joined) { const k = [1.7, 1.15, .85][place]; rw.exp = Math.round(needExp(me.lvl) * .32 * k * (1 + pt / 160)); rw.gold = Math.round((500 + me.lvl * 90) * k * (1 + pt / 200)); rw.ore = Math.round((8 + pt / 14) * k); rw.merit = Math.round(10 * k + pt / 6); me.save.gold += rw.gold; for (let i = 0; i < 3; i++) me.save.ore[i] += rw.ore; me.save.merit += rw.merit; if (place === 0) { me.save.wins++; me.save.item.charm++; rw.charm = 1; Quest.emit('win'); } gainExp(rw.exp); }
    UI.log(`삼합전 종료. ${josa(FAC[w].name, '이/가')} 채굴권을 차지했습니다!`, 'world'); UI.result(s, rk, rw, my); UI.war(false); Bots.warEnd(w); for (let k = 0; k < 6; k++) later(k * .5, () => { const a = rand(TAU), x = Math.cos(a) * 24, z = Math.sin(a) * 24; FX.column(x, z, 1.4, 34, FAC[w].c, 1.4); FX.burst(x, 26, z, { n: 26, v: 12, life: 1.5, s: .8, c: FK[w], tile: TILE.star, g: 5, drag: 1 }); Snd.at('boom', { x, z }, .4); }); this.score = [0, 0, 0]; Save.soon();
  }
};

// ── 퀘스트
const Quest = {
  cur() { const s = G.me.save; return s.q < QUESTS.length ? QUESTS[s.q] : s.rq || (s.rq = this.bounty()); },
  bounty() { const L = G.me.lvl, ty = L < 6 ? 'crab' : L < 9 ? 'manta' : pick(['hound', 'strider', 'hound', 'golem']), n = ty === 'golem' ? 3 : 10; return { n: '현상수배', type: 'kill', mob: ty, need: n, t: `${MOB[ty].n[G.me.fac]} 처치`, say: '게시판에 새 현상금이 붙었다.', exp: Math.round(needExp(L) * .3), gold: 700 + L * 120, ore: [5, 5, 5], rep: 1 }; },
  emit(type, a) { const me = G.me, q = this.cur(), s = me.save; if (!q || s.qd) return; if (q.type === 'kill' ? type !== 'kill' || a !== q.mob : q.type !== type) return; s.qn = Math.min(q.need, s.qn + (typeof a === 'number' ? a : 1)); if (s.qn >= q.need) { s.qd = true; Snd.play('quest'); UI.log(`퀘스트 완료: ${q.n}`, 'gold'); UI.big('퀘스트 완료', q.n, 1.8); } UI.quest(); },
  claim() { const me = G.me, s = me.save, q = this.cur(); if (!s.qd) return; s.gold += q.gold || 0; if (q.item) for (const k in q.item) s.item[k] += q.item[k]; if (q.ore) q.ore.forEach((n, i) => s.ore[i] += n); if (q.gear) { const g = mkGear(q.gear[0], me.lvl + 1, q.gear[1], me.fac); s.bag.push(g); UI.log(`[${RAR[g.r].n}] ${gearName(g)} 획득!`, 'item', RAR[g.r].c); UI.gotGear(g); } UI.log(`보상: ${fmt(q.gold)}솔`, 'loot'); if (q.rep) s.rq = null; else s.q++; s.qn = 0; s.qd = false; Snd.play('coin'); gainExp(q.exp); this.open(); Save.soon(); },
  open(quiet) { const q = this.cur(), me = G.me; if (q.gauge) me.gauge = Math.max(me.gauge, q.gauge); if (q.type === 'upg7' && Object.values(me.save.gear).concat(me.save.bag).some(g => g && g.e >= 7)) { me.save.qn = 1; me.save.qd = true; } UI.quest(); if (!quiet) UI.open('dlg', { n: NPCN[me.fac][0], t: q.n, s: q.say, b: [['바로 출발', () => this.tap()], ['알겠습니다', () => { }]] }); },
  target() { const q = this.cur(), me = G.me, F = FAC[me.fac]; if (me.save.qd) return null; switch (q.type) { case 'gate': { const [x, z] = World.loc(F, 0, 34); return { x, z, r: 3 }; } case 'kill': return { mob: q.mob }; case 'mine': { const n = World.nodes.filter(n => n.kind === me.fac && n.t <= 0).sort((a, b) => distXZ(a, me.pos) - distXZ(b, me.pos))[0]; return n ? { node: n } : null; } case 'mineX': { const n = World.nodes.filter(n => (n.kind !== me.fac) && n.t <= 0).sort((a, b) => distXZ(a, me.pos) - distXZ(b, me.pos))[0]; return n ? { node: n } : null; } case 'war': case 'capture': case 'pk': case 'boss': case 'win': return War.on ? { x: F.gx * .7, z: F.gz * .7, r: 5 } : null; case 'colossus': return null; } return null; },
  tap() { // 퀘스트 줄을 누르면 알아서 간다
    const s = G.me.save, q = this.cur(); if (s.qd) return this.claim(); if (q.type === 'equip') return UI.open('bag'); if (q.type === 'upg' || q.type === 'upg7') return UI.open('forge'); if (q.type === 'colossus') { if (G.me.gauge >= 100) return ult(); return UI.toast('싸우면 거신 게이지가 찹니다.'); } if (['war', 'capture', 'pk', 'boss', 'win'].includes(q.type) && !War.on) return UI.open('war'); Auto.set(true, this.target()); UI.log(`${q.t}: 자동으로 이동합니다.`, 'sys');
  },
  tick() { const q = this.cur(), me = G.me; if (q.type === 'gate' && !me.save.qd && inBase(me.pos) < 0) this.emit('gate'); }
};

// ── 저장: 계정 저장소(db)가 있으면 그곳에, 없으면 이 브라우저에
const Save = {
  KEY: 'trisol-online-v1', t: 0, need: false, db: null, ready: false, busy: false,
  fresh(name, fac) { return { v: 1, name, fac, lvl: 1, exp: 0, gold: 500, ore: [0, 0, 0], item: { hp: 10, ep: 6, charm: 0 }, gear: { w: null, a: null, c: null }, bag: [], q: 0, qn: 0, qd: false, kills: 0, pk: 0, wars: 0, wins: 0, merit: 0, at: Date.now() }; },
  local() { try { const s = JSON.parse(localStorage.getItem(this.KEY)); return s && s.v === 1 && [0, 1, 2].includes(s.fac) && s.item && s.gear ? s : null; } catch (e) { return null; } },
  pack() { const m = G.me, s = m.save; s.lvl = m.lvl; s.exp = m.exp; s.g = Math.round(m.gauge); s.at = Date.now(); return s; },
  soon() { this.need = true; this.t = Math.min(this.t, 1.5); },
  tick(dt) { this.t -= dt; if (this.t > 0) return; this.t = 12; this.write(); },
  write() { if (!G.me || !G.me.save) return; const s = this.pack(); try { localStorage.setItem(this.KEY, JSON.stringify(s)); } catch (e) { } if (this.db && this.ready && !this.busy && (this.need || Date.now() - (this.dbAt || 0) > 45000)) { this.need = false; this.busy = true; this.dbAt = Date.now(); this.db.set(JSON.parse(JSON.stringify(s))).catch(() => { }).finally(() => { this.busy = false; }); } },
  async link(cb) { // 다른 기기에서 하던 캐릭터 찾기
    try { const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; this.db = db.doc('data/users/' + id + '/save'); const s = await this.db.get(); if (s.metadata && s.metadata.fromCache && !s.exists) return; this.ready = true; if (s.exists) { const d = JSON.parse(JSON.stringify(s.data())); if (d.v === 1 && [0, 1, 2].includes(d.fac) && d.item && d.gear) cb(d); } } catch (e) { }
  }
};
