/* ============================================================ GRUFFALO: third actor. Poison prickle volley, claw slam, tusk charge */
const GR_S = .46893, GR_Y0 = .2230; // model height, and how far the feet are below the origin (model units)
const gn = a => [a[0] / GR_S, (a[1] + GR_Y0) / GR_S, a[2] / GR_S];
// joints in model units (he faces +z, so his right side has negative x)
const GJ = { hips: [0, -.09, -.03], chest: [0, .02, -.04], head: [0, .075, -.03], shR: [-.095, .05, -.045], elR: [-.125, -.045, -.055], wrR: [-.125, -.115, -.045], tpR: [-.127, -.14, -.04], hpR: [-.055, -.115, -.03], t1: [0, -.115, -.125], t2: [-.07, -.18, -.163] };
const GTAIL = [[0, -.115, -.125], [-.01, -.165, -.145], [-.07, -.18, -.163], [-.115, -.155, -.193], [-.167, -.14, -.214]];
const GBN = [['hips', -1, GJ.hips], ['chest', 0, GJ.chest], ['head', 1, GJ.head], ['armR', 1, GJ.shR], ['foreR', 3, GJ.elR], ['armL', 1, mxj(GJ.shR)], ['foreL', 5, mxj(GJ.elR)], ['legR', 0, GJ.hpR], ['legL', 0, mxj(GJ.hpR)], ['tail1', 0, GJ.t1], ['tail2', 9, GJ.t2]];
// where the purple prickles grow on his back (y, z) in model units, two columns each side of the spine
const GBACK = [[.16, -.105], [.12, -.13], [.08, -.15], [.04, -.165], [0, -.172], [-.04, -.17], [-.08, -.16]];

