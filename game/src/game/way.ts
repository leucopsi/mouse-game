// The way to the goal, as a nose finds it. A chapter says where a goal is, and by which steps one climbs to it; the way across a floor is
// found here, round whatever stands on it. While Nib sniffs, silver wisps drift along it. Nothing is looked up before somebody asks.
import * as THREE from 'three/webgpu'; import { G } from '../core/ctx'; import { V, rnd, clamp } from '../core/math'; import { GR } from '../physics/world';
type P3 = THREE.Vector3; export type Aim = P3 | (() => P3 | null); export type Via = P3[] | (() => P3[]);
const S = 1.3, SOLID = GR.STATIC | GR.THIN, flat = (a: P3, b: P3) => Math.hypot(a.x - b.x, a.z - b.z), up = (p: P3, y: number) => V(p.x, y, p.z), SILVER = new THREE.Color('#d3e2ff'), a = V(), b = V();
type Cell = { i: number; k: number; f: number; g: number; h: number; from: Cell | null; shut: boolean };
export class Way {
  private at: Aim | null = null; private via: Via = []; private tight = false; /** From Nib to the goal. Empty when there is nothing to smell. */ pts: P3[] = []; private t = 0; private floor = new Map<number, number>(); private plane = 1e9; private age = 0; private lost = -1e9; private best = 1e9; private idle = 0; private look = 0; /** One reminder in a beat. */ told = false; private show = 0; private step = -1; private low = 0;
  /** `via` are the steps of a climb, lowest first. `tight`: these very steps, in this order, and no short cut. */
  set(at: Aim | null = null, via: Via = [], tight = false) { this.at = at; this.via = via; this.tight = tight; this.pts = []; this.step = -1; this.t = this.idle = this.look = 0; this.best = 1e9; this.lost = -1e9; this.floor.clear(); }
  /** Forgets everything; a beat begins. */
  clear() { this.set(); this.told = false; this.show = 0; }
  // ------------------------------------------------------------- the floor, looked at cell by cell
  private height(i: number, k: number) { const n = (i + 500) * 1000 + k + 500; let f = this.floor.get(n); if (f === undefined) { const x = i * S, z = k * S; f = G.phys.floor(x, this.plane + 1.7, z, 3.4, SOLID); if (f > -1e6 && G.phys.inside(a.set(x, f + .68, z), .5, SOLID)) f = -Infinity; this.floor.set(n, f); } return f; }
  /** Free and even ground between two points of the same floor. */
  private even(p: P3, q: P3) { const n = Math.ceil(flat(p, q) / .8); let l = p.y; for (let i = 1; i < n; i++) { const f = this.height(Math.round((p.x + (q.x - p.x) * i / n) / S), Math.round((p.z + (q.z - p.z) * i / n) / S)); if (Math.abs(f - l) > .6) return false; l = f; } return true; }
  private walk(p: P3, to: P3): P3[] | null {
    if (Math.abs(p.y - this.plane) > .8 || G.time - this.age > 30) { this.plane = p.y; this.age = G.time; this.floor.clear(); } if (flat(p, to) > 1.5 && Math.abs(p.y - to.y) < .8 && this.even(p, to)) return [to];
    const leap = Math.abs(to.y - p.y) > 1, near = leap ? 5 : 1.9, all = new Map<number, Cell>(), heap: Cell[] = [], w = (c: Cell) => c.g + c.h, put = (c: Cell) => { let n = heap.push(c) - 1; while (n) { const u = (n - 1) >> 1; if (w(heap[u]) <= w(heap[n])) break; [heap[u], heap[n]] = [heap[n], heap[u]]; n = u; } }, take = () => { const r = heap[0], e = heap.pop()!; if (heap.length) { heap[0] = e; let n = 0; for (;;) { let m = n; for (const q of [n * 2 + 1, n * 2 + 2]) if (q < heap.length && w(heap[q]) < w(heap[m])) m = q; if (m === n) break; [heap[m], heap[n]] = [heap[n], heap[m]]; n = m; } } return r; };
    const visit = (i: number, k: number, f: number, g: number, from: Cell | null) => { const n = (i + 500) * 1000 + k + 500, o = all.get(n); if (o && (o.shut || o.g <= g)) return; const c: Cell = { i, k, f, g, h: Math.hypot(i * S - to.x, k * S - to.z), from, shut: false }; if (o) o.shut = true; all.set(n, c); put(c); };
    const i0 = Math.round(p.x / S), k0 = Math.round(p.z / S); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const f = this.height(i0 + i, k0 + k); if (Math.abs(f - p.y) < 1.3) visit(i0 + i, k0 + k, f, Math.hypot((i0 + i) * S - p.x, (k0 + k) * S - p.z), null); }
    for (let n = 0; heap.length && n < 4000; n++) { const c = take(); if (c.shut) { n--; continue; } c.shut = true; if (c.h < near && (!leap || this.reach(V(c.i * S, c.f, c.k * S), to))) { const r: P3[] = []; for (let q: Cell | null = c; q; q = q.from) r.unshift(V(q.i * S, q.f, q.k * S)); r.push(to); const s: P3[] = []; let o = p, i = 0; while (i < r.length) { let j = i; while (j + 1 < r.length - 1 && this.even(o, r[j + 1])) j++; s.push(o = r[j]); i = j + 1; } if (s.length > 1 && flat(p, s[0]) < 1) s.shift(); return s; }
      for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { if (!i && !k) continue; const f = this.height(c.i + i, c.k + k), d = f - c.f; if (d > 1.7 || f < -1e6) continue; if (i && k && !(Math.abs(this.height(c.i + i, c.k) - c.f) < .6 && Math.abs(this.height(c.i, c.k + k) - c.f) < .6)) continue; visit(c.i + i, c.k + k, f, c.g + S * Math.hypot(i, k) + (Math.abs(d) > .6 ? 2.5 : 0), c); } } return null;
  }
  // ------------------------------------------------------------- steps and ledges
  /** One leap, one drop, or a straight run over a shelf. */
  private reach(p: P3, q: P3) {
    const dy = q.y - p.y, d = flat(p, q); if (dy > 4.2 || d > (dy > .8 ? 7 : dy < -2 ? Math.min(17, 3 - dy * .5) : 40)) return false; const y = Math.max(p.y, q.y) + .7; if (!G.phys.clear(up(p, p.y + .5), up(p, y), SOLID) || !G.phys.clear(up(p, y), up(q, y), SOLID) || !G.phys.clear(up(q, y), up(q, q.y + .5), SOLID)) return false;
    if (dy > .8 && G.phys.sphere(up(p, p.y + .7), V(0, 1, 0), .38, y - p.y - .2, SOLID) !== null) return false; /* room for his head on the way up */ if (dy < -2) return true; let gap = 0; for (let s = 1; s < d; s++) { if (G.phys.floor(p.x + (q.x - p.x) * s / d, y, p.z + (q.z - p.z) * s / d, y - Math.min(p.y, q.y) + 1.6, SOLID) > -1e6) gap = 0; else if (++gap > 4) return false; } return true;
  }
  /** The points from where he is to where he should be. */
  find(): P3[] {
    const to = typeof this.at === 'function' ? this.at() : this.at; if (!to) return []; const p = G.player.pos, l = [...(typeof this.via === 'function' ? this.via() : this.via), to];
    if (this.tight) { let n = 0, m = 1e9; for (let i = 0; i < l.length - 1; i++) { a.copy(l[i + 1]).sub(l[i]).setY(0); const k = clamp(b.copy(p).sub(l[i]).setY(0).dot(a) / a.lengthSq(), 0, 1), d = Math.hypot(l[i].x + a.x * k - p.x, l[i].z + a.z * k - p.z) + Math.abs(l[i].y - p.y) * .5; if (d < m - .01) { m = d; n = k <= 0 && d > 1.5 ? i : flat(p, l[i + 1]) < 1.2 ? Math.min(i + 2, l.length - 1) : i + 1; } } return l.slice(n); }
    let on = -1; for (let i = 0; i < l.length - 1; i++) if (flat(p, l[i]) < 2.1 && Math.abs(p.y - l[i].y) < 1.3) on = i + 1;
    const from = (i: number, w: P3[] | null = null) => { this.step = i; this.low = p.y; return w ? [...w, ...l.slice(i + 1)] : l.slice(i); }, S0 = this.step, can = (q: P3) => (G.player.grounded || q.y < p.y + .5) && this.reach(p, q); /* nobody jumps off the air */
    for (let i = l.length - 1; i >= 0; i--) {
      if (i === on) { const w = Math.abs(l[i].y - p.y) < .8 && !can(l[i]) ? this.walk(p, l[i]) : null; return from(i, w); }
      const dy = Math.abs(l[i].y - p.y), last = i === l.length - 1; if (dy < 3.2 && (!last || G.time - this.lost > 3) && !(l[i].y > p.y + .8 && can(l[i]))) { const w = this.walk(p, l[i]); if (w) return from(i, w); if (last) this.lost = G.time; }
      if (can(l[i])) return from(i); if (i === S0 && p.y > this.low - 1.5 && flat(p, l[i]) < 14) return l.slice(i); /* he was on his way there, and has not fallen */
    } return l;
  }
  get on() { return !!this.at && !G.level.creep && !G.player.busy && !G.player.ride && !G.player.pace && !G.dir.cine; }
  tick(dt: number) {
    const sniff = G.cam.snout > .5; this.t -= dt; if (!this.on) { this.pts = []; return; } if (sniff && this.t <= 0) { this.t = .35; this.pts = this.find(); }
    // who gets no nearer for a while is reminded of his nose, once
    if (this.show > 0) { this.show -= sniff ? 9 : dt; if (this.show <= 0 && G.hud.hintK === HINT) G.hud.hint(null); } if (sniff) this.idle = Math.min(this.idle, 12); if (this.told || G.player.chore?.busy || G.hud.boss.classList.contains('on') || G.level.actors.some((x: any) => x.hunts?.())) return; this.idle += dt;
    if ((this.look -= dt) <= 0) { this.look = 2.5; const to = typeof this.at === 'function' ? this.at() : this.at, d = to ? to.distanceTo(G.player.pos) : 0; /* as the crow flies: a search is only for a nose that asks */ if (d < this.best - 2) { this.best = d; this.idle = 0; } } if (this.idle > 25 && !G.hud.hintK) { this.told = true; this.show = 7; G.hud.hint(HINT); }
  }
  /** Silver, where gold is for things to pick up: a thread of it along the next stretch, and over the top where he has to jump. */
  wisps(dt: number) {
    if (!this.on || !this.pts.length || Math.random() > dt * 46) return; let r = Math.random() ** 1.3 * 15, p = G.player.pos; for (const q of this.pts) { const d = p.distanceTo(q); if (r > d && q !== this.pts[this.pts.length - 1]) { r -= d; p = q; continue; } const k = Math.min(1, r / Math.max(d, .01)), dy = q.y - p.y; a.copy(p).lerp(q, k); a.y += .75 + (dy > .8 || dy < -2 ? 4 * k * (1 - k) * (.6 + Math.max(0, dy) * .35) : 0); b.copy(q).sub(p).normalize(); a.x += Math.sin(G.time * 1.3 + k * 9) * .3; a.y += Math.sin(G.time * 1.7 + k * 13) * .2; a.z += Math.cos(G.time * 1.1 + k * 11) * .3; G.fx.emit({ p: a, v: b.clone().multiplyScalar(2.6), life: 1.2, s0: .06, s1: .15 + rnd(.06), c: SILVER, a: .9, glow: .8, kind: 1, drag: 0 }); return; }
  }
}
const HINT = '{snout} sniff the way';
