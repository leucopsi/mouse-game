// Bounced light of a room, held in a few rows of probes. Three.js gives no bounced light to a point that lies outside the box of the probes once it is moved
// half a cell along its normal; walls and undersides near the floor, where the mouse lives, then end in a hard horizontal line. Here height never counts as outside:
// below the lowest row and above the highest one the light of that row goes on.
import * as THREE from 'three/webgpu'; import * as T from 'three/tsl'; import { LightProbeGrid } from 'three/addons/lighting/LightProbeGrid.js';
// @ts-ignore the addon's shader part has no types
import { LightProbeGridNode, evaluateGridIrradiance } from 'three/addons/tsl/lighting/LightProbeGridNode.js';
const { vec3, float, step, positionWorld, normalWorld, texture3D } = T as any;
/** How high the lowest row of probes stands: above the mouse, below the furniture's seats and tops. */
export const LOW = 4;
class BounceNode extends (LightProbeGridNode as any) {
  static get type() { return 'BounceNode'; }
  setup(builder: any) {
    const s = this as any, min = s._min, res = s._resolution, range = s._max.sub(min), half = vec3(.5).div(res), q = positionWorld.add(normalWorld.mul(range.div(res)).mul(.5)).sub(min).div(range), edge = half.mul(.02);
    const inside = step(edge.x.negate(), q.x).mul(step(q.x, edge.x.add(1))).mul(step(edge.z.negate(), q.z)).mul(step(q.z, edge.z.add(1)));
    builder.context.irradiance.addAssign(evaluateGridIrradiance(texture3D(s.light.texture), q.clamp(half, half.oneMinus()), res, normalWorld).mul(s._intensity).mul(float(inside)));
  }
}
export class Bounce extends LightProbeGrid {
  /** The rows share the height between LOW and the ceiling evenly. */
  constructor(b: THREE.Box3, n: [number, number, number]) {
    const s = b.getSize(new THREE.Vector3()), cell = n[1] > 1 ? (s.y - LOW) / (n[1] - .5) : s.y; super(s.x * .96, cell * n[1], s.z * .96, n[0], n[1], n[2]);
    b.getCenter(this.position); if (n[1] > 1) this.position.y = b.min.y + LOW + cell * (n[1] - 1) / 2; this.updateBoundingBox(); // otherwise only done by bake()
  }
}
(Bounce as any).registerNode(BounceNode);
