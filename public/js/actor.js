'use strict';
// 캐릭터, 전투, 아이템 바닥 드롭
const G = { me: null, actors: [], loot: [], shots: [], drills: [], defs: {}, shake: 0, stop: 0, right: -1, rightEnd: 0 };
let UID = 1;
const defOf = (k, f) => G.defs[k] || (G.defs[k] = f());

class Actor {
  constructor(o) {
    this.id = UID++; this.pos = new V3(); this.vx = this.vz = 0; this.yaw = 0; this.ty = 0; this.mx = this.mz = 0; this.lvl = 1; this.fac = 3; this.dead = false; this.tg = null; this.w = 0; this.ph = rand(TAU); this.seed = rand(20); this.act = null; this.at = 0; this.asl = 1; this.acd = 0; this.combo = 0; this.cd = [0, 0, 0, 0, 0, 0]; this.stun = this.root = this.slow = this.inv = 0; this.shield = 0; this.dots = []; this.combat = -99; this.turn = 0; this.down = 0; this.sit = false; this.sitK = 0; this.col = 0; this.buff = {}; this.dmgBy = new Map(); this.vis = false; this.flash = 0; this.kx = this.kz = 0; this.gauge = 0; this.ep = 100; this.maxEp = 100; this.crit = .08; this.vamp = 0; this.cdr = 0; this.slot = 0; this.hidden = false;
    Object.assign(this, o); if (o.x !== undefined) this.pos.set(o.x, World.h(o.x, o.z), o.z); this.stats(); this.hp = this.maxHp; G.actors.push(this);
  }
  get human() { return this.kind !== 'mob' && this.kind !== 'boss' && this.kind !== 'pet'; }
  stats() {
    const L = this.lvl, f = this.maxHp ? this.hp / this.maxHp : 1;
    if (this.kind === 'mob') { const m = this.m; this.maxHp = Math.round((92 + 43 * L) * m.hp); this.atk = (12 + 5.3 * L) * m.atk; this.def = 4 + 1.8 * L; this.spd = m.spd; this.rad = m.r; this.ht = m.h; }
    else if (this.kind === 'boss') { this.rad = 4; this.ht = 9; this.spd = 0; this.def = 10 + 2 * L; this.atk = 20 + 7 * L; }
    else if (this.kind === 'pet') { this.maxHp = 40 + 14 * L; this.spd = 9; this.rad = .4; this.ht = 1.8; this.def = 0; }
    else {
      const k = FKIT[this.fac], g = this.gear ? gearSum(this.gear) : { w: 4.6 * L * 1.12, hp: 15 * L, d: 1.9 * L, o: {} }; this.maxHp = Math.round((180 + 46 * L + g.hp) * k.hp * (1 + (g.o.hp || 0) / 100)); this.atk = (22 + 6.2 * L + g.w) * k.atk * (1 + (g.o.atk || 0) / 100); this.def = (6 + 2.4 * L + g.d) * k.dfm; this.crit = .08 + (g.o.crit || 0) / 100; this.vamp = (g.o.vamp || 0) / 100; this.cdr = (g.o.cdr || 0) / 100; this.xp = 1 + (g.o.exp || 0) / 100; this.spd = k.spd * (1 + (g.o.spd || 0) / 100); this.maxEp = 100 + L * 3; this.rad = .6; this.ht = 2.3; this.rng = k.rng; if (this.kind === 'bot') { this.atk *= .95; }
    }
    if (this.hp !== undefined) this.hp = Math.min(this.maxHp, Math.max(this.dead ? 0 : 1, Math.round(f * this.maxHp)));
  }
  rigUp() {
    if (this.rig) return; let d, sc = 1; if (this.kind === 'mob') { d = defOf(this.type, this.m.def); sc = this.m.sc * (this.big || 1); this.anim = this.m.anim; } else if (this.kind === 'boss') { d = defOf('meridian', defMeridian); this.anim = 'meridian'; } else if (this.kind === 'pet') { d = defOf('bee', defBee); this.anim = 'bee'; sc = 1.15; } else { const k = FKIT[this.fac]; d = defOf('f' + this.fac, k.def); this.anim = k.anim; }
    this.rig = this.body = new Rig(d, sc, this.kind === 'mob' ? this.pal : 0); Engine.S.add(this.rig.g); this.rig.g.position.copy(this.pos); this.glow(); if (this.col > 0 && this.giant) { this.body.g.visible = false; this.rig = this.giant; }
  }
  glow() { // 강화 단계에 따른 무기 광채
    if (!this.body) return; const e = this.enh || 0, u = this.body.u; u.uWG.value = e < 3 ? 0 : e < 5 ? .35 : e < 7 ? .7 : e < 9 ? 1.05 : 1.5; u.uWC.value.set(e < 5 ? '#cfe4ff' : e < 7 ? '#5aa8ff' : e < 9 ? '#c06aff' : '#ffb030');
  }
  drop() { for (const r of [this.body, this.giant]) if (r) { Engine.S.remove(r.g); r.dispose(); } this.body = this.giant = this.rig = null; }
  remove() { this.drop(); this.gone = true; const i = G.actors.indexOf(this); if (i >= 0) G.actors.splice(i, 1); if (this.pets) this.pets.forEach(p => p.gone || p.remove()); }
  play(a, k = 1) { this.act = a; this.at = 0; this.asl = k; }
  can() { return !this.dead && this.stun <= 0 && !this.leap; }
  face(t) { this.ty = Math.atan2(t.x - this.pos.x, t.z - this.pos.z); }
  chest(o) { return (o || new V3()).set(this.pos.x, this.pos.y + (this.col > 0 ? 3 : this.ht * .55), this.pos.z); }
  update(dt) {
    const near = this.near = this.vis; if (this.dead) { this.down = Math.min(1, this.down + dt * 2.2); this.deadT += dt; if (this.kind === 'mob' || this.kind === 'pet') { if (this.rig) this.rig.u.uDis.value = smooth(.7, 1.9, this.deadT); if (this.deadT > 2 && this.rig) this.rig.g.visible = false; } this.pose(dt); return; }
    for (const k of ['stun', 'root', 'slow', 'inv', 'acd']) if (this[k] > 0) this[k] -= dt; for (let i = 0; i < 6; i++) if (this.cd[i] > 0) this.cd[i] -= dt; if (this.shield > 0 && (this.shT -= dt) <= 0) this.shield = 0;
    if (this.col > 0 && (this.col -= dt) <= 0) this.endColossus();
    for (let i = 0; i < this.dots.length; i++) { const d = this.dots[i]; d.t -= dt; d.n -= dt; if (d.n <= 0) { d.n += .5; hurt(d.src, this, d.mul, { dot: true, sure: true, f: d.f }); if (this.dead) return; } if (d.t <= 0) this.dots.splice(i--, 1); }
    const calm = GT - this.combat > 5; if (this.human) { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * (this.sitK > .8 ? .075 : calm ? .012 : .002) * dt); this.ep = Math.min(this.maxEp, this.ep + this.maxEp * (this.sitK > .8 ? .1 : .032) * dt); if (this.hp >= this.maxHp && this.dmgBy.size) this.dmgBy.clear(); } else if (this.kind === 'mob' && this.home && !this.tg && calm) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .1 * dt);
    this.sitK = damp(this.sitK, this.sit ? 1 : 0, 7, dt);
    if (this.leap) { const l = this.leap; l.t += dt; const f = Math.min(1, l.t / l.d); this.pos.x = lerp(l.x0, l.x1, f); this.pos.z = lerp(l.z0, l.z1, f); this.pos.y = World.h(this.pos.x, this.pos.z) + Math.sin(f * PI) * l.h; if (f >= 1) { this.leap = null; l.f && l.f(); } this.yaw = dampAng(this.yaw, this.ty, 16, dt); this.pose(dt); return; }
    let mx = this.mx || 0, mz = this.mz || 0; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; } const lock = this.act && this.at < this.lockT ? (this.col > 0 ? .15 : .28) : 1, run = this.human && calm && this.kind !== 'pet' && m > .5 && this.col <= 0 ? (this.runT = Math.min(1, (this.runT || 0) + dt * .5)) : (this.runT = 0), sp = this.spd * (this.stun > 0 || this.root > 0 || this.sit ? 0 : 1) * (this.slow > 0 ? .55 : 1) * lock * (1 + .42 * run) * (this.col > 0 ? .92 : 1);
    this.vx = damp(this.vx, mx * sp, 13, dt); this.vz = damp(this.vz, mz * sp, 13, dt); this.kx *= Math.exp(-7 * dt); this.kz *= Math.exp(-7 * dt); let v = Math.hypot(this.vx, this.vz);
    if (v > .03 || Math.abs(this.kx) + Math.abs(this.kz) > .05) { this.pos.x += (this.vx + this.kx) * dt; this.pos.z += (this.vz + this.kz) * dt; this.bump = World.collide(this.pos, this.col > 0 ? 1.4 : Math.min(this.rad, .9)); }
    if (this.kind === 'remote') { const ox = this.pos.x, oz = this.pos.z, q = GT - (this.nt || 0), L = q < .42 ? Math.min(q, .2) : 0, tx = this.nx + (this.nvx || 0) * L, tz = this.nz + (this.nvz || 0) * L; if (Math.hypot(tx - ox, tz - oz) > 14) { this.pos.x = this.nx; this.pos.z = this.nz; } else { this.pos.x = damp(ox, tx, 9, dt); this.pos.z = damp(oz, tz, 9, dt); } v = Math.min(12, Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, .001)); if (!this.act || v > 1) this.ty = this.nyaw; }
    if (m > .1 && lock > .9) this.ty = Math.atan2(mx, mz); const d = angDiff(this.yaw, this.ty); this.yaw = dampAng(this.yaw, this.ty, this.kind === 'mob' ? 7 : 12, dt); this.turn = damp(this.turn, clamp(d * 1.4, -1, 1) * Math.min(1, v / 4), 6, dt);
    const gy = World.h(this.pos.x, this.pos.z); this.pos.y = near ? damp(this.pos.y, gy, 22, dt) : gy; if (this.pos.y < gy - .3) this.pos.y = gy; this.w = damp(this.w, clamp(v / (this.spd || 1) * 1.1, 0, 1), 9, dt); const ph0 = this.ph; this.ph += v * dt * (this.col > 0 ? .62 : this.kind === 'mob' ? this.m.st : this.fac === 1 ? 1.62 : 1.75) * (this.kind === 'mob' && this.m.sc ? 1 / this.m.sc : 1); if (this.human && near && v > 1 && (this.ph / PI | 0) !== (ph0 / PI | 0)) { if (this.col > 0) Snd.at('stomp', this.pos, this === G.me ? .7 : .5); else if (this.fac !== 2) Snd.at('step', this.pos, (this === G.me ? 1 : .45) * Math.min(1, v / 5)); }
    this.pose(dt);
  }
  pose(dt) {
    if (this.act) { this.at += dt; const c = CLIPS[this.act]; if (this.at > (this.act === 'sweep' ? 3.8 : (c ? c.len : 1) * this.asl)) this.act = null; } this.flash = Math.max(0, this.flash - dt * 6);
    const r = this.rig; if (!r) return; if (!this.vis) { r.g.visible = false; return; } r.g.visible = !(this.dead && this.deadT > 2 && !this.human) && !this.hidden; if (!r.g.visible) return;
    r.g.position.copy(this.pos); r.g.rotation.y = this.yaw; r.u.uFlash.value = this.flash; if (this.far && (G.frame + this.id) % 3) return; // 먼 캐릭터는 세 프레임에 한 번
    ANIM[this.col > 0 ? FKIT[this.fac].col.anim : this.anim](r, this.st || (this.st = new Proxy(this, { get: (t, k) => k === 't' ? GT : k === 'rage' ? t.rage || 0 : t[k] }))); if (this.sitK > .02) sitPose(r, this.sitK, this.fac); if (this.down > 0 && this.kind !== 'boss') fallPose(r, this.down, this); r.apply();
  }
  colossus() { // 거신 탑승
    if (this.col > 0 || this.dead) return; const c = FKIT[this.fac].col; this.col = 22; this.sit = false; this.act = null; this.shield = 0; this.dots.length = 0; this.stun = this.root = 0; if (!this.giant) { this.giant = new Rig(defOf('c' + this.fac, c.def), .92); this.giant.g.visible = false; Engine.S.add(this.giant.g); } if (this.body) { this.body.g.visible = false; this.rig = this.giant; this.rig.g.visible = true; } this.colMax = this.colHp = Math.round(this.maxHp * 1.6); this.inv = .9; this.cd[4] = this.cd[5] = .6; this.combo = 0;
    const p = this.pos, col = FAC[this.fac].c; FX.column(p.x, p.z, 3.4, 30, col, 1.6); FX.column(p.x, p.z, 1.8, 36, FC.white, 1.1); for (let i = 0; i < 3; i++) later(i * .16, () => FX.decal('ring', p.x, p.z, 9 + i * 2, col, .6, 1.5)); FX.boom(p.x, World.h(p.x, p.z), p.z, 3.4, this.fac); Snd.at('colossus', p); quake(p, 1.1); for (const e of foes(this, p, 7)) { hurt(this, e, 1.6); push(e, p, 12); }
  }
  endColossus() { this.col = 0; if (this.giant) this.giant.g.visible = false; this.rig = this.body; if (this.body) this.body.g.visible = true; this.act = null; this.inv = .6; FX.boom(this.pos.x, this.pos.y + 1, this.pos.z, 2.6, this.fac); Snd.at('boom', this.pos, .7); if (this === G.me) UI.slots(); }
}
function sitPose(r, k, f) { const o = (n, x, y = 0, z = 0) => r.o(n, k, x, y, z); if (f === 2) { r.p('hips', 0, -.52 * k, 0); o('s1', -1.2); o('s2', .9); o('s3', .5); o('armL', -.5, 0, .3); o('foreL', -1.2); return; } r.p('hips', 0, (f === 0 ? -.62 : -.7) * k, 0); o('hips', -.1); o('chest', .16); o('legR', -1.45, .32, 0); o('legL', -1.45, -.32, 0); o('shinR', f ? 1.9 : 1.55); o('shinL', f ? 1.9 : 1.55); o('footR', -.2); o('footL', -.2); o('armL', -.62, 0, .12); o('foreL', -.7); if (f === 1) { o('armR', -.55, 0, -.1); o('foreR', -.5); o('tail', .5, .6); } }
function fallPose(r, k, a) { const e = k * k * (3 - 2 * k), root = a.anim === 'hexa' ? 'chest' : 'root'; if (a.human) { r.p('root', 0, .32 * e, -.3 * e); r.r('root', -1.45 * e, 0, 0); r.o('armR', e, -.3, 0, -1.2); r.o('armL', e, -.3, 0, 1.2); r.o('foreR', e, -.3); r.o('foreL', e, -.3); return; } if (a.anim === 'manta' || a.anim === 'bee') { r.p('chest', 0, -1.2 * e, 0); r.r('chest', 0, 0, .8 * e); return; } r.p(root, 0, root === 'chest' ? -.4 * e : .2 * e, 0); r.r(root, 0, 0, (a.anim === 'strider' ? 1.3 : 1.05) * e); }

