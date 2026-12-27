'use strict';
// 괴수와 AI 전사의 판단
const inBase = p => FAC.findIndex(f => Math.hypot(p.x - f.x, p.z - f.z) < 29);
// 분화구 둘레산을 넘지 않고 길목으로 돌아가는 경유점
function route(p, g) {
  const r0 = Math.hypot(p.x, p.z), r1 = Math.hypot(g.x, g.z); if ((r0 > 80) === (r1 > 66) && !(r0 > 60 && r0 < 82)) return g; if (r0 < 62 && r1 < 62) return g;
  const ref = r0 > 58 ? p : g, a = Math.atan2(ref.z, ref.x); let b = FAC[0], bd = 9; for (const f of FAC) { const d = Math.abs(angDiff(a, f.a)); if (d < bd) { bd = d; b = f; } } const out = r1 > r0, gx = Math.cos(b.a) * (out ? 88 : 60), gz = Math.sin(b.a) * (out ? 88 : 60); const pa = Math.atan2(p.z, p.x), al = Math.abs(angDiff(pa, b.a));
  if (al * r0 < 9) return Math.hypot(p.x - gx, p.z - gz) < 8 ? g : { x: gx, z: gz }; return { x: Math.cos(b.a) * (r0 > 66 ? 90 : 56), z: Math.sin(b.a) * (r0 > 66 ? 90 : 56) };
}
function go(a, g, stop = 1) { // 목표로 걷는다. 도착하면 true
  if (distXZ(a.pos, g) < stop) { a.mx = a.mz = 0; return true; } const w = route(a.pos, g); let dx = w.x - a.pos.x, dz = w.z - a.pos.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  if (a.bump) { a.bumpT = (a.bumpT || 0) + .1; if (a.bumpT > .15 && !(a.sideT > 0)) { a.sideT = .7; a.side = Math.random() < .5 ? 1 : -1; } } else a.bumpT = 0; if (a.sideT > 0) { a.sideT -= .1; const s = a.side; [dx, dz] = [dx * .35 - dz * s, dz * .35 + dx * s]; } a.mx = dx; a.mz = dz; return false;
}

