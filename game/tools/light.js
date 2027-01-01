// Lane script: writes the bounced light of every chapter to public/assets/light and the chapters' lists of files to src/levels/files.json.
// Needed after a change to a room; until then the game works the light out itself, which takes a few seconds. Started by tools/light.sh.
const fs = process.getBuiltinModule('fs'), want = (process.env.ROOMS ?? '0,1,2,3,4,5,6').split(',').map(Number), out = [];
for (const c of want) out.push(await ev(async c => { const G = __game; G.state = 'load'; G.assets.c.clear(); await G.dir.load(c); G.state = 'play'; const L = G.level; return [L.id, L.probes ? await L.light() : '', [...G.assets.c.keys()].filter(k => !/mouse$/.test(k)).sort()]; }, c));
// written at the end: the page loads again when files.json changes
const F = 'src/levels/files.json', all = JSON.parse(fs.readFileSync(F, 'utf8')); fs.mkdirSync('public/assets/light', { recursive: true });
for (const [id, b, files] of out) { if (!b) throw new Error('no light for room ' + id); fs.writeFileSync(`public/assets/light/${id}.bin`, Buffer.from(b, 'base64')); all[id] = files; console.log('light', id, b.length * .75 | 0, 'bytes,', files.length, 'files'); }
fs.writeFileSync(F, JSON.stringify(all) + '\n');
