// Shell fur for skinned meshes. One instanced draw: instance = shell. Strands come from a tiling height field looked up at the
// rest-pose root, so they stay glued to the animal. Vertex colour: r/g = coat masks, b = length / 0.14, a = bare skin.
import * as THREE from 'three/webgpu'; import * as T from 'three/tsl'; import { LAYER_FX } from './pipeline'; import { G } from '../core/ctx';
const { attribute, positionGeometry, normalGeometry, positionLocal, normalLocal, tangentLocal, instanceIndex, float, vec2, vec3, vec4, varying, uniform, texture, mix, smoothstep, max, abs, Fn, Discard, normalView, positionViewDirection, dot, pow, sat, mx_noise_float, transformNormalToView, select, sin, time, cameraViewMatrix, clamp, normalize } = T as any;
let tex: THREE.DataTexture;
/** RG8: r = strand height profile, g = per-strand random id. Tiles. */
export function strandTexture() {
  if (tex) return tex; const S = 512, N = 78, d = new Uint8Array(S * S * 4); let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const cx = (i + .1 + R() * .8) / N * S, cy = (j + .1 + R() * .8) / N * S, h = .5 + .5 * Math.sqrt(R()), id = R() * 255, r = 3.1 + R() * 1.5;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const q = 1 - ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (q <= 0) continue; const v = h * (.55 * q + .45 * Math.sqrt(q)) * 255, o = ((y + S) % S * S + (x + S) % S) * 4; if (v > d[o]) { d[o] = v; d[o + 1] = id; d[o + 3] = 255; } }
  }
  tex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}