const Mobs = {
  spawn() { for (let f = 0; f < 3; f++) CAMPS.forEach(([t, r, da, lv, n], ci) => { const a = FAC[f].a + da, cx = Math.cos(a) * r, cz = Math.sin(a) * r; for (let i = 0; i < n; i++) { const q = i / n * TAU, d = n > 1 ? 5 + (i % 2) * 4 : 0, m = new Actor({ kind: 'mob', type: t, m: MOB[t], pal: f, fac: 3, lvl: lv + (i % 2), base: lv, name: MOB[t].n[f], x: cx + Math.cos(q) * d, z: cz + Math.sin(q) * d, elite: !!MOB[t].elite, big: 1 + (i % 3) * .07 }); m.home = { x: m.pos.x, z: m.pos.z }; m.camp = ci; m.wt = rand(4); m.yaw = m.ty = rand(TAU); } }); },
  scale(m) { const L = G.me ? G.me.lvl : 1; if (m.base >= 7) m.lvl = Math.max(m.base + (m.id % 2), L - 3 + (m.id % 3)); },
  think(m, dt) {
    if (m.dead) { if (GT > m.respawn) { m.dead = false; m.pos.set(m.home.x, World.h(m.home.x, m.home.z), m.home.z); this.scale(m); m.stats(); m.hp = m.maxHp; m.down = 0; m.tg = null; if (m.rig) { m.rig.u.uDis.value = 0; m.rig.g.visible = true; } if (m.vis) FX.burst(m.pos.x, m.pos.y + .6, m.pos.z, { n: 8, v: 2, life: .7, s: .5, c: FK[m.pal], up: 2 }); } return; }
    if (m.stun > 0) { m.mx = m.mz = 0; return; } m.tk = (m.tk || 0) - dt; const t = m.tg, ag = m.m.agg;
    if (m.tk <= 0) { m.tk = .4 + rand(.2); if (t && (t.dead || t.gone || t.hidden || distXZ(m.pos, m.home) > 34 || inBase(t.pos) >= 0)) { m.tg = null; m.ret = true; } if (!m.tg && !m.ret && ag) { let b = null, bd = ag; for (const e of G.actors) if (e.human && !e.dead && !e.hidden && !e.npc && e.kind !== 'remote') { const d = distXZ(e.pos, m.pos); if (d < bd && inBase(e.pos) < 0) { bd = d; b = e; } } if (b) { m.tg = b; if (b === G.me) Snd.at('growl', m.pos, .6); } } }
    if (m.ret) { if (go(m, m.home, 2)) { m.ret = false; m.wt = 2; } return; }
    if (m.tg) {
      const q = m.tg, d = distXZ(m.pos, q.pos), R = m.m.rng + q.rad; if (d > R) { const k = 1 / (d || 1); m.mx = (q.pos.x - m.pos.x) * k; m.mz = (q.pos.z - m.pos.z) * k; } else { m.mx = m.mz = 0; m.face(q.pos); if (m.m.shot && d < 3.4) { m.mx = -(q.pos.x - m.pos.x) / d * .6; m.mz = -(q.pos.z - m.pos.z) / d * .6; }
        if (m.acd <= 0) { m.acd = m.m.asp * rand(.9, 1.2); m.play(m.m.act); m.lockT = CLIPS[m.m.act].hit + .1; const h = CLIPS[m.m.act].hit; if (m.elite) { const p = { x: m.pos.x + Math.sin(m.ty) * 2.4, z: m.pos.z + Math.cos(m.ty) * 2.4 }; FX.decal('tele', p.x, p.z, 3.8, FC.red, h, .9); later(h, () => { if (m.dead) return; for (const e of foes(m, p, 3.8)) { hurt(m, e, 1.5); push(e, m.pos, 8); } FX.boom(p.x, World.h(p.x, p.z), p.z, 1.9, m.pal); quake(p, .6); Snd.at('stomp', p); }); } else if (m.m.shot) later(h, () => { if (!m.dead && m.tg) shoot(m, m.tg, { mul: 1, k: 'spit', v: 15, s: .75, dy: .3, life: 1.4 }); }); else later(h, () => { if (!m.dead && m.tg && distXZ(m.pos, m.tg.pos) < R + 1.4) { if (hurt(m, m.tg, 1)) { FX.hit(m.tg.chest(), 3); Snd.at('thud', m.pos, .6); } } }); } }
      return;
    }
    m.wt -= dt; if (m.wt <= 0) { m.wt = rand(3, 8); m.wg = Math.random() < .6 ? { x: m.home.x + rand(-7, 7), z: m.home.z + rand(-7, 7) } : null; } if (m.wg) { if (go(m, m.wg, 1)) m.wg = null; else { m.mx *= .45; m.mz *= .45; } } else m.mx = m.mz = 0;
  }
};

