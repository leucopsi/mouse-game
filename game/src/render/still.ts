// Scenery that stands still. When a room is finished, all its meshes that share a material become one mesh on their own layer, so a
// frame needs tens of draw calls instead of hundreds, and shadow maps can keep them from frame to frame (shadows.ts).
// Nothing in a chapter needs to know: the original objects stay in the scene, only undrawn. As soon as one of them is moved, hidden,
// recoloured or taken away, by anybody, it is cut out of the merged mesh and drawn by itself again.
import * as THREE from 'three/webgpu'; import * as T from 'three/tsl'; import { G } from '../core/ctx';
export const LAYER_STILL = 2; const { attribute } = T as any;
type Node = { o: any; up: any; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 };
type Part = { o: any; m: any; cast: boolean; host: any; at: number; n: number };
type Unit = { root: any; nodes: Node[]; parts: Part[]; whole: boolean };
type Paint = { m: any; c: number; r: number; k: number; e: number };
const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'displacementMap', 'alphaMap', 'lightMap'], v = new THREE.Vector3(), nm = new THREE.Matrix3();
/** Nodes that a merged mesh cannot carry: they read the object's own space, or something unknown. `userData.world` vouches for a material. */
const known = (m: any) => { if (m.userData.world) return true; for (const k in m) if (k.endsWith('Node') && m[k] && !m[k].bumps) return false; return true; };
const mergeable = (m: any) => m && !Array.isArray(m) && (m.isMeshStandardMaterial || m.isMeshStandardNodeMaterial) && !m.transparent && !m.alphaTest && !m.alphaHash && m.visible && !m.wireframe && known(m);
const plain = (m: any) => !m.isMeshPhysicalMaterial && !m.isMeshPhysicalNodeMaterial && m.side === THREE.FrontSide && !m.flatShading && !m.userData.world && (m.emissiveIntensity === 0 || m.emissive.getHex() === 0) && MAPS.every(k => !m[k]);
export class Still {
  units: Unit[] = []; root = new THREE.Group(); /** Goes up whenever a shadow map that was kept is out of date. */ version = 0; paint: Paint[] = []; flat: any = null; private rest = new Set<any>();
  constructor(public group: THREE.Group, skip: Set<any>) {
    this.root.name = 'still'; G.scene.updateMatrixWorld(true); const bins = new Map<string, Part[]>(), seen = new Set<any>();
    for (const root of group.children as any[]) {
      if (skip.has(root) || !root.visible || root.isLight) continue; const u: Unit = { root, nodes: [], parts: [], whole: true }; let live = false;
      const walk = (o: any) => { if (o.isBone || o.isSkinnedMesh || o.userData.live) { live = true; return; } u.nodes.push({ o, up: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); if (!o.visible) { live = true; return; } if (o.isMesh && o.layers.mask === 1 && o.name !== 'fur') u.parts.push({ o, m: o.material, cast: o.castShadow, host: null, at: 0, n: 0 }); else if (!o.isGroup && o.type !== 'Object3D') u.whole = false; for (const c of o.children) walk(c); };
      walk(root); if (live || !u.parts.length) continue; this.units.push(u);
      for (const p of u.parts) { const o = p.o, g = o.geometry; if (o.isInstancedMesh || !mergeable(p.m) || g.morphAttributes?.position?.length || !g.attributes.normal) { this.own(p); continue; } const f = plain(p.m); if (f && !seen.has(p.m)) { seen.add(p.m); this.paint.push(this.note(p.m)); } const at = this.needs(p.m, g); if (!at) { this.own(p); continue; } const k = `${f ? 'flat' : p.m.uuid}|${+o.castShadow}${+o.receiveShadow}|${at}`; (bins.get(k) ?? bins.set(k, []).get(k)!).push(p); }
    }
    // a long hall is merged in stretches, so that what lies behind the camera or far down the hall can be left out
    const box = new THREE.Box3().setFromPoints([...bins.values()].flat().map(p => new THREE.Vector3().setFromMatrixPosition(p.o.matrixWorld))), cut = 90; if (box.max.x - box.min.x > 200 || box.max.z - box.min.z > 200) for (const [k, l] of [...bins]) { bins.delete(k); for (const p of l) { v.setFromMatrixPosition(p.o.matrixWorld); const q = `${k}|${Math.floor((v.x - box.min.x) / cut)},${Math.floor((v.z - box.min.z) / cut)}`; (bins.get(q) ?? bins.set(q, []).get(q)!).push(p); } }
    for (const [k, l] of bins) if (l.length === 1 && !k.startsWith('flat')) this.own(l[0]); else this.merge(l, k.split('|')[2].split(','), k.startsWith('flat')); G.scene.add(this.root);
    // the scene is walked three times a frame or more; what stands still needs no new matrices
    for (const u of this.units) if (u.whole) this.rest.add(u.root); const rest = this.rest; (group as any).updateMatrixWorld = function (force?: boolean) { if (this.matrixAutoUpdate) this.updateMatrix(); if (this.matrixWorldNeedsUpdate || force) { this.matrixWorld.multiplyMatrices(this.parent?.matrixWorld ?? this.matrix, this.matrix); this.matrixWorldNeedsUpdate = false; force = true; } for (const c of this.children) if (force || !rest.has(c)) c.updateMatrixWorld(force); }; this.version++;
  }
  private note(m: any): Paint { return { m, c: m.color.getHex(), r: m.roughness, k: m.metalness, e: m.emissive.getHex() }; }
  /** Vertex data the material reads, or null when this mesh cannot supply it. */
  private needs(m: any, g: any) { const a = ['position', 'normal'], tex = m.userData.world || MAPS.some(k => m[k]); if (tex) { if (!g.attributes.uv) return null; a.push('uv'); if (MAPS.some(k => m[k]?.channel > 0)) { if (!g.attributes.uv1) return null; a.push('uv1'); } if (m.normalMap && g.attributes.tangent) a.push('tangent'); } if (m.vertexColors) { if (!g.attributes.color) return null; if (!plain(m)) a.push('color'); } return a.join(','); }
  /** Not merged, but still kept in the shadow maps. */
  private own(p: Part) { p.host = null; p.o.layers.set(LAYER_STILL); }
  private merge(l: Part[], names: string[], flat: boolean) {
    let V = 0, I = 0; for (const p of l) { const g = p.o.geometry; V += g.attributes.position.count; I += g.index ? g.index.count : g.attributes.position.count; }
    const size = (n: string) => n === 'uv' || n === 'uv1' ? 2 : n === 'tangent' ? 4 : n === 'color' ? l[0].o.geometry.attributes.color.itemSize : 3, A: Record<string, Float32Array> = {}; for (const n of names) A[n] = new Float32Array(V * size(n)); const C = flat ? new Float32Array(V * 3) : null, Q = flat ? new Float32Array(V * 2) : null, ix = new Uint32Array(I); let b = 0, i0 = 0;
    for (const p of l) {
      const o = p.o, g = o.geometry, n = g.attributes.position.count, M = o.matrixWorld, turn = M.determinant() < 0; nm.getNormalMatrix(M);
      for (const k of names) { const a = g.attributes[k], z = size(k), out = A[k]; for (let i = 0; i < n; i++) { const w = (b + i) * z; if (k === 'position') { v.fromBufferAttribute(a, i).applyMatrix4(M); out[w] = v.x; out[w + 1] = v.y; out[w + 2] = v.z; } else if (k === 'normal') { v.fromBufferAttribute(a, i).applyMatrix3(nm).normalize(); out[w] = v.x; out[w + 1] = v.y; out[w + 2] = v.z; } else if (k === 'tangent') { v.fromBufferAttribute(a, i).transformDirection(M); out[w] = v.x; out[w + 1] = v.y; out[w + 2] = v.z; out[w + 3] = a.getW(i) * (turn ? -1 : 1); } else for (let c = 0; c < z; c++) out[w + c] = a.getComponent(i, c); } }
      if (C && Q) { const m = p.m, col = m.vertexColors ? g.attributes.color : null; for (let i = 0; i < n; i++) { const w = b + i; C[w * 3] = m.color.r * (col ? col.getX(i) : 1); C[w * 3 + 1] = m.color.g * (col ? col.getY(i) : 1); C[w * 3 + 2] = m.color.b * (col ? col.getZ(i) : 1); Q[w * 2] = m.roughness; Q[w * 2 + 1] = m.metalness; } }
      const c = g.index ? g.index.count : n; p.at = i0; p.n = c; for (let i = 0; i < c; i++) ix[i0 + i] = b + (g.index ? g.index.getX(i) : i); if (turn) for (let i = i0; i < i0 + c; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } b += n; i0 += c;
    }
    const g = new THREE.BufferGeometry(); for (const n of names) g.setAttribute(n, new THREE.BufferAttribute(A[n], size(n))); let m = l[0].m; if (C && Q) { g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('_paint', new THREE.BufferAttribute(Q, 2)); if (!this.flat) { m = this.flat = new THREE.MeshStandardNodeMaterial({ vertexColors: true }); m.roughnessNode = attribute('_paint', 'vec2').x; m.metalnessNode = attribute('_paint', 'vec2').y; } m = this.flat; } g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
    const h: any = new THREE.Mesh(g, m); h.name = 'still'; h.castShadow = l[0].o.castShadow; h.receiveShadow = l[0].o.receiveShadow; h.layers.set(LAYER_STILL); h.matrixAutoUpdate = false; h.userData.soft = h.userData.noCollide = true; this.root.add(h); for (const p of l) { p.host = h; p.o.layers.mask = 0; }
  }
  /** Looks once per frame for things that did not stay as they were. */
  update() {
    for (const c of this.paint) { const m = c.m; if (m.color.getHex() !== c.c || m.roughness !== c.r || m.metalness !== c.k || m.emissive.getHex() !== c.e) { this.paint.splice(this.paint.indexOf(c), 1); for (const u of [...this.units]) if (u.parts.some(p => p.m === m)) this.free(u); break; } }
    for (let i = this.units.length - 1; i >= 0; i--) if (this.changed(this.units[i])) this.free(this.units[i]);
  }
  private changed(u: Unit) { for (const n of u.nodes) { const o = n.o, p = o.position, q = o.quaternion, s = o.scale; if (!o.visible || o.parent !== n.up || p.x !== n.p.x || p.y !== n.p.y || p.z !== n.p.z || q.x !== n.q.x || q.y !== n.q.y || q.z !== n.q.z || q.w !== n.q.w || s.x !== n.s.x || s.y !== n.s.y || s.z !== n.s.z) return true; } for (const p of u.parts) if (p.o.material !== p.m || p.o.castShadow !== p.cast) return true; return false; }
  free(u: Unit) {
    this.units.splice(this.units.indexOf(u), 1); this.rest.delete(u.root);
    for (const p of u.parts) { if (p.host) { const ix = p.host.geometry.index; ix.array.fill(0, p.at, p.at + p.n); ix.addUpdateRange(p.at, p.n); ix.needsUpdate = true; } p.o.layers.mask = 1; } if (u.root.parent) u.root.updateMatrixWorld(true); this.version++;
  }
  /** Draws the merged meshes on the common layer too, for cameras that know nothing of ours (the light probes). */
  plainly(on: boolean) { for (const h of this.root.children) if (on) h.layers.enable(0); else h.layers.disable(0); for (const u of this.units) for (const p of u.parts) if (!p.host) if (on) p.o.layers.enable(0); else p.o.layers.disable(0); }
  dispose() { delete (this.group as any).updateMatrixWorld; this.root.removeFromParent(); for (const h of this.root.children as any[]) h.geometry.dispose(); this.flat?.dispose(); this.units = []; this.paint = []; }
}
