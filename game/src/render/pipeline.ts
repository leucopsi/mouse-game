// Frame graph: normal/velocity/depth pre-pass -> GTAO -> lit scene over the same depth (AO only on ambient light) -> moon shafts -> TRAA -> bloom -> grade.
// When the graphics card is too slow the scene is drawn smaller, and TAAU takes the place of TRAA and brings it back to size.
import { Mouse } from '../creatures/mouse';
import * as THREE from 'three/webgpu'; import * as T from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js'; import { traa } from 'three/addons/tsl/display/TRAANode.js'; import { taau } from 'three/addons/tsl/display/TAAUNode.js'; import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { godrays } from 'three/addons/tsl/display/GodraysNode.js'; import { bilateralBlur } from 'three/addons/tsl/display/BilateralBlurNode.js'; import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { G } from '../core/ctx'; import { LAYER_STILL } from './still'; import { few } from './shadows';
const { pass, mrt, sample, packNormalToRGB, unpackRGBToNormal, normalView, velocity, screenUV, builtinAOContext, uniform, vec2, vec3, vec4, float, mix, smoothstep, dot, renderOutput, time, fract, sin, length, max, pow, screenCoordinate, context } = T as any;
/** Objects on this layer are drawn in the lit pass only (fur shells, particles, glows). */
export const LAYER_FX = 1;
/** three sets GTAO up again for every material that reads it, and each time that made another copy of its shader: 64 in the bedroom. */
const once = (n: any) => { const f = n.setup.bind(n); let r: any; n.setup = (b: any) => r ??= f(b); return n; };
/** An effect at strength 0 is not drawn. It runs once, so that its picture exists, and very small, so that it takes no memory before it is wanted. */
const idle = (n: any, on: () => boolean) => { const f = n.updateBefore.bind(n); let once = false; n.updateBefore = (e: any) => { const go = on(), r = e.renderer; if (once && !go) return; once = true; if (go) return f(e); r.getDrawingBufferSize = (v: THREE.Vector2) => v.set(16, 16); try { return f(e); } finally { delete r.getDrawingBufferSize; } }; return n; };
export async function createRenderer(canvas: HTMLCanvasElement) {
  if (!navigator.gpu || !(await navigator.gpu.requestAdapter())) throw new Error('webgpu');
  const r = new THREE.WebGPURenderer({ canvas, antialias: false } as any);
  await r.init(); if (!(r.backend as any).isWebGPUBackend) throw new Error('webgpu');
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.3; return r;
}
/** Milliseconds the graphics card works on what `draw` draws. Each pass has its own timer, and a nested pass stops that of its parent: one timer
 *  round everything would also count the time the card waits for the processor, and then a slow processor would look like a slow card. */