export type Coat = { base: string; tip: string; pale: string; under: string; mask?: 'r' | 'g' | 'none'; len?: number; shells?: number; scale?: number; lay?: number; rim?: number };
/** A number or colour that each piece of fur has for itself, while all of them share one shader. */
const own = (k: string, v: any) => uniform(v).onObjectUpdate(({ object }: any) => object.coat?.[k].value), all: Record<string, any> = {};
/** The shader graph of fur, made once for each kind of coat mask and for geometry with and without combed tangents. */
function shader(kind: 'r' | 'g' | 'none', combed: boolean) {
  const key = kind + combed; if (all[key]) return all[key]; const u = { shells: own('shells', 24), wind: own('wind', new THREE.Vector3()), len: own('len', 1), rim: own('rim', 1), rimCol: own('rimCol', new THREE.Color()), flash: own('flash', 0), base: own('base', new THREE.Color()), tip: own('tip', new THREE.Color()), pale: own('pale', new THREE.Color()), under: own('under', new THREE.Color()), lay: own('lay', .85), scale: own('scale', 2.1) }, m: any = all[key] = {};
  // outermost shell first: what it covers is then thrown away before it is lit
  const vc = attribute('color', 'vec4'), h = varying(u.shells.sub(float(instanceIndex)).div(u.shells)), len = vc.b.mul(.14).mul(u.len), comb = combed ? tangentLocal : vec3(0, -.6, -.6);
  m.positionNode = positionLocal.add(normalLocal.mul(len).mul(h)).add(comb.mul(len).mul(h.mul(h)).mul(u.lay)).add(u.wind.mul(len).mul(h.mul(h)));
  const root = varying(positionGeometry), rn = varying(normalGeometry), a = abs(rn), tx = strandTexture();
  const uvs = select(a.x.greaterThan(a.y).and(a.x.greaterThan(a.z)), root.yz, select(a.y.greaterThan(a.z), root.xz.add(.37), root.xy.add(.71))).mul(u.scale).toVar();
  const st = texture(tx, uvs), id = st.g, cv = varying(vc);
  const mask = kind === 'none' ? float(0) : kind === 'g' ? cv.g : cv.r, pale = smoothstep(.40, .60, mask.add(id.sub(.5).mul(.55)));
  const tone = mx_noise_float(root.mul(5)).mul(.5).add(mx_noise_float(root.mul(17)).mul(.25)).add(id.sub(.5).mul(.55));   // clumps and single odd hairs
  m.colorNode = Fn(() => { Discard(st.r.lessThan(h.mul(.98)).or(cv.b.lessThan(.02))); const col = mix(mix(u.base, u.tip, smoothstep(.35, 1, h).mul(.75).add(tone.mul(.35)).clamp(0, 1)), u.pale.mul(tone.mul(.10).add(.96)), pale); return vec4(mix(col.mul(mix(u.under, vec3(1), .25)), col, smoothstep(0, .85, h)).mul(mix(.42, 1.08, h)), 1); })();
  const jitter = vec3(id.sub(.5), id.mul(7.3).fract().sub(.5), id.mul(13.7).fract().sub(.5)); m.normalNode = normalize(normalView.add(transformNormalToView(comb).mul(.45)).add(jitter.mul(.55)));
  const fres = pow(float(1).sub(clamp(dot(normalView, positionViewDirection), 0, 1)), 2.6); m.emissiveNode = u.rimCol.mul(fres).mul(h.mul(h)).mul(u.rim).mul(.10).add(vec3(1, .85, .7).mul(u.flash)); return m;
}
const lin = (c: string) => new THREE.Color(c);
/** Adds fur to `mesh` (skinned or not). Returns handles for wind, level of detail and wetness. */
export function addFur(mesh: THREE.Mesh, coat: Coat) {
  const src = mesh.geometry, N = coat.shells ?? 24, g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k] as any); g.instanceCount = N; g.boundingSphere = src.boundingSphere;
  if (src.attributes._comb && !src.attributes.tangent) { const c = src.attributes._comb, t = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) t.set([c.getX(i), c.getY(i), c.getZ(i), 1], i * 4); g.setAttribute('tangent', new THREE.BufferAttribute(t, 4)); }
  const u = { shells: { value: N }, wind: { value: new THREE.Vector3() }, len: { value: coat.len ?? 1 }, rim: { value: coat.rim ?? 1 }, rimCol: { value: new THREE.Color('#8fb0ff') }, flash: { value: 0 }, base: { value: lin(coat.base) }, tip: { value: lin(coat.tip) }, pale: { value: lin(coat.pale) }, under: { value: lin(coat.under) }, lay: { value: coat.lay ?? .85 }, scale: { value: coat.scale ?? 2.1 } };
  const m = Object.assign(new THREE.MeshStandardNodeMaterial({ roughness: .78, metalness: 0 }), shader(coat.mask ?? 'r', !!g.attributes.tangent));
  const f: any = (mesh as any).isSkinnedMesh ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m); f.coat = u; if ((mesh as any).isSkinnedMesh) f.bind((mesh as any).skeleton, (mesh as any).bindMatrix); f.frustumCulled = false; f.castShadow = false; f.receiveShadow = true; f.layers.set(LAYER_FX); f.name = 'fur'; mesh.add(f);
  // Things with fur, unlike the animals, are left out when out of view and get as many shells as their thickness on the screen can show.
  if (!f.isSkinnedMesh && !G.opts.plain) {
    src.boundingSphere ?? src.computeBoundingSphere(); const deep = .14 * (coat.len ?? 1), ball = src.boundingSphere!.clone(), c = new THREE.Vector3(); ball.radius += deep * 2; g.boundingSphere = ball; f.frustumCulled = true;
    f.onBeforeRender = (r: any, _s: any, cam: any) => { const k = f.matrixWorld.getMaxScaleOnAxis(), d = Math.max(.5, c.copy(ball.center).applyMatrix4(f.matrixWorld).distanceTo(cam.getWorldPosition(new THREE.Vector3())) - ball.radius * k), px = deep * k / d * r.domElement.height / 2 * cam.projectionMatrix.elements[5], n = Math.max(5, Math.min(N, Math.ceil(px * .8) || N)), q = G.opts.quality === 0 ? Math.ceil(n * .5) : n; if (q !== g.instanceCount) { g.instanceCount = q; u.shells.value = q; } };
  }
  f.matrixAutoUpdate = true; return { mesh: f, u, max: N, lod(d: number) { const n = d < 7 ? N : d < 14 ? Math.ceil(N * .65) : d < 30 ? Math.ceil(N * .4) : Math.ceil(N * .25), q = G.opts.quality === 0 ? Math.ceil(n * .5) : n; g.instanceCount = q; u.shells.value = q; } };
}