// ── 전투 규칙
const hostile = (a, b) => b && a !== b && !b.dead && !b.gone && !b.hidden && (a.owner || a) !== (b.owner || b) && (a.fac !== b.fac) && !(a.kind === 'mob' && b.kind === 'mob') && !b.npc;
const foes = (a, p, R) => G.actors.filter(e => hostile(a, e) && distXZ(e.pos, p) < R + e.rad * .7);
const mates = (a, p, R) => G.actors.filter(e => e.human && e.fac === a.fac && !e.dead && !e.npc && distXZ(e.pos, p) < R);
const mine = a => a && (a === G.me || a.owner === G.me);
function push(e, p, f) { if (e.kind === 'boss' || e.col > 0) return; const dx = e.pos.x - p.x, dz = e.pos.z - p.z, l = Math.hypot(dx, dz) || 1; e.kx += dx / l * f; e.kz += dz / l * f; }
function quake(p, k) { const d = G.me ? distXZ(p, G.me.pos) : 0; G.shake = Math.min(1.4, G.shake + k * clamp(1 - d / 45, 0, 1)); }

function hurt(src, dst, mul, o = {}) {
  if (!dst || dst.dead || dst.gone || dst.inv > 0 || !src) return 0; const P = src === G.me || src.owner === G.me, D = dst === G.me, s = src.owner || src, show = P || D;
  if (dst.kind === 'remote' && !o.net) return P ? Net.strike(dst, mul, o) : 0; if (s.kind === 'remote' && !o.net && (D || dst.kind === 'boss')) { if (!D) dst.flash = 1; return 0; }
  const miss = !o.sure && Math.random() < clamp(.05 + (dst.lvl - s.lvl) * .02, .02, .32); if (miss) { if (show) Tags.num(dst.pos, dst.ht * .9, 'miss', 0); if (dst.kind === 'mob') wake(dst, s); return 0; }
  const crit = !o.dot && Math.random() < s.crit + (o.crit || 0); let d = s.atk * mul * clamp(1 + (s.lvl - dst.lvl) * .025, .6, 1.5) * (100 / (100 + dst.def * .9)) * rand(.9, 1.1) * (crit ? 1.8 : 1); if (o.raw) d = o.raw;
  if (s.human && dst.human && !o.net) d *= .46; if (dst.sit) { d *= 1.4; dst.sit = false; } if (s.buff.atk > GT) d *= 1.25; if (dst.kind === 'boss' && s.kind === 'bot') d *= .8;
  dst.combat = GT; if (s.combat !== undefined) s.combat = GT; if (!o.dot) dst.flash = 1; d = Math.max(1, d);
  if (dst.col > 0) { dst.colHp -= d * .8; if (dst.colHp <= 0) dst.endColossus(); } else { if (dst.shield > 0) { const q = Math.min(dst.shield, d); dst.shield -= q; d -= q; if (show && (dst.shield <= 0 || d < 1)) Tags.num(dst.pos, dst.ht, 'block', 0); } if (dst.kind === 'boss' && Net.guest()) { if (P) { Net.bossD += d / dst.maxHp; Net.bossT = GT; dst.hp = Math.max(1, dst.hp - d); } } else dst.hp -= d; }
  dst.dmgBy.set(s, (dst.dmgBy.get(s) || 0) + d); if (show && d >= 1) Tags.num(dst.pos, (dst.col > 0 ? 4.4 : dst.ht) * .92, d, D ? 2 : crit ? 1 : 0, crit);
  if (P && !o.dot) { G.me.gauge = Math.min(100, G.me.gauge + (G.me.col > 0 ? 0 : dst.kind === 'boss' ? 1.1 : dst.human ? 1.6 : .85) * Math.min(1.6, mul)); if (crit) { G.shake = Math.min(1, G.shake + .14); } } if (D) { Engine.hurt = Math.min(1, Engine.hurt + clamp(d / dst.maxHp * 3.2, .12, .6)); if (dst.gauge < 100) dst.gauge = Math.min(100, dst.gauge + .8); }
  if (s.vamp && !o.dot && s.hp > 0) s.hp = Math.min(s.maxHp, s.hp + d * s.vamp);
  if (dst.kind === 'mob') wake(dst, s); else if (dst.kind === 'bot' && s.human && (!dst.tg || !dst.tg.human) && Math.random() < .7) dst.tg = s; if (D && s.human && s.fac !== dst.fac && !G.me.tg) G.me.tg = s;
  if (dst.hp <= 0) die(dst, s); return d;
}
function wake(m, s) { if (!m.tg || m.tg.dead) { m.tg = s; for (const q of G.actors) if (q.kind === 'mob' && !q.tg && q.type === m.type && !q.dead && m.type === 'hound' && distXZ(q.pos, m.pos) < 7) q.tg = s; } }
function heal(a, v, by) { if (a.dead) return; const h = Math.min(a.maxHp - a.hp, v); a.hp += h; if (h > 1 && (a === G.me || by === G.me)) Tags.num(a.pos, a.ht, h, 3); }
function die(a, by) {
  a.hp = 0; a.dead = true; a.deadT = 0; a.down = 0; a.act = null; a.leap = null; a.mx = a.mz = 0; a.dots.length = 0; a.sit = false; if (a.col > 0) { a.col = 0; if (a.giant) a.giant.g.visible = false; a.rig = a.body; if (a.body) a.body.g.visible = true; FX.boom(a.pos.x, a.pos.y + 1, a.pos.z, 5, a.fac); }
  const P = mine(by), me = G.me; if (a.kind === 'mob') { FX.burst(a.pos.x, a.pos.y + a.ht * .5, a.pos.z, { n: 14, v: 5, life: .8, s: .3, c: FK[a.pal], tile: TILE.shard, vr: 6, g: 9, up: 3 }); Snd.at('die', a.pos, .7); a.respawn = GT + rand(7, 11) * (a.m.elite ? 2.4 : 1); const pd = (a.dmgBy.get(me) || 0) + [...a.dmgBy].reduce((s, [k, v]) => s + (k.owner === me ? v : 0), 0); if (P || pd > a.maxHp * .25) reward(a); if (by.kind === 'bot' && by.lvl < me.lvl + 2 && Math.random() < .05) { by.lvl++; by.stats(); by.hp = by.maxHp; if (by.vis) FX.levelUp(by); } }
  else if (a.kind === 'boss') War.bossDown(a, by);
  else if (a.kind === 'pet') { FX.burst(a.pos.x, a.pos.y + 1.4, a.pos.z, { n: 8, v: 3, life: .6, s: .24, c: FC.green, tile: TILE.petal, vr: 5, g: 4 }); }
  else {
    FX.burst(a.pos.x, a.pos.y + 1, a.pos.z, { n: 16, v: 5, life: .8, s: .3, c: FK[a.fac], tile: TILE.star, g: 5, up: 3 }); Snd.at('fall', a.pos, .8); if (by.fac < 3 && by.human) War.kill(by, a);
    if (a === me) { Net.fell(by); UI.died(by); } else if (P && a.fac !== me.fac) { me.save.pk++; const m = War.on ? 5 : 3; me.save.merit += m; gainExp(Math.round(mobExp(a.lvl) * 2.4)); UI.log(`${josa(a.name, '을/를')} 쓰러뜨렸습니다. (공적 +${m})`, 'war'); Quest.emit('pk'); me.gauge = Math.min(100, me.gauge + 6); if (Math.random() < .4) dropGear(a.pos, Math.max(1, a.lvl), 0); dropLoot({ gold: irand(20, 40) + a.lvl * 12 }, a.pos); }
    a.respawn = GT + (a === me ? 1e9 : War.on ? rand(6, 9) : rand(9, 14));
  } a.dmgBy.clear();
}
function reward(a) {
  const me = G.me, el = a.m.elite ? 4 : 1, dl = a.lvl - me.lvl, x = Math.round(mobExp(a.lvl) * el * clamp(1 + dl * .08, .15, 1.6) * me.xp * (G.right === me.fac ? 1.2 : 1)); gainExp(x); me.save.kills++; Quest.emit('kill', a.type);
  const p = a.pos; if (Math.random() < .72) dropLoot({ gold: Math.round((6 + a.lvl * 3.2) * rand(.7, 1.4) * el) }, p); if (Math.random() < .3 * Math.sqrt(el)) dropLoot({ ore: a.pal, n: irand(1, 2) * (el > 1 ? 3 : 1) }, p); if (Math.random() < .16) dropLoot({ item: Math.random() < .6 ? 'hp' : 'ep', n: irand(1, 2) }, p); if (Math.random() < (el > 1 ? .7 : .13)) dropGear(p, a.lvl, el > 1 ? 1 : 0); if (Math.random() < .008 * el) dropLoot({ item: 'charm', n: 1 }, p);
}
function gainExp(x) {
  const me = G.me; me.exp += x; UI.log(`경험치 ${fmt(x)} 획득`, 'exp'); while (me.exp >= needExp(me.lvl) && me.lvl < 60) { me.exp -= needExp(me.lvl); me.lvl++; me.stats(); me.hp = me.maxHp; me.ep = me.maxEp; FX.levelUp(me); Tags.num(me.pos, 2.6, 'level', 0, true); Snd.play('level'); UI.log(`레벨이 올랐습니다! 레벨 ${me.lvl}`, 'gold'); Bots.cheer(); Save.soon(); }
}