async function cost(r: any, draw: () => void): Promise<number> {
  const I = r.inspector, b = I.beginRender, f = I.finishRender, st: any[] = [], out: Promise<any>[] = [], set = () => r.backend.timestampQueryPool?.timers;
  I.beginRender = function (...a: any[]) { b.apply(I, a); const up = st[st.length - 1]; if (up) set()?.delete(up); st.push(r.backend.beginTimer()); };
  I.finishRender = function (...a: any[]) { f.apply(I, a); const t = st.pop(); if (t) out.push(r.backend.endTimer(t)); const up = st[st.length - 1]; if (up) set()?.add(up); };
  try { draw(); } finally { I.beginRender = b; I.finishRender = f; } return (await Promise.all(out)).reduce((s, e) => s + (e?.delta ?? 0), 0);
}
export class Post {
  pipe: any; u = { bloom: uniform(.55), shafts: uniform(0), shaftCol: uniform(new THREE.Color(.5, .62, 1)), lift: uniform(new THREE.Color(0, 0, 0)), gain: uniform(new THREE.Color(1, 1, 1)), sat: uniform(1.08), contrast: uniform(1.06), vignette: uniform(.42), grain: uniform(.022), fade: uniform(1), fadeCol: uniform(new THREE.Color(0, 0, 0)), dof: uniform(0), focus: uniform(6), hurt: uniform(0), iris: uniform(2) };
  passes: any[] = []; aoN: any; scenePass: any; pre: any; /** Size of the drawn scene against the screen; see pace(). */ res = 1; private tail: any[] = []; private up = false; private finish!: () => void; private n = 0; private ms = 0; private count = 0;
  build(light: THREE.Light | null, q = G.opts.quality ?? 2) {
    const { scene, camera, renderer } = G, u = this.u; this.dispose(); const pipe = this.pipe = new THREE.RenderPipeline(renderer); pipe.outputColorTransform = false;
    const pre = this.pre = pass(scene, camera, { type: THREE.UnsignedByteType }); pre.transparent = false; pre.contextNode = context({ invariant: true }); pre.setMRT(mrt({ output: packNormalToRGB(normalView), velocity }));
    const L0 = new THREE.Layers(); L0.set(0); L0.enable(LAYER_STILL); pre.setLayers?.(L0);
    const vt = pre.getTexture('velocity'); vt.type = THREE.HalfFloatType; vt.format = THREE.RGFormat;
    const nrm = sample((uv: any) => unpackRGBToNormal(pre.getTextureNode().sample(uv))), depth = pre.getTextureNode('depth'), vel = pre.getTextureNode('velocity');
    // the lit pass starts from the depth of the pre-pass, so every solid pixel is lit once, whatever the drawing order
    const sp = this.scenePass = pass(scene, camera, { depthTexture: pre.getTexture('depth'), autoClearDepth: false }); sp.contextNode = context({ invariant: true }); const L1 = new THREE.Layers(); L1.enable(LAYER_FX); L1.enable(LAYER_STILL); sp.setLayers?.(L1);
    if (q > 0) { const a = this.aoN = once(ao(depth, nrm, camera)); a.resolutionScale = .5; a.radius.value = 1.6; a.scale.value = 1.35; a.thickness.value = 1.2; a.useTemporalFiltering = true; sp.contextNode = builtinAOContext(a.getTextureNode().sample(screenUV).r, context({ invariant: true })); this.passes.push(a); }
    let shafts: any = null; if (light && q > 0) { const g = godrays(depth, camera, light as any); g.density.value = .012; g.maxDensity.value = .6; g.distanceAttenuation.value = 0; g.raymarchSteps.value = q > 1 ? 40 : 24; const b = bilateralBlur(g.getTextureNode()), on = () => u.shafts.value > 0; this.passes.push(idle(g, on), idle(b, on)); shafts = u.shaftCol.mul(b.getTextureNode().r).mul(u.shafts); }
    // everything after the lit pass; built again, once, when the picture has to be scaled up
    this.finish = () => { for (const p of this.tail) p.dispose?.(); this.tail = [];
    const c: any = sp.getTextureNode(), t: any = this.up ? taau(c, depth, vel, camera) : traa(shafts ? c.add(vec4(shafts, 0)) : c, depth, vel, camera); this.tail.push(t); if (t.beautyNode.isRTTNode) this.tail.push(t.beautyNode); let o: any = t;
    if (q > 1) { const d = dof((t as any).getTextureNode(), sp.getViewZNode(), u.focus, float(7), u.dof.mul(2.2)); this.tail.push(idle(d, () => u.dof.value > 0)); o = mix(t, d, smoothstep(.01, .15, u.dof)); }
    if (shafts && this.up) o = vec4(o.rgb.add(shafts), 1);
    const bl = bloom(o, 1, .62, .82); if (q < 1) (bl as any).setResolutionScale(.25); this.tail.push(bl); o = o.rgb.add(bl.rgb.mul(u.bloom));
    // Grade in scene-linear, then tone map, then lens (vignette, grain, fades).
    const lum = dot(o, vec3(.2126, .7152, .0722)); let g3: any = mix(vec3(lum), o, u.sat).mul(u.gain).add(u.lift.mul(smoothstep(.5, 0, lum))); g3 = pow(max(g3, vec3(0)).div(.18), vec3(u.contrast)).mul(.18);
    let f: any = renderOutput(vec4(g3, 1)).rgb; const p = screenUV.sub(.5), r = length(p.mul(vec2(1.05, .95)));
    f = f.mul(float(1).sub(smoothstep(.32, .86, r).mul(u.vignette))); f = mix(f, vec3(.62, .05, .03), smoothstep(.30, .78, r).mul(u.hurt));
    const n = fract(sin(dot(screenCoordinate.xy.add(fract(time).mul(61)), vec2(12.9898, 78.233))).mul(43758.5453)); f = f.add(n.sub(.5).mul(u.grain));
    const asp = screenCoordinate.x.div(screenUV.x).div(screenCoordinate.y.div(screenUV.y)); f = f.mul(smoothstep(u.iris, u.iris.sub(.04), length(p.mul(vec2(asp, 1)))));
    pipe.outputNode = vec4(mix(u.fadeCol, f, u.fade), 1); pipe.needsUpdate = true; };
    this.finish(); this.scale(this.res);
  }
  /** The renderer keeps one node for the lights of a scene for ever, and on that hangs all that was ever drawn with it: every room so far. So each room gets a new one. */
  forget() { const r: any = G.renderer, l = r.lighting?._lightsNodeMap; if (!l || !r._renderLists) return; l.delete(G.scene); l.delete(few); r._renderLists.dispose(); }
  /** Shaders for the whole room before it is shown, also for what is out of view or still hidden: made during play, each one is a stutter. */
  async warm() {
    const undo: (() => void)[] = [], lit = (o: any) => { let l = false; o.traverse((c: any) => { l ||= !!c.isLight; }); return l; };
    G.scene.traverse((o: any) => { if (o.frustumCulled && !o.isLight) { o.frustumCulled = false; undo.push(() => { o.frustumCulled = true; }); } if (!o.visible && !lit(o)) { o.visible = true; undo.push(() => { o.visible = false; }); } });
    // First the pre-pass alone, for what it draws and nothing else, then the lit pass over its picture. The lit pass must not set it off again on the way:
    // a pass that is drawn from inside another one takes over its settings, and all its shaders would be made twice, one after the other.
    const friend = new Mouse(await G.assets.glb('chars/mouse'), 'dot'); friend.place(new THREE.Vector3(0, -60, 0)); G.scene.add(friend.root);   // she walks in later, and then her shaders must be there
    for (const o of G.level?.later ?? []) { if (!o.parent || o.parent.isScene && o.parent !== G.scene) { const was = o.parent; G.scene.add(o); undo.push(() => { o.removeFromParent(); was?.add(o); }); } o.traverse((c: any) => { if (c.isMesh && !c.receiveShadow) { const w = c.castShadow; c.castShadow = c.receiveShadow = true; /* as every thing has it once it is in play */ undo.push(() => { c.castShadow = w; c.receiveShadow = false; }); } if (c.isMesh && !c.layers.mask) { c.layers.mask = 1; undo.push(() => { c.layers.mask = 0; }); } if (c.isMesh && c.frustumCulled) { c.frustumCulled = false; undo.push(() => { c.frustumCulled = true; }); } }); }
    const r: any = G.renderer, cam = G.camera, mask = cam.layers.mask, quiet = (n: any) => { if (!n) return; const own = Object.hasOwn(n, 'updateBefore'), f = n.updateBefore; n.updateBefore = () => {}; undo.push(() => { if (own) n.updateBefore = f; else delete n.updateBefore; }); };
    try {
      cam.layers.mask = this.pre._layers?.mask ?? mask; r.transparent = false; const p = this.pre.compileAsync(r); cam.layers.mask = mask; r.transparent = true; await p; const nf = r._nodes.nodeFrame; nf.update(); nf.renderer = r; nf.scene = G.scene; nf.camera = cam; this.pre.updateBefore(nf); quiet(this.pre); quiet(this.aoN);
      await this.scenePass.compileAsync(r);
    } finally { for (const f of undo) f(); if (G.level?.still) G.level.still.version++; }
    if (!G.opts.plain) this.pipe.render();
    // the renderer remembers how to draw every object it ever drew, and with it all rooms left behind; after the new shaders are made, so that shared ones stay
    for (const o of [...((G.renderer as any)._objects?._renderObjects ?? [])]) { if (o.scene?.isScene && o.lightsNode !== r.lighting.getNode(o.scene)) { o.dispose(); continue; } let p = o.object; if (!p || p.isQuadMesh) continue; while (p.parent) p = p.parent; if (p !== G.scene && !G.level?.later.includes(p)) o.dispose(); }
    friend.root.removeFromParent();
  }
  render() {
    // where everything is, once; each pass would work that out again
    G.level?.still?.update(); const S = G.scene, draw = () => { S.updateMatrixWorld(); S.matrixWorldAutoUpdate = false; try { this.pipe.render(); } finally { S.matrixWorldAutoUpdate = true; } };
    if (G.opts.test && !G.opts.pace) { draw(); return; } if (this.n++ % 6) draw(); else cost(G.renderer, draw).then(ms => { if (ms) this.pace(ms); });
  }
  scale(k: number) { this.res = k; if (k < 1 && !this.up) { this.up = true; this.finish(); } this.pre.setResolutionScale(k); this.scenePass.setResolutionScale(k); }
  /** Keeps 60 frames per second on a slower graphics card: the scene is drawn smaller and the temporal resolve brings it back to size. */
  private pace(ms: number) { this.ms = this.ms ? this.ms + (Math.min(ms, 60) - this.ms) * .12 : ms; if (++this.count < 8 || !this.pre) return; this.count = 0; const low = G.opts.quality > 0 ? .6 : .5, k = this.ms > 14 ? this.res * Math.sqrt(12 / this.ms) : this.ms < 8 ? this.res + .1 : this.res, to = Math.max(low, Math.min(1, Math.round(k * 20) / 20)); if (to !== this.res) { this.scale(to); this.ms = 0; } }
  dispose() { for (const p of [...this.passes, ...this.tail]) p.dispose?.(); this.passes = []; this.tail = []; this.pre?.dispose?.(); this.scenePass?.dispose?.(); this.pipe?.dispose?.(); this.pipe = null; }
}