function polyDist(P, x, y, z, t0) { // closest point on a polyline: [distance, arc length to that point]
  let bd = 1e9, ba = 0, acc = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const p = P[i], q = P[i + 1], vx = q[0] - p[0], vy = q[1] - p[1], vz = q[2] - p[2], L = Math.hypot(vx, vy, vz), wx = x - p[0], wy = y - p[1], wz = z - p[2];
    const t = clamp((wx * vx + wy * vy + wz * vz) / (L * L), i === 0 ? t0 : 0, 1), d = Math.hypot(wx - vx * t, wy - vy * t, wz - vz * t);
    if (d < bd) { bd = d; ba = acc + t * L } acc += L;
  }
  return [bd, ba];
}
function gruffWeights(A, n) {
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), W = new Float32Array(11), ord = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const armP = sg => [GJ.shR, GJ.elR, GJ.wrR, GJ.tpR].map(j => [j[0] * sg, j[1], j[2]]), AR = armP(1), AL = armP(-1), E = Math.hypot(GJ.elR[0] - GJ.shR[0], GJ.elR[1] - GJ.shR[1], GJ.elR[2] - GJ.shR[2]);
  const armW = (P, x, y, z, sg) => { const [d, a] = polyDist(P, x, y, z, -.6); return [(1 - sstep(.034, .056, d)) * sstep(-.035, .06, a) * sstep(.09, .115, -x * sg), sstep(E - .03, E + .03, a)] };
  for (let v = 0; v < n; v++) {
    const x = A[v * 3], y = A[v * 3 + 1], z = A[v * 3 + 2]; W.fill(0);
    const [aR, fR] = armW(AR, x, y, z, 1), [aL, fL] = armW(AL, x, y, z, -1);
    W[3] = aR * (1 - fR); W[4] = aR * fR; W[5] = aL * (1 - fL); W[6] = aL * fL;
    let r = Math.max(0, 1 - aR - aL);
    const [td, ta] = polyDist(GTAIL, x, y, z, 0), tw = r * (1 - sstep(.026, .05, td)) * sstep(.012, .05, ta) * sstep(-.105, -.125, z), t2 = tw * sstep(.08, .15, ta);
    W[10] = t2; W[9] = tw - t2; r -= tw;
    const ax = Math.abs(x), lat = 1 - (1 - sstep(.10, .145, y)) * sstep(.05, .075, ax), zf = 1 - (1 - sstep(.12, .15, y)) * (1 - sstep(-.115, -.075, z)), hW = sstep(.035, .08, y) * lat * zf;
    W[2] = r * hW; const r2 = r * (1 - hW);
    const wl = r2 * (1 - sstep(-.2, -.125, y)), sL = sstep(-.03, .03, x); W[8] = wl * sL; W[7] = wl * (1 - sL);
    const r3 = r2 - wl, cW = sstep(-.06, .04, y); W[1] = r3 * cW; W[0] = r3 * (1 - cW);
    ord.sort((a, b) => W[b] - W[a]); let s = 0; for (let k = 0; k < 4; k++) s += W[ord[k]]; s = s || 1;
    for (let k = 0; k < 4; k++) { si[v * 4 + k] = ord[k]; sw[v * 4 + k] = W[ord[k]] / s }
  }
  return { si, sw };
}
function loadGruff(ab) {
  return new Promise((res, rej) => {
    new GLTFLoader().parse(ab, '', g => {
      let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o }); if (!mesh) return rej(new Error('No mesh found in the Gruffalo GLB'));
      mesh.updateWorldMatrix(true, false); const ge = mesh.geometry.clone(); ge.applyMatrix4(mesh.matrixWorld);
      const pa = ge.attributes.position, n = pa.count, PA = new Float32Array(n * 3); for (let i = 0; i < n; i++) { PA[i * 3] = pa.getX(i); PA[i * 3 + 1] = pa.getY(i); PA[i * 3 + 2] = pa.getZ(i) } const { si, sw } = gruffWeights(PA, n);
      for (let i = 0; i < n; i++) pa.setXYZ(i, pa.getX(i) / GR_S, (pa.getY(i) + GR_Y0) / GR_S, pa.getZ(i) / GR_S);
      ge.setAttribute('skinIndex', new T3.BufferAttribute(si, 4)); ge.setAttribute('skinWeight', new T3.BufferAttribute(sw, 4)); ge.computeBoundingSphere();
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material; mat.side = T3.DoubleSide; mat.envMapIntensity = .8; mat.metalness = 0; mat.roughness = .92; if (mat.map) { mat.emissive = new T3.Color(1, 1, 1); mat.emissiveMap = mat.map; mat.emissiveIntensity = .14 } mat.needsUpdate = true;
      const abs = GBN.map(b => gn(b[2])), bones = GBN.map(b => { const o = new T3.Bone(); o.name = b[0]; return o }); gr.rest = [];
      GBN.forEach((b, i) => { const q = abs[i], pp = b[1] >= 0 ? abs[b[1]] : [0, 0, 0]; gr.rest[i] = new T3.Vector3(q[0] - pp[0], q[1] - pp[1], q[2] - pp[2]); bones[i].position.copy(gr.rest[i]); if (b[1] >= 0) bones[b[1]].add(bones[i]) });
      const sm = new T3.SkinnedMesh(ge, mat); sm.add(bones[0]); sm.castShadow = true; sm.receiveShadow = true; sm.frustumCulled = false; gr.g.add(sm); gr.g.updateMatrixWorld(true); sm.bind(new T3.Skeleton(bones));
      // launch points for the prickle volley, riding on the chest bone
      gr.loc = []; for (const [y, z] of GBACK) for (const x of [-.04, .04]) { const p = gn([x, y, z]), c = abs[1], o = new T3.Object3D(); o.position.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]); bones[1].add(o); gr.loc.push(o) }
      gr.mesh = sm; gr.bones = bones; gr.ready = true; gr.g.visible = !!S.gruff; res(n);
    }, rej);
  });
}
function setGrH(h) { gr.H = h; gr.g.scale.setScalar(h) }
function gruffApply() { gr.g.visible = !!(S.gruff && gr.ready && !(world && world.lab)); if (!S.gruff && S.focus === 'gruffalo') { S.focus = 'dragon'; focusChanged() } }
function placeGr() { gr.y = lerp(gr.y, EL(gr.x, gr.z), .35); gr.g.position.set(gr.x, gr.y, gr.z); gr.g.rotation.y = gr.hdg; gr.g.scale.setScalar(gr.H) }
function placeGruffStart() {
  gr.target = null; gr.atk = null; gr.mode = 'walk'; gr.v = 0; gr.phase = 0; gr.cd = { prickle: 3.5, slam: 3, charge: 9 }; gr.lastStep = [0, 0]; gr.vt = 0; gr.headYaw = 0; gr.think = 0; resetQuills(); POI.length = 0;
  let gx = mon.x - 120, gz = mon.z - 90;
  if (!world.lab && city.B.length) {
    const a0 = rnd() * TAU, cx = mon.x + Math.cos(a0) * 170, cz = mon.z + Math.sin(a0) * 170; let found = false;
    for (let d = 0; d < 500 && !found; d += 10) for (let k = 0, n = d ? Math.ceil(d / 5) : 1; k < n && !found; k++) { const an = k / n * TAU, x = cx + Math.cos(an) * d, z = cz + Math.sin(an) * d; let hit = false; queryB(x, z, 14, () => { hit = true }); if (!hit && Math.hypot(x - wit.x, z - wit.z) > 60) { gx = x; gz = z; found = true } }
  }
  gr.x = gx; gr.z = gz; gr.hdg = Math.atan2(mon.x - gx, mon.z - gz) + rr(-1.2, 1.2); gr.y = EL(gx, gz); setGrH(S.gH); placeGr(); gr.g.visible = !!(S.gruff && gr.ready && !world.lab);
}
function pickGTarget() {
  const B = city.B, H = gr.H; let best = null, bs = 1e18;
  for (const b of B) {
    if (b.st !== 0 || b === mon.target || b === wit.target || b === sk.target || b.gpz) continue; const dx = b.cx - gr.x, dz = b.cz - gr.z, d = Math.hypot(dx, dz), ang = Math.abs(wrapA(Math.atan2(dx, dz) - gr.hdg));
    let s = d * (1 + .6 * ang / Math.PI); if (d < H) s += H * 3; if (s < bs) { bs = s; best = b }
  }
  gr.target = best; return best;
}

