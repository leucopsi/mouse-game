// Downloads the CC0 assets listed in assets.json from Poly Haven into pipeline/raw. Skips files already present.
import fs from 'node:fs'; import path from 'node:path';
const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const list = JSON.parse(fs.readFileSync(path.join(root, 'assets.json'), 'utf8'));
const UA = { headers: { 'User-Agent': 'asset-fetch/1.0' } };
const jobs = [];
const get = async (url, file, size) => {
  if (fs.existsSync(file) && (!size || fs.statSync(file).size === size)) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let i = 0; i < 4; i++) try {
    const r = await fetch(url, UA); if (!r.ok) throw new Error(r.status + ' ' + url);
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return;
  } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 800 * (i + 1))); }
};
const files = async id => (await fetch('https://api.polyhaven.com/files/' + id, UA)).json();
for (const id of [...new Set(Object.values(list.models).flat())]) jobs.push(async () => {
  const g = (await files(id)).gltf['1k'].gltf, dir = path.join(root, 'raw/models', id);
  await get(g.url, path.join(dir, id + '.gltf'), g.size);
  for (const [k, v] of Object.entries(g.include)) await get(v.url, path.join(dir, k), v.size);
});
for (const id of list.textures) jobs.push(async () => {
  const f = await files(id), dir = path.join(root, 'raw/textures', id);
  for (const [k, out] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['arm', 'arm']]) { const m = f[k]?.['1k']?.jpg; if (m) await get(m.url, path.join(dir, out + '.jpg'), m.size); }
});
let ok = 0; const bad = [];
await Promise.all(Array.from({ length: 10 }, async () => { for (let j; (j = jobs.shift());) try { await j(); ok++; } catch (e) { bad.push(e.message); } }));
console.log('done', ok, 'failed', bad.length, bad.join(' | '));
