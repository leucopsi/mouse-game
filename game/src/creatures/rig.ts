// Pose helpers on top of a three.js skeleton. Every offset is an Euler angle in the animal's own frame (x left, y up, z forward),
// so "+x pitches the nose down" is true for every bone whatever its roll.
import { Object3D, Vector3, Quaternion, Euler, Matrix4, BufferGeometry, BufferAttribute, SkinnedMesh } from 'three/webgpu';
import { G } from '../core/ctx';
const q1 = new Quaternion(), q2 = new Quaternion(), q3 = new Quaternion(), e = new Euler(), a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), n = new Vector3(), k = new Vector3();
const joined = new WeakMap<any, Map<string, BufferGeometry>>();
/** One geometry out of the parts of an animal, made once for each model. */
function join(key: any, name: string, l: any[], names: string[], open?: (material: string) => boolean) {
  let m = joined.get(key); if (!m) joined.set(key, m = new Map()); let g = m.get(name); if (g) return g; g = new BufferGeometry(); const n = l.reduce((s, o) => s + o.geometry.attributes.position.count, 0), ix: number[] = []; let at = 0;
  for (const k of names) { const size = l[0].geometry.attributes[k].itemSize, a = k === 'skinIndex' ? new Uint16Array(n * size) : new Float32Array(n * size); let w = 0; for (const o of l) { const q = o.geometry.attributes[k]; for (let v = 0; v < q.count; v++) for (let c = 0; c < size; c++) a[w++] = q.getComponent(v, c); } g.setAttribute(k, new BufferAttribute(a, size)); }
  for (const o of l) { const q = o.geometry.index; for (let v = 0; v < q.count; v++) ix.push(q.getX(v) + at); /* shadows are cast by back faces, and thin parts have none */ if (open?.(o.material.name)) for (let v = 0; v < q.count; v += 3) ix.push(q.getX(v) + at, q.getX(v + 2) + at, q.getX(v + 1) + at); at += o.geometry.attributes.position.count; } g.setIndex(ix); m.set(name, g); return g;
}
export const LAYER_CAST = 3;
/** A cloned animal comes as eight to fourteen meshes, each with a skeleton of its own, and all of that is worked out and drawn again in every pass and for every lamp.
 *  Here parts that look alike become one mesh, all share one skeleton, and one plain mesh, which only shadow maps see, casts the shadow of the whole. Returns the meshes that are left. */
