// Shadow maps that remember. What stands still (still.ts) is drawn once into a map of its own; each frame starts from a copy of that
// map and adds only what moves, and a map that nothing moves in is left as it is. A room has five to twenty things that move.
import * as THREE from 'three/webgpu'; import { G } from '../core/ctx'; import { LAYER_STILL } from './still'; import { LAYER_CAST } from '../creatures/rig';
const { ShadowNode, PointShadowNode } = THREE as any, STILL = 1 << LAYER_STILL, MOVE = 1 | 1 << LAYER_CAST, V = THREE.Vector3, M = new THREE.Matrix4(), old = new THREE.Color();
type Ball = { o: any; c: THREE.Vector3; r: number }; let balls: Ball[] = [], at = -1;
/** A scene with nothing in it but what a face of a map has to show. Three walks through the whole scene for every face otherwise, and a lamp has six. */
export const few: any = new THREE.Scene(); few.matrixWorldAutoUpdate = false; few.name = 'few';
/** Spheres round everything that casts a shadow and may move, gathered once per frame; `o` is the object itself or a mesh above it, which brings it along. */
function movers(frame: any): Ball[] {
  if (at === frame.frameId) return balls; at = frame.frameId; balls = []; const walk = (o: any, top: any) => { if (!o.visible) return; if (o.isMesh && o.castShadow && o.layers.mask & MOVE) { const s = o.isSkinnedMesh || o.isInstancedMesh ? (o.boundingSphere ?? (o.computeBoundingSphere(), o.boundingSphere)) : (o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)); top ??= o; balls.push({ o: top, c: s.center.clone().applyMatrix4(o.matrixWorld), r: s.radius * o.matrixWorld.getMaxScaleOnAxis() * (o.isSkinnedMesh ? 1.5 : 1) }); } if (o.name !== 'still') for (const c of o.children) walk(c, top); };
  walk(frame.scene, null); return balls;
}
const seen = (f: THREE.Frustum): any[] => [...new Set(balls.filter(b => f.planes.every(p => p.distanceToPoint(b.c) > -b.r)).map(b => b.o))];
/** One face of a map: still things if they are out of date, a copy of them, then the movers on top. */
function face(n: any, frame: any, i: number, stale: boolean, moving: any[]) {
  const { shadowMap: map, still, shadow } = n, { renderer: r, scene } = frame, cam = shadow.camera, layers = cam.layers.mask, auto = r.autoClear, busy = moving.length > 0, show = (l: any[]) => { few.children = l; few.overrideMaterial = scene.overrideMaterial; r.render(few, cam); }; if (!stale && !busy && !n.had[i]) return;
  r.autoClear = true; if (stale) { cam.layers.mask = STILL; r.setRenderTarget(still, i); show(scene.children); if (!n.ready[i]) { r.setRenderTarget(map, i); show([]); n.ready[i] = true; } }
  r.backend.copyTextureToTexture(still.depthTexture, map.depthTexture, new THREE.Box3(new V(0, 0, i), new V(map.width, map.height, i + 1)), new V(0, 0, i));
  if (busy) { r.autoClear = false; cam.layers.mask = MOVE; r.setRenderTarget(map, i); show(moving); few.children = []; } n.had[i] = busy; cam.layers.mask = layers; r.autoClear = auto;
}
/** `kept`: the version of the still scenery that is in the map. Never call it `version`: three builds every lit shader again when a light's shadow changes that. */
const fresh = (n: any) => { n.still?.dispose(); n.still = null; n.had = Array(6).fill(false); n.ready = Array(6).fill(false); n.kept = -1; n.where = new THREE.Matrix4(); };
/** Depth in 16 bits: a step of it is a hundredth of a unit in the largest room, far below the bias, and the maps take half the memory. At twenty units from a lamp a step is as well finer than the bias. */
const short = (t: any) => { t.depthTexture.type = THREE.UnsignedShortType; return t; };
// Three makes every lit shader again when the lights come in another order, and a lamp comes in another order when something else carries it.
{ const L: any = (THREE as any).LightsNode.prototype, f = L.setLights; L.setLights = function (l: any[]) { return f.call(this, l.sort((a, b) => a.id - b.id)); }; }
class StillShadow extends ShadowNode {
  constructor(light: any) { super(light); fresh(this); }
  setupRenderTarget(shadow: any, builder: any) { fresh(this); (this as any).still = short(super.setupRenderTarget(shadow, builder)).shadowMap; return short(super.setupRenderTarget(shadow, builder)); }
  renderShadow(frame: any) { const n: any = this, { shadow, light, shadowMap } = n; shadow.updateMatrices(light); for (const m of [shadowMap, n.still]) m.setSize(shadow.mapSize.width, shadow.mapSize.height); movers(frame); const v = G.level?.still?.version ?? 0, stale = v !== n.kept || !n.where.equals(shadow.matrix); n.kept = v; n.where.copy(shadow.matrix); face(n, frame, 0, stale, seen(shadow.getFrustum())); }
  dispose() { fresh(this); super.dispose(); }
}
const AIM = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new V(...a)), UP = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, 1, 0]].map(a => new V(...a)), here = new V(), look = new V();
class StillPointShadow extends PointShadowNode {
  constructor(light: any) { super(light); fresh(this); }
  setupRenderTarget(shadow: any, builder: any) { fresh(this); const mk = () => { const t = short(super.setupRenderTarget(shadow, builder)), c = t.shadowMap.texture; c.format = THREE.RedFormat; c.type = THREE.UnsignedByteType; return t; }; (this as any).still = mk().shadowMap; return mk(); }   // the colour of these cubes is never read
  renderShadow(frame: any) {
    const n: any = this, { shadow, light, shadowMap } = n, { renderer: r } = frame, cam = shadow.camera, far = light.distance || cam.far; if (far !== cam.far) { cam.far = far; cam.updateProjectionMatrix(); } here.setFromMatrixPosition(light.matrixWorld); shadow.matrix.makeTranslation(-here.x, -here.y, -here.z); if (!light.intensity && n.kept >= 0) return; for (const m of [shadowMap, n.still]) m.setSize(shadow.mapSize.width, shadow.mapSize.width); movers(frame);
    const v = G.level?.still?.version ?? 0, stale = v !== n.kept || !n.where.equals(shadow.matrix); n.kept = v; n.where.copy(shadow.matrix); r.getClearColor(old); const a = r.getClearAlpha(); r.setClearColor(shadow.clearColor, shadow.clearAlpha);
    for (let i = 0; i < 6; i++) { cam.position.copy(here); cam.up.copy(UP[i]); cam.lookAt(look.copy(here).add(AIM[i])); cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); shadow._frustum.setFromProjectionMatrix(M, cam.coordinateSystem, cam.reversedDepth); face(n, frame, i, stale, seen(shadow._frustum)); } r.setClearColor(old, a);
  }
  dispose() { fresh(this); super.dispose(); }
}
/** Gives a light a shadow map that remembers. */
export function remember(l: any) { if (!G.opts.plain) l.shadow.shadowNode = l.isPointLight ? new StillPointShadow(l) : new StillShadow(l); return l; }
