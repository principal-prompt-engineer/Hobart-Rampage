import { NodeIO } from '@gltf-transform/core';
import { weld, simplify, textureCompress, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptSimplifier.ready;
const io = new NodeIO();
const doc = await io.read('/home/claude/work/gruff.glb');
const root = doc.getRoot();
const prim = root.listMeshes()[0].listPrimitives()[0];
const tex = root.listTextures()[0];
const { data, info } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
console.log('tex', info.width, info.height, info.channels);
const P = prim.getAttribute('POSITION'), UV = prim.getAttribute('TEXCOORD_0'), I = prim.getIndices();
const n = P.getCount(), ia = I.getArray(), v = [0, 0, 0], u = [0, 0];
const slab = new Uint8Array(n); let cnt = 0;
for (let i = 0; i < n; i++) {
  P.getElement(i, v); UV.getElement(i, u);
  if (v[1] > -0.17) continue;
  const px = Math.min(info.width - 1, Math.max(0, Math.floor(u[0] * info.width))), py = Math.min(info.height - 1, Math.max(0, Math.floor(u[1] * info.height)));
  const o = (py * info.width + px) * info.channels, r = data[o], g = data[o + 1], b = data[o + 2];
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
  // the grey plinth: low saturation, mid brightness
  if (s < 0.16 && mx > 60 && mx < 190) { slab[i] = 1; cnt++ }
}
console.log('slab verts', cnt, 'of', n);
const keep = []; for (let t = 0; t < ia.length; t += 3) { if (slab[ia[t]] && slab[ia[t + 1]] && slab[ia[t + 2]]) continue; keep.push(ia[t], ia[t + 1], ia[t + 2]) }
console.log('tris', ia.length / 3, '->', keep.length / 3);
I.setArray(new Uint32Array(keep));
await doc.transform(prune(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.1, error: 0.01 }), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [2048, 2048], quality: 84 }), prune());
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) console.log('verts', p.getAttribute('POSITION').getCount(), 'tris', p.getIndices().getCount() / 3);
await io.write('/home/claude/test/gruff_small.glb', doc);
