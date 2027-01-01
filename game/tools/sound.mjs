// node tools/sound.mjs <out dir> <jobs.js> [name filter]: renders the game's own audio code offline to wav files, without starting the game or using graphics.
// jobs.js is a function body that returns { name: [seconds, (A, G, at) => void] }; it runs in the page. `at(t, fn)` calls fn at that second of the render, and the
// sequencer runs every 40 ms of rendered time as in play. Python then measures the files: pipeline/audio/measure.py.
import { chromium } from 'playwright-core'; import { createServer } from 'vite'; import fs from 'node:fs'; import path from 'node:path';
const [out, jobs, only = ''] = process.argv.slice(2), R = 48000; fs.mkdirSync(out, { recursive: true });
const srv = await createServer({ root: path.resolve(import.meta.dirname, '..'), server: { port: 5300 + Math.floor(Math.random() * 600), strictPort: false, host: '127.0.0.1' }, logLevel: 'error' }); await srv.listen(); const url = srv.resolvedUrls.local[0];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu', '--mute-audio'] }), page = await b.newPage(); let code = 0;
page.on('pageerror', e => console.log('pageerror', String(e.stack ?? e).slice(0, 400))); page.on('console', m => { if (m.type() === 'error' || /^\[t\]/.test(m.text())) console.log(m.text()); });
const files = new Map(); await page.exposeFunction('__put', (n, s, last) => { const l = files.get(n) ?? []; l.push(Buffer.from(s, 'base64')); files.set(n, l); if (!last) return; files.delete(n); const d = Buffer.concat(l), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(R, 24); h.writeUInt32LE(R * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(path.join(out, n + '.wav'), Buffer.concat([h, d])); });
await page.route('**/bench', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>bench</title>' }));
try {
  await page.goto(url + 'bench'); const log = await page.evaluate(async ([src, only, R]) => {
    let len = 1; const Real = OfflineAudioContext; class Bench extends Real { constructor() { super(2, Math.ceil(len * R), R); } get state() { return 'running'; } } window.AudioContext = Bench; const every = window.setInterval; window.setInterval = () => 0;
    const { Audio } = await import('/src/audio/audio.ts'), { G } = await import('/src/core/ctx.ts'); window.setInterval = every; Object.assign(G.opts, { music: .7, sfx: .8, voice: 1 }); const J = await new Function('return (async () => {' + src + '\n})()')(), said = {};
    let man = null; const clips = new Map();
    for (const [n, [sec, f]] of Object.entries(J)) { if (only && !new RegExp(only).test(n)) continue; len = sec; window.setInterval = () => 0; const A = G.audio = new Audio(); window.setInterval = every; if (!man) { await A.loadMusic(true); man = A.man; } else { A.man = man; A.music = Promise.resolve(); } A.vc = clips; G.camera = null; G.state = 'play';
      const notes = [], note0 = A.note.bind(A); A.note = (...a) => { notes.push([a[0], a[1], +(a[2] ?? .6).toFixed(3), +(a[3] ?? A.ctx.currentTime).toFixed(4)]); return note0(...a); };
      const todo = []; await f(A, G, (t, g) => todo.push([t, g])); todo.sort((a, b) => a[0] - b[0]); const T = new Map(); for (let t = 0; t < sec - .02; t += .04) T.set(Math.round(t * R / 128), []); for (const [t, g] of todo) { const k = Math.round(t * R / 128); (T.get(k) ?? T.set(k, []).get(k)).push(g); }
      for (const [k, l] of T) { const go = () => { l.forEach(g => g()); A.sched(); }; if (!k) go(); else A.ctx.suspend(k * 128 / R).then(() => { go(); Real.prototype.resume.call(A.ctx); }); }
      const B = await A.ctx.startRendering(), x = B.getChannelData(0), y = B.getChannelData(1), z = new Float32Array(x.length * 2); for (let i = 0; i < x.length; i++) { z[2 * i] = x[i]; z[2 * i + 1] = y[i]; } const u = new Uint8Array(z.buffer), Q = 3 << 18; for (let i = 0; i < u.length; i += Q) { let s = ''; const c = u.subarray(i, i + Q); for (let j = 0; j < c.length; j += 8192) s += String.fromCharCode(...c.subarray(j, j + 8192)); await window.__put(n, btoa(s), i + Q >= u.length); } if (notes.length) said[n] = notes; }
    const mem = {}; for (const k in man) mem[k] = +(man[k].reduce((s, [, b]) => s + b.length * b.numberOfChannels * 4, 0) / 1e6).toFixed(1); return { said, mem };
  }, [fs.readFileSync(jobs, 'utf8'), only, R]); fs.writeFileSync(path.join(out, 'notes.json'), JSON.stringify(log.said)); console.log('decoded MB', JSON.stringify(log.mem));
} catch (e) { code = 1; console.log('ERR', String(e.stack ?? e).slice(0, 1500)); }
await b.close(); await srv.close(); process.exit(code);