// ── 장비
const enhMul = e => 1 + e * .09 + Math.max(0, e - 6) * .06;
function mkGear(slot, il, rar, fac) { const n = RAR[rar].op, keys = Object.keys(OPTS), o = {}; for (let i = 0; i < n; i++) { const k = pick(keys.filter(q => !(q in o))), q = OPTS[k]; o[k] = irand(q[2], q[3]); } return { id: Math.random().toString(36).slice(2, 9), s: slot, l: Math.max(1, il), r: rar, e: 0, f: fac, o }; }
const gearName = g => GEAR[g.s][g.f][Math.min(4, Math.max(g.r, Math.floor(g.l / 9)))];
const gearVal = g => { const m = RAR[g.r].m * enhMul(g.e); return g.s === 'w' ? { w: (6 + 4.6 * g.l) * m + g.e * 2 } : g.s === 'a' ? { hp: (20 + 15 * g.l) * m, d: (2 + 1.9 * g.l) * m } : { w: (2 + 1.5 * g.l) * m, hp: (8 + 6 * g.l) * m }; };
function gearSum(gr) { const t = { w: 0, hp: 0, d: 0, o: {} }; for (const k in gr) { const g = gr[k]; if (!g) continue; const v = gearVal(g); t.w += v.w || 0; t.hp += v.hp || 0; t.d += v.d || 0; for (const q in g.o) t.o[q] = (t.o[q] || 0) + g.o[q]; } return t; }
const gearScore = g => { if (!g) return 0; const v = gearVal(g); return Math.round((v.w || 0) * 2 + (v.hp || 0) * .32 + (v.d || 0) * 2.4 + Object.values(g.o).reduce((a, b) => a + b, 0) * (1 + g.l * .12)); };
const power = a => Math.round(a.atk * 6 + a.maxHp * .6 + a.def * 5 + a.crit * 900);

