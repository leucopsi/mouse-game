// Paws and teeth: everything Nib does to a thing beside him, behind one button. Nothing here is a blow.
import * as THREE from 'three/webgpu'; import { G } from '../core/ctx'; import { V, rnd, sat, wrap } from '../core/math'; import { GR } from '../physics/world'; import type { Actor } from './level';
const a = V(), b = V();
export type Paws = 'gnaw' | 'dig' | 'drink' | 'push' | 'wash' | 'hold' | 'none';
export type ChoreOpts = {
  /** The word beside the thing: gnaw, dig, drink, carry, drop, push, wind, ring, share, let go. */
  verb: string; at: THREE.Vector3 | (() => THREE.Vector3); r?: number; dy?: number;
  /** Seconds the button must be held. The work already done stays when the player lets go. */
  hold?: number;
  /** Or the number of single presses, at least `every` seconds apart. */
  taps?: number; every?: number;
  /** Body language while working, and where he stands and what he faces (a point; default: the thing itself). */
  paws?: Paws; stand?: THREE.Vector3; face?: THREE.Vector3;
  can?: () => boolean; step?: (k: number, n: number) => void; done?: () => void;
  /** Sound per bite or scrape, crumbs that fly, their colour. */
  sfx?: string; /** What he works on, for the sound: card, string or wood under the teeth, litter, dust, flour or soil under the paws. */ surf?: string; every_sfx?: number; bits?: string | null; scent?: boolean; again?: boolean;
};
/** One thing to do. Spawn it with `S.spawn(new Chore({...}))`; `await S.until(() => c.dead)` or use `did(S, c)`. */
export class Chore implements Actor {
  pos: THREE.Vector3; r = .5; noTarget = true; dead = false; scent: boolean; k = 0; n = 0; busy = false; on = true; private cd = 0; private bite = 0; private at0: THREE.Vector3 | null = null;
  constructor(public o: ChoreOpts) { this.pos = (typeof o.at === 'function' ? o.at() : o.at).clone(); this.scent = o.scent ?? true; }
  /** How well this thing fits what the player is facing; below zero it is out of reach. */
  reach() { const P = G.player; if (!this.on || this.dead || P.load || !P.grounded || (this.o.can && !this.o.can())) return -1; const R = this.o.r ?? 1.7; a.copy(this.pos).sub(P.pos); if (Math.abs(a.y) > (this.o.dy ?? 1.8)) return -1; const d = Math.hypot(a.x, a.z); if (d > R) return -1; return 2 - d / R + (d > .3 ? Math.cos(wrap(Math.atan2(a.x, a.z) - P.yaw)) * .6 : .6); }
  tick(dt: number) { if (typeof this.o.at === 'function') this.pos.copy(this.o.at()); this.cd -= dt; if (this.busy && G.player.chore !== this) this.stop(); }
  /** Called by the player while this is the chosen thing. Returns true while the paws are busy. */
  work(dt: number, press: boolean, held: boolean): boolean {
    const P = G.player, o = this.o; if (o.hold) {
      if (!this.busy) { if (!press) return false; this.start(); } if (!held && !press) { this.stop(); return false; } this.k = Math.min(1, this.k + dt / o.hold); this.pose(dt);
      if ((this.bite -= dt) <= 0) { this.bite = o.every_sfx ?? (o.paws === 'dig' ? .17 : .13); this.chip(); } o.step?.(this.k, this.n); if (this.k >= 1) this.finish(); return true;
    }
    if (this.busy) this.pose(dt); if (press && this.cd <= 0) { if (!this.busy) this.start(); this.cd = o.every ?? .25; this.n++; this.k = sat(this.n / (o.taps ?? 1)); this.chip(); o.step?.(this.k, this.n); if (this.n >= (o.taps ?? 1)) this.finish(); return true; }
    if (this.busy && this.cd < -1.6) this.stop(); return this.busy;
  }
  private start() { const P = G.player; this.busy = true; this.at0 = this.o.stand ? this.o.stand.clone() : null; P.vel.set(0, 0, 0); P.run = 0; this.bite = 0; }
  private pose(dt: number) { const P = G.player, f = this.o.face ?? this.pos, w = this.o.paws ?? 'hold'; if (this.at0) { a.copy(this.at0).sub(P.pos).setY(0); const L = a.length(); if (L > .08) P.pos.addScaledVector(a, Math.min(1, dt * 7)); /* who comes over an edge hangs a little lower: he is set on his feet, not pulled into the board */ const g = G.phys.floor(P.pos.x, P.pos.y + .9, P.pos.z, 1.6, GR.STATIC | GR.THIN); if (g > P.pos.y + .01) P.pos.y = Math.min(g, P.pos.y + 4 * dt); } b.copy(f).sub(P.pos); const L = Math.hypot(b.x, b.z); if (!this.at0 && w !== 'none' && w !== 'dig' && L > 1.08 && P.mouse.front > 1.15) P.external.copy(b).setY(0).multiplyScalar(2.6 / L); if (L > .15) P.yaw += wrap(Math.atan2(b.x, b.z) - P.yaw) * (1 - Math.exp(-12 * dt)); if (w !== 'none') (P.mouse.want as any)[w] = 1; P.mouse.look = f; }
  private chip() { const o = this.o, s = (o.paws === 'gnaw' || o.paws === 'dig') && (!o.sfx || /^(step|tick|string)$/.test(o.sfx)) ? o.paws : o.sfx; if (s) G.audio.sfx(s as any, { surf: o.surf ?? (o.sfx === 'string' ? 'string' : undefined), at: this.pos, v: rnd(.5, .9), rate: rnd(.9, 1.15) } as any); if (o.bits) { a.copy(G.player.pos).lerp(this.pos, .7).setY(this.pos.y + .25); for (let i = 0; i < 3; i++) G.fx.emit({ p: b.copy(a).add(V(rnd(-.15, .15), rnd(.1), rnd(-.15, .15))).clone(), v: o.paws === 'dig' ? V(-Math.sin(G.player.yaw) * rnd(1.5, 4) + rnd(-.8, .8), rnd(1.2, 3), -Math.cos(G.player.yaw) * rnd(1.5, 4) + rnd(-.8, .8)) : V(rnd(-2, 2), rnd(1.5, 4), rnd(-2, 2)), life: rnd(.4, .8), s0: rnd(.04, .09), s1: .03, c: new THREE.Color(o.bits), a: 1, g: 16 } as any); } }
  stop() { if (!this.busy) return; this.busy = false; const P = G.player, w = this.o.paws ?? 'hold'; if (w !== 'none') (P.mouse.want as any)[w] = 0; if (P.mouse.look === (this.o.face ?? this.pos)) P.mouse.look = null; }
  private finish() { this.stop(); if (this.o.again) { this.k = this.n = 0; } else { this.dead = true; this.scent = false; } if (G.player.chore === this) G.player.chore = null; G.level?.did('chore'); this.o.done?.(); }
  dispose() { this.stop(); if (G.player.chore === this) G.player.chore = null; }
}
export const did = (S: { until(f: () => boolean, max?: number): Promise<void> }, ...c: Chore[]) => S.until(() => c.every(x => x.dead));
/** Something small enough to take along by mouth. Press beside it to take it, press again to put it down.
 *  `home` is where it belongs: inside radius `r` of it the word changes to `into` and `done` runs with the thing put down there. */
