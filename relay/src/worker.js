// Cloudflare 쪽 껍데기: 연결을 받아 하나뿐인 방(Durable Object)에 넘긴다
import { DurableObject } from 'cloudflare:workers';
import { Hub, ROOMS } from './hub.js';
const HOME = /^https:\/\/trisol-online(-[a-z0-9-]+)?\.vercel\.app$/, MAX = 160, PER = 12;
const world = env => env.KAEL.get(env.KAEL.idFromName('kael-1'), { locationHint: 'apac-ne' }); let pop = { t: 0, v: '' };
export default {
  async fetch(req, env) {
    const u = new URL(req.url), o = req.headers.get('Origin') || '', ok = HOME.test(o) || env.DEV === '1', h = { 'Access-Control-Allow-Origin': ok ? o || '*' : 'https://trisol-online.vercel.app', 'Vary': 'Origin' };
    if (u.pathname === '/ws') { if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket', { status: 426 }); return ok ? world(env).fetch(req) : new Response('origin', { status: 403 }); }
    if (u.pathname === '/n') { if (Date.now() - pop.t > 8000) { pop = { t: Date.now(), v: pop.v }; try { pop.v = JSON.stringify({ n: await world(env).counts() }); } catch (e) { pop.v = '{"n":[0,0,0]}'; } } return new Response(pop.v || '{"n":[0,0,0]}', { headers: { ...h, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=8' } }); }
    if (u.pathname === '/at') return new Response(await world(env).at(), { headers: { 'Content-Type': 'text/plain' } }); // 방이 놓인 곳(공항 부호)
    return new Response('TRISOL ONLINE relay', { headers: { 'Content-Type': 'text/plain' } });
  }
};
export class Kael extends DurableObject {
  constructor(ctx, env) { // 잠들었다 깨면 연결에 적어 둔 것으로 방을 되살린다
    super(ctx, env); this.hub = new Hub(); this.by = new Map(); this.timer = null; this.calm = 0; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('.', '.'));
    for (const ws of ctx.getWebSockets()) { const c = this.wrap(ws), a = ws.deserializeAttachment(); if (!a || !a.id) continue; Object.assign(c, { id: a.id, key: a.key, no: a.no, P: a.P || {}, M: a.M || [0, 0, 0] }); this.hub.ids.set(c.id, c); const r = a.k && this.hub.rooms.get(a.k); if (r) { c.room = r; r.m.add(c); r.no = Math.max(r.no, a.no); } } for (const r of this.hub.rooms.values()) this.hub.pace(r, r.m.size);
  }
  counts() { return this.hub.counts(); }
  async at() { try { return this.place ||= (await (await fetch('https://www.cloudflare.com/cdn-cgi/trace')).text()).match(/colo=(\w+)/)[1]; } catch (e) { return '?'; } }
  wrap(ws) { const c = { ws, send: s => { try { ws.send(s); } catch (e) { } }, close: (n, w) => { try { ws.close(n, w); } catch (e) { } } }; this.hub.open(c); this.by.set(ws, c); return c; }
  save() { for (const [ws, c] of this.by) if (c.id && !c.gone) try { ws.serializeAttachment({ id: c.id, key: c.key, no: c.no, P: c.P, M: c.M, k: c.room ? c.room.k : null }); } catch (e) { } }
  fetch(req) {
    const ip = req.headers.get('CF-Connecting-IP') || '', L = this.ctx.getWebSockets(); if (L.length >= MAX || ip && this.ctx.getWebSockets('i' + ip).length >= PER) return new Response('full', { status: 503 });
    const p = new WebSocketPair(); this.ctx.acceptWebSocket(p[1], ip ? ['i' + ip] : []); this.wrap(p[1]); this.arm(); return new Response(null, { status: 101, webSocket: p[0] });
  }
  webSocketMessage(ws, m) { const c = this.by.get(ws) || this.wrap(ws), id = c.id, r = c.room; if (typeof m === 'string') this.hub.msg(c, m); if (c.id !== id || c.room !== r) this.save(); this.arm(); }
  webSocketClose(ws) { try { ws.close(1000); } catch (e) { } const c = this.by.get(ws); this.by.delete(ws); if (c) this.hub.close(c); this.arm(); }
  webSocketError(ws) { this.webSocketClose(ws); }
  arm() { // 전할 것이 있을 때만 시계를 돌린다. 조용하면 멈춰서 서버가 쉴 수 있게 한다
    this.calm = 0; if (this.timer) return; this.timer = setInterval(() => { this.hub.tick(); const t = Date.now(); if (!this.sw || t - this.sw > 20000) { this.sw = t; for (const [ws, c] of this.by) { const a = this.ctx.getWebSocketAutoResponseTimestamp(ws), l = Math.max(c.seen, a ? a.getTime() : 0); if (t - l > 75000) { c.close(4003, 'silent'); this.webSocketClose(ws); } } } if (this.hub.busy()) this.calm = 0; else if (++this.calm > 60) { clearInterval(this.timer); this.timer = null; this.save(); } }, 55);
  }
}