/* ---- prickles: purple quills lobbed from his back. They stick in the building, and the poison eats it until it collapses */
const QN = 140, QL = [], QFREE = [], POI = [];
const quillMesh = new T3.InstancedMesh(new T3.ConeGeometry(.5, 1, 6, 1), new T3.MeshStandardMaterial({ color: 0x7a35a8, emissive: 0x4a1280, emissiveIntensity: .9, roughness: .45 }), QN);
quillMesh.frustumCulled = false; quillMesh.instanceMatrix.setUsage(T3.DynamicDrawUsage); scene.add(quillMesh);
const _qm = new T3.Matrix4(), _qq = new T3.Quaternion(), _qp = new T3.Vector3(), _qs = new T3.Vector3(), _qd = new T3.Vector3(), _qy = new T3.Vector3(0, 1, 0);
function setQ(i, x, y, z, dir, len, rad) { _qq.setFromUnitVectors(_qy, dir); _qm.compose(_qp.set(x, y, z), _qq, _qs.set(Math.max(rad, 1e-4), Math.max(len, 1e-4), Math.max(rad, 1e-4))); quillMesh.setMatrixAt(i, _qm) }
function zeroQ(i) { _qm.compose(_qp.set(0, -9999, 0), _qq.identity(), _qs.set(1e-4, 1e-4, 1e-4)); quillMesh.setMatrixAt(i, _qm) }
function resetQuills() { QL.length = 0; QFREE.length = 0; for (let i = QN - 1; i >= 0; i--) { QFREE.push(i); zeroQ(i) } quillMesh.instanceMatrix.needsUpdate = true }
resetQuills();
function spawnQuill(o) {
  if (!QFREE.length) return; o.i = QFREE.pop(); o.st = 0; o.t = -(o.delay || 0); o.dir = new T3.Vector3(0, 1, 0); QL.push(o);
}
let lastThunk = 0;
function poisonHit(q) {
  const H = gr.H, x = q.ex, y = q.ey, z = q.ez, b = q.b;
  for (let i = 0; i < 3; i++) smokeP.e(x + rr(-1, 1), y + rr(-1, 1), z + rr(-1, 1), rr(-2, 2), rr(1, 4), rr(-2, 2), rr(1.6, 3), H * .05, H * .22, .8, .3, [.45, .9, .25], [.1, .28, .1], .8);
  for (let i = 0; i < 4; i++) fireP.e(x, y, z, rr(-1, 1) * H * .3, rr(0, 1) * H * .35, rr(-1, 1) * H * .3, rr(.4, .9), H * .035, H * .006, 1.2, -8, [.9, .6, 1], [.4, .1, .7], 1, 0);
  const now = performance.now(); if (now - lastThunk > 70) { lastThunk = now; sfx.thunk(x, z) }
  if (b && b.st === 0) { if (!b.gpz) { b.gpz = 1; b.gpt = 0; b.gpT = rr(1.3, 2.2); b.gpa = 0; POI.push(b); flash(b.cx, b.base + Math.min(b.h * .5, 40), b.cz, 0x88ff55, 380 * H / 40 + 120, .5) } else { b.gpz++; b.gpT = Math.max(b.gpT, b.gpt + rr(.9, 1.6)) } }
}
function updateQuills(dt) {
  if (!QL.length) return; const H = gr.H; let dirty = false;
  for (let k = QL.length - 1; k >= 0; k--) {
    const q = QL[k]; q.t += dt;
    if (q.st === 0) {
      if (q.t < 0) continue;
      const u = Math.min(1, q.t / q.T), px = lerp(q.sx, q.ex, u), pz = lerp(q.sz, q.ez, u), py = lerp(q.sy, q.ey, u) + q.arc * 4 * u * (1 - u);
      _qd.set(q.ex - q.sx, q.ey - q.sy + q.arc * 4 * (1 - 2 * u), q.ez - q.sz).normalize(); q.dir.copy(_qd); setQ(q.i, px, py, pz, _qd, q.len, q.rad); dirty = true;
      if (rnd() < dt * 60 * det().part) fireP.e(px, py, pz, rr(-1, 1) * H * .05, rr(-1, 1) * H * .05, rr(-1, 1) * H * .05, rr(.3, .5), H * .04, H * .005, 1.2, 0, [.85, .55, 1], [.3, .08, .6], .8, 0);
      if (rnd() < dt * 14) smokeP.e(px, py, pz, 0, 0, 0, rr(.8, 1.4), H * .03, H * .09, .5, .2, [.5, .95, .3], [.1, .3, .1], .3);
      if (u >= 1) { q.st = 1; q.life = rr(5, 8); q.cx = q.ex - q.dir.x * q.len * .35; q.cy = q.ey - q.dir.y * q.len * .35; q.cz = q.ez - q.dir.z * q.len * .35; q.vy = 0; setQ(q.i, q.cx, q.cy, q.cz, q.dir, q.len, q.rad); poisonHit(q) }
    } else {
      q.life -= dt; let upd = q.life < 1;
      if (q.b && q.b.st >= 2) { if (q.fd === undefined) q.fd = q.b.st === 3 ? 0 : rr(.1, 1.3); q.fd -= dt; if (q.fd <= 0) { q.vy -= 45 * dt; q.cy += q.vy * dt; const g = EL(q.cx, q.cz) + q.len * .25; if (q.cy < g) { q.cy = g; q.vy = 0 } upd = true } }
      if (upd) { const f = Math.max(0, Math.min(1, q.life)); setQ(q.i, q.cx, q.cy, q.cz, q.dir, q.len * f, q.rad * f); dirty = true }
      if (q.life <= 0) { zeroQ(q.i); QFREE.push(q.i); QL.splice(k, 1); dirty = true }
    }
  }
  if (dirty) quillMesh.instanceMatrix.needsUpdate = true;
}
function updatePoison(dt) {
  const H = gr.H;
  for (let k = POI.length - 1; k >= 0; k--) {
    const b = POI[k]; if (b.st === 3) { POI.splice(k, 1); continue } b.gpt += dt;
    if (b.st === 2 && b.gpt > 7) { POI.splice(k, 1); continue }
    b.gpa += dt * (b.st === 0 ? 10 + b.gpz * 6 : 14) * det().part;
    while (b.gpa > 1) { b.gpa--; const p = b.pts[Math.floor(rnd() * b.pts.length)], x = lerp(p[0], b.cx, rnd() * .5), z = lerp(p[1], b.cz, rnd() * .5), y = b.base + rr(.15, 1) * Math.min(b.h, 60); if (rnd() < .6) fireP.e(x, y, z, rr(-1, 1), rr(2, 5), rr(-1, 1), rr(.8, 1.5), 2.5, 7, .8, 1, [.45, 1, .3], [.1, .5, .15], .5); smokeP.e(x, y, z, rr(-1, 1), rr(1, 4), rr(-1, 1), rr(1.5, 3), 2, 9, .6, .4, [.5, .95, .3], [.12, .3, .12], .6) }
    if (b.st === 0 && b.gpt >= b.gpT) { hitB(b, gr.x, gr.z, 1.2, 0, { slow: 2 }); b.gpt = 0 }
  }
}
function castPrickle(A) {
  const H = gr.H, b = A.b; gr.g.updateMatrixWorld(true); sfx.quill(gr.x, gr.z); addTrauma(.25, gr.x, gr.y + H * .5, gr.z);
  const list = []; queryB(b.cx, b.cz, H * 2.2, n => { if (n.st === 0 && n !== b && !n.gpz) list.push(n) });
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] } list.unshift(b);
  let qi = 0; const nl = Math.min(10, list.length);
  for (let i = 0; i < nl; i++) {
    const n = list[i], cnt = i === 0 ? 6 : 2;
    for (let j = 0; j < cnt; j++) {
      const loc = gr.loc[(qi * 5 + j * 3) % gr.loc.length]; loc.getWorldPosition(_qp);
      const dx = n.cx - _qp.x, dz = n.cz - _qp.z, l = Math.hypot(dx, dz) || 1, ex = n.cx - dx / l * n.rad * rr(.5, .9) + rr(-1, 1) * n.rad * .3, ez = n.cz - dz / l * n.rad * rr(.5, .9) + rr(-1, 1) * n.rad * .3, ey = n.base + rr(.2, .85) * Math.min(n.h, 45), len = Math.hypot(ex - _qp.x, ey - _qp.y, ez - _qp.z);
      spawnQuill({ b: n, sx: _qp.x, sy: _qp.y, sz: _qp.z, ex, ey, ez, T: clamp(len / (10 * H), .75, 1.5) * rr(.9, 1.1), delay: qi * .03 + rr(0, .05), arc: Math.max(.2 * len, H * 1.1), len: H * .25 * rr(.8, 1.2), rad: H * .042 });
      if (qi % 2 === 0) { flash(_qp.x, _qp.y, _qp.z, 0xb060ff, 260 * H / 40, .35); for (let m = 0; m < 3; m++) fireP.e(_qp.x, _qp.y, _qp.z, rr(-1, 1) * H * .35, rr(.2, 1) * H * .5, rr(-1, 1) * H * .35, rr(.4, .8), H * .05, H * .01, 1, -3, [.9, .6, 1], [.3, .1, .6], 1, 0) }
      qi++;
    }
  }
}