export class Load implements Actor {
  pos: THREE.Vector3; r = .4; noTarget = true; dead = false; scent = true; held = false; busy = false; on = true; obj: THREE.Object3D; private vy = 0; private box = new THREE.Box3();
  constructor(obj: THREE.Object3D, at: THREE.Vector3, public o: { verb?: string; home?: () => THREE.Vector3; r?: number; into?: string; done?: (l: Load) => void; lift?: number; pace?: number; turn?: number } = {}) { this.obj = obj; this.pos = at.clone(); obj.position.set(0, 0, 0); obj.rotation.set(0, o.turn ?? 0, 0); obj.updateMatrixWorld(true); const g = new THREE.Box3(), up = obj.parent ? new THREE.Matrix4().copy(obj.parent.matrixWorld).invert() : new THREE.Matrix4(); obj.traverse((m: any) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); this.box.union(g.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(up)); }); if (this.box.isEmpty()) this.box.set(V(-.1, -.1, -.1), V(.1, .1, .1)); obj.position.copy(at); }
  get word() { return !this.held ? this.o.verb ?? 'carry' : this.near() ? this.o.into ?? 'put down' : 'drop'; }
  near() { const h = this.o.home?.(); return !!h && Math.hypot(h.x - G.player.pos.x, h.z - G.player.pos.z) < (this.o.r ?? 1.6) && Math.abs(h.y - G.player.pos.y) < 2; }
  reach() { const P = G.player; if (this.dead || !this.on || !P.grounded) return -1; if (this.held) return .2; if (P.load) return -1; const d = Math.hypot(this.pos.x - P.pos.x, this.pos.z - P.pos.z); return d < 1.4 && Math.abs(this.pos.y - P.pos.y) < 1.4 ? 2.2 - d / 1.4 : -1; }
  work(_dt: number, press: boolean) { if (!press) return false; const P = G.player; if (!this.held) { this.held = true; this.scent = false; P.load = this; P.zoom = 0; G.audio.sfx('step', { at: this.pos, v: .6 }); P.mouse.squash.v -= 3; return false; } this.drop(); return false; }
  drop() { const P = G.player, home = this.near(); this.held = false; P.load = null; P.mouse.want.carry = P.mouse.extra = 0; this.pos.copy(this.obj.position); this.vy = 0; if (home) { this.dead = true; this.scent = false; G.level?.did('home'); this.o.done?.(this); } else this.scent = true; }
  tick(dt: number) { if (this.held || this.dead) return; const f = G.phys.floor(this.pos.x, this.pos.y + .4, this.pos.z, 8) + (this.o.lift ?? .12); if (this.pos.y > f) { this.vy -= 34 * dt; this.pos.y = Math.max(f, this.pos.y + this.vy * dt); } else { this.pos.y = f; this.vy = 0; this.nosed(dt); } }
  /** A muzzle that comes into it rolls it on a little, if there is room. */
  private nosed(dt: number) { const P = G.player; if (P.busy || this.pos.distanceToSquared(P.pos) > 4) return; P.mouse.mouth(a); const x = this.pos.x - a.x, z = this.pos.z - a.z, L = Math.hypot(x, z), k = this.box, r = Math.min(.5, Math.max(k.max.x - k.min.x, k.max.z - k.min.z) / 2) + .15; if (L > r || L < .01 || Math.abs(a.y - this.pos.y) > .45) return; const s = Math.min(r - L, 9 * dt) / L; a.set(this.pos.x + x * s, this.pos.y + .15, this.pos.z + z * s); if (!G.phys.inside(a, .1) && Math.abs(G.phys.floor(a.x, a.y + .2, a.z, 2) + (this.o.lift ?? .12) - this.pos.y) < .1) { this.pos.x = a.x; this.pos.z = a.z; } }
  /** Its near edge is between the teeth and the rest hangs in front of them, clear of the ground. */
  frame() { if (this.held) { const P = G.player, m = P.mouse, y = m.root.rotation.y; m.want.carry = 1; m.mouth(a); const k = this.box, d = -k.min.z - .05; m.extra = k.max.z - k.min.z - .05; this.obj.position.set(a.x + Math.sin(y) * d, Math.max(a.y + .05 - k.max.y, m.ground(a.x + Math.sin(y) * d, a.z + Math.cos(y) * d) + .03 - k.min.y), a.z + Math.cos(y) * d); this.obj.rotation.set(0, y + (this.o.turn ?? 0), 0); } else if (!this.dead) this.obj.position.copy(this.pos); }
  dispose() { if (G.player.load === this) { G.player.load = null; G.player.mouse.want.carry = G.player.mouse.extra = 0; } }
}
