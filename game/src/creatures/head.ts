// A mouse's head never enters anything solid. Two guards share this file.
// `keepOut` belongs to the movement: a place and a heading only count when a drawn-back head fits there; otherwise the body is moved off, the turn is refused, or he stays where he was.
// `clearHead` belongs to the picture: once the skeleton is posed, skull, muzzle and load are tested as they will be drawn and the body is shifted until they are free.
import * as THREE from 'three/webgpu'; import { G } from '../core/ctx'; import { R, GR } from '../physics/world'; import { V, sat, wrap } from '../core/math'; import type { Mouse } from './mouse';
const I0 = { x: 0, y: 0, z: 0, w: 1 }, a = V(), b = V(), c = V(), d = V(), O = V(), N = V(), balls: Record<string, any> = {}, ball = (r: number) => balls[r] ??= new R.Ball(r), groups = (mask: number) => (0xffff << 16) | mask;
const touch = (p: THREE.Vector3, r: number, mask: number) => !!G.phys.w.intersectionWithShape(p, I0, ball(r), undefined, groups(mask));
const way = (p: THREE.Vector3, q: THREE.Vector3, mask: number) => { d.copy(q).sub(p); const L = d.length(); return L < 1e-4 ? null : G.phys.cast(p, d.divideScalar(L), L, mask); };
const hit = { x: 0, y: 0, z: 0, deep: 0 };
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pn = V();
/** How deep a ball sits in a collider, and which way out. For triangle meshes the nearest point is far cheaper than a contact, and as good. */
function press(co: any, p0: THREE.Vector3, r: number) {
  const bo = co.parent(); if (!bo?.isKinematic()) return meet(co, p0, r);
  // a driven thing is drawn where it will be after the next step
  const u = bo.translation(), v = bo.nextTranslation(); pn.set(p0.x - v.x, p0.y - v.y, p0.z - v.z); q1.copy(bo.nextRotation() as any).invert().premultiply(q2.copy(bo.rotation() as any)); const spins = Math.abs(q1.w) < .999999; if (spins) pn.applyQuaternion(q1); pn.x += u.x; pn.y += u.y; pn.z += u.z;
  const t = meet(co, pn, r); if (t && spins) { pn.set(t.x, t.y, t.z).applyQuaternion(q1.invert()); t.x = pn.x; t.y = pn.y; t.z = pn.z; } return t;
}
function meet(co: any, p: THREE.Vector3, r: number) {
  if (co.shapeType() === 6) { const t = co.projectPoint(p, false); if (!t) return null; const x = p.x - t.point.x, y = p.y - t.point.y, z = p.z - t.point.z, l = Math.hypot(x, y, z); if (l >= r || l < 1e-5) return null; hit.x = x / l; hit.y = y / l; hit.z = z / l; hit.deep = r - l; return hit; }
  const t = co.contactShape(ball(r), p, I0, 0); if (!t || t.distance >= 0) return null; hit.x = t.normal1.x; hit.y = t.normal1.y; hit.z = t.normal1.z; hit.deep = -t.distance; return hit;
}
export const SOLID = GR.STATIC | GR.THIN | GR.DYN | GR.COVER;
/** How a drawn-back head can be held: level, over a step, high, upright. Forward, up, radius of skull and muzzle. */
const HOLD = [[.30, .60, .28, .58, .55, .17], [.28, .88, .28, .54, .86, .17], [.22, 1.12, .28, .46, 1.14, .17], [.10, 1.14, .28, .32, 1.20, .17]];
/** The first way of holding the head that is free at this place and heading, or -1. */
export function fits(p: THREE.Vector3, yaw: number, mask: number, extra = 0) {
  for (let i = 0; i < HOLD.length; i++) if (holds(i, p, yaw, mask, extra)) return i; return -1;
}
/** Whether his head is free there when he holds it this way. */
export function holds(i: number, p: THREE.Vector3, yaw: number, mask: number, extra = 0) {
  const x = Math.sin(yaw), z = Math.cos(yaw), h = HOLD[i]; { a.set(p.x + x * h[0], p.y + h[1], p.z + z * h[0]); if (touch(a, h[2], mask)) return false; b.set(p.x + x * h[3], p.y + h[4], p.z + z * h[3]); if (touch(b, h[5], mask)) return false; O.set(p.x, p.y + (i > 1 ? .8 : .45), p.z); if (i > 1 && way(c.set(p.x, p.y + .45, p.z), O, mask)) return false; if (way(O, a, mask) || way(a, b, mask)) return false;
    if (extra > .05) { const f = h[3] + h[5] + extra - .10; c.set(p.x + x * f, p.y + h[4] - .05, p.z + z * f); if (touch(c, .10, mask) || way(b, c, mask)) return false; } } return true;
}
/** Which way, and how far, the body must go so that a head held this way is free. */
function away(p: THREE.Vector3, yaw: number, mask: number, extra: number, h: number[], out: THREE.Vector3) {
  const x = Math.sin(yaw), z = Math.cos(yaw); out.set(0, 0, 0); O.set(p.x, p.y + (h[1] > 1 ? .8 : .45), p.z);
  for (let i = 0; i < (extra > .05 ? 3 : 2); i++) { const f = i ? i > 1 ? h[3] + h[5] + extra - .10 : h[3] : h[0], r = i ? i > 1 ? .10 : h[5] : h[2]; b.set(p.x + x * f, p.y + (i ? h[4] : h[1]), p.z + z * f); const w = way(O, b, mask); if (w && Math.abs(w.normal.y) < .8) { a.set(w.normal.x, 0, w.normal.z).normalize(); const k = (O.distanceTo(b) - w.timeOfImpact) * Math.abs(d.x * a.x + d.z * a.z) + r + .01, n = out.dot(a); if (k > n) out.addScaledVector(a, k - n); continue; }
    G.phys.w.intersectionsWithShape(b, I0, ball(r), (co: any) => { L.push(co); return true; }, undefined, groups(mask)); for (const co of L) { const t = press(co, b, r); if (!t) continue; a.set(t.x, 0, t.z); const q = a.length(); if (q < .3) { a.set(-x, 0, -z); const n = out.dot(a); if (n < .1) out.addScaledVector(a, .1 - n); continue; } a.divideScalar(q); const k = t.deep / q + .01, n = out.dot(a); if (k > n) out.addScaledVector(a, Math.min(k, .5) - n); } L.length = 0; }
  if (out.lengthSq() < 4e-4) out.set(-x * .08, 0, -z * .08); return out;
}
const L: any[] = [], p1 = V(), p2 = V(), off = HOLD.map(() => V());
const slide = (p: THREE.Vector3, m: THREE.Vector3, mask: number) => { const l = m.length(); if (l < 1e-4) return; c.set(p.x, p.y + .47, p.z); d.copy(m).divideScalar(l); const h = G.phys.sphere(c, d, .40, l + .02, mask); p.addScaledVector(d, h === null ? l : Math.max(0, Math.min(l, h - .02))); };
/** Makes `pos` and `face` a place where the head is free. `p0` and `f0` were good a step ago. `lift` is how he has to hold his head there, `back` means that he could not go there at all. */
export function keepOut(p0: THREE.Vector3, f0: number, pos: THREE.Vector3, face: number, mask: number, extra = 0, open = false, hung = false) {
  let k = open && extra < .05 ? 0 : fits(pos, face, mask, extra); if (k >= 0) return { face, lift: k, back: false, ok: true }; p1.copy(pos); p2.copy(pos);
  // no further in one step than he was going anyway, as long as he can stay: a push out of a corner must not look like a leap
  const most = pos.distanceTo(p0) + .08, k0 = most < 1.5 ? fits(p0, f0, mask, extra) : -1;
  for (let i = 0; i < 3; i++) { HOLD.forEach((h, j) => away(p1, face, mask, extra, h, off[j])); let best = off[0]; for (const o of [...off].sort((x, y) => x.lengthSq() - y.lengthSq())) { pos.copy(p1); slide(pos, o, mask); if (k0 >= 0 && !hung && pos.distanceTo(p0) > most) continue; if ((k = fits(pos, face, mask, extra)) >= 0) return { face, lift: k, back: false, ok: true }; if (o.lengthSq() < best.lengthSq()) best = o; } slide(p1, best, mask); } p1.copy(p2); pos.copy(p1);
  if ((k = fits(pos, f0, mask, extra)) >= 0) return { face: f0, lift: k, back: false, ok: true }; pos.copy(p1); if ((k = fits(pos, f0, mask, extra)) >= 0) return { face: f0, lift: k, back: false, ok: true };
  const fan = (from: number, to: number, by: number) => { for (let g = from; g < to; g += by) for (const w of [g, -g]) if ((k = fits(pos, f0 + w, mask, extra)) >= 0) { face = f0 + w; return true; } return false; };
  // a small turn; a larger one only when he falls and would hang there otherwise, or when he cannot even stay
  if (fan(.06, .2, .06) || (pos.y < p0.y - (hung ? .01 : .06) && fan(.26, 3.2, .26))) return { face, lift: k, back: false, ok: true }; pos.copy(p0); if (k0 >= 0) return { face: f0, lift: k0, back: true, ok: true }; if (fan(.06, .2, .06) || fan(.26, 3.2, .26)) return { face, lift: k, back: true, ok: true };
  pos.copy(p1); return { face, lift: 0, back: false, ok: false };
}
/** Nothing but the floor within reach of his head, now and in the next moment? Then the guards have nothing to do. */
export const open = (p: THREE.Vector3, v: THREE.Vector3, mask: number) => { const k = Math.min(1, Math.hypot(v.x, v.z) * .14 / 2.4); c.set(p.x + v.x * .07, p.y + 2.1 + k, p.z + v.z * .07); return !touch(c, 2 + k, mask); };
/** Would the head, held as it was drawn last, get deeper than `most` into something if he stood there now? Then he must come there more slowly. */
export function meets(m: Mouse, p: THREE.Vector3, yaw: number, mask: number, most: number) {
  const e = SEEN.get(m); if (!e || G.time - e.t > .1) return false; const w = wrap(yaw - e.yaw), sn = Math.sin(w), cs = Math.cos(w); for (let i = 1; i < 5; i++) { const u = e.p[i], x = u.x - e.root.x, z = u.z - e.root.z; F[i].set(p.x + x * cs + z * sn, p.y + u.y - e.root.y, p.z + z * cs - x * sn); }
  L.length = 0; G.phys.w.intersectionsWithShape(F[2], I0, ball(.6), (co: any) => { L.push(co); return true; }, undefined, groups(mask)); let bad = false; for (const co of L) for (let i = 1; i < 5 && !bad; i++) { const t = press(co, F[i], +(SKULL[i][3] * e.q).toFixed(3)); if (t && t.deep > most) bad = true; } L.length = 0; return bad;
}
/** Is anything in the way of a head that swings from one heading to another? */
export const sweep = (p: THREE.Vector3, f0: number, by: number, mask: number) => { const n = Math.min(7, 1 + Math.ceil(Math.abs(by) / .45)); for (let i = 1; i <= n; i++) { const f = f0 + by * i / n; a.set(p.x + Math.sin(f) * .78, p.y + .64, p.z + Math.cos(f) * .78); if (touch(a, .34, mask)) return true; } return false; };
/** How high he will have to hold his head in a moment: the highest hold met on the way, if it is free here too. */
export function ahead(p: THREE.Vector3, yaw: number, v: THREE.Vector3, turn: number, mask: number, extra: number, now: number, far: boolean) {
  const s = Math.hypot(v.x, v.z); if (s < .5 && Math.abs(turn) < .5) return now; c.set(p.x, p.y + .5, p.z); const room = s < .5 ? 9 : G.phys.sphere(c, d.set(v.x / s, 0, v.z / s), .38, s * .14 + .1, mask) ?? 9; let k = now;
  { const t = far ? .14 : .06, g = s < .5 ? 0 : Math.min(t, Math.max(0, room - .03) / s); p1.set(p.x + v.x * g, p.y, p.z + v.z * g); const h = fits(p1, yaw + turn * t, mask, extra); if (h > k) k = h; } while (k > now && !holds(k, p, yaw, mask, extra)) k--; return k;
}
/** Holds the body off covers: a ball against the triangles, so nothing to catch on. Returns true when one of them carries him. */
export function lean(p: THREE.Vector3, fall: boolean) {
  let up = false; for (let it = 0; it < 3; it++) { c.set(p.x, p.y + .43, p.z); L.length = 0; G.phys.w.intersectionsWithShape(c, I0, ball(.40), (co: any) => { L.push(co); return true; }, undefined, groups(GR.COVER)); let top = 0; a.set(0, 0, 0);
    for (const co of L) { const t = press(co, c, .40); if (!t || t.deep <= top || t.y < -.3) continue; top = t.deep; a.set(t.x, t.y, t.z); } L.length = 0; if (top < .004) break; if (a.y > .6) { if (!fall) break; up = true; p.y += Math.min(.3, top / a.y); } else { a.y = 0; a.normalize().multiplyScalar(Math.min(.3, top)); slide(p, a.clone(), GR.STATIC | GR.THIN); } } return up;
}
/** The cat, all in her own units: skull and muzzle as balls, tested the same way; `s` is the shift that frees them, at most a third of her length. */
const BIG: [number, number, number][] = [[.80, .68, .175], [.73, .80, .115], [.64, .62, .12]], C = BIG.map(() => V());
export function clearCat(c0: { s: number; root: THREE.Object3D; rig: any }, at: (x: number, y: number, z: number, out: THREE.Vector3) => void, s: THREE.Vector3, dt: number, mask: number) {
  const k = c0.s; s.multiplyScalar(Math.exp(-5 * dt)); if (s.lengthSq() < 1e-5) s.set(0, 0, 0); BIG.forEach((h, i) => at(0, h[0], h[1], C[i])); c0.rig.world('spine2', O); plane.length = 0; near.length = 0;
  c.copy(C[0]).addScaledVector(s, .5); G.phys.w.intersectionsWithShape(c, I0, ball(.5 * k), (co: any) => { near.push(co); return true; }, undefined, groups(mask)); if (!near.length) return;
  for (let it = 0; it < 12; it++) { const was = plane.length; for (let i = 0; i < BIG.length; i++) { b.copy(C[i]).add(s); const r = BIG[i][2] * k, w = way(O, b, mask); if (w && w.timeOfImpact > 1e-3 && w.normal.y < .6) { const t = w.normal, f = Math.abs(d.x * t.x + d.y * t.y + d.z * t.z); plane.push({ n: V(t.x, t.y, t.z), k: V(t.x, t.y, t.z).dot(s) + (O.distanceTo(b) - w.timeOfImpact) * f + r }); continue; }
      for (const co of near) { const t = press(co, b, +r.toFixed(3)); if (t && t.deep > .02) plane.push({ n: V(t.x, t.y, t.z), k: V(t.x, t.y, t.z).dot(s) + t.deep + .01 }); } }
    if (plane.length === was) break; for (let j = 0; j < 12; j++) for (const e of plane) { const h = e.k - e.n.dot(s); if (h > 0) s.addScaledVector(e.n, h); } if (s.length() > .34 * k) s.setLength(.34 * k); }
}
/** Moves a point (a link of a tail) out of whatever it is in, until it keeps `r` clear. */
export function out(p: THREE.Vector3, r: number, mask: number) { L.length = 0; G.phys.w.intersectionsWithShape(p, I0, ball(r), (co: any) => { L.push(co); return true; }, undefined, groups(mask)); for (const co of L) { const t = press(co, p, r); if (t) { p.x += t.x * t.deep; p.y += t.y * t.deep; p.z += t.z * t.deep; } } L.length = 0; }
/** A forepaw stops at the first thing on its way from the shoulder. */
export function clearPaw(from: THREE.Vector3, to: THREE.Vector3, r: number, mask: number) { const w = way(from, to, mask); if (!w || w.timeOfImpact < 1e-3 || w.normal.y > .7) return; to.copy(from).addScaledVector(d, Math.max(0, w.timeOfImpact - r)); }
/** Skull, muzzle and nose as balls: bone, place in the rest pose, radius. A little larger than the skin. */
const SKULL: [string, number, number, number][] = [['neck', .62, .34, .24], ['head', .58, .54, .31], ['head', .62, .66, .285], ['head', .60, .79, .245], ['head', .555, .91, .185], ['head', .525, 1.0, .10]];
const P = [...SKULL, 0].map(() => V()), near: any[] = [], far: number[] = [], C0 = V(), plane: { n: THREE.Vector3; k: number }[] = [];
/** Where the skulls of the other mice were drawn last, so that two heads touch but never share a place. */
interface Seen { t: number; p: THREE.Vector3[]; root: THREE.Vector3; yaw: number; pose: THREE.Vector3; q: number }
const UP = V(0, 1, 0), SEEN = new Map<Mouse, Seen>(), rivals: { p: THREE.Vector3[]; q: number }[] = [], ease = V(), lead = V(), want = V(), held = V(), go = V(), bend = V(), pose = V(), F = P.map(() => V()); let turn = 0, least = 0;
/** How far mouse A has to step back so that two mice beside or before each other do not overlap, flat; zero when they do not. Each is a line from hip to nose, wide at the body and narrow at the nose. */
export function apart(p: THREE.Vector3, y: number, o: THREE.Vector3, w: number, out: THREE.Vector3) {
  out.set(0, 0, 0); if (Math.abs(p.y - o.y) > .9) return 0; const ax = Math.sin(y), az = Math.cos(y), bx = Math.sin(w), bz = Math.cos(w); let top = 0;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const f = -.2 + i * .24, g = -.2 + j * .24, x = p.x + ax * f - o.x - bx * g, z = p.z + az * f - o.z - bz * g, l = Math.hypot(x, z), k = (f > .4 ? .32 : .43) + (g > .4 ? .32 : .43) - l; if (k > top) { top = k; if (l > 1e-3) out.set(x / l, 0, z / l); else out.set(-ax, 0, -az); } }
  out.multiplyScalar(top); return top;
}
/** Finds the shift that frees the drawn head. `s` carries last frame's shift in and the new one out; false when something still overlaps. */
export function clearHead(m: Mouse, s: THREE.Vector3, dt: number, mask: number) {
  let e = SEEN.get(m); const now = G.time; rivals.length = 0; for (const [o, r] of SEEN) if (o !== m) { if (now - r.t > 5) SEEN.delete(o); else if (now - r.t < .1 && o.root.visible && o.root.parent && r.p[2].distanceToSquared(m.root.position) < 9) rivals.push(r); }
  if (!e) SEEN.set(m, e = { t: -1, p: SKULL.map(() => V()), root: V(), yaw: 0, pose: V(), q: m.scale }); const ok = free(m, s, dt, mask, e, now - e.t < .1); e.t = now; e.q = m.scale; e.p.forEach((v, i) => v.copy(P[i]).add(s)); return ok;
}
/** What the head is about to meet, .05 and .11 s from now at this pace and turn, draws it aside early and no faster than it must; only what nobody could foresee moves it at once. */
function free(m: Mouse, s: THREE.Vector3, dt: number, mask: number, e: Seen, known: boolean) {
  const q = m.scale, n = SKULL.length + (m.extra > .05 ? 1 : 0), r0 = m.root.position, l0 = s.length(); if (l0 && known) s.applyAxisAngle(UP, wrap(m.yaw - e.yaw)); held.copy(s); if (l0) s.multiplyScalar(Math.max(Math.exp(-9 * dt), 1 - 5.5 * dt / l0)); if (s.lengthSq() < 1e-6) s.set(0, 0, 0); O.copy(r0); O.y += .45 * q;
  SKULL.forEach((h, i) => m.at(h[0], 0, h[1], h[2], P[i])); if (n > SKULL.length) { d.copy(P[5]).sub(P[4]).setY(0).normalize(); P[6].copy(P[5]).addScaledVector(d, m.extra - .05); }
  // how the body moves, how it turns, how the pose moves the head
  const sy = Math.sin(m.yaw), cy = Math.cos(m.yaw); b.copy(P[2]).sub(r0); pose.set(b.x * cy - b.z * sy, b.y, b.x * sy + b.z * cy); if (known && dt > 0) { go.copy(r0).sub(e.root).divideScalar(dt); turn = wrap(m.yaw - e.yaw) / dt; bend.copy(pose).sub(e.pose).divideScalar(dt); bend.set(bend.x * cy + bend.z * sy, bend.y, bend.z * cy - bend.x * sy); if (go.lengthSq() > 2500) { go.set(0, 0, 0); s.set(0, 0, 0); held.set(0, 0, 0); known = false; /* put somewhere else */ } if (bend.lengthSq() > 25) bend.setLength(5); turn = Math.max(-12, Math.min(12, turn)); } else { go.set(0, 0, 0); bend.set(0, 0, 0); turn = 0; } e.root.copy(r0); e.yaw = m.yaw; e.pose.copy(pose);
  const wide = m.extra > .05 ? 1.9 : 1.15, v = go.length(), reach = Math.min(1.4, v * .11); c.copy(P[2]).addScaledVector(s, .5); if (v > .1) c.addScaledVector(go, reach / v / 2); near.length = 0; G.phys.w.intersectionsWithShape(c, I0, ball(+(wide + Math.ceil(reach * 2) / 4).toFixed(2)), (co: any) => { near.push(co); return true; }, undefined, groups(mask)); if (!near.length && !rivals.length) return true;
  // how far each thing is from the middle of it all: what is further than a ball can reach needs no second look
  C0.copy(c); least = 9; near.forEach((co, i) => { let u = 0; if (!co.parent()?.isKinematic()) { const t = co.projectPoint(c, true); if (t) u = Math.hypot(t.point.x - c.x, t.point.y - c.y, t.point.z - c.z); } far[i] = u; least = Math.min(least, u); });
  if (known && dt > 0 && near.length && (v > .3 || Math.abs(turn) > .3 || bend.lengthSq() > .1)) { let most = 0; ease.set(0, 0, 0); const room = v > .3 ? G.phys.sphere(O, d.copy(go).divideScalar(v), .2, v * .11 + .05, mask) ?? 9 : 9;
    for (const t of [.11, .05]) { /* nothing far ahead: no need to look near */ if (t < .1 && !most) break; const k = v > .3 ? Math.min(t, Math.max(0, room - .05) / v) : t, w = turn * t, sn = Math.sin(w), cs = Math.cos(w), u = Math.min(t, .05); for (let i = 0; i < n; i++) { const x = P[i].x - r0.x, z = P[i].z - r0.z; F[i].set(r0.x + x * cs + z * sn, P[i].y, r0.z + z * cs - x * sn).addScaledVector(go, k).addScaledVector(bend, u); } lead.copy(O).addScaledVector(go, k); want.copy(s); solve(F, lead, want, q, n, mask, 4); want.sub(s); let g = want.length() * Math.max(dt / t, 1e-3);
      // a lip over him as he jumps, or under his chin as he falls, would drag the head along at the speed of the jump: he draws it in over his shoulders instead
      if (Math.abs(go.y) > 3 && want.y * go.y < -.05 * Math.abs(go.y)) { b.set(O.x - P[2].x - s.x, 0, O.z - P[2].z - s.z); if (b.length() > .15) { want.copy(b); g = 6 * dt; } } if (g > most) { most = g; ease.copy(want).setLength(Math.min(g, 6.6 * dt)); } } s.add(ease); }
  let ok = solve(P, O, s, q, n, mask, 10); const jump = s.distanceTo(held);
  // among bars and cups there are several free places: the one next to where the head was goes before the one next to where it would like to be
  if (known && jump > 6.6 * dt) { want.copy(held); const k = solve(P, O, want, q, n, mask, 10); if (k && (!ok || want.distanceTo(held) < jump)) { s.copy(want); ok = true; } } return ok;
}
/** Changes `s` as little as possible so that all balls at `p` are free and nothing solid lies between them and the chest at `o`. */
function solve(p: THREE.Vector3[], o: THREE.Vector3, s: THREE.Vector3, q: number, n: number, mask: number, tries: number) {
  plane.length = 0; const add = (x: number, y: number, z: number, deep: number) => { const e = { n: V(x, y, z), k: 0 }; e.k = e.n.dot(s) + deep; plane.push(e); };
  for (let it = 0; it < tries; it++) {
    const was = plane.length; N.copy(p[0]).add(s); let from = o;
    for (let i = 0; i < n; i++) { const r = (i < SKULL.length ? SKULL[i][3] : .10) * q; b.copy(p[i]).add(s); const bd = b.distanceTo(C0); let w = least > Math.max(bd, from.distanceTo(C0)) ? null : way(from, b, mask); if (w && w.timeOfImpact < 1e-4) w = null; if (w) { const t = w.normal, f = Math.abs(d.x * t.x + d.y * t.y + d.z * t.z), l = from.distanceTo(b); add(t.x, t.y, t.z, (l - w.timeOfImpact) * f + r + .01); if (i === 0) break; continue; }
      for (let j = 0; j < near.length; j++) { if (far[j] - bd > r) continue; const t = press(near[j], b, +r.toFixed(3)); if (t && t.deep > .004) add(t.x, t.y, t.z, t.deep + .006); } if (i) for (const o of rivals) for (let j = 1; j < SKULL.length; j++) { const u = o.p[j], x = b.x - u.x, y = b.y - u.y, z = b.z - u.z, l = Math.hypot(x, y, z), k = r + SKULL[j][3] * o.q - l; if (k > .01 && l > .01) add(x / l, y / l, z / l, k + .004); } if (i === 0) from = N; }
    if (plane.length === was) return true; for (let j = 0; j < 14; j++) for (const e of plane) { const h = e.k - e.n.dot(s); if (h > 0) s.addScaledVector(e.n, h); } if (s.lengthSq() > 2.2) s.multiplyScalar(1.48 / s.length());
  } return false;
}
/** On a ride he cannot stop or step aside, so toys do: whatever would touch his head on the way from `p0` to `pos` is moved off it, sideways and up, and keeps going as fast as he does. */
export function plough(p0: THREE.Vector3, pos: THREE.Vector3, yaw: number, dt: number) {
  const L = p0.distanceTo(pos), n = L > 3 ? 1 : 1 + Math.ceil(L / .5), sx = Math.sin(yaw), sz = Math.cos(yaw); if (L > 3) p0 = pos;
  for (let i = 1; i <= n; i++) { c.lerpVectors(p0, pos, i / n); c.x += sx * .4; c.y += .8; c.z += sz * .4; near.length = 0; G.phys.w.intersectionsWithShape(c, I0, ball(1), (co: any) => { near.push(co); return true; }, undefined, groups(GR.DYN));
    for (const co of near) { const bo = co.parent(); if (!bo?.isDynamic()) continue; const t = press(co, c, 1); if (!t) continue; const u = bo.translation(), side = (u.x - c.x) * sz - (u.z - c.z) * sx < 0 ? -1 : 1; d.set(-t.x, -t.y, -t.z); const k = t.deep + .05; if (d.x * sx + d.z * sz > .5 || d.y < -.5) d.set(sz * side, .5, -sx * side).normalize();
      bo.setTranslation({ x: u.x + d.x * k, y: u.y + Math.max(0, d.y * k), z: u.z + d.z * k }, true); const v = L / dt; bo.setLinvel({ x: (pos.x - p0.x) / dt + d.x * (5 + v * .3), y: 4 + v * .15, z: (pos.z - p0.z) / dt + d.z * (5 + v * .3) }, true); } }
  if (near.length) G.phys.w.propagateModifiedBodyPositionsToColliders();
}
/** Free height over the place where the head is, up to 2.4. */
export const ceiling = (m: Mouse, yaw: number, mask: number) => { let h = 2.4; for (const f of [.15, .6]) { a.copy(m.root.position); a.y += .45; b.copy(a); b.x += Math.sin(yaw) * f; b.z += Math.cos(yaw) * f; if (way(a, b, mask)) break; const t = G.phys.sphere(b, d.set(0, 1, 0), .15, 1.8, mask, false /* the edge of a step he touches is no ceiling */); if (t !== null) h = Math.min(h, .45 + t + .15); } return h; };
/** How much of an ear's length is free, 0 to 1. */
export const earRoom = (m: Mouse, s: number, mask: number) => { m.at('head', s * .14, .80, .45, a); m.at(s > 0 ? 'earL' : 'earR', s * .27, 1.22, .40, b); const l = a.distanceTo(b), w = way(a, b, mask); return w ? sat(w.timeOfImpact / l) : 1; };
