// Hand-over from scripted shots (front, side, behind, above, far), looking up, and a long fall: prints how steeply the camera looks down.
// play.sh <ws> 1 "?test&ch=1&b=1&nobake|camshots.js|t"
await run(2); console.log(await ev(async () => { const G = __game, P = G.player, c = G.cam, V = window.__THREE.Vector3, out = []; P.god = true;
  const down = () => -Math.asin(c.look.clone().sub(G.camera.position).normalize().y) * 57.3;
  for (const [n, an, h, d] of [['front', 0, 1.1, 3.3], ['front-side', .5, 1.2, 3.6], ['side', 1.6, 1.4, 5], ['back-side', 2.4, 1.5, 5], ['behind', 3.14, 2, 7], ['above', 2.6, 9, 4], ['far', 3, 4, 22]]) {
    const y = P.yaw = c.yaw; const q = P.pos.clone(); c.hold = null; c.cut(new V(q.x + Math.sin(y + an) * d, q.y + h, q.z + Math.cos(y + an) * d), q.clone().setY(q.y + .9), 34); await __run(.3); c.release(1);
    let mx = -99, mn = 99, last = null, jump = 0, first = null; await __run(1.3, () => { const p = G.camera.position, L = p.distanceTo(P.pos.clone().setY(P.pos.y + .9)); mx = Math.max(mx, down()); mn = Math.min(mn, L); if (last) jump = Math.max(jump, p.distanceTo(last)); else first = down(); last = p.clone(); }); out.push(`${n}: down max ${mx.toFixed(0)}, nearest ${mn.toFixed(1)}, step ${jump.toFixed(2)}`); }
  c.pitch = .28; for (const p of [.28, .05, -.1, -.18, -.25, -.4, -.55]) { c.pitch = p; c.snap(); await __run(1.0, () => { c.pitch = p; G.input.lastLook = G.input.t; }); const s = P.pos.clone().setY(P.pos.y + .6).project(G.camera); out.push(`pitch ${p}: looks down ${down().toFixed(0)}, dist ${c.d.toFixed(1)}, him on screen y ${s.y.toFixed(2)}`); }
  c.pitch = .28; const q = P.pos.clone(); P.place(new V(q.x, q.y + 8.2, q.z), P.yaw); let low = 9, off = 0; await __run(1.6, () => { const s = P.rpos.clone().setY(P.rpos.y + .5).project(G.camera); low = Math.min(low, s.y); if (Math.abs(s.y) > 1) off++; }); out.push(`fall: lowest on screen ${low.toFixed(2)}, frames outside ${off}`); return out.join('\n'); }));
await st('end');