const Bots = {
  list: [], chatT: 3, sayT: {},
  init(fac, lvl) {
    const names = BOTN.slice().sort(() => Math.random() - .5), mk = (f, o) => { const F = FAC[f], b = new Actor({ kind: 'bot', fac: f, lvl: 1, name: names.pop(), guild: Math.random() < .7 ? pick(GUILD) : '', x: F.x + rand(-9, 9), z: F.z + rand(-6, 14), enh: Math.random() < .3 ? irand(3, 7) : 0, tk: rand(.4), ...o }); b.war = true; this.list.push(b); return b; };
    for (let f = 0; f < 3; f++) for (let i = 0; i < 8; i++) { if (f === fac && i === 7) continue; const b = mk(f, { slot: i }); b.lvl = f === fac ? Math.max(1, lvl + irand(-1, 3)) : Math.max(1, lvl + irand(-1, 2)); b.stats(); b.hp = b.maxHp; this.job(b, f === fac); if (f === fac && i < 4) { const [x, z] = World.loc(FAC[f], rand(-7, 7), rand(14, 40)); b.pos.set(x, World.h(x, z), z); } }
    // 노점상: 바닥에 앉아 있는 사람들
    for (let i = 0; i < 4; i++) { const [x, z] = World.loc(FAC[fac], [-7.6, -5.4, 7.2, 9.4][i], [15, 18.4, 21, 17][i]), b = mk(fac, { stall: SAY.shop[i * 2 % 7], war: false }); b.pos.set(x, World.h(x, z), z); b.sit = true; b.sitK = 1; b.yaw = b.ty = FAC[fac].ry + rand(-.4, .4); b.war = false; b.lvl = irand(3, 12); b.stats(); b.hp = b.maxHp; }
    ['교관', '강화', '상점'].forEach((t, i) => { const F = FAC[fac], [x, z] = i === 0 ? F.tutor : i === 1 ? F.smith : F.seller, n = new Actor({ kind: 'npc', npc: ['tutor', 'smith', 'seller'][i], fac, lvl: 60, name: NPCN[fac][i], title: t, x, z }); n.yaw = n.ty = Math.atan2(FAC[fac].spawn[0] - x, FAC[fac].spawn[1] - z); });
  },
  job(b, ally) { // 평상시 할 일
    b.tg = null; b.goal = null; b.hidden = false; if (b.stall) return; if (!ally) { b.mode = b.slot < 3 ? 'roam' : 'off'; b.hidden = b.mode === 'off'; if (b.hidden) { b.pos.set(FAC[b.fac].x, 5, FAC[b.fac].z); } return; } b.mode = ['hunt', 'hunt', 'hunt', 'hunt', 'mine', 'town', 'hunt', 'mine'][b.slot]; b.camp = b.slot < 3 ? b.slot % 2 : b.slot === 3 ? 2 : Math.min(4, 2 + (b.slot % 3));
  },
  nearest(b, R, f) { let r = null, d0 = R; for (const e of G.actors) if (!e.dead && !e.gone && !e.hidden && f(e)) { const d = distXZ(e.pos, b.pos); if (d < d0) { d0 = d; r = e; } } return r; },
  fight(b, dt) { // 대상과 거리를 맞추며 싸운다
    const t = b.tg, d = distXZ(b.pos, t.pos), R = reach(b) + t.rad; const ranged = b.fac !== 0 && b.col <= 0; if (d > R * .92) { const g = { x: t.pos.x, z: t.pos.z }; go(b, g, .5); } else { b.face(t.pos); if (ranged) { b.stT = (b.stT || 0) - .12; if (b.stT < 0) { b.stT = rand(.6, 1.6); b.strafe = pick([-1, 1, 0]); } const k = 1 / (d || 1), nx = (t.pos.x - b.pos.x) * k, nz = (t.pos.z - b.pos.z) * k, back = d < R * .45 ? -.8 : 0; b.mx = -nz * b.strafe * .6 + nx * back; b.mz = nx * b.strafe * .6 + nz * back; } else b.mx = b.mz = 0; basic(b); }
    if (b.col > 0) { if (b.cd[4] <= 0 && d < 9) cast(b, 0); else if (b.cd[5] <= 0 && d < 28) cast(b, 1); return; }
    if (Math.random() < .16 && t.hp > b.atk * .8) { const i = irand(0, 3), s = SKILL[b.fac][i]; if (b.cd[i] <= 0) { if (s.self ? (i === 2 ? d < 12 : i === 3 ? b.hp < b.maxHp * .7 || d < 8 : d < 5) : d < s.rng) { if (cast(b, i)) b.cd[i] *= b === G.me ? 1 : 1.5; } } }
  },
  think(b, dt) {
    if (b.dead) { if (b !== G.me && GT > b.respawn) this.revive(b); return; } if (b.hidden) return; b.tk -= dt; if (b.tk > 0) return; b.tk = .11 + rand(.03); if (b.stun > 0) { b.mx = b.mz = 0; return; } if (b.stall) { b.sit = true; return; }
    if (b.tg && (b.tg.dead || b.tg.gone || b.tg.hidden || distXZ(b.tg.pos, b.pos) > 32 || !hostile(b, b.tg))) b.tg = null;
    if (War.on && b.war) return this.warThink(b); if (b.after > GT) { // 전쟁 직후 채굴
      if (G.right === b.fac) { const n = World.nodes[World.nodes.length - 1 - b.slot % 6]; if (go(b, n, 2.6)) Mine.start(b, n); return; } b.after = 0; }
    if (b.tg) { this.fight(b, dt); if (b.hp < b.maxHp * .3 && !b.tg.human && Math.random() < .02) { b.tg = null; b.rest = GT + rand(4, 8); } return; }
    if (b.rest > GT) { b.mx = b.mz = 0; b.sit = GT - b.combat > 2; return; } b.sit = false;
    if (b.mode === 'hunt') { const c = CAMPS[b.camp], a = FAC[b.fac].a + c[2], g = { x: Math.cos(a) * c[1], z: Math.sin(a) * c[1] }; if (distXZ(b.pos, g) > 15) { go(b, g, 6); return; } if (b.wait > GT) { b.mx = b.mz = 0; return; } const m = this.nearest(b, 20, e => e.kind === 'mob' && e.type === c[0] && (!e.tg || e.tg === b) && G.me.tg !== e); if (m) { b.tg = m; b.wait = GT + (b.camp < 2 ? rand(9, 17) : rand(4, 9)); } else if (Math.random() < .03) { b.rest = GT + rand(3, 7); } else if (!b.goal || go(b, b.goal, 1.5)) b.goal = { x: g.x + rand(-9, 9), z: g.z + rand(-9, 9) }; }
    else if (b.mode === 'mine') { const L = World.nodes.filter(n => n.kind === b.fac && n.rich === 1); if (!b.node || b.node.t > 0) b.node = pick(L.filter(n => n.t <= 0).concat(L[0])); if (go(b, b.node, 2.5)) Mine.start(b, b.node); }
    else if (b.mode === 'town') { if (b.wait > GT) { b.mx = b.mz = 0; b.sit = b.lazy; return; } b.sit = false; if (!b.goal) { const F = FAC[b.fac], [x, z] = pick([F.forge, F.shop, F.spawn, World.loc(F, rand(-12, 12), rand(-2, 18))]); b.goal = { x: x + rand(-2, 2), z: z + rand(-2, 2) }; } if (go(b, b.goal, 1.6)) { b.goal = null; b.wait = GT + rand(3, 10); b.lazy = Math.random() < .4; } }
    else if (b.mode === 'roam') { const e = this.nearest(b, 20, q => q.human && !q.npc && q.fac !== b.fac && inBase(q.pos) < 0); if (e && Math.random() < .5) { b.tg = e; return; } if (!b.goal || go(b, b.goal, 3)) { const n = pick(World.nodes.filter(q => q.kind === 3 || q.rich === 2)); b.goal = { x: n.x + rand(-4, 4), z: n.z + rand(-4, 4) }; } }
  },
  warThink(b) {
    const boss = War.boss; if (Math.random() < .012 && b.gaugeW > 100 && b.col <= 0 && !b.tg?.npc && b.tg) { b.gaugeW = 0; b.colossus(); this.say(b, pick(['거신 간다!!', '비켜라!!!', '지금이다!!'])); } b.gaugeW = (b.gaugeW ?? rand(-20, 60)) + .22;
    if (b.wpT === undefined || GT > b.wpT) { b.wpT = GT + rand(9, 18); b.onBoss = boss && !boss.dead && Math.random() < .4; const o = War.order && War.order.f === b.fac && GT < War.order.e; if (o && Math.random() < .85) { b.wp = War.order.i; b.wpT = GT + 6; b.onBoss = false; } else { let s = -9; PILLARS.forEach((P, i) => { const v = (P.own === b.fac ? 0 : 1.1) + rand(1.4) - distXZ(b.pos, P) / 70 + (b.slot % 3 === i ? .5 : 0); if (v > s) { s = v; b.wp = i; } }); } }
    if (b.onBoss && boss && !boss.dead) { b.tg = boss; this.fight(b); return; } const P = PILLARS[b.wp], dP = distXZ(b.pos, P); if (!b.tg || b.tg.kind === 'mob' || Math.random() < .04) { const e = this.nearest(b, dP < 16 ? 19 : 12, q => q.human && !q.npc && q.fac !== b.fac && q.kind !== 'pet'); if (e) b.tg = e; }
    if (b.tg && (dP < 24 || distXZ(b.tg.pos, b.pos) < 9)) { this.fight(b); return; } if (go(b, { x: P.x + Math.cos(b.slot * 2.4) * 4.4, z: P.z + Math.sin(b.slot * 2.4) * 4.4 }, 2)) b.face(P);
  },
  revive(b, at) { b.dead = false; b.down = 0; b.hp = b.maxHp; b.ep = b.maxEp; b.tg = null; b.goal = null; b.inv = 2.5; b.wpT = 0; b.dots.length = 0; const F = FAC[b.fac]; let x, z; if (War.on && b.war) { x = F.gx + rand(-5, 5); z = F.gz + rand(-5, 5); } else { x = F.spawn[0] + rand(-4, 4); z = F.spawn[1] + rand(-4, 4); } b.pos.set(x, World.h(x, z), z); b.vx = b.vz = 0; if (b.rig) b.rig.g.visible = true; if (b.vis) FX.column(x, z, 1, 9, FAC[b.fac].c, .9); },
  warStart() { const me = G.me; this.list.forEach(b => { if (!b.war) return; b.lvl = Math.max(1, me.lvl + irand(-2, 2)); b.stats(); b.hp = b.maxHp; b.hidden = false; b.wpT = undefined; b.tg = null; b.sit = false; b.rest = 0; b.gaugeW = rand(-20, 70); if (b.fac !== me.fac || distXZ(b.pos, me.pos) > 40 || b.dead) this.revive(b); else later(rand(2, 6), () => { if (War.on && distXZ(b.pos, me.pos) > 45) this.revive(b); }); }); for (let i = 0; i < 6; i++) later(rand(.5, 6), () => this.chat(pick(SAY.war), me.fac)); },
  warEnd(win) { const me = G.me; this.list.forEach(b => { if (!b.war) return; b.tg = null; b.col = Math.min(b.col, .1); b.after = GT + 45 + rand(8); if (b.fac === win && b.vis) { b.play('win'); b.lockT = 1.6; } later(46 + rand(14), () => { if (!War.on) { this.job(b, b.fac === me.fac); if (b.fac === me.fac && distXZ(b.pos, me.pos) > 60) this.revive(b); } }); }); for (let i = 0; i < 5; i++) later(rand(1, 7), () => this.chat(pick(win === me.fac ? SAY.win : SAY.lose), me.fac)); },
  say(b, s) { b.bub = s; b.bubT = GT + 3.6; if (G.me && b.fac === G.me.fac && distXZ(b.pos, G.me.pos) < 55) UI.chat('일반', b.name, s); },
  chat(s, f) { const c = this.list.filter(b => b.fac === f && !b.hidden && !b.dead && !b.stall); if (!c.length) return; const me = G.me, nr = c.filter(b => distXZ(b.pos, me.pos) < 50); const b = pick(nr.length ? nr : c); if (nr.length) this.say(b, s); else UI.chat('세력', b.name, s); },
  cheer() { for (let i = 0; i < 2; i++) later(rand(.8, 3), () => this.chat(pick(SAY.grats), G.me.fac)); },
  tick(dt) { // 쉴 새 없이 올라가던 그 채팅창
    this.chatT -= dt; if (this.chatT > 0) return; this.chatT = War.on ? rand(1.6, 4) : rand(3.4, 8.5); const me = G.me, r = Math.random(); if (War.on) return this.chat(pick(SAY.war), me.fac); if (r < .5) this.chat(pick(me.pos && World.zone(me.pos.x, me.pos.z).home ? SAY.idle : SAY.hunt.concat(SAY.idle)), me.fac); else if (r < .68) UI.chat('외치기', pick(this.list).name, pick(SAY.trade)); else if (r < .93) UI.chat('외치기', pick(this.list).name, pick(SAY.world)); else { const n = irand(7, 9), b = pick(this.list); UI.log(`${b.name}님이 +${n} 강화에 성공했습니다!`, 'world'); }
  }
};
// 꽃벌
function petAI(p) { const o = p.owner; if (p.dead) return; if (GT > p.end || o.dead || o.gone) { p.hp = 0; die(p, p); later(2, () => p.gone || p.remove()); return; } let t = o.tg && !o.tg.dead && hostile(o, o.tg) && distXZ(o.tg.pos, o.pos) < 22 ? o.tg : null; if (!t) t = Bots.nearest(p, 11, e => hostile(o, e) && (e.tg === o || e.human)); if (t) { const d = distXZ(p.pos, t.pos); if (d > 1.5 + t.rad) { p.mx = (t.pos.x - p.pos.x) / d; p.mz = (t.pos.z - p.pos.z) / d; } else { p.mx = p.mz = 0; p.face(t.pos); if (p.acd <= 0) { p.acd = .85; if (hurt(p, t, .46)) FX.hit(t.chest(), 1); Snd.at('sting', p.pos, .35); } } } else { const a = GT * 1.4 + p.k * 2.1, x = o.pos.x + Math.cos(a) * 2, z = o.pos.z + Math.sin(a) * 2, d = Math.hypot(x - p.pos.x, z - p.pos.z); const k = Math.min(1, d * .5) / (d || 1); p.mx = (x - p.pos.x) * k; p.mz = (z - p.pos.z) * k; } }

