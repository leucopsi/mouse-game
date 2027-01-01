// Turns raw Poly Haven glTF into game-ready GLB: simplified, meshopt-compressed, KTX2 textures, scaled to game units (1 u = 5 cm).
// node ../pipeline/optimise.mjs [id ...]   (run from game/). Work is spread over child processes; finished files are skipped unless named.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fork } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const self = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(self), '..');
const req = createRequire(root + '/game/package.json'), imp = n => import(pathToFileURL(req.resolve(n)).href);
const SRC = process.env.PIPELINE_RAW ?? root + '/pipeline/raw';   // the raw downloads are not in git; a worktree borrows those of the main checkout
const RAW = SRC + '/models/', OUT = root + '/game/public/assets/props/', TEX = SRC + '/textures/', TOUT = root + '/game/public/assets/tex/';
const LIMIT = { chess_set: 40000, decorative_book_set_01: 60000, book_encyclopedia_set_01: 30000, potted_plant_01: 30000, potted_plant_02: 26000, treasure_chest: 16000, tea_set_01: 24000, old_bed_frame: 18000, anthurium_botany_01: 40000, dandelion_01: 30000, periwinkle_plant: 30000, rock_moss_set_01: 20000, dutch_ship_medium: 26000, bananas: 16000, vintage_cabinet_01: 20000 };
if (process.send) {
  const sharp = (await imp('sharp')).default; const { NodeIO } = await imp('@gltf-transform/core'); const ext = await imp('@gltf-transform/extensions'); const fn = await imp('@gltf-transform/functions'); const mo = await imp('meshoptimizer');
  const { encodeToKTX2 } = await import(pathToFileURL(req.resolve.paths('x').map(d => d + '/ktx2-encoder/dist/node/index.js').find(f => fs.existsSync(f))).href);
  await mo.MeshoptEncoder.ready; await mo.MeshoptSimplifier.ready;
  const io = new NodeIO().registerExtensions(ext.ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': mo.MeshoptEncoder });
  const decode = async b => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
  // Normal maps: x goes into red, green and blue, y into alpha. Two grey pictures survive the small format (ETC1S) far better than one
  // coloured one, at a third of the size of UASTC. core/assets.ts puts them together again.
  const split = async b => { const im = await decode(b), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i + 1]; d[i + 1] = d[i + 2] = d[i]; } return im; };
  const enc = async (img, kind, size) => {
    const md = await sharp(img).metadata(), r4 = n => Math.ceil(Math.min(size, n) / 4) * 4, png = await sharp(img).resize(r4(md.width), r4(md.height), { fit: 'fill' }).png().toBuffer();   // block compression needs multiples of four
    return encodeToKTX2(new Uint8Array(png), { isUASTC: false, isKTX2File: true, generateMipmap: true, isNormalMap: false, isPerceptual: kind === 'col', isSetKTX2SRGBTransferFunc: kind === 'col', qualityLevel: kind === 'nor' ? 255 : 190, compressionLevel: 2, needSupercompression: true, imageDecoder: kind === 'nor' ? split : decode });
  };
  const model = async id => {
    const doc = await io.read(`${RAW}${id}/${id}.gltf`), rt = doc.getRoot();
    await doc.transform(fn.dedup(), fn.weld(), fn.prune());
    let tris = 0; for (const m of rt.listMeshes()) for (const p of m.listPrimitives()) tris += p.getIndices().getCount() / 3;
    const cap = LIMIT[id] ?? 13000; if (tris > cap) await doc.transform(fn.simplify({ simplifier: mo.MeshoptSimplifier, ratio: cap / tris, error: .004, lockBorder: false }));
    const scene = rt.listScenes()[0]; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const n of scene.listChildren()) { n.setTranslation(n.getTranslation().map(x => x * 20)); n.setScale(n.getScale().map(x => x * 20)); }
    const parts = {};
    for (const n of rt.listNodes()) if (n.getMesh()) { const b = (await imp('@gltf-transform/functions')).getBounds(n); parts[n.getName()] = [b.min, b.max].map(v => v.map(x => +x.toFixed(2))); lo = lo.map((v, i) => Math.min(v, b.min[i])); hi = hi.map((v, i) => Math.max(v, b.max[i])); }
    const span = Math.max(...hi.map((v, i) => v - lo[i])), done = new Map(); doc.createExtension(ext.KHRTextureBasisu).setRequired(true);
    for (const m of rt.listMaterials()) for (const [t, k] of [[m.getBaseColorTexture(), 'col'], [m.getNormalTexture(), 'nor'], [m.getMetallicRoughnessTexture(), 'arm'], [m.getOcclusionTexture(), 'arm'], [m.getEmissiveTexture(), 'col']]) if (t && !done.has(t)) {
      done.set(t, 1); const size = k === 'col' ? 1024 : k === 'nor' ? 512 : 512; t.setImage(await enc(t.getImage(), k, size)).setMimeType('image/ktx2').setURI(''); }
    await doc.transform(fn.prune(), fn.meshopt({ encoder: mo.MeshoptEncoder, level: 'medium' }));
    fs.writeFileSync(OUT + id + '.glb', await io.writeBinary(doc)); fs.writeFileSync(OUT + id + '.json', JSON.stringify({ min: lo.map(x => +x.toFixed(2)), max: hi.map(x => +x.toFixed(2)), tris: Math.min(tris, cap) | 0, parts }));
  };
  const tex = async id => { for (const [k, kind] of [['diff', 'col'], ['nor', 'nor'], ['arm', 'arm']]) { const f = `${TEX}${id}/${k}.jpg`; if (fs.existsSync(f)) fs.writeFileSync(`${TOUT}${id}_${k}.ktx2`, await enc(fs.readFileSync(f), kind, 1024)); } };
  process.on('message', async j => { const t = Date.now(); try { await (j.tex ? tex : model)(j.id); process.send({ id: j.id, ms: Date.now() - t }); } catch (e) { process.send({ id: j.id, err: String(e.stack).slice(0, 300) }); } });
  process.send({ ready: 1 });
} else {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TOUT, { recursive: true });
  const only = process.argv.slice(2), has = d => fs.existsSync(d) ? fs.readdirSync(d) : [];
  const jobs = [...has(RAW).filter(i => only.length ? only.includes(i) : !fs.existsSync(OUT + i + '.json')).map(id => ({ id })), ...has(TEX).filter(i => only.length ? only.includes(i) : !fs.existsSync(`${TOUT}${i}_diff.ktx2`)).map(id => ({ id, tex: 1 }))];
  const n = jobs.length; let ok = 0; const bad = [], t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(+(process.env.JOBS ?? 8), os.cpus().length - 4, n) }, () => new Promise(res => { const c = fork(self, [], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] }); c.on('message', m => { if (m.err) bad.push(m.id + ': ' + m.err); else if (m.id) ok++; const j = jobs.shift(); if (j) c.send(j); else { c.kill(); res(); } }); c.on('exit', () => res()); })));
  const man = {}; for (const f of has(OUT)) if (f.endsWith('.json')) man[f.slice(0, -5)] = JSON.parse(fs.readFileSync(OUT + f, 'utf8'));
  fs.writeFileSync(root + '/game/src/levels/props.json', JSON.stringify(man)); console.log(`optimised ${ok}/${n} in ${((Date.now() - t0) / 1000).toFixed(0)} s`, bad.join('\n'));
}
