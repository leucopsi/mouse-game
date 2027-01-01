// The stakeout: two slippers that may be a cat. Their gaze goes over the rug from side to side; he creeps from block to block while it is shut.
import * as THREE from 'three/webgpu'; import * as T from 'three/tsl'; import { G } from '../core/ctx'; import type { Scope } from '../game/level'; import { V, clamp, damp, lerp, sat } from '../core/math'; import { GR } from '../physics/world';
const { uniform, uv, smoothstep, length, vec2, vec3, vec4, float, dot, abs, positionWorld } = T as any;
export const MID = V(-8, 0, 32), EYE = V(-7.6, 4.6, 31), /** He has made it when he is this near. */ NEAR = 6.6;
/** The blocks he hides behind, far to near: high enough for a mouse that stays down, low enough to look over; each has its place in the lee of the eyes, with room to turn his head. */
export const HIDE = [['A', 11.4, 24.7, .3], ['O', 7.4, 23.2, .48], ['N', 3.2, 27, .35]] as [string, number, number, number][];
export const LEE = HIDE.map(([, x, z]) => { const d = V(x - EYE.x, 0, z - EYE.z).normalize(); return V(x, 0, z).addScaledVector(d, 2.5); });
const PACE = 4.4, OPEN = 3.8, /** How long they stay shut on each stretch: the last is the longest way. */ SHUT = [1.6, 1.9, 2.6];
const SEEN = ['it saw me.', 'did it see me.', 'i am a small rug.'];
/** From the first block to the slippers. `glow(k)` lights the eyes, 0 to 1. Resolves when he is there. */
export async function creep(S: Scope, glow: (k: number) => void) {
  const P = G.player, L = G.level!, k0 = uniform(0), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  // what is behind a block stays dark: there he is safe, and one should see it
  let dark: any = float(1); for (const [, x, z] of HIDE) { const D = Math.hypot(x - EYE.x, z - EYE.z), ux = (x - EYE.x) / D, uz = (z - EYE.z) / D, r = positionWorld.xz.sub(vec2(x, z)), on = dot(r, vec2(ux, uz)), off = abs(dot(r, vec2(-uz, ux))).div(on.div(D).add(1)), far = 1.9 * D / (EYE.y - 1.9); dark = dark.mul(float(1).sub(smoothstep(-.4, .2, on).mul(smoothstep(far + .8, far, on)).mul(smoothstep(1.35, 1, off)))); }
  m.colorNode = vec4(vec3(1, .62, .16).mul(smoothstep(1, .1, length(uv().sub(.5).mul(2)))).mul(dark).mul(k0), 1);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), m); pool.userData.noCollide = pool.userData.live = true; pool.visible = false; pool.position.y = .55; L.group.add(pool);
  let t = 0, bad = 0, leg = 0, caught = 0, away = false, lit = 0, shut = SHUT[0], smelt = false; const aim = V(), side = V(MID.z - LEE[0].z, 0, LEE[0].x - MID.x).normalize(), st: { open: boolean; leg: number; seen: number; left: number } = L.named.stake = { open: true, leg: 0, seen: 0, left: 0 };
  const clean = () => { pool.removeFromParent(); pool.geometry.dispose(); m.dispose(); P.pace = 0; P.busy = false; L.named.look = 0; }; S.cancelable(clean);
  const back = async () => {
    away = true; caught++; st.seen = caught; bad = 0; G.audio.sfx('growl', { at: MID, v: .6 }); S.think(SEEN[(caught - 1) % 3], 1.6); if (caught === 2 && P.hp > 1) P.hurt(EYE, 1, 5); else { P.stun = .4; P.vel.set(3, 6, -1); P.grounded = false; G.cam.add(.3); }
    await S.wait(.55); P.busy = true; const [, x, z] = HIDE[leg], to = LEE[leg], out = V(to.x - x, 0, to.z - z).normalize();
    if ((P.pos.x - x) * out.x + (P.pos.z - z) * out.z < 1.6) { const s = (P.pos.x - x) * -out.z + (P.pos.z - z) * out.x >= 0 ? 1 : -1; await P.walkTo(V(x - out.z * 2.6 * s, 0, z + out.x * 2.6 * s), 11, 1.6); }   // round the block and not into it
    await P.walkTo(to, 9, 1.4); P.yaw = Math.atan2(MID.x - P.pos.x, MID.z - P.pos.z); P.busy = false; t = 0; away = false;
  };
  P.pace = PACE;
  await S.until(() => {
    if (!away) t += 1 / 60; while (leg < 2 && Math.hypot(P.pos.x - LEE[leg + 1].x, P.pos.z - LEE[leg + 1].z) < 1.5) { leg++; S.think(leg === 1 ? 'i am a block.' : 'i am a smaller block.', 1.8); } st.leg = leg;
    if (t < OPEN) shut = SHUT[leg] * (1 + .2 * clamp(caught - 2, 0, 4)); /* who is seen again and again gets a longer dark */ const open = !away && t < OPEN; if (t >= OPEN + shut) t = 0; L.named.look = open ? 1 : 0; st.open = open; st.left = open ? OPEN - t : OPEN + shut - t;
    // the last half second of the dark flickers, and the heart runs ahead of it
    const warn = !open && !away && t > OPEN + shut - .5, hb = warn ? 4.2 : open ? 1.7 : 1.2; if (Math.floor(t * hb) !== Math.floor((t - 1 / 60) * hb)) G.audio.sfx('heart', { v: warn ? .9 : .55 });
    lit = damp(lit, open ? 1 : warn ? .22 : 0, open ? 12 : 9, 1 / 60); glow(lit);
    const c = LEE[leg], w = Math.sin(t / OPEN * Math.PI * 2 + (leg % 2 ? Math.PI : 0)) * 5.5, r = lerp(2.4, -1.5, sat(t / OPEN)); aim.copy(c).addScaledVector(side, w).add(V(-r, 0, 0)); pool.position.x = aim.x; pool.position.z = aim.z; pool.visible = lit > .02; k0.value = lit * (G.opts.calm ? .22 : .42) * (bad > .05 ? 1.7 : 1);
    if (!away && !open && (P.speed > 7.5 || P.dash > 0)) { t = 0; S.think('loud. that was loud.', 1.4); }   // who runs is heard
    const d = Math.hypot(P.pos.x - aim.x, P.pos.z - aim.z), bare = open && t > .3 && !P.busy && G.phys.clear(EYE, V(P.pos.x, P.pos.y + .8, P.pos.z), GR.STATIC | GR.DYN); if (bare && (P.speed > 1.4 || d < 2.8)) bad += P.speed > 1.4 ? 1 / 60 : 1 / 110; else bad = Math.max(0, bad - (open ? .004 : .02)); if (!away && bad > .18) back().catch(() => {});
    if (G.cam.snout > .6 && !smelt) { smelt = true; S.think('smells of slipper. that is what a cat would want.', 2.4); } else if (G.cam.snout < .2) smelt = false;
    return !away && Math.hypot(P.pos.x - MID.x, P.pos.z - MID.z) < NEAR;
  });
  clean();
}
