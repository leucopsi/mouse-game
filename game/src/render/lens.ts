// Whoever steps between the camera and Nib dissolves into fine dots just there, so the player never loses sight of him. The rest of the animal stays as it is, and so does its shadow.
import * as THREE from 'three/webgpu'; import * as T from 'three/tsl';
const { uniform, positionView, smoothstep, mix, float, fract, screenCoordinate, dot, length } = T as any;
/** Evenly spread dots: a number from 0 to 1 for each pixel. */
export const dots = fract(screenCoordinate.x.mul(.06711056).add(screenCoordinate.y.mul(.00583715)).fract().mul(52.9829189));
/** 1 while the camera follows him, 0 in scenes. */ export const lens = uniform(0); /** Where he is, seen from the camera. */ const at = uniform(new THREE.Vector3(0, 0, -6));
/** The cat's head, seen from the camera, and how much of it is taken away: eyes, ears and whiskers must go together with the fur, or they hang in the air. */ const head = uniform(new THREE.Vector4(0, 0, 0, 0));
/** How much of a surface is left: nothing right before the lens, a little where it covers him. */
const near = (a: number, b: number) => smoothstep(a, b, length(positionView)), along = dot(positionView, at).div(dot(at, at)), aside = length(positionView.sub(at.mul(along))), behind = smoothstep(.78, .92, along), cover = (left: number, r0: number, r1: number) => mix(mix(left, 1, smoothstep(r0, r1, aside)), 1, behind), over = cover(.14, .9, 2);
export const clearView = mix(float(1), near(1.0, 2.6).mul(over), lens);
/** The same for the cat, who is ten times as large. */
export const catLeft = mix(float(1), near(1.2, 2.8).mul(over).mul(float(1).sub(head.w.mul(smoothstep(6.2, 4.6, length(positionView.sub(head.xyz)))))), lens);
/** Leaves and other thin things may stand between, but they hide nothing. `left`: how much of it stays before him, in a hole of radius `r`. */
export function airy(m: any, left = .14, r = 2) { m.maskNode = dots.lessThan(r === 2 ? clearView : mix(float(1), near(1.0, 2.6).mul(cover(left, r * .45, r)), lens)); m.maskShadowNode = T.bool(true); return m; }
const h = new THREE.Vector3(), a = new THREE.Vector3(), step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function watch(cam: THREE.PerspectiveCamera, him: THREE.Vector3, follows: boolean, heads: THREE.Object3D[] = []) {
  lens.value = follows ? 1 : 0; if (!follows) return; const A = at.value.copy(him).setY(him.y + .5).applyMatrix4(cam.matrixWorldInverse); let d = 1e9; head.value.w = 0;
  for (const o of heads) { h.setFromMatrixPosition(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const L = h.length(); if (L > d) continue; d = L; const k = h.dot(A) / A.lengthSq(), off = a.copy(A).multiplyScalar(k).distanceTo(h); head.value.set(h.x, h.y, h.z, Math.max(1 - step(2.6, 5.6, L), .86 * (1 - step(1.5, 2.4, off)) * (1 - step(.75, .95, k)) * step(0, .1, k))); }
}
