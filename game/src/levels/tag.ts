// A game of tag between two mice. The course is a small net of places joined by runs and leaps; Dot's way through it is a
// position on a line, so nothing can hold her up. When she is It, she runs exactly where Nib ran before her.
import * as THREE from 'three/webgpu'; import { G } from '../core/ctx'; import { V, clamp, damp, dampA, lerp, rnd, ss } from '../core/math'; import { GR } from '../physics/world'; import type { Actor } from '../game/level'; import type { Npc } from '../creatures/npc';
const a = V(), b = V();
/** Places by name; `run` lists chains that are walked ("a b c"), `leap` pairs that are jumped, with the height of the arc above the straight line. */
export type Course = { at: Record<string, [number, number, number]>; run: string[]; leap: [string, string, number][] };
type Edge = { to: string; h: number; L: number }; type Leg = { a: THREE.Vector3; b: THREE.Vector3; h: number; L: number; k: number; to: string; from: string };
export type Lap = { loop: string[]; hi: number; lo: number; tire: number; /** seconds on the loop before she can be caught */ fresh: number };
export class Tag implements Actor {
  pos: THREE.Vector3; noTarget = true; dead = false; r = .5; net: Record<string, Edge[]> = {}; mode: 'rest' | 'lead' | 'chase' | 'walk' = 'rest'; caught = 0; pause = 0; grace = 0; lapT = 0; clock = 0; far = false; onCatch: ((by: 'nib' | 'dot') => void) | null = null; onNode: ((n: string) => void) | null = null;
  p = V(); leg: Leg | null = null; plan: string[] = []; loop: string[] = []; li = 0; lap: Lap = { loop: [], hi: 11, lo: 8, tire: 14, fresh: 4 }; onLoop = false; node = ''; trail: THREE.Vector3[] = []; private last = V(); private hop = 0; private hopV = 0; private joy = 0; private over = 0; private done: (() => void) | null = null; private sp = 0;
  constructor(public dot: Npc, public C: Course) {
    this.pos = dot.pos; this.p.copy(dot.pos); const link = (u: string, v: string, h: number) => { const L = V(...C.at[u]).distanceTo(V(...C.at[v])); (this.net[u] ??= []).push({ to: v, h, L }); (this.net[v] ??= []).push({ to: u, h, L }); };
    for (const r of C.run) { const n = r.split(' '); for (let i = 1; i < n.length; i++) link(n[i - 1], n[i], 0); } for (const [u, v, h] of C.leap) link(u, v, h);
  }
  at(n: string) { return V(...this.C.at[n]); }
  /** Shortest way through the net, without the start. */
  way(from: string, to: string) { const D: Record<string, number> = { [from]: 0 }, prev: Record<string, string> = {}, open = new Set([from]); while (open.size) { let u = '', m = 1e9; for (const n of open) if (D[n] < m) { m = D[n]; u = n; } open.delete(u); if (u === to) break; for (const e of this.net[u] ?? []) if (m + e.L < (D[e.to] ?? 1e9)) { D[e.to] = m + e.L; prev[e.to] = u; open.add(e.to); } } const o: string[] = []; for (let n = to; n !== from && n; n = prev[n]) o.unshift(n); return o; }
  private link(u: string, v: string) { return this.net[u]?.find(e => e.to === v); }
  /** The place that can be reached in a straight line from where she is. */
  private nearest() { let best = '', bs = 1e9; for (const n in this.C.at) { const q = this.at(n), d = q.distanceTo(this.p) + Math.abs(q.y - this.p.y) * 3; if (d < bs && (d < 1.5 || G.phys.clear(a.copy(this.p).setY(this.p.y + .5).clone(), b.copy(q).setY(q.y + .5).clone(), GR.STATIC | GR.THIN))) { bs = d; best = n; } } return best; }
  private join() { const n = this.nearest(), q = this.at(n), d = q.distanceTo(this.p); this.leg = { a: this.p.clone(), b: q, h: Math.abs(q.y - this.p.y) > .7 ? 2 : 0, L: Math.max(.3, d), k: 0, to: n, from: '' }; }
  /** Dot leads. She heads for the loop and keeps going round it until she is caught. */
  lead(l: Lap) { this.mode = 'lead'; this.lap = l; this.loop = l.loop; this.lapT = 0; this.onLoop = false; const go = this.leg && !this.leg.h && this.leg.from ? this.away(this.leg) : this.leg; if (go) this.leg = go; else if (!this.node) this.join(); this.route(this.leg ? this.leg.to : this.node); }
  private route(from: string) { let best: string[] | null = null, bl = 1e9; for (let i = 0; i < this.loop.length; i++) { const w = this.way(from, this.loop[i]); let L = 0, u = from; for (const n of w) { L += this.link(u, n)!.L; u = n; } if (L < bl) { bl = L; best = w; this.li = i; } } this.plan = best ?? []; if (!this.plan.length) this.onLoop = true; }
  /** Of the two ends of the run she is on, the one that leads away from Nib. */
  private away(l: Leg): Leg { const P = G.player.pos, s = (q: THREE.Vector3) => { const x = q.x - this.p.x, z = q.z - this.p.z, m = Math.hypot(x, z) || 1; return (x * (this.p.x - P.x) + z * (this.p.z - P.z)) / m; }; const back = s(l.a) > s(l.b), to = this.at(back ? l.from : l.to), on = l.a.clone().lerp(l.b, Math.min(1, l.k)); /* from the line itself, not from beside it: corners are narrow */ return { a: on, b: to, h: 0, L: Math.max(.3, on.distanceTo(to)), k: 0, to: back ? l.from : l.to, from: back ? l.to : l.from }; }
  /** Walks to a place of the net and stays there. */
  walk(n: string, sp = 8) { this.mode = 'walk'; this.sp = sp; if (!this.node) { if (this.leg?.from) { if (!this.leg.h) this.leg = this.away(this.leg); } else this.join(); } this.plan = this.way(this.leg ? this.leg.to : this.node, n); return new Promise<void>(ok => { this.done = ok; if (!this.leg && !this.plan.length) { this.mode = 'rest'; this.done = null; ok(); } }); }
  /** Dot is It: after him, on his own trail. */
  chase() { this.mode = 'chase'; this.clock = 0; this.leg = null; this.node = ''; this.trail = [G.player.pos.clone()]; this.grace = 1.4; this.pause = 1; }
  rest() { this.mode = 'rest'; this.leg = null; this.sync(); }
  /** Gives the body back to the ordinary Npc. */
  free() { this.dead = true; this.dot.snap = true; this.dot.vel.set(0, 0, 0); this.dot.prev.copy(this.dot.pos); }
  private sync() { if (this.p.distanceToSquared(this.dot.pos) > 1e-6) this.p.copy(this.dot.pos); }
  put(q: THREE.Vector3, yaw?: number) { this.p.copy(q); this.dot.put(q, yaw); this.leg = null; this.node = ''; this.mode = 'rest'; }
  private next() { let to: string; const u = this.node; if (this.plan.length) to = this.plan.shift()!; else if (this.mode === 'lead') { this.onLoop = true; if (this.loop[this.li] === u) this.li = (this.li + 1) % this.loop.length; to = this.loop[this.li]; if (!this.link(u, to)) { this.plan = this.way(u, to); to = this.plan.shift()!; } } else { this.mode = 'rest'; const f = this.done; this.done = null; f?.(); return; }
    const e = this.link(u, to)!, q = this.at(to); this.leg = { a: this.p.clone(), b: q, h: e.h, L: Math.max(.3, q.distanceTo(this.p)), k: 0, to, from: u }; if (e.h) { this.dot.mouse.squash.v += 6; G.audio.sfx('jump', { at: this.p, v: .5 }); } }
  private ground(dt: number) { const f = G.phys.floor(this.p.x, this.p.y + 1, this.p.z, 5, GR.STATIC | GR.THIN); if (f > this.p.y - .7) /* a run never steps off an edge */ this.p.y = f > this.p.y ? damp(this.p.y, f, 28, dt) : Math.max(f, this.p.y - 14 * dt); }
  tick(dt: number) {
    const D = this.dot, P = G.player; const near = 1.75; if (this.mode !== 'chase' && !P.busy && !P.ride && Math.abs(P.pos.y - this.p.y) < 1) { a.copy(P.pos).sub(this.p).setY(0); const L = a.length(); if (L < near && L > .01) { P.external.copy(a.multiplyScalar(5 / L)); const k = P.vel.x * a.x + P.vel.z * a.z; if (k < 0) { P.vel.x -= k * a.x / 25; P.vel.z -= k * a.z / 25; } } } /* two mice never stand in one place */ if (this.mode === 'rest') { this.p.copy(D.pos); return; } D.job = D.hopJ = null; D.snap = false; this.last.copy(D.prev); const dx = P.pos.x - this.p.x, dz = P.pos.z - this.p.z, d = Math.hypot(dx, dz), dy = P.pos.y - this.p.y; let air = false; this.grace = Math.max(0, this.grace - dt); const look = d < 22 ? P.pos : null;
    if (this.mode === 'chase') { this.clock += dt; const t = this.trail[this.trail.length - 1]; if (t.distanceToSquared(P.pos) > .06) { if (t.distanceTo(P.pos) > 4) this.trail = []; this.trail.push(P.pos.clone()); } }
    if (this.pause > 0) { this.pause -= dt; }
    else if (this.mode === 'chase') { let m = (8.2 + clamp((d - 2.4) * 1.1, 0, 7)) * dt; while (m > 0 && this.trail.length) { const q = this.trail[0], L = q.distanceTo(this.p); if (d < 1.9) break; if (L <= m) { this.p.copy(q); this.trail.shift(); m -= L; } else { this.p.addScaledVector(a.copy(q).sub(this.p), m / L); m = 0; } } const f = G.phys.floor(this.p.x, this.p.y + .6, this.p.z, 4, GR.STATIC | GR.THIN); air = this.p.y > f + .2; }
    else {
      if (!this.leg && this.mode !== 'walk' || !this.leg && this.plan.length) this.next(); else if (!this.leg) this.next();
      const l = this.leg; if (l) {
        const lead = this.mode === 'lead'; let sp = this.sp || 8; if (lead) { if (this.onLoop && d < 13) this.lapT += dt; const tired = ss(this.lap.fresh * .8, this.lap.tire, this.lapT); sp = lerp(this.lap.hi, this.lap.lo, tired) + clamp((5 - d) * 1.6, 0, 6) * (1 - tired); if (d > 9) sp *= lerp(1, .55, ss(9, 14, d)); if (!l.h && (this.far = this.far ? d > 8 : d > 15)) sp = 0; }
        if (l.h) { l.k = Math.min(1, l.k + dt / clamp(l.L / Math.max(9, sp * 1.05), .42, 1.1)); this.p.lerpVectors(l.a, l.b, l.k); this.p.y += 4 * l.h * l.k * (1 - l.k); air = l.k < 1; }
        else { l.k = Math.min(1, l.k + sp * dt / l.L); a.lerpVectors(l.a, l.b, l.k); this.p.x = damp(this.p.x, a.x, 30, dt); this.p.z = damp(this.p.z, a.z, 30, dt); this.ground(dt); }
        if (l.k >= 1 && (l.h || this.nextLeap() === false || Math.hypot(this.p.x - l.b.x, this.p.z - l.b.z) < .25)) { if (l.h) { D.mouse.squash.v -= 8; G.fx.dust(this.p, 4); G.audio.sfx('land', { at: this.p, v: .3 }); } this.node = l.to; this.leg = null; this.onNode?.(l.to); }
      }
    }
    if (this.mode === 'lead' && !air && this.pause <= 0) G.phys.kick(a.copy(D.prev).sub(this.p).setY(0).multiplyScalar(-.55 / (a.length() || 1)).add(this.p).setY(this.p.y + .4), .55, 6, .3); // cups wobble, fruit rolls out of her way
    // she waits where she can be seen, looks back and hops for joy; and she hops over him if he stands in her way
    if ((this.far || this.pause > 0) && this.hop <= 0 && (this.joy -= dt) < 0) { this.joy = rnd(.5, 1); if (Math.random() < .35) this.dot.chatter(); this.hopV = rnd(6, 8.5); this.hop = .001; D.mouse.squash.v += 5; if (this.far && Math.random() < .4) this.answer(); } if (this.hop > 0) { this.hopV -= 34 * dt; this.hop += this.hopV * dt; if (this.hop <= 0) { this.hop = 0; D.mouse.squash.v -= 5; } }
    this.over = damp(this.over, this.mode === 'lead' && (this.grace > 0 || this.fresh) && this.pause <= 0 && Math.abs(dy) < 1.5 && (d < 1.9 || d < 4.4 && D.vel.x * dx + D.vel.z * dz > d * 2) ? 2.4 : 0, 14, dt); const up = this.hop + this.over;
    D.pos.copy(this.p); D.pos.y += up; for (let i = 0; i < 8 && G.phys.inside(a.copy(D.pos).setY(D.pos.y + .5), .3); i++) D.pos.y += .1; /* an edge she brushes lifts her */ D.prev.copy(this.last); D.vel.copy(D.pos).sub(this.last).divideScalar(dt); if (D.vel.lengthSq() > 1600) D.vel.setLength(40); const v = Math.hypot(D.vel.x, D.vel.z); if (v > .5 && !air) D.nudge(D.vel.x / v, D.vel.z / v, v); if (v > 1.2) D.yaw = dampA(D.yaw, Math.atan2(D.vel.x, D.vel.z), 15, dt); else if (look) D.yaw = dampA(D.yaw, Math.atan2(dx, dz), 9, dt); D.look = v > 9 ? null : look; D.mouse.grounded = !air && up < .08;
    if (this.grace <= 0 && this.pause <= 0 && !air && !P.dying && !P.busy && (this.mode === 'lead' && !this.fresh || this.mode === 'chase') && d < (this.mode === 'chase' ? 2 : 1.9) && Math.abs(dy - this.hop) < 1.3) this.touch(this.mode === 'lead' ? 'nib' : 'dot');
  }
  /** On her way to a new lap and for its first moments she cannot be caught: she hops over him and is gone. */
  get fresh() { return !this.onLoop || this.lapT < this.lap.fresh; }
  /** True when the run she is on ends in a leap or a stop: then she has to be at the very edge before it counts. */
  private nextLeap() { const u = this.leg!.to, v = this.plan[0] ?? (this.mode === 'lead' ? this.loop[this.loop[this.li] === u ? (this.li + 1) % this.loop.length : this.li] : ''); return !v || !!this.link(u, v)?.h; }
  private touch(by: 'nib' | 'dot') { const P = G.player; P.vel.set(0, P.vel.y, 0); P.external.set(0, 0, 0); P.run = 0; P.dash = P.zoom = 0; P.mouse.want.ball = 0; P.stun = Math.max(P.stun, .45); this.pause = by === 'nib' ? .85 : 1.3; this.grace = this.pause + 1.3; this.far = false; this.joy = 0; if (by === 'nib') this.caught++; else this.trail = [P.pos.clone()]; G.fx.ring(a.copy(this.p).setY(this.p.y + .5), this.seen(a, 2.2), '#ffd9a0', .4, .5); this.answer(false); this.onCatch?.(by); }
  answer(ring = true) { G.audio.sfx('answer', { at: this.dot.pos }); if (ring) G.fx.ring(b.copy(this.dot.pos).setY(this.dot.pos.y + .6), this.seen(b, 5), '#ffe7b8', .55, .45); }
  /** A ring never fills the picture, however near the camera stands. */
  private seen(q: THREE.Vector3, r: number) { return Math.min(r, q.distanceTo(G.camera.position) * .4); }
  dispose() { this.dead = true; }
}
