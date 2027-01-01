// The paw: Bishop's foreleg, reaching in under the bed. Nothing else of her is ever seen.
// It works in lanes: the arm always lies straight out from the light, so whatever stands in its way shelters everything behind it.
import * as THREE from 'three/webgpu'; import { smoothstep, normalView, positionViewDirection } from 'three/tsl'; import * as SK from 'three/addons/utils/SkeletonUtils.js'; import { G } from '../core/ctx'; import { Rig } from '../creatures/rig'; import { addFur } from '../render/fur'; import { V, clamp, damp, lerp, sat, ss, rnd } from '../core/math'; import { GR } from '../physics/world'; import type { Actor, Scope } from './level';
const HEM = -16.5, S0 = 14, W = 1.15, UP = V(0, 1, 0), a = V(), b = V(), c = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler();
export type Block = { x: number; z: number; r: number; on: boolean };
/** The limb alone: a long foreleg with its own bones, toes, pads and claws (pipeline/blender/paw.py). */
function limb(gltf: any) {
  const model = SK.clone(gltf.scene) as THREE.Object3D, root = new THREE.Group(); root.add(model); let fur: any; const ms: any[] = []; model.traverse((o: any) => { if (o.isMesh) ms.push(o); });
  for (const o of ms) { const n = o.material.name; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = n === 'Fur' ? new THREE.MeshStandardNodeMaterial({ color: '#0b0a0e', roughness: 1 }) : n === 'Pad' ? new THREE.MeshStandardNodeMaterial({ color: '#4a262a', roughness: .5 }) : new THREE.MeshStandardNodeMaterial({ color: '#e2d8c2', roughness: .22, emissive: '#1c1a18' }); if (n === 'Fur') fur = addFur(o, { base: '#0a090d', tip: '#4d4754', pale: '#4d4754', under: '#1b1820', mask: 'none', len: 1, shells: 30, scale: 6, lay: .8, rim: 1.5 }); }
  const rig = new Rig(model); return { root, rig, fur, hand: rig.bones.handL as THREE.Bone, wrist: rig.rest.handL.mp.y };
}
export class Paw implements Actor {
  pos = V(-6, 0, 12); prev = V(); lift = 0; plift = 0; r = 1.2; noTarget = true; dead = false; obj = new THREE.Group(); cat: { root: THREE.Object3D }; st: 'gone' | 'elsewhere' | 'come' | 'listen' | 'feel' | 'warn' | 'strike' | 'drag' | 'script' = 'gone'; t = 0; tap = 0; tilt = 0; ptilt = 0; noise = 0; heard = V(); lock = V(); goal = V(); fast = 1; hits = 0; again = 0; caught = false; /** Called when it comes down hard. */ slam: ((p: THREE.Vector3) => void) | null = null; hem: THREE.Mesh | null = null; private hang: { i: number; y: number; z: number }[] = []; private A: ReturnType<typeof limb>; private out = 0; private bulk: THREE.Mesh; private shade: THREE.Mesh; private wasUp = false; private len: number; print: ((p: THREE.Vector3) => void) | null = null; box = { x0: -27, x1: -19.6, z0: -.4, z1: 24.6 };
  constructor(gltf: any, public blocks: Block[]) {
    const A = this.A = limb(gltf); A.root.scale.setScalar(S0); A.root.rotation.y = -Math.PI / 2; this.cat = { root: A.root }; this.obj.add(A.root); const r = A.rig.rest; this.len = (r.armL.mp.distanceTo(r.foreL.mp) + r.foreL.mp.distanceTo(r.handL.mp)) * S0;
    // where the arm comes from there is only dark: no edge to it
    const dark = new THREE.MeshBasicNodeMaterial({ color: '#05050a', transparent: true, depthWrite: false }); dark.opacityNode = smoothstep(.12, .85, normalView.dot(positionViewDirection));
    this.bulk = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), dark); this.bulk.scale.set(3.6, 4.4, 4.2); this.bulk.castShadow = true; this.bulk.userData.soft = true; this.obj.add(this.bulk);
    const sh = document.createElement('canvas'); sh.width = sh.height = 64; const x = sh.getContext('2d')!, gr = x.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(.7, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const sm = new THREE.MeshBasicNodeMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }); this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sm); this.shade.renderOrder = 3; this.shade.userData.noCollide = true; this.shade.userData.soft = true; this.shade.visible = false; this.obj.add(this.shade); this.obj.visible = false;
  }
  hunts() { return this.st !== 'gone' && this.st !== 'script'; }
  set(s: Paw['st']) { this.st = s; this.t = 0; }
  /** The nearest to the wall that the paw may be in lane z: just in front of whatever stands there. */
  limit(z: number) { let x = this.box.x0; for (const o of this.blocks) { if (!o.on) continue; const d = Math.abs(z - o.z), R = o.r + W; if (d < R) x = Math.max(x, o.x + Math.sqrt(R * R - d * d) + .15); } return x; }
  /** One step towards a place without ever leaning on anything: out of the lane first, then along the edge, then in again. */
  private go(x: number, z: number, vx: number, vz: number, dt: number) { const p = this.pos, far = Math.abs(z - p.z) > .9, dz = clamp(z - p.z, -vz * dt, vz * dt), lim = Math.max(this.limit(p.z), this.limit(p.z + dz), this.limit(p.z + Math.sign(dz) * .35)), tx = Math.max(x, lim, far ? this.box.x1 - .8 : -99); if (p.x >= lim - .02) p.z += dz; p.x += clamp(tx - p.x, -vx * dt, vx * 1.5 * dt); return Math.hypot(x - p.x, z - p.z) < .35 || (!far && Math.abs(p.x - tx) < .05 && Math.abs(z - p.z) < .1); }
  /** Patting along: up, forward, down with a knock of claws on wood. */
  private pat(dt: number, rate: number, h = 1) { this.tap += dt * rate; const s = Math.sin(this.tap * Math.PI * 2), up = Math.max(0, s) * h; if (this.wasUp && s <= 0) this.touch(.55); this.wasUp = s > 0; this.lift = damp(this.lift, up, 22, dt); this.tilt = damp(this.tilt, up * .28, 14, dt); }
  touch(v = 1) { const p = this.pos; G.audio.sfx('knock', { at: p, size: 2.6, v }); G.audio.sfx('claws', { at: p, v }); G.fx.dust(V(p.x, .1, p.z), v > .8 ? 18 : 4, v > .8 ? 2.4 : 1); this.print?.(p); }
  private elsewhere() { const P = G.player.pos, zs = [1.6, 8.5, 16.5, 23.6].filter(z => Math.abs(z - P.z) > 5.5); this.goal.set(rnd(-24.5, -21), 0, zs[Math.floor(rnd(zs.length))] ?? 23.6); this.again = 0; this.set('elsewhere'); }
  /** Comes in for the first time, in the lane nearest to z. */
  enter(z: number) { this.pos.set(-8, 0, z); this.prev.copy(this.pos); this.obj.visible = true; }
  begin() { this.noise = 0; this.elsewhere(); }
  tick(dt: number) {
    const P = G.player, p = this.pos; this.prev.copy(p); this.plift = this.lift; this.ptilt = this.tilt; this.t += dt; if (this.st === 'gone') return; const t = this.t, k = this.fast;
    if (P.dying && this.st !== 'script') { this.lift = damp(this.lift, 3, 9, dt); this.tilt = damp(this.tilt, 0, 9, dt); if (this.lift > 1.7) p.x = Math.min(this.box.x1 + 6, p.x + 9 * dt); return; }   // it has let go of him: up and away
    // what it hears: digging most of all, then running feet; nothing at all from a mouse that keeps still
    const dig = P.chore?.busy, n = dig ? 1 : P.speed > 8 ? .9 : P.speed > 2.5 ? .45 : 0; this.noise = this.noise * Math.exp(-.9 * dt) + n * dt * (P.pos.x < -30 ? .35 : 1); if (n && this.noise > .3) this.heard.copy(P.pos);
    if (this.st === 'elsewhere') { this.go(this.goal.x, this.goal.z, 6 * k, 7 * k, dt); this.pat(dt, 1.5 * k); if (Math.hypot(this.goal.x - p.x, this.goal.z - p.z) < 1 && rnd() < dt * .9) this.goal.x = rnd(-25.5, -20.5); if ((t > 2.4 && this.noise > .75) || t > 9) { if (t > 9 && this.noise < .1) this.heard.copy(P.pos).x = -20; G.audio.sfx('creak', { at: p, v: .6 }); this.set('come'); } }
    else if (this.st === 'come') { this.pat(dt, 2 * k, .8); if (this.go(this.box.x1 - .4, clamp(this.heard.z, this.box.z0, this.box.z1), 9 * k, 7.5 * k, dt) && t > 1.3 || t > 5) {   /* from the creak to the blow there are two seconds and more */ this.set('listen'); this.noise = 0; G.audio.sfx('heart', { v: 1 }); } }
    else if (this.st === 'listen') { this.lift = damp(this.lift, .75, 6, dt); this.tilt = damp(this.tilt, .3, 6, dt); if (t > .55 && this.noise > .14 && P.pos.x > -33) this.aim(P.pos); else if (t > 1.5) { /* he sits behind something: then it feels its way past on the far side of that */ const o = this.blocks.find(o => o.on && Math.abs(P.pos.z - o.z) < o.r + .4 && P.pos.x < o.x - .6); if (o) this.heard.z = o.z + (P.pos.z > o.z ? -1 : 1) * (o.r + W + .12); this.set('feel'); } }
    else if (this.st === 'feel') { this.pat(dt, 1.9, .8); this.go(Math.max(this.box.x0, this.box.x1 - t * 2.7), clamp(this.heard.z, this.box.z0, this.box.z1), 3.2, 3, dt); if (t > 3) this.elsewhere(); }
    else if (this.st === 'warn') { const T = this.again ? .62 : .78; this.lift = damp(this.lift, 3, 11, dt); this.tilt = damp(this.tilt, -.35, 9, dt); this.go(this.lock.x, this.lock.z, 13, 10, dt); if (t > T) { this.caught = false; this.set('strike'); } }
    else if (this.st === 'strike') { this.lift = Math.max(0, this.lift - 24 * dt); this.tilt = damp(this.tilt, 0, 30, dt); if (this.lift <= 0) { this.touch(1.3); this.slam?.(p); G.audio.sfx('slam', { at: p, v: 1 }); G.cam.add(.4); if (this.caught || (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < W + 1 && P.pos.y < 1.5)) this.graze(); this.set('drag'); } }
    else if (this.st === 'drag') { this.tilt = damp(this.tilt, .12, 10, dt); if (t > .22) { if (t - dt <= .22) G.audio.sfx('swipe', { at: p }); this.go(this.box.x1, p.z, 9.5, 0, dt); if (rnd() < dt * 30) G.fx.dust(V(p.x, .1, p.z + rnd(-.8, .8)), 2, 1); if (rnd() < dt * 3) this.print?.(p); } if (t > .9) { if (this.hits || this.again > 1) { this.hits = 0; this.elsewhere(); } else { this.again++; this.heard.copy(P.pos); this.noise = 0; this.set('listen'); } } }
    if (this.st !== 'script') this.body();
  }
  private aim(q: THREE.Vector3) { const z = clamp(q.z, this.box.z0, this.box.z1), x = Math.max(clamp(q.x, this.box.x0, this.box.x1), this.limit(z)); this.lock.set(x, 0, z); this.set('warn'); const v = this.lock; G.audio.sfx('claws', { at: v, v: 1.5 }); G.audio.sfx('creak', { at: v, v: 1.1 }); }
  private graze() { const P = G.player; if (P.hurt(a.set(P.pos.x + 3, 0, P.pos.z + clamp(this.pos.z - P.pos.z, -1, 1)), 1, 15)) this.hits++; }
  /** The limb is solid. It finds what it touches while it feels about and hurts while it rakes; whatever happens it never enters him nor he it: he is shoved clear, and where there is no room for that the paw stops. */
  private body() {
    const P = G.player, p = this.pos, q = P.pos; if (P.dying || P.ghost) return; const gap = (out: THREE.Vector3) => { const x = clamp(q.x, p.x - .2, p.x + this.len), dx = q.x - x, dz = q.z - p.z, d = Math.hypot(dx, dz); out.set(d > .02 ? dx / d : 0, 0, d > .02 ? dz / d : 1); return q.y > this.lift + 2.2 || this.lift > 1.6 ? 0 : (q.x < p.x + 2.4 ? W : lerp(1, 1.65, sat((q.x - p.x - 2.4) / 12))) + .95 - d; };
    let o = gap(a); if (o <= 0) return; if (this.st === 'drag' && this.t > .2) this.graze(); else if (this.st === 'strike') this.caught = true; else if ((this.st === 'feel' || this.st === 'elsewhere') && q.x < p.x + 2.4 && P.inv <= 0) { this.again = 0; this.aim(q); }
    const step = Math.min(o, .4), s = a.z >= 0 ? 1 : -1; for (const [x, z] of [[a.x, a.z], [-.5, s * .86], [-1, 0], [0, s], [0, -s]]) { b.set(x, 0, z); if (G.phys.cast(c.set(q.x, q.y + .5, q.z), b, step + .6, GR.STATIC | GR.DYN)) continue; q.addScaledVector(b, step); break; }
    if (gap(a) > .02) { p.x = Math.max(p.x, this.prev.x); p.z = this.prev.z; if (this.st === 'strike') this.lift = Math.max(this.lift, Math.min(this.plift, 1.7)); }
  }
  /** Scripted: glides to a place in `sec` seconds; the promise resolves when it is there. */
  to(S: Scope, x: number, z: number, lift: number, sec: number, tilt = 0) { const f = this.pos.clone(), l0 = this.lift, t0 = this.tilt; let t = 0; this.st = 'script'; return S.until(() => { t = Math.min(1, t + 1 / 60 / sec); const k = ss(0, 1, t); this.pos.set(lerp(f.x, x, k), 0, lerp(f.z, z, k)); this.lift = lerp(l0, lift, k); this.tilt = lerp(t0, tilt, k); return t >= 1; }); }
  frame(dt: number, k: number) {
    if (this.st === 'gone') { if (this.obj.visible) this.drape(); this.obj.visible = false; return; } this.obj.visible = true; const { root, rig, fur } = this.A, x = lerp(this.prev.x, this.pos.x, k), z = lerp(this.prev.z, this.pos.z, k), up = lerp(this.plift, this.lift, k), ti = lerp(this.ptilt, this.tilt, k) + (this.st === 'warn' ? Math.sin(G.time * 46) * .03 : 0), sh = b.set(x + .7 + this.len * .975, 2.35 + Math.min(.5, up * .15), z), m = rig.rest.armL.mp;
    root.position.set(sh.x + m.z * S0, sh.y - m.y * S0, sh.z - m.x * S0); rig.reset(); const bare = this.st === 'warn' || this.st === 'strike' || this.st === 'drag' ? 1 : 0, air = sat(up * .9); this.out = damp(this.out, bare, 13, dt); for (let i = 0; i < 4; i++) { const s = i < 2 ? -1 : 1, o = i === 0 || i === 3 ? 1 : .4; rig.rot('toe' + i + 'L', lerp(.34, -.30, this.out) * air + this.out * .05, s * o * (.24 * this.out - .05 * (1 - this.out))); rig.shift('claw' + i + 'L', 0, .007 * (1 - this.out), -.0235 * (1 - this.out)); }   // spread and bare when it means it, curled and soft when it only walks
    root.updateMatrixWorld(true); const wr = this.A.wrist * S0, tg = a.set(x + .7, up + wr * Math.cos(ti) + Math.max(0, ti) * .7, z); rig.ik('armL', 'foreL', 'handL', tg, UP); root.getWorldQuaternion(Q); rig.flat('handL', Q.multiply(Q2.setFromEuler(E.set(ti, 0, 0)))); root.updateMatrixWorld(true); this.drape();
    this.bulk.position.set(sh.x + 3.2, 4.8, z); this.A.hand.getWorldPosition(c);
    const w = this.st === 'warn' || this.st === 'strike'; this.shade.visible = w; if (w) { const g = this.st === 'strike' ? 1 : sat(this.t / .5); this.shade.position.set(this.lock.x, .07, this.lock.z); this.shade.scale.setScalar(lerp(1.4, 4, g)); } fur.lod(G.camera.position.distanceTo(c));
  }
  /** The blanket hangs over the opening: its hem is lifted by whatever reaches in below it. */
  drape() {
    const m = this.hem; if (!m) return; const at = m.geometry.attributes.position as THREE.BufferAttribute; if (!this.hang.length) for (let i = 0; i < at.count; i++) if (at.getX(i) > HEM - .3 && at.getY(i) < 9.5) this.hang.push({ i, y: at.getY(i), z: at.getZ(i) }); let top = -9, z = 0;
    if (this.st !== 'gone') { const r = this.A.rig, n = ['armL', 'foreL', 'handL'].map(k => r.world(k, V())); z = n[0].z; for (let i = 0; i < 2; i++) for (const X of [HEM - .4, HEM + 1.4]) { const p = n[i], q = n[i + 1], k = (X - p.x) / (q.x - p.x); if (k >= -.3 && k <= 1.1) top = Math.max(top, lerp(p.y, q.y, sat(k)) + 2.2); } }
    for (const h of this.hang) at.setY(h.i, Math.max(h.y, top * (1 - .6 * ss(2, 4.6, Math.abs(h.z - z))))); at.needsUpdate = true;
  }
  dispose() { this.st = 'gone'; this.drape(); this.obj.removeFromParent(); }
}