// ── 바닥에 떨어지는 아이템
function dropGear(p, l, luck) { const r = Math.random() - luck * .12, rar = r < .012 ? 4 : r < .055 ? 3 : r < .19 ? 2 : r < .52 ? 1 : 0, s = pick(['w', 'a', 'c']); dropLoot({ gear: mkGear(s, Math.max(1, l + irand(-1, 1)), rar, G.me.fac) }, p); }
function dropLoot(o, p) {
  const a = rand(TAU), r = rand(.7, 2.1), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, g = o.gear, col = g ? RAR[g.r].c : o.gold ? '#ffe08a' : o.ore !== undefined ? ORE[o.ore].c : o.item === 'charm' ? '#ffb0e0' : '#ffffff';
  const name = g ? gearName(g) : o.gold ? `${fmt(o.gold)}솔` : o.ore !== undefined ? `${ORE[o.ore].n}${o.n > 1 ? ' ' + o.n : ''}` : `${ITEM[o.item].n}${o.n > 1 ? ' ' + o.n : ''}`; if (G.loot.length > 40) G.loot.shift().m.visible = false;
  const m = lootMesh(g ? 2 : o.gold ? 0 : o.ore !== undefined ? 1 : 3), y = World.h(x, z); m.material.color.set(col); m.visible = true; G.loot.push({ ...o, x, z, y, m, x0: p.x, z0: p.z, t: 0, name, col, c: new THREE.Color(col), rar: g ? g.r : o.item === 'charm' ? 3 : 0 }); if (g && g.r >= 3) { FX.column(x, z, .5, 12, new THREE.Color(col), 2.4); Snd.play('rare'); }
}
const ITEM = { hp: { n: '빨간 물약', d: '생명력 40% 회복', p: 40 }, ep: { n: '파란 물약', d: '기운 60% 회복', p: 40 }, charm: { n: '수호부적', d: '강화 실패 때 장비를 지킨다', p: 2500 } };
function lootMesh(k) { const P = G.lootPool || (G.lootPool = [[], [], [], []]), f = P[k].find(m => !m.visible); if (f) return f; const parts = [[[cyl(.16, .16, .05, 10), [0, .06, 0]], [cyl(.16, .16, .05, 10), [.1, .12, .06, .1]], [cyl(.16, .16, .05, 10), [-.12, .05, .14]]], [[crystal(.1, .42, 5), [0, 0, 0, 0, 0, .3]], [crystal(.09, .34, 5), [.08, 0, .06, 0, 0, -.5]], [crystal(.07, .26, 5), [-.1, 0, .08, .4]]], [[rbox(.5, .3, .34, .06), [0, .17, 0]], [rbox(.54, .1, .38, .04), [0, .34, 0]], [rbox(.1, .14, .05, .02), [0, .28, .2]]], [[lathe([[0, 0], [.13, 0], [.16, .12], [.06, .26], [.08, .34], [0, .34]], 9), [0, 0, 0]]]][k], b = new Bake(); parts.forEach(([g, t]) => b.add(g, M('#ffffff', k === 1 ? .7 : .12, k === 0 ? .9 : 0, .3), mtx(...t))); const m = new THREE.Mesh(b.geometry(false), actorMat({ ts: 1.4 })); m.visible = false; Engine.S.add(m); P[k].push(m); return m; }
function pickup(l) {
  const s = G.me.save; l.got = true; l.m.visible = false; if (l.gold) { s.gold += l.gold; UI.log(`${fmt(l.gold)}솔을 주웠습니다.`, 'loot'); Snd.play('coin'); } else if (l.ore !== undefined) { s.ore[l.ore] += l.n; UI.log(`${ORE[l.ore].n} ${l.n}개를 주웠습니다.`, 'loot'); Snd.play('ore'); } else if (l.item) { s.item[l.item] += l.n; UI.log(`${ITEM[l.item].n} ${l.n}개를 주웠습니다.`, 'loot'); Snd.play('pick'); }
  else if (l.gear) { if (s.bag.length >= 40) { l.got = false; l.m.visible = true; if (GT - (G.fullT || 0) > 4) { G.fullT = GT; UI.log('가방이 가득 찼습니다.', 'bad'); } return; } s.bag.push(l.gear); UI.log(`[${RAR[l.gear.r].n}] ${gearName(l.gear)} 획득!`, 'item', RAR[l.gear.r].c); Snd.play('pick'); UI.gotGear(l.gear); }
  FX.burst(l.x, l.y + .3, l.z, { n: 5, v: 1.5, life: .4, s: .2, c: l.c, tile: TILE.star, up: 2 }); UI.dirty = true;
}
function upLoot(dt) { const me = G.me, L = G.loot; for (let i = 0; i < L.length; i++) { const l = L[i]; if (l.got) { L.splice(i--, 1); continue; } l.t += dt; const f = Math.min(1, l.t / .45), h = Math.sin(f * PI) * 1.8; l.m.position.set(lerp(l.x0, l.x, f), l.y + h + .04 + (f >= 1 ? Math.sin(GT * 3 + i) * .04 : 0), lerp(l.z0, l.z, f)); l.m.rotation.y += dt * (f < 1 ? 9 : 1.1); if (l.t > 75) { l.m.visible = false; L.splice(i--, 1); continue; } if (l.pull) { const d = distXZ(l, me.pos), k = Math.min(1, dt * 16 / Math.max(.1, d)); l.x += (me.pos.x - l.x) * k; l.z += (me.pos.z - l.z) * k; } if (f >= 1 && !me.dead && distXZ(l, me.pos) < 1.35) { pickup(l); continue; } if (f >= 1 && distXZ(l, me.pos) < 32) { const p = l.m.position; Tags.label(p, .5, Tags.text(l.name, l.col), 0, 10 * TS, .46 * TS); if (l.rar >= 2) FX.spr(p.x, p.y + .2, p.z, .9 + .2 * Math.sin(GT * 4), l.c, .5, TILE.star, GT); } } }

