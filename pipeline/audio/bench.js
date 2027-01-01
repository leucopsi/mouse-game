// What game/tools/sound.mjs renders: every mood at every intensity (m_), effects (f_), steps (s_), gnawing (g_), digging (d_), loops (l_), rooms (r_), voices (v_), places (p_) and whole moments (x_).
const { MOODS } = await import('/src/audio/audio.ts'), J = {};
for (const m in MOODS) for (const k of [0, 1, 2, 3]) { const bar = 240 / MOODS[m].bpm; J[`m_${m}_${k}`] = [Math.min(40, 8 * bar + 1), A => A.play(m, k)]; }
const FX = 'knock land jump spin dash zoom empty squeak peep hit slam pop hurt heal crumb button seed growl wind tick tin snap glass crash chime down lock clunk gong meow hiss swipe purr steam string heart whoosh creak wheelsq ui answer chatter sip bell domino marble carry wash claws seedtick crack glassdoor'.split(' ');
for (const n of FX) J['f_' + n] = [n === 'gong' ? 6 : 3, (A, G, at) => at(.2, () => A.sfx(n))];
for (const s of ['wood', 'rug', 'tile', 'metal', 'paper', 'fabric', 'stone', 'soil', 'glass']) J['s_' + s] = [1.6, (A, G, at) => { for (let i = 0; i < 6; i++) at(.1 + i * .16, () => A.sfx('step', { surf: s })); }];
for (const l of ['motor', 'air', 'fire', 'fridge', 'snow', 'wheel', 'purr', 'roll']) J['l_' + l] = [5, (A, G, at) => { const q = A.loop(l); at(.1, () => q.set(.8, 1)); at(4, () => q.set(0, 1)); }];

for (const w of ['card', 'string', 'wood']) J['g_' + w] = [2, (A, G, at) => { for (let i = 0; i < 10; i++) at(.1 + i * .13, () => A.sfx('gnaw', { surf: w })); }];
for (const w of ['litter', 'dust', 'flour', 'soil']) J['d_' + w] = [2, (A, G, at) => { for (let i = 0; i < 8; i++) at(.1 + i * .17, () => A.sfx('dig', { surf: w })); }];
for (const id of [0, 1, 2, 3, 4, 5, 6]) J['r_' + id] = [20, (A, G, at) => { G.level = { id }; at(19.9, () => { G.level = null; }); }];
J.x_dominoes = [3, (A, G, at) => { for (let i = 0; i < 14; i++) at(.1 + i * .075, () => A.sfx('domino')); }];
// the clock over loud music and a shower of effects; the same without him, and alone
const DUR = (await import('/src/story/voice-durations.json')).default, V3 = { a5: .73, e5: 2.64, p2: 5.96, c7: 2.26, e7: 4.76 };
for (const [n, d] of Object.entries(V3)) J['v_' + n] = [d + .4, async A => { await A.clip(n); A.voice(n, 0, d); }];
const noisy = (A, at) => { A.play('chase', 3); for (let i = 0; i < 60; i++) at(.3 + i * .16, () => { A.sfx('step', { v: 1 }); if (i % 4 === 0) A.sfx('land'); if (i % 9 === 0) A.sfx('glass'); if (i % 14 === 0) A.sfx('slam', { v: .6 }); }); };
J.x_mix = [11, async (A, G, at) => { await A.clip('p3'); noisy(A, at); at(2, () => A.voice('p3', 0, 7.96)); }];
J.x_mixbed = [11, async (A, G, at) => { noisy(A, at); const s = A.voiB; await A.clip('p3'); A.voiB.disconnect(); at(2, () => A.voice('p3', 0, 7.96)); }];
J.x_all = [3, (A, G, at) => { A.play('chase', 3); at(1, () => { for (const n of FX) A.sfx(n, { v: 1.5 }); }); at(1.05, () => { for (const n of FX) A.sfx(n, { v: 1.5 }); }); }];
J.x_hush = [6, async (A, G, at) => { await A.clip('p2'); await A.clip('p3'); A.voice('p2', 0, 5.9); A.voice('p3', 1, 5); at(1.5, () => A.hush()); }];
J.x_change = [16, (A, G, at) => { A.play('bedroom', 1); at(5, () => A.play('sneak', 1)); at(10, () => A.play('chase', 3)); at(13, () => A.play(null)); }];
J.x_letgo = [16, (A, G, at) => { A.play('garden', 3); at(4, () => A.play(null)); at(5, () => A.play('bishop', 0)); for (let i = 0; i < 9; i++) at(9 + i * .2 + i * i * .01, () => A.sfx('seedtick')); at(12, () => A.play('garden', 3)); }];
J.x_seed = [9, (A, G, at) => { A.play('bedroom', 2); at(3, () => A.sfx('seed')); }];
const full = MOODS.cage; [[], ['ost'], ['ost', 'bass'], ['ost', 'bass', 'off'], ['ost', 'bass', 'off', 'mel'], ['ost', 'bass', 'off', 'mel', 'pad']].forEach((on, i) => { J['x_rounds' + i] = [12.5, A => { MOODS.rounds = { ...full, melInst: 'glock' }; for (const k of ['ost', 'bass', 'off', 'mel', 'pad']) if (!on.includes(k)) MOODS.rounds[k] = undefined; A.play('rounds', 2); }]; });
// place: left and near, right and near, right and far; three times the same effect; several at once
const { V } = await import('/src/core/math.ts'), T = await import('/@id/three/webgpu');
[[-4, 0, -4], [4, 0, -4], [40, 0, -40]].forEach((q, i) => { J['p_' + i] = [1, (A, G, at) => { G.camera = new T.PerspectiveCamera(); at(.1, () => A.sfx('knock', { at: V(...q) })); }]; });
J.p_purr = [3, (A, G, at) => { G.camera = new T.PerspectiveCamera(); const l = A.loop('purr'); at(.1, () => l.set(.8, 1, V(8, 0, 0))); at(2, () => l.stop()); }];
J.p_vary = [2.2, (A, G, at) => { for (let i = 0; i < 4; i++) at(.1 + i * .5, () => A.sfx('knock')); }];
return J;
