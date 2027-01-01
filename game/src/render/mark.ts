// High contrast: a bright edge round everything that can hurt a mouse. Off by default.
import * as THREE from 'three/webgpu'; import * as T from 'three/tsl'; import { G } from '../core/ctx';
const { positionLocal, normalLocal, uniform, vec4 } = T as any, mats = new Map<number, any>();
/** The object's own hull, turned inside out and a little larger. `w` is the width of the edge in the mesh's own units. */
function edge(w: number) { const k = Math.round(w * 1000); let m = mats.get(k); if (!m) { m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false }); m.positionNode = positionLocal.add(normalLocal.normalize().mul(uniform(w))); m.colorNode = vec4(uniform(new THREE.Color('#fff04a').multiplyScalar(1.05)), 1); mats.set(k, m); } return m; }
/** Hunters, the arm under the bed, the vacuum cleaner and traps say so by what they can do. */
const danger = (a: any) => typeof a.hunts === 'function' || !!a.motor || !!a.cat || a.danger || (a.armed !== undefined && a.bar);
const s = new THREE.Vector3();
export class Marks {
  private on: THREE.Object3D[] = []; private who = new WeakSet<object>(); private t = 0;
  private clear() { for (const o of this.on) o.removeFromParent(); this.on = []; this.who = new WeakSet(); }
  tick(dt: number) {
    if (!G.opts.mark) { if (this.on.length) this.clear(); return; } if ((this.t -= dt) > 0 || !G.level) return; this.t = .4; this.on = this.on.filter(o => o.parent?.parent);
    for (const a of G.level.actors) { const root = a.cat?.root ?? a.obj; if (!root || this.who.has(a) || !danger(a)) continue; this.who.add(a); const list: any[] = []; root.updateMatrixWorld(true); root.traverse((o: any) => { if (o.isMesh && !o.isInstancedMesh && o.name !== 'fur' && !/whisker/i.test(o.name) && !o.userData.noCollide && !o.material?.transparent) list.push(o); });
      for (const o of list) { const furry = o.children.some((c: any) => c.name === 'fur') || !!o.parent?.children.some((c: any) => c.name === 'fur' && c.geometry === o.geometry), w = (furry ? .26 : .07) / Math.max(1e-3, o.getWorldScale(s).x), m: any = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, edge(w)) : new THREE.Mesh(o.geometry, edge(w)); if (o.isSkinnedMesh) m.bind(o.skeleton, o.bindMatrix); m.name = 'edge'; m.frustumCulled = false; m.userData.noCollide = m.userData.shared = true; o.add(m); this.on.push(m); } }
  }
}