// ── 투사체
function shoot(a, tg, o) { const p = a.chest(); p.y += o.dy || 0; p.x += Math.sin(a.yaw) * (o.fw || .8); p.z += Math.cos(a.yaw) * (o.fw || .8); G.shots.push({ a, tg, x: p.x, y: p.y, z: p.z, v: o.v || 26, mul: o.mul, k: o.k, f: a.fac < 3 ? a.fac : a.pal, t: 0, life: o.life || 1.5, dx: o.dx, dz: o.dz, s: o.s || .8, r: o.r || 0, o: o.o || {}, done: o.done, hit: new Set(), pull: 0 }); }
function upShots(dt) {
  const S = G.shots; for (let i = 0; i < S.length; i++) {
    const s = S[i]; s.t += dt; const c = FK[s.f] || FK[0]; let end = s.t > s.life; if (!end) {
      if (s.tg && !s.tg.gone) { const q = s.tg, tx = q.pos.x, ty = q.pos.y + (q.col > 0 ? 3 : q.ht * .5), tz = q.pos.z, dx = tx - s.x, dy = ty - s.y, dz = tz - s.z, d = Math.hypot(dx, dy, dz), m = s.v * dt; if (d < m + q.rad * .6) { s.x = tx; s.y = ty; s.z = tz; land(s, q); end = true; } else { s.x += dx / d * m; s.y += dy / d * m; s.z += dz / d * m; s.vx = dx / d * s.v; s.vy = dy / d * s.v; s.vz = dz / d * s.v; } }
      else { s.x += s.dx * s.v * dt; s.z += s.dz * s.v * dt; s.y = damp(s.y, World.h(s.x, s.z) + 1.2, 6, dt); s.vx = s.dx * s.v; s.vy = 0; s.vz = s.dz * s.v; for (const e of G.actors) if (hostile(s.a, e) && !s.hit.has(e) && Math.hypot(e.pos.x - s.x, e.pos.z - s.z) < e.rad + .5) { s.hit.add(e); land(s, e); end = !s.o.pierce; break; } }
    }
    if (end) { S.splice(i--, 1); continue; }
    FX.A.put(s.x, s.y, s.z, s.s * .55, c[1].r, c[1].g, c[1].b, 1, TILE.streak, 0, .09, s.vx, s.vy, s.vz); FX.spr(s.x, s.y, s.z, s.s * 1.5, c[0], .7); if (s.k === 'seed') FX.spr(s.x, s.y, s.z, s.s * .5, FC.green[2], 1, TILE.leafy, GT * 12); if ((G.frame + i) % 2) FX.add({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, life: .3, s0: s.s * .7, s1: .05, c: c[0], a: .6, tile: s.k === 'ball' ? TILE.flame : TILE.glow, rot: rand(TAU), vr: 0, g: 0, drag: 0, st: 0 });
  }
}
function land(s, q) { const p = { x: s.x, y: s.y, z: s.z }; if (s.done) return s.done(p); if (s.r) { FX.boom(p.x, World.h(p.x, p.z) + .2, p.z, s.r * .55, s.f); for (const e of foes(s.a, p, s.r)) hurt(s.a, e, s.mul, s.o); Snd.at('boom', p, .7); quake(p, .35); return; } const d = hurt(s.a, q, s.mul, s.o); FX.hit(p, s.f, false); if (d && s.o.dot) q.dots.push({ src: s.a, mul: s.o.dot, t: 3, n: .5, f: s.f }); Snd.at(s.f === 2 ? 'glass' : 'thud', p, .5); }