// ── 채굴
const Mine = {
  start(a, n) { // 채굴기를 세운다
    if (a.drill || n.t > 0 || a.dead) return false; const an = Math.atan2(a.pos.x - n.x, a.pos.z - n.z), x = n.x + Math.sin(an + .5) * 1.9, z = n.z + Math.cos(an + .5) * 1.9, r = new Rig(defOf('drill', defDrill), 1.05); r.g.position.set(x, World.h(x, z), z); r.g.rotation.y = an; Engine.S.add(r.g); a.drill = { a, n, r, t: 0, k: 0, x, z }; G.drills.push(a.drill); if (a === G.me) { UI.log('채굴기를 세웠습니다. 곁을 지키세요.', 'sys'); } Snd.at('drillon', a.pos, .8); FX.dust(x, z, 1); return true;
  },
  stop(d, why) { Engine.S.remove(d.r.g); d.r.dispose(); d.a.drill = null; G.drills.splice(G.drills.indexOf(d), 1); FX.dust(d.x, d.z, .8); if (d.a === G.me && why) UI.log(why, 'sys'); },
  update(dt) {
    for (const d of G.drills.slice()) {
      const a = d.a, me = a === G.me; d.t += dt; d.r.g.visible = distXZ(d, G.me.pos) < 110; if (d.r.g.visible) { ANIM.drill(d.r, { t: GT }); d.r.apply(); if (Math.random() < dt * 14) FX.burst(d.x, d.r.g.position.y + .1, d.z, { n: 2, v: 4, life: .5, s: .16, c: d.n.kind === 3 ? [FC.fire[0], FC.green[0], FC.blue[0]] : FK[d.n.kind], tile: TILE.streak, st: .1, g: 12, up: 4 }); if (me && Math.random() < dt * 5) Snd.play('drill'); }
      if (a.dead || a.gone || distXZ(a.pos, d) > 15) { this.stop(d, '채굴기에서 멀어져 채굴이 멈췄습니다.'); continue; } if (d.t < 1.15 * (d.k + 1)) continue; d.k++;
      if (me) { const s = G.me.save, w = G.right === a.fac ? 3 : 1, k = d.n.kind === 3 ? irand(0, 2) : d.n.kind, n = Math.max(1, Math.round(d.n.rich * rand(.6, 1.3))) * w; s.ore[k] += n; UI.log(`${ORE[k].n} ${n}개 채굴${w > 1 ? ' (채굴권 3배)' : ''}`, 'loot'); Tags.nums.length < 40 && Tags.num({ x: d.x, y: d.r.g.position.y, z: d.z }, 2, n, 4); Quest.emit('mine', n); if (k !== a.fac) Quest.emit('mineX', n); Snd.play('ore'); UI.dirty = true; }
      if (d.k >= 10) { d.n.t = 24; this.stop(d, '광맥이 말랐습니다. 잠시 뒤 다시 자랍니다.'); if (a.kind === 'bot') a.rest = GT + rand(3, 9); }
    }
  },
  near(a) { let b = null, d0 = 4.2; for (const n of World.nodes) if (n.t <= 0) { const d = distXZ(n, a.pos); if (d < d0) { d0 = d; b = n; } } return b; }
};