/* ---- pose: waddle, tail wag, prickle wind-up, claw slam, charge */
function gFoot(side) {
  const H = gr.H, fx = Math.sin(gr.hdg), fz = Math.cos(gr.hdg), lx = fz, lz = -fx, x = gr.x + fx * .05 * H + lx * side * .09 * H, z = gr.z + fz * .05 * H + lz * side * .09 * H, ch = gr.atk && gr.atk.type === 'charge' && gr.atk.ph === 1;
  addTrauma((ch ? .09 : .06) * Math.min(1, H / 60), x, EL(x, z), z); puffDust(x, EL(x, z), z, ch ? 5 : 3, H * .1, .9); agentsBlast(x, z, .09 * H, 0, 'crush'); agentsEvent(x, z, .12 * H); sfx.step(x, z);
  if (S.gTrample) queryB(x, z, .11 * H, (b, d) => { if (b.st === 0) hitB(b, x, z, .9, d / (.2 * H)) });
}
function gruffPose(dt) {
  const B = gr.bones, A = gr.atk, wa = gr.walkAmt, ph = gr.phase, s = Math.sin(ph), c = Math.cos(ph), vic = gr.mode === 'victory', T = simT;
  for (let i = 0; i < B.length; i++) { B[i].quaternion.identity(); B[i].position.copy(gr.rest[i]) }
  let lean = .05 * wa, hp = -.03 * wa, hy = gr.headYaw, tw = -s * .12 * wa, aRx = s * .38 * wa, aLx = -s * .38 * wa, aRz = -.07, aLz = .07, fRx = -.1, fLx = -.1, legA = .42 * wa, drop = 0, sway = s * .05 * wa, shiver = 0;
  fRx -= .12 * Math.max(0, -s) * wa; fLx -= .12 * Math.max(0, s) * wa;
  if (A && A.type === 'prickle') {
    const u = A.u, w = sstep(0, .32, u), t = sstep(.32, .44, u), k = 1 - sstep(.78, 1, u), wt = w * (1 - t);
    lean = (-.32 * wt + .5 * t) * k; hp = (-.55 * wt + .3 * t) * k; aRx = aLx = (-.7 * wt + .25 * t) * k; aRz = -(.1 + (1.2 * wt + .4 * t) * k); aLz = -aRz; fRx = fLx = -(.2 + .8 * wt * k); drop = .02 * t * k; legA = 0; tw = 0; sway = 0; shiver = wt * k;
  } else if (A && A.type === 'slam') {
    const u = A.u, w = sstep(0, .45, u), t = sstep(.45, .56, u), k = 1 - sstep(.74, 1, u), wt = w * (1 - t);
    lean = (-.38 * wt + .58 * t) * k; hp = (-.45 * wt + .35 * t) * k; aRx = aLx = (-2.75 * wt - .75 * t) * k; aRz = -(.12 + (.3 * wt + .1 * t) * k); aLz = -aRz; fRx = fLx = -(.15 + .35 * wt * k); drop = (.045 * t - .01 * wt) * k; legA = 0; tw = 0; sway = 0;
  } else if (A && A.type === 'charge') {
    if (A.ph === 0) { const q = sstep(0, .4, A.t); lean = .4 * q; hp = .55 * q; aRx = aLx = .7 * q; aRz = -.1 - .35 * q; aLz = -aRz; fRx = fLx = -.5 * q; drop = .03 * q; legA = .1; tw = 0; sway = 0 }
    else if (A.ph === 1) { lean = .42; hp = .5; aRx = s * .9 + .4; aLx = -s * .9 + .4; aRz = -.2; aLz = .2; fRx = fLx = -.9; legA = .75 * wa; tw = -s * .2 * wa; sway = s * .08 * wa }
    else { const q = 1 - sstep(0, .8, A.t); lean = .5 * q; hp = .4 * q; aRx = aLx = -.8 * q; aRz = -.2; aLz = .2; fRx = fLx = -.4 * q; legA = 0; tw = 0; sway = 0 }
  } else if (vic) {
    lean = -.15; hp = -.45; aRx = aLx = -2.7 + Math.sin(T * 7) * .15; aRz = -(.3 + Math.sin(T * 3.5) * .1); aLz = -aRz; fRx = fLx = -.3; legA = 0; tw = Math.sin(T * 3.5) * .08; sway = 0;
  }
  const br = Math.sin(T * 1.7) * .012;
  B[0].position.y += .013 * Math.cos(ph * 2) * wa - drop + (vic ? Math.abs(Math.sin(T * 3.5)) * .015 : 0); B[0].rotation.set(0, s * .1 * wa, sway);
  B[1].rotation.set(lean + br, tw + Math.sin(T * 55) * .03 * shiver, -sway * .6 + Math.sin(T * 47) * .025 * shiver);
  B[2].rotation.set(hp - br, hy, 0);
  B[7].rotation.x = -s * legA; B[8].rotation.x = s * legA; B[7].position.y += Math.max(0, c) * .02 * wa; B[8].position.y += Math.max(0, -c) * .02 * wa;
  B[3].rotation.set(aRx, 0, aRz); B[4].rotation.set(fRx, 0, 0); B[5].rotation.set(aLx, 0, aLz); B[6].rotation.set(fLx, 0, 0);
  const wag = .5 + .5 * wa; B[9].rotation.set(-.1 * wa * Math.abs(c), Math.sin(T * 2.1) * .22 * wag + s * .25 * wa, 0); B[10].rotation.set(0, Math.sin(T * 2.1 - .9) * .35 * wag + s * .2 * wa, 0);
  gr.g.updateMatrixWorld(true);
  if (shiver > .05 && Math.random() < dt * 90 * shiver * det().part) { const l = gr.loc[Math.floor(rnd() * gr.loc.length)]; l.getWorldPosition(_qp); fireP.e(_qp.x, _qp.y, _qp.z, rr(-1, 1) * gr.H * .2, rr(.2, 1) * gr.H * .3, rr(-1, 1) * gr.H * .2, rr(.4, .8), gr.H * .04, gr.H * .008, 1, -3, [.9, .6, 1], [.35, .1, .65], 1, 0) }
}

