import { Vector3, Quaternion, Matrix4, MathUtils } from 'three/webgpu';
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const clamp = MathUtils.clamp, lerp = MathUtils.lerp, TAU = Math.PI * 2;
export const sat = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;
export const ss = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Frame-rate independent approach: rate is per second. */
export const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
export const wrap = (a: number) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const dampA = (a: number, b: number, rate: number, dt: number) => a + wrap(b - a) * (1 - Math.exp(-rate * dt));
let seed = 1337; export const setSeed = (s: number) => { seed = s >>> 0; };
export const rnd = (a = 1, b?: number) => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
export const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
export const hash = (n: number) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
/** Damped spring on a number; f = frequency (Hz), z = damping ratio. */
export class Spring { x = 0; v = 0; constructor(public f = 4, public z = .5, x = 0) { this.x = x; } step(target: number, dt: number) { const w = TAU * this.f, n = Math.max(1, Math.ceil(dt * w * 1.5)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (w * w * (target - this.x) - 2 * this.z * w * this.v) * h; this.x += this.v * h; } return this.x; } }
export class Spring3 { x = new Vector3(); v = new Vector3(); constructor(public f = 4, public z = .5) {} step(t: Vector3, dt: number) { const w = TAU * this.f, n = Math.max(1, Math.ceil(dt * w * 1.5)), h = dt / n; for (let i = 0; i < n; i++) { this.v.x += (w * w * (t.x - this.x.x) - 2 * this.z * w * this.v.x) * h; this.v.y += (w * w * (t.y - this.x.y) - 2 * this.z * w * this.v.y) * h; this.v.z += (w * w * (t.z - this.x.z) - 2 * this.z * w * this.v.z) * h; this.x.addScaledVector(this.v, h); } return this.x; } }
export { Vector3, Quaternion, Matrix4 };
