// What a mouse sees is what a mouse touches. Scenery whose collider is missing, or smaller than the mesh, gets the mesh itself as an extra collider.
// These covers have a group of their own: the camera looks through them, the floor queries and the character controller do not know them (it sticks on fine meshes),
// but heads stay out of them and bodies are held off them (`keepOut` and `lean` in creatures/head.ts). They follow scenery that moves and go when it is hidden.
import R from '@dimforge/rapier3d-compat'; import * as THREE from 'three/webgpu'; import { G } from '../core/ctx'; import { V } from '../core/math'; import { GR } from './world'; import { LAYER_FX } from '../render/pipeline';
type Entry = { o: any; inv: THREE.Matrix4; last: THREE.Matrix4; body: any; col: any; on: boolean; /** Has moved before: its place is worked out anew every step, not taken from the last picture. */ moves?: boolean };
const a = V(), b = V(), c = V(), p = V(), s = V(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), LEAF = /leaf|leaves|fern|grass|flower|petal|calathea|anthurium|botany|vine|moss/i;
export class Cover {
  list: Entry[] = []; private seen = new WeakSet<any>(); private n = 0;
  constructor(public root: THREE.Object3D, private actors: () => any[]) {}
  /** Leaves bend, glass and glows are no surface, shader-moved cloth is not where its mesh says. */
  private hard(o: any) { if (!o.isMesh || o.isSkinnedMesh || o.name === 'fur' || !o.geometry?.attributes.position || o.layers.isEnabled(LAYER_FX)) return false; /* scenery drawn as part of a merged mesh (render/still.ts) is on no layer at all, but it is there */ const M: any[] = [].concat(o.material as any); if (M.every(k => k.transparent || k.depthWrite === false || k.side === THREE.BackSide || k.positionNode)) return false; for (let x = o; x && x !== this.root; x = x.parent) if (x.userData.soft) return false; if (LEAF.test(o.name) || M.some(k => k.alphaTest > 0 || LEAF.test(k.name))) { o.userData.soft = true; return false; } return true; }
  /** Looks at every mesh it has not seen yet. */
  scan() {
    const skip = new Set<any>(); for (const x of this.actors()) for (const k of [x.obj, x.mouse?.root, x.cat?.root]) if (k && k !== this.root) skip.add(k); for (const d of G.phys.dyn) skip.add(d.obj); this.root.updateWorldMatrix(true, true);
    const walk = (o: any) => { if (skip.has(o)) return; if (o.isMesh && !this.seen.has(o)) { this.seen.add(o); if (this.hard(o) && this.bare(o)) this.put(o); } for (const k of o.children) walk(k); }; walk(this.root);
  }
  private tri(o: any, i: number, at: THREE.Matrix4) { const g = o.geometry, P = g.attributes.position, I = g.index; [a, b, c].forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(i * 3 + k) : i * 3 + k).applyMatrix4(at)); }
  /** Rugs, litter, paper: what lies this low on a floor he walks over, and what lies inside a collider he cannot reach. Such surface needs no cover, and as one it would only trip him. */
  private low(x: number, y: number, z: number) { this.ray.origin = { x, y: y + .02, z }; const h = G.phys.w.castRay(this.ray, .40, true, undefined, (0xffff << 16) | GR.STATIC | GR.THIN); return !!h; }
  private ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  /** Does more than a trace of the surface lie clear of every collider? */
  private bare(o: any) {
    const g = o.geometry, T = Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3); if (!T) return false; if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getSize(s).multiply(p.setFromMatrixScale(o.matrixWorld)); if (Math.max(s.x, s.y, s.z) < .2) return false; if (o.isInstancedMesh) { o.getMatrixAt(0, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld); const at = m.clone();
    // points spread by area, the same ones every time
    const st = Math.max(1, Math.floor(T / 1500)), A: number[] = [], id: number[] = []; let sum = 0; for (let i = 0; i < T; i += st) { this.tri(o, i, at); sum += b.sub(a).cross(c.sub(a)).length(); A.push(sum); id.push(i); } if (sum < .02) return false; let k = 0, open = 0; const N = Math.max(140, Math.min(1200, Math.round(sum)));
    for (let j = 0; j < N; j++) { const x = (j + .5) / N * sum; while (k < A.length - 1 && A[k] < x) k++; this.tri(o, id[k], at); let u = (j * .7548777) % 1, v = (j * .5698403) % 1; if (u + v > 1) { u = 1 - u; v = 1 - v; } p.copy(a).addScaledVector(b.sub(a), u).addScaledVector(c.sub(a), v); const h = G.phys.w.projectPoint(p, true, undefined, (0xffff << 16) | GR.STATIC | GR.THIN); if (!h || Math.hypot(h.point.x - p.x, h.point.y - p.y, h.point.z - p.z) > .05) if (!this.low(p.x, p.y, p.z) && ++open > 1) return true; } return false;
  }
  private put(o: any) {
    const g = o.geometry, P = g.attributes.position, n = P.count, N = o.isInstancedMesh ? o.count : 1, I = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i); if (N * I.length > 1.2e6) return; const X = new Float32Array(n * N * 3), J = new Uint32Array(I.length * N);
    for (let k = 0; k < N; k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld); for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m).toArray(X, (k * n + i) * 3); } for (let i = 0; i < I.length; i++) J[k * I.length + i] = I[i] + k * n; }
    const L = new Uint8Array(n * N); for (let i = 0; i < n * N; i++) L[i] = this.low(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]) ? 1 : 0; let e = 0; const mid = (i: number, k: number) => (X[J[i] * 3 + k] + X[J[i + 1] * 3 + k] + X[J[i + 2] * 3 + k]) / 3;
    for (let i = 0; i < J.length; i += 3) { if (L[J[i]] && L[J[i + 1]] && L[J[i + 2]] && this.low(mid(i, 0), mid(i, 1), mid(i, 2))) continue; J[e] = J[i]; J[e + 1] = J[i + 1]; J[e + 2] = J[i + 2]; e += 3; } if (!e) return;
    const w = G.phys.w, body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()), col = w.createCollider(R.ColliderDesc.trimesh(X, J.slice(0, e)).setCollisionGroups((GR.COVER << 16) | GR.PLAYER).setFriction(.8), body); this.list.push({ o, inv: o.matrixWorld.clone().invert(), last: o.matrixWorld.clone(), body, col, on: true });
  }
  tick() {
    const look = this.n++ % 6 === 0; if (this.n % 60 === 0) this.scan();
    for (const e of this.list) { if (look) { let on = false; for (let x = e.o; x; x = x.parent) { if (!x.visible) break; if (x === this.root) { on = true; break; } } if (on !== e.on) { e.on = on; e.col.setEnabled(on); } } if (!e.on) continue; if (e.moves) e.o.updateWorldMatrix(true, false); if (e.last.equals(e.o.matrixWorld)) continue; e.moves = true; e.last.copy(e.o.matrixWorld); m.multiplyMatrices(e.o.matrixWorld, e.inv).decompose(p, q, s); if (Math.abs(s.x - 1) + Math.abs(s.y - 1) + Math.abs(s.z - 1) > .05) { e.col.setEnabled(false); e.on = false; e.o.userData.soft = true; continue; } e.body.setNextKinematicTranslation(p); e.body.setNextKinematicRotation(q); }
  }
}