/* ---- behaviour */
function gruffUpdate(dt) {
  const on = !!(S.gruff && gr.ready && !world.lab); gr.g.visible = on; if (!on) return;
  const H = gr.H; for (const k in gr.cd) gr.cd[k] -= dt;
  let tvel = 0, turn = 0, dist = 0, da = 0, dx = 0, dz = 0, tr = 0, turnRate = 1.2; const atk = gr.atk;
  if (gr.mode === 'victory') { gr.vt -= dt; if (gr.vt <= 0) { gr.vt = 1; if (pickGTarget()) gr.mode = 'walk' } }
  else if (!gr.target || gr.target.st !== 0) { if (!atk && !pickGTarget()) { gr.mode = 'victory'; gr.vt = 1; gr.atk = null } }
  const tgt = gr.mode === 'walk' ? gr.target : null;
  if (tgt) {
    dx = tgt.cx - gr.x; dz = tgt.cz - gr.z; dist = Math.hypot(dx, dz); da = wrapA(Math.atan2(dx, dz) - gr.hdg); tr = tgt.rad || 0; turn = clamp(da * 2.5, -1, 1);
    const d0 = dist - tr * .5, anyAtk = S.gPrickle || S.gSlam || S.gCharge, far = S.gPrickle && gr.cd.prickle <= 0 && d0 > H * 1.5;
    const want = !anyAtk ? H * .1 : far ? H * S.gRange * .72 + tr * .5 : H * .7 + tr * .4;
    tvel = dist > want ? S.gSpeed * (1 - Math.min(Math.abs(da) / 1.3, .85)) : 0;
  }
  if (gr.mode === 'victory') tvel = 0;
  if (atk) {
    if (atk.type === 'charge') {
      atk.t += dt; const b = atk.b, ddx = b.cx - gr.x, ddz = b.cz - gr.z, dd = Math.hypot(ddx, ddz), dda = wrapA(Math.atan2(ddx, ddz) - gr.hdg); turn = clamp(dda * 3, -1, 1);
      if (atk.ph === 0) { tvel = 0; turnRate = 1.8; if (atk.t > .55) { atk.ph = 1; atk.t = 0; atk.maxT = dd / (S.gSpeed * 2.5) * 1.4 + 1; sfx.growl(gr.x, gr.z) } }
      else if (atk.ph === 1) { tvel = S.gSpeed * 2.5; turnRate = 1.6; if (dd - b.rad * .6 < H * .5 || atk.t > atk.maxT) { if (dd - b.rad * .6 < H * .9) gruffRam(b); atk.ph = 2; atk.t = 0 } }
      else { tvel = 0; if (atk.t > .9) { gr.atk = null; gr.cd.charge = rr(10, 16) / S.gRate } }
    } else { tvel = 0; turnRate = .6; atk.u += dt / atk.dur; if (atk.b) { turn = clamp(wrapA(Math.atan2(atk.b.cx - gr.x, atk.b.cz - gr.z) - gr.hdg) * 2.5, -1, 1) } }
  }
  const chg = atk && atk.type === 'charge' && atk.ph === 1;
  gr.v = lerp(gr.v, tvel, 1 - Math.exp(-dt * (chg ? 4 : 2.5))); gr.hdg += turn * dt * turnRate;
  const fx = Math.sin(gr.hdg), fz = Math.cos(gr.hdg); gr.x += fx * gr.v * dt; gr.z += fz * gr.v * dt;
  gr.phase += gr.v * dt / (H * .7) * TAU; gr.walkAmt = clamp(gr.v / (S.gSpeed * .5), 0, 1.25);
  gr.headYaw = lerp(gr.headYaw, tgt ? clamp(da, -.5, .5) * .6 : 0, 1 - Math.exp(-dt * 4));
  if (S.gTrample && gr.v > .5) { const R = (chg ? .3 : .17) * H, cx = gr.x + fx * .08 * H, cz = gr.z + fz * .08 * H; queryB(cx, cz, R, (b, d) => { if (b.st === 0 && (b.h < 1.1 * H || d < R * .6)) hitB(b, cx, cz, chg ? 1.4 : .8, d / R) }) }
  const pr = gr.lastStep; if (gr.v > 1.2) for (let s = 0; s < 2; s++) { const cs = Math.cos(s ? gr.phase + Math.PI : gr.phase); if (pr[s] > 0 && cs <= 0) gFoot(s ? -1 : 1); pr[s] = cs }
  if (!atk && tgt) {
    gr.think -= dt;
    if (gr.think <= 0) {
      gr.think = .3; const d = dist - tr * .5;
      if (S.gCharge && gr.cd.charge <= 0 && d > H * 3 && d < H * 9 && Math.abs(da) < .5) { gr.atk = { type: 'charge', ph: 0, t: 0, u: 0, b: tgt }; sfx.growl(gr.x, gr.z) }
      else if (S.gPrickle && gr.cd.prickle <= 0 && d < H * S.gRange * 1.05 && d > H * 1.4 && Math.abs(da) < .45) { gr.atk = { type: 'prickle', u: 0, dur: 2.3, fired: false, b: tgt }; gr.cd.prickle = Math.max(3, 6.5 / S.gRate * rr(.8, 1.3)); sfx.growl(gr.x, gr.z) }
      else if (S.gSlam && gr.cd.slam <= 0 && d < H * 1.2 && Math.abs(da) < .7) { gr.atk = { type: 'slam', u: 0, dur: 1.7, fired: false, b: tgt }; gr.cd.slam = Math.max(2.5, 5 / S.gRate * rr(.8, 1.3)) }
    }
  }
  placeGr(); gruffPose(dt);
  const A = gr.atk;
  if (A && A.type === 'prickle') { if (!A.fired && A.u >= .4) { A.fired = true; castPrickle(A) } if (A.u >= 1) gr.atk = null }
  else if (A && A.type === 'slam') { if (!A.fired && A.u >= .55) { A.fired = true; gruffSlam(A) } if (A.u >= 1) gr.atk = null }
  else if (gr.mode === 'victory' && Math.random() < dt * 8) { const l = gr.loc[Math.floor(rnd() * gr.loc.length)]; l.getWorldPosition(_qp); sparks(_qp.x, _qp.y, _qp.z, 3, H * .8) }
}
function gruffSlam(A) {
  const H = gr.H, fx = Math.sin(gr.hdg), fz = Math.cos(gr.hdg), x = gr.x + fx * .72 * H, z = gr.z + fz * .72 * H, gy = EL(x, z), R = .8 * H * S.gBlast;
  addTrauma(.8, x, gy, z); shockwave(x, gy + .5, z, R * 1.5, 1.1, [.85, .95, .6]); flash(x, gy + 6, z, 0xffcc88, 420, .45); puffDust(x, gy, z, 30, H * .4, 3); sparks(x, gy + 2, z, 14, H * .7);
  queryB(x, z, R, (b, d) => { if (b.st < 2) hitB(b, x, z, 1.9, d / R * 1.2) }); if (A.b && A.b.st < 2) hitB(A.b, x, z, 2.1, .3);
  agentsStomp(x, z, H); agentsBlast(x, z, R, 16, 'fling'); agentsEvent(x, z, R * 1.3); treesBlast(x, z, R, 'crush', fx, fz);
}
function gruffRam(b) {
  const H = gr.H, fx = Math.sin(gr.hdg), fz = Math.cos(gr.hdg), x = gr.x + fx * .55 * H, z = gr.z + fz * .55 * H, gy = EL(x, z), R = .62 * H * S.gBlast;
  addTrauma(.9, x, gy, z); shockwave(x, gy + .5, z, R * 1.8, 1, [.9, .8, .55]); flash(x, gy + H * .3, z, 0xffbb77, 500, .5); puffDust(x, gy, z, 34, H * .45, 3.4); sparks(x, gy + H * .3, z, 18, H * .8); sfx.stomp(x, z); sfx.boom(x, z, 1);
  queryB(x, z, R, (n, d) => { if (n.st < 2) hitB(n, x, z, 2.4, d / R) }); if (b.st < 2) hitB(b, x, z, 3, 0);
  agentsBlast(x, z, R * 1.2, 18, 'fling'); agentsEvent(x, z, R * 1.5); treesBlast(x, z, R * 1.2, 'crush', fx, fz);
}
const ACTOR_NAMES = { dragon: 'Dragon', witch: 'Witch', gruffalo: 'Gruffalo', stickman: 'Stickman' };
function updateFocusBtn() { if (focusBtn) focusBtn.innerHTML = 'Follow: ' + (ACTOR_NAMES[S.focus] || 'Dragon') + '<small>T</small>' }
function toggleFocus() {
  const a = ['dragon']; if (S.witch && wit.ready) a.push('witch'); if (S.gruff && gr.ready) a.push('gruffalo'); if (S.stick && sk.ready) a.push('stickman');
  if (a.length < 2) { toast('Only the dragon is in the scene', 1400); return }
  S.focus = a[(a.indexOf(S.focus) + 1) % a.length] || 'dragon'; saveS(); focusChanged(); toast('Camera follows the ' + ACTOR_NAMES[S.focus].toLowerCase(), 1200);
}

