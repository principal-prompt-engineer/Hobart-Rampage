import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, textureCompress, prune, dequantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('/home/claude/work/stick.glb');
await doc.transform(dequantize());
const root = doc.getRoot();
const node = root.listNodes().find(n => n.getMesh());
const T = node.getTranslation(), S = node.getScale();
const prim = node.getMesh().listPrimitives()[0];
const P = prim.getAttribute('POSITION'), v = [0, 0, 0];
console.log('pos type', P.getComponentType(), 'node', T, S);
for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); P.setElement(i, [v[0] * S[0] + T[0], v[1] * S[1] + T[1], v[2] * S[2] + T[2]]) }
node.setTranslation([0, 0, 0]); node.setScale([1, 1, 1]);
// bake the texture transform into the UVs
const mat = prim.getMaterial(), ti = mat.getBaseColorTextureInfo(), tt = ti && ti.getExtension('KHR_texture_transform');
if (tt) {
  const o = tt.getOffset(), s = tt.getScale(), r = tt.getRotation(); console.log('uv transform', o, s, r);
  const UV = prim.getAttribute('TEXCOORD_0'), u = [0, 0]; let mn = [9e9, 9e9], mx = [-9e9, -9e9];
  for (let i = 0; i < UV.getCount(); i++) { UV.getElement(i, u); const a = u[0] * s[0] + o[0], b = u[1] * s[1] + o[1]; UV.setElement(i, [a, b]); mn = [Math.min(mn[0], a), Math.min(mn[1], b)]; mx = [Math.max(mx[0], a), Math.max(mx[1], b)] }
  console.log('uv range', mn, mx);
  for (const info of [mat.getBaseColorTextureInfo(), mat.getNormalTextureInfo(), mat.getMetallicRoughnessTextureInfo()]) { const e = info && info.getExtension('KHR_texture_transform'); if (e) e.dispose() }
}
for (const e of root.listExtensionsUsed()) if (e.extensionName === 'KHR_texture_transform') e.dispose();
mat.setMetallicRoughnessTexture(null); mat.setMetallicFactor(0); mat.setRoughnessFactor(.8); mat.setDoubleSided(true);
await doc.transform(prune(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.13, error: 0.01 }));
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [2048, 2048], quality: 84, slots: /baseColor/ }), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [1024, 1024], quality: 82, slots: /normal/ }), prune());
const p2 = root.listMeshes()[0].listPrimitives()[0];
console.log('verts', p2.getAttribute('POSITION').getCount(), 'tris', p2.getIndices().getCount() / 3);
for (const t of root.listTextures()) console.log('tex', t.getMimeType(), t.getSize(), t.getImage().length);
await io.write('/home/claude/test/stick_small.glb', doc);
