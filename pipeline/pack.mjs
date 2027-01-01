// Shrinks the models that Blender wrote (public/assets/custom and chars) for the download. Run from game/: node ../pipeline/pack.mjs
// Files that are packed already are left alone, so run it again after every export. Points stay exact and in the
// units of their node, because the game moves the parts and builds colliders from them; normals and colours are stored shorter.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), req = createRequire(root + '/game/package.json'), imp = n => import(pathToFileURL(req.resolve(n)).href);
const { NodeIO } = await imp('@gltf-transform/core'), ext = await imp('@gltf-transform/extensions'), fn = await imp('@gltf-transform/functions'), mo = await imp('meshoptimizer'); await mo.MeshoptEncoder.ready; await mo.MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ext.ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': mo.MeshoptEncoder }), only = process.argv.slice(2);
/** Share of the triangles to keep, where the sculpt is finer than anyone will see. */
const KEEP = { beetle: .34, tinmouse: .5, house: .6, paw: .6 };
for (const dir of ['custom', 'chars']) { const D = `${root}/game/public/assets/${dir}/`; for (const f of fs.readdirSync(D)) {
  const id = f.replace('.glb', ''); if (!f.endsWith('.glb') || (only.length && !only.includes(id))) continue; const raw = fs.readFileSync(D + f), head = JSON.parse(raw.toString('utf8', 20, 20 + raw.readUInt32LE(12))); if (head.extensionsUsed?.some(e => /meshopt/.test(e))) continue;
  const doc = await io.readBinary(new Uint8Array(raw)), count = () => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), t0 = count();
  await doc.transform(fn.dedup({ propertyTypes: ['Accessor'] }), fn.weld()); if (KEEP[id]) await doc.transform(fn.simplify({ simplifier: mo.MeshoptSimplifier, ratio: KEEP[id], error: .004, lockBorder: false }));
  const animal = dir === 'chars'; await doc.transform(fn.reorder({ encoder: mo.MeshoptEncoder, target: 'size' }), fn.quantize({ pattern: /^(NORMAL|TEXCOORD_0|COLOR_0|WEIGHTS_0|JOINTS_0)$/, quantizeNormal: animal ? 12 : 10, quantizeWeight: 16, quantizeColor: animal ? 16 : 8, quantizeTexcoord: 12 }));
  doc.createExtension(ext.EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: animal ? ext.EXTMeshoptCompression.EncoderMethod.QUANTIZE : ext.EXTMeshoptCompression.EncoderMethod.FILTER }); const out = await io.writeBinary(doc); fs.writeFileSync(D + f, out); console.log(id.padEnd(12), `${raw.length >> 10} -> ${out.length >> 10} KB`, `${t0} -> ${count()} triangles`);
} }