// ── 오토마우스: 그 시절엔 걸리면 정지였다
const Auto = {
  on: false, goal: null,
  set(v, goal) { this.on = v; this.goal = v ? goal || null : null; if (!v && G.me) { G.me.mx = G.me.mz = 0; } UI.auto(v); },
  think(me, dt) {
    if (!this.on || me.dead) return; me.tk = (me.tk || 0) - dt; if (me.tk > 0) return; me.tk = .1; if (me.stun > 0) return; if (me.hp < me.maxHp * .45) use('hp'); if (me.ep < me.maxEp * .25) use('ep'); if (me.tg && (me.tg.dead || me.tg.gone || me.tg.hidden || !hostile(me, me.tg) && me.tg.kind !== 'remote')) me.tg = null;
    if (War.on && Math.hypot(me.pos.x, me.pos.z) < 82) { if (me.gauge >= 100) ult(); return Bots.warThink.call(Bots, me); }
    const l = G.loot.find(q => !q.got && q.t > .5 && distXZ(q, me.pos) < 9); if (l && (!me.tg || !me.tg.tg)) { go(me, l, .5); return; } if (me.drill) { if (me.tg) Bots.fight(me); else { const e = Bots.nearest(me, 10, q => q.tg === me); if (e) me.tg = e; else me.mx = me.mz = 0; } return; }
    const q = Quest.cur(), g = this.goal || (q ? Quest.target() : null); if (me.tg) { if (me.gauge >= 100 && (me.tg.elite || me.tg.human)) ult(); Bots.fight(me); return; } const th = Bots.nearest(me, 14, e => e.tg === me && hostile(me, e)); if (th) { me.tg = th; return; } if (me.hp < me.maxHp * .35 && GT - me.combat > 1.5) { me.sit = true; me.mx = me.mz = 0; return; } if (me.sit && me.hp < me.maxHp * .92) return; me.sit = false;
    if (g && g.node) { if (go(me, g.node, 2.6)) { if (!Mine.start(me, g.node)) this.goal = null; } return; } if (g && g.x !== undefined && !g.mob) { if (go(me, g, g.r || 2.5)) { me.mx = me.mz = 0; g.done && g.done(); if (this.goal) this.set(false); } return; }
    const ty = g && g.mob, L = me.lvl, m = this.find(me, ty, L); if (m) { if (distXZ(m.pos, me.pos) > 16) go(me, m.pos, 9); else { me.tg = m; } } else { const c = CAMPS.find(q => q[0] === (ty || 'crab')), a = FAC[me.fac].a + c[2]; go(me, { x: Math.cos(a) * c[1], z: Math.sin(a) * c[1] }, 5); }
  },
  find(me, ty, L) { let b = null, bs = 1e9; for (const e of G.actors) { if (e.kind !== 'mob' || e.dead || e.pal !== me.fac || (ty ? e.type !== ty : e.lvl > L + 3 || (e.elite && L < e.lvl))) continue; const s = distXZ(e.pos, me.pos) + (e.tg && e.tg !== me ? 14 : 0) + (ty ? 0 : Math.max(0, L - e.lvl) * 9); if (s < bs) { bs = s; b = e; } } return b; }
};
