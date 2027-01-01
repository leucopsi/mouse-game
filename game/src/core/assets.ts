import * as THREE from 'three/webgpu'; import { materialReference, normalMap } from 'three/tsl'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; import { G } from './ctx';
import { airy } from '../render/lens';
/** Our normal maps carry x in the colour and y in alpha (see pipeline/optimise.mjs); this puts the third part back.
 *  One node for all materials: a node of its own would make three build the shader of every material separately. */
let bump: any;
export function bumps(m: any) { if (!m.normalMap) return m; if (!bump) { bump = normalMap(materialReference('normalMap', 'texture') as any, materialReference('normalScale', 'vec2') as any); bump.unpackNormalMode = THREE.NormalGAPacking; bump.bumps = true; } m.normalNode = bump; return m; }
export class Assets {
  gl = new GLTFLoader(); k2 = new KTX2Loader(); c = new Map<string, Promise<any>>(); done = 0; total = 0; got = 0; onProgress: ((k: number) => void) | null = null;
  constructor() { this.k2.setTranscoderPath('./basis/').detectSupport(G.renderer as any); this.light(); this.gl.setKTX2Loader(this.k2).setMeshoptDecoder(MeshoptDecoder); }
  /** Pictures without a second channel in alpha go to the graphics card in the format that takes half the room; they are no finer than that on disk. */
  private light() { const c = (this.k2 as any).workerConfig, E = (KTX2Loader as any).EngineFormat, F = (KTX2Loader as any).TranscoderFormat; if (!c.dxtSupported || !c.bptcSupported) return; c.bptcSupported = false; E.RGBA_S3TC_DXT5_Format = THREE.RGBA_BPTC_Format; F.BC3 = F.BC7_M5; }
  private get(k: string, f: () => Promise<any>) { let p = this.c.get(k); if (!p) { this.total++; p = f().then(r => { this.done++; this.onProgress?.(this.done / this.total); return r; }); this.c.set(k, p); } return p; }
  /** Counts bytes as they arrive, so a slow line shows movement between finished files. */
  private count() { let p = 0; return (e: ProgressEvent) => { this.got += e.loaded - p; p = e.loaded; this.onProgress?.(this.done / this.total); }; }
  /** Files for later: only into the browser's own store, nothing is unpacked. */
  async ahead(keys: string[], go: () => boolean) { if ((navigator as any).connection?.saveData) return; for (const k of keys) { if (!go()) return; if (!this.c.has(k)) await fetch(`./assets/${k}.${k.startsWith('tex/') ? 'ktx2' : 'glb'}`, { priority: 'low' } as any).then(r => r.arrayBuffer()).catch(() => {}); } }
  glb(path: string) { return this.get(path, () => this.gl.loadAsync('./assets/' + path + '.glb', this.count()).then(g => { g.scene.traverse((o: any) => { if (o.material) { bumps(o.material); if (/plant|calathea|fern_|anthurium|ivy|flower|shrub/.test(path)) airy(o.material); } }); return g; })); }
  tex(id: string, kind: 'diff' | 'nor' | 'arm', rep = 1): Promise<THREE.Texture> { return this.get(`tex/${id}_${kind}`, () => this.k2.loadAsync(`./assets/tex/${id}_${kind}.ktx2`, this.count())).then((t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace; if (rep === 1) return t; const c = t.clone(); c.repeat.set(rep, rep); return c; }); }
}