export function fewer(key: any, meshes: any[], look: (material: string) => string, casts: (material: string) => boolean, open: (material: string) => boolean): any[] {
  const a = meshes[0]; if (G.opts.plain || !meshes.every(o => o.isSkinnedMesh && o.geometry.index && o.bindMatrix.equals(a.bindMatrix) && o.skeleton.bones.length === a.skeleton.bones.length && o.skeleton.bones.every((b: any, i: number) => b === a.skeleton.bones[i] && o.skeleton.boneInverses[i].equals(a.skeleton.boneInverses[i])))) { for (const o of meshes) o.castShadow = casts(o.material.name); return meshes; }
  const sets = new Map<string, any[]>(), left: any[] = [], cast = meshes.filter(o => casts(o.material.name)), bind = (o: any) => o.bind(a.skeleton, a.bindMatrix.clone()); for (const o of meshes) { const k = look(o.material.name); (sets.get(k) ?? sets.set(k, []).get(k)!).push(o); }
  const all = new SkinnedMesh(join(key, 'all', cast, ['position', 'normal', 'skinIndex', 'skinWeight'], open)); bind(all); all.name = 'fur'; /* outlines, checks and the light bake leave out what has this name */ all.castShadow = true; all.receiveShadow = false; all.frustumCulled = false; all.layers.set(LAYER_CAST); all.userData.noCollide = all.userData.shared = true; a.parent.add(all);
  for (const [k, l] of sets) { const o = l[0]; if (l.length > 1) { o.geometry = join(key, k, l, ['position', 'normal', 'color', 'skinIndex', 'skinWeight']); for (const x of l.slice(1)) x.removeFromParent(); } bind(o); o.castShadow = false; left.push(o); }
  return left;
}
export class Rig {
  bones: Record<string, any> = {}; rest: Record<string, { lq: Quaternion; lp: Vector3; pq: Quaternion; mp: Vector3 }> = {};
  constructor(public model: Object3D) {
    model.updateMatrixWorld(true); const inv = new Matrix4().copy(model.matrixWorld).invert(), m = new Matrix4(), s = new Vector3();
    model.traverse((o: any) => { if (!o.isBone) return; const pq = new Quaternion(), mp = new Vector3(); m.multiplyMatrices(inv, o.parent.matrixWorld).decompose(s, pq, new Vector3()); mp.setFromMatrixPosition(m.multiplyMatrices(inv, o.matrixWorld)); const key = o.name.replace(/[.]/g, ''); this.bones[key] = o; this.rest[key] = { lq: o.quaternion.clone(), lp: o.position.clone(), pq, mp }; });
  }
  reset() { for (const i in this.bones) { this.bones[i].quaternion.copy(this.rest[i].lq); this.bones[i].position.copy(this.rest[i].lp); } }
  rot(name: string, x: number, y = 0, z = 0) { const o = this.bones[name], r = this.rest[name]; q1.setFromEuler(e.set(x, y, z, 'YXZ')); o.quaternion.copy(q2.copy(r.pq).invert()).multiply(q1).multiply(r.pq).multiply(r.lq); }
  /** The rotation `rot` would give a bone, without setting it. */
  lay(name: string, x: number, out: Quaternion) { const r = this.rest[name]; return out.copy(q2.copy(r.pq).invert()).multiply(q1.setFromEuler(e.set(x, 0, 0, 'YXZ'))).multiply(r.pq).multiply(r.lq); }
  /** Moves a bone by an offset given in the animal's frame. */
  shift(name: string, x: number, y: number, z: number) { const o = this.bones[name], r = this.rest[name]; o.position.copy(r.lp).add(a.set(x, y, z).applyQuaternion(q1.copy(r.pq).invert())); }
  world(name: string, out: Vector3) { return out.setFromMatrixPosition(this.bones[name].matrixWorld); }
  /** Turns bone `o` in world space by `dq` and refreshes its subtree. */
  private turn(o: any, dq: Quaternion) { o.parent.getWorldQuaternion(q2); o.getWorldQuaternion(q3); o.quaternion.copy(q2.invert()).multiply(dq).multiply(q3); o.updateMatrixWorld(true); }
  aim(name: string, child: string | null, dir: Vector3) { const o = this.bones[name]; a.setFromMatrixPosition(o.matrixWorld); if (child) b.setFromMatrixPosition(this.bones[child].matrixWorld); else b.copy(o.userData.tip ?? c.set(0, 1, 0)).applyMatrix4(o.matrixWorld); b.sub(a).normalize(); this.turn(o, q1.setFromUnitVectors(b, dir)); }
  /** Analytic two-bone IK in world space. `pole` is a world direction the middle joint bends towards. */
  ik(up: string, lo: string, end: string, target: Vector3, pole: Vector3) {
    const U = this.bones[up], L = this.bones[lo], E = this.bones[end]; a.setFromMatrixPosition(U.matrixWorld); b.setFromMatrixPosition(L.matrixWorld); c.setFromMatrixPosition(E.matrixWorld);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c); d.copy(target).sub(a); const D = Math.min(Math.max(d.length(), Math.abs(l1 - l2) * 1.02 + 1e-4), (l1 + l2) * .998); d.normalize();
    const ca = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), h = l1 * Math.sqrt(Math.max(0, 1 - ca * ca)); n.copy(pole).addScaledVector(d, -pole.dot(d)); if (n.lengthSq() < 1e-6) n.set(0, 1, 0); n.normalize(); k.copy(a).addScaledVector(d, l1 * ca).addScaledVector(n, h);
    b.sub(a).normalize(); this.turn(U, q1.setFromUnitVectors(b, n.copy(k).sub(a).normalize())); b.setFromMatrixPosition(L.matrixWorld); c.setFromMatrixPosition(E.matrixWorld).sub(b).normalize(); n.copy(a).addScaledVector(d, D).sub(b).normalize(); this.turn(L, q1.setFromUnitVectors(c, n));
  }
  /** Sets a bone's world orientation to the model orientation `mq` times its rest orientation (keeps hands and feet flat). */
  flat(name: string, mq: Quaternion, w = 1) { const o = this.bones[name], r = this.rest[name]; o.parent.getWorldQuaternion(q2).invert(); q3.copy(q2).multiply(mq).multiply(r.pq).multiply(r.lq); o.quaternion.slerp(q3, w); o.updateMatrixWorld(true); }
}
/** One leg: plant = where it stands, from = where the present step began, cur = now; k = progress of a step taken on the spot; th = heel roll. */
export type Leg = { up: string; lo: string; end: string; off: number; hind: boolean; s: number; plant: Vector3; from: Vector3; cur: Vector3; st: boolean; k: number; th: number };
/** Standing: a foot that is out of place is lifted and set down, never dragged. Feet of one side or one pair take turns. */
export function stepTo(legs: Leg[], l: Leg, to: Vector3, dt: number, dur: number, near: number, h: number) {
  if (l.k >= 1) { const far = Math.hypot(l.cur.x - to.x, l.cur.z - to.z); if (!l.st || far > near * 3 || (far > near && !legs.some(o => o !== l && o.k < 1 && (o.hind === l.hind || o.s === l.s)))) { l.from.copy(l.cur); l.k = 0; } else l.cur.y += (to.y - l.cur.y) * (1 - Math.exp(-14 * dt)); }
  if (l.k < 1) { l.k = Math.min(1, l.k + dt / dur); l.cur.lerpVectors(l.from, to, l.k * l.k * (3 - 2 * l.k)); l.cur.y += Math.sin(Math.PI * l.k) * h; if (l.k === 1) l.cur.copy(to); }
  l.st = l.k >= 1; l.plant.copy(l.cur);
}
/** Position-based chain for tails and scarves. */
export class Chain {
  p: Vector3[]; o: Vector3[]; constructor(public n: number, public len: number, public drag = .06, public grav = 14) { this.p = Array.from({ length: n }, () => new Vector3()); this.o = this.p.map(x => x.clone()); }
  place(root: Vector3, dir: Vector3) { this.p.forEach((q, i) => { q.copy(root).addScaledVector(dir, i * this.len); this.o[i].copy(q); }); }
  /** want(i) optionally gives a rest direction for segment i with stiffness; floor is the ground height. */
  step(root: Vector3, dt: number, floor: number | ((i: number) => number), want?: (i: number, out: Vector3) => number, wind?: Vector3, wall?: ((q: Vector3, p: Vector3) => void) | null) {
    if (this.p[0].distanceToSquared(root) > 9) this.place(root, a.set(0, -.2, -1).normalize()); const s = Math.min(1.5, dt * 60), g = this.grav * dt * dt;
    for (let i = 1; i < this.n; i++) { const p = this.p[i], o = this.o[i]; b.copy(p).sub(o).multiplyScalar(Math.pow(1 - this.drag, s)); o.copy(p); p.add(b); p.y -= g; if (wind) p.addScaledVector(wind, dt * dt); }
    const at = typeof floor === 'number' ? null : this.p.map((_, i) => floor(i));
    this.o[0].copy(this.p[0]); this.p[0].copy(root);
    for (let it = 0; it < 4; it++) for (let i = 1; i < this.n; i++) { const p = this.p[i], q = this.p[i - 1]; if (want && it === 0) { const w = want(i - 1, c); p.lerp(b.copy(q).addScaledVector(c, this.len), 1 - Math.pow(1 - w, s)); } b.copy(p).sub(q); const L = b.length() || 1e-5; p.copy(q).addScaledVector(b, this.len / L); const fl = at ? at[i] : floor as number; if (p.y < fl) p.y = fl; if (wall && it > 1) wall(q, p); }
  }
}
/** A tail lies against things instead of going through them: if the way from q to p meets a wall, p slides out along the wall's normal. */
const dw = new Vector3();
export function around(q: Vector3, p: Vector3, mask: number) {
  dw.copy(p).sub(q); const L = dw.length(); if (L < 1e-4) return; dw.divideScalar(L); const h = G.phys.cast(q, dw, L + .02, mask); if (!h || h.timeOfImpact < 1e-3 || h.normal.y > .6) return;
  const n = h.normal, k = (L - h.timeOfImpact) * -(dw.x * n.x + dw.y * n.y + dw.z * n.z) + .03; if (k > 0) { p.x += n.x * k; p.y += n.y * k; p.z += n.z * k; }
}
