// The one shared context. Systems reach each other through G instead of long constructor chains.
import type * as THREE from 'three/webgpu';
export const G: {
  renderer: THREE.WebGPURenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; post: any; phys: any; input: any; audio: any; hud: any; fx: any; light: any;
  player: any; cam: any; level: any; dir: any; time: number; dt: number; slow: number; hitstop: number; opts: any; assets: any; paused: boolean; state: string; resize?: () => void;
} = { time: 0, dt: 0, slow: 1, hitstop: 0, paused: false, state: 'boot', opts: {} } as any;
