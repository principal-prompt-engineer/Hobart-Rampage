/* ============================================================ STICKMAN: fourth actor. Laser beams from his eyes */
const SK_S = 1.9022, SK_Y0 = .9514; // model height; how far the feet are below the origin (model units)
const kn = a => [a[0] / SK_S, (a[1] + SK_Y0) / SK_S, a[2] / SK_S];
// joints in model units (he faces +z, his right side has negative x)
const KJ = { hips: [0, -.2, -.1], chest: [0, .1, -.11], head: [0, .4, -.09], shR: [-.15, .28, -.11], mdR: [-.30, .07, -.17], elR: [-.46, -.12, -.06], wrR: [-.54, -.30, .05], tpR: [-.60, -.45, .10], hpR: [-.055, -.22, -.1], knR: [-.16, -.53, -.04], anR: [-.17, -.83, -.1] };
const KEYE = [-.057, .594, .055]; // right eye (model units), left is mirrored
const KBN = [['hips', -1, KJ.hips], ['chest', 0, KJ.chest], ['head', 1, KJ.head], ['armR', 1, KJ.shR], ['foreR', 3, KJ.elR], ['armL', 1, mxj(KJ.shR)], ['foreL', 5, mxj(KJ.elR)], ['thighR', 0, KJ.hpR], ['shinR', 7, KJ.knR], ['thighL', 0, mxj(KJ.hpR)], ['shinL', 9, mxj(KJ.knR)]];
function stickWeights(A, n) {
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), W = new Float32Array(11), ord = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const armP = sg => [KJ.shR, KJ.mdR, KJ.elR, KJ.wrR, KJ.tpR].map(j => [j[0] * sg, j[1], j[2]]), AR = armP(1), AL = armP(-1), dj = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), E = dj(KJ.shR, KJ.mdR) + dj(KJ.mdR, KJ.elR);
  const armW = (P, x, y, z, sg) => { const [d, a] = polyDist(P, x, y, z, -.3); return [Math.max((1 - sstep(.055, .09, d)) * sstep(-.05, .12, a) * sstep(.115, .16, -x * sg), sstep(.22, .3, -x * sg) * sstep(-.6, -.52, y) * (1 - sstep(.34, .42, y))), sstep(E - .04, E + .04, a)] };
  for (let v = 0; v < n; v++) {
    const x = A[v * 3], y = A[v * 3 + 1], z = A[v * 3 + 2]; W.fill(0);
    const [aR, fR] = armW(AR, x, y, z, 1), [aL, fL] = armW(AL, x, y, z, -1);
    W[3] = aR * (1 - fR); W[4] = aR * fR; W[5] = aL * (1 - fL); W[6] = aL * fL;
    const r = Math.max(0, 1 - aR - aL), hW = sstep(.34, .46, y); W[2] = r * hW; const r2 = r * (1 - hW);
    const wl = r2 * (1 - sstep(-.34, -.22, y)) * (1 - sstep(.2, .3, Math.abs(x)) * sstep(-.6, -.5, y)), sL = sstep(-.02, .02, x), shin = sstep(-.48, -.58, y); // sstep falls when a > b
    W[8] = wl * (1 - sL) * shin; W[7] = wl * (1 - sL) * (1 - shin); W[10] = wl * sL * shin; W[9] = wl * sL * (1 - shin);
    const r3 = r2 - wl, cW = sstep(-.12, .12, y); W[1] = r3 * cW; W[0] = r3 * (1 - cW);
    ord.sort((a, b) => W[b] - W[a]); let s = 0; for (let k = 0; k < 4; k++) s += W[ord[k]]; s = s || 1;
    for (let k = 0; k < 4; k++) { si[v * 4 + k] = ord[k]; sw[v * 4 + k] = W[ord[k]] / s }
  }
  return { si, sw };
}
function loadStick(ab) {
  return new Promise((res, rej) => {
    new GLTFLoader().parse(ab, '', g => {
      let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o }); if (!mesh) return rej(new Error('No mesh found in the Stickman GLB'));
      mesh.updateWorldMatrix(true, false); const src = mesh.geometry, pa0 = src.attributes.position, na0 = src.attributes.normal, ua0 = src.attributes.uv, n = pa0.count, PA = new Float32Array(n * 3), v3 = new T3.Vector3();
      const ge = new T3.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), nm = new T3.Matrix3().getNormalMatrix(mesh.matrixWorld);
      for (let i = 0; i < n; i++) {
        v3.set(pa0.getX(i), pa0.getY(i), pa0.getZ(i)).applyMatrix4(mesh.matrixWorld); PA[i * 3] = v3.x; PA[i * 3 + 1] = v3.y; PA[i * 3 + 2] = v3.z;
        P[i * 3] = v3.x / SK_S; P[i * 3 + 1] = (v3.y + SK_Y0) / SK_S; P[i * 3 + 2] = v3.z / SK_S;
        v3.set(na0.getX(i), na0.getY(i), na0.getZ(i)).applyMatrix3(nm).normalize(); N[i * 3] = v3.x; N[i * 3 + 1] = v3.y; N[i * 3 + 2] = v3.z; U[i * 2] = ua0.getX(i); U[i * 2 + 1] = ua0.getY(i);
      }
      const { si, sw } = stickWeights(PA, n);
      ge.setAttribute('position', new T3.BufferAttribute(P, 3)); ge.setAttribute('normal', new T3.BufferAttribute(N, 3)); ge.setAttribute('uv', new T3.BufferAttribute(U, 2)); ge.setIndex(src.index.clone());
      ge.setAttribute('skinIndex', new T3.BufferAttribute(si, 4)); ge.setAttribute('skinWeight', new T3.BufferAttribute(sw, 4)); ge.computeBoundingSphere();
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material; mat.side = T3.FrontSide; mat.envMapIntensity = .8; mat.metalness = 0; mat.roughness = .85; if (mat.map) { mat.emissive = new T3.Color(1, 1, 1); mat.emissiveMap = mat.map; mat.emissiveIntensity = .12 } mat.needsUpdate = true;
      const abs = KBN.map(b => kn(b[2])), bones = KBN.map(b => { const o = new T3.Bone(); o.name = b[0]; return o }); sk.rest = [];
      KBN.forEach((b, i) => { const q = abs[i], pp = b[1] >= 0 ? abs[b[1]] : [0, 0, 0]; sk.rest[i] = new T3.Vector3(q[0] - pp[0], q[1] - pp[1], q[2] - pp[2]); bones[i].position.copy(sk.rest[i]); if (b[1] >= 0) bones[b[1]].add(bones[i]) });
      const sm = new T3.SkinnedMesh(ge, mat); sm.add(bones[0]); sm.castShadow = true; sm.receiveShadow = true; sm.frustumCulled = false; sk.g.add(sm); sk.g.updateMatrixWorld(true); sm.bind(new T3.Skeleton(bones));
      // eyes: locators on the head bone, each with a glow sprite that charges before a laser
      sk.eye = []; sk.spr = [];
      for (const sg of [1, -1]) {
        const p = kn([KEYE[0] * sg, KEYE[1], KEYE[2]]), c = abs[2], o = new T3.Object3D(); o.position.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]); bones[2].add(o); sk.eye.push(o);
        const spr = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex(), color: 0xff3010, blending: T3.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); spr.scale.set(.001, .001, 1); spr.renderOrder = 13; o.add(spr); sk.spr.push(spr);
      }
      sk.mesh = sm; sk.bones = bones; sk.ready = true; sk.g.visible = !!S.stick; res(n);
    }, rej);
  });
}
function setSkH(h) { sk.H = h; sk.g.scale.setScalar(h) }
function stickApply() { sk.g.visible = !!(S.stick && sk.ready && !(world && world.lab)); if (!S.stick) { hideLaser(); if (S.focus === 'stickman') { S.focus = 'dragon'; focusChanged() } } }
function placeSk() { sk.y = lerp(sk.y, EL(sk.x, sk.z), .35); sk.g.position.set(sk.x, sk.y, sk.z); sk.g.rotation.y = sk.hdg; sk.g.scale.setScalar(sk.H) }
function placeStickStart() {
  sk.target = null; sk.atk = null; sk.mode = 'walk'; sk.v = 0; sk.phase = 0; sk.cd = { laser: 4 }; sk.lastStep = [0, 0]; sk.vt = 0; sk.think = 0; sk.glow = 0; hideLaser();
  let gx = mon.x + 110, gz = mon.z + 100;
  if (!world.lab && city.B.length) {
    const a0 = rnd() * TAU, cx = mon.x + Math.cos(a0) * 190, cz = mon.z + Math.sin(a0) * 190; let found = false;
    for (let d = 0; d < 500 && !found; d += 10) for (let k = 0, n = d ? Math.ceil(d / 5) : 1; k < n && !found; k++) { const an = k / n * TAU, x = cx + Math.cos(an) * d, z = cz + Math.sin(an) * d; let hit = false; queryB(x, z, 14, () => { hit = true }); if (!hit && Math.hypot(x - wit.x, z - wit.z) > 60 && Math.hypot(x - gr.x, z - gr.z) > 60) { gx = x; gz = z; found = true } }
  }
  sk.x = gx; sk.z = gz; sk.hdg = Math.atan2(mon.x - gx, mon.z - gz) + rr(-1.2, 1.2); sk.y = EL(gx, gz); setSkH(S.kH); placeSk(); sk.g.visible = !!(S.stick && sk.ready && !world.lab);
}
function pickKTarget() {
  const B = city.B, H = sk.H; let best = null, bs = 1e18;
  for (const b of B) {
    if (b.st !== 0 || b === mon.target || b === wit.target || b === gr.target || b.gpz) continue; const dx = b.cx - sk.x, dz = b.cz - sk.z, d = Math.hypot(dx, dz), ang = Math.abs(wrapA(Math.atan2(dx, dz) - sk.hdg));
    let s = d * (1 + .6 * ang / Math.PI); if (d < H) s += H * 3; if (s < bs) { bs = s; best = b }
  }
  sk.target = best; return best;
}

/* ---- laser beams: two additive cylinders per eye (glow + hot core), a glow at the impact point */
const LZ = { on: false, aim: new T3.Vector3(), end: new T3.Vector3(), out: [], core: [], hit: null, light: 0 };
{
  const cyl = new T3.CylinderGeometry(1, 1, 1, 10, 1, true), mo = new T3.MeshBasicMaterial({ color: 0xff1e1e, transparent: true, opacity: .55, blending: T3.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: T3.DoubleSide }), mc = new T3.MeshBasicMaterial({ color: 0xffe6e0, transparent: true, opacity: 1, blending: T3.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: T3.DoubleSide });
  for (let i = 0; i < 2; i++) for (const [arr, m, ro] of [[LZ.out, mo, 12], [LZ.core, mc, 13]]) { const o = new T3.Mesh(cyl, m); o.frustumCulled = false; o.visible = false; o.renderOrder = ro; scene.add(o); arr.push(o) }
  LZ.hit = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex(), color: 0xff4020, blending: T3.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); LZ.hit.renderOrder = 14; LZ.hit.visible = false; scene.add(LZ.hit);
}
const _lv = new T3.Vector3(), _ld = new T3.Vector3(), _lm = new T3.Vector3();
function setBeam(o, a, b, rad) { _ld.subVectors(b, a); const len = _ld.length() || 1; o.position.copy(_lm.addVectors(a, b).multiplyScalar(.5)); o.quaternion.setFromUnitVectors(_qy, _ld.multiplyScalar(1 / len)); o.scale.set(rad, len, rad); o.visible = true }
function hideLaser() { LZ.on = false; for (const o of LZ.out) o.visible = false; for (const o of LZ.core) o.visible = false; LZ.hit.visible = false }
function laserAimAt(A, s) { // position along the sweep path
  const e = s * s * (3 - 2 * s); LZ.aim.set(lerp(A.p0[0], A.p1[0], e), lerp(A.p0[1], A.p1[1], e), lerp(A.p0[2], A.p1[2], e)); return LZ.aim;
}
const _lh = { x: 0, y: 0, z: 0 };
function laserTrace(a, b) { // march from the eye toward the aim point and stop at the first standing building or the ground
  const H = sk.H, n = clamp(Math.ceil(a.distanceTo(b) / (H * .1)), 8, 90);
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), z = lerp(a.z, b.z, t); let hit = false;
    queryB(x, z, 0, bb => { if (!hit && bb.st < 2 && y < bb.base + bb.h && y > bb.base - 2 && insidePoly(bb.pts, x, z)) hit = true });
    if (hit || y < EL(x, z) + .3) { _lh.x = x; _lh.y = y; _lh.z = z; return _lh }
  }
  _lh.x = b.x; _lh.y = b.y; _lh.z = b.z; return _lh;
}
function startLaser(tgt) {
  const H = sk.H, dx = tgt.cx - sk.x, dz = tgt.cz - sk.z, l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l, sg = rnd() < .5 ? 1 : -1, mode = rnd() < .6 ? 'sweep' : 'chop', hy = tgt.base + clamp(tgt.h * .35, 3, 45);
  const A = { type: 'laser', u: 0, dur: 3.2, b: tgt, mode, p0: null, p1: null, hitT: 0, fx: 0 };
  if (mode === 'sweep') { A.p0 = [tgt.cx - px * 1.6 * H * sg, hy, tgt.cz - pz * 1.6 * H * sg]; A.p1 = [tgt.cx + px * 1.6 * H * sg, hy, tgt.cz + pz * 1.6 * H * sg] }
  else { A.p0 = [tgt.cx, tgt.base + Math.min(tgt.h, 60) + 6, tgt.cz]; A.p1 = [tgt.cx + px * .3 * H * sg, tgt.base + 1, tgt.cz + pz * .3 * H * sg] }
  sk.atk = A; sk.cd.laser = Math.max(3.5, 6 / S.kRate * rr(.8, 1.3)); sfx.laser(sk.x, sk.z);
}
function updateLaser(dt) {
  const A = sk.atk, H = sk.H; let on = false;
  if (A && A.type === 'laser') {
    const u = A.u, charge = sstep(0, .2, u), k = 1 - sstep(.86, 1, u); sk.glow = charge * k;
    on = u >= .2 && u < .88;
    if (on) {
      const path = laserAimAt(A, clamp((u - .2) / .66, 0, 1)); sk.aim = [path.x, path.y, path.z]; sk.eye[0].getWorldPosition(_lv); const th = laserTrace(_lv, path), aim = LZ.end.set(th.x, th.y, th.z); const w = (.02 + .004 * Math.sin(simT * 90)) * H * S.kBeam, wc = w * .38, fl = 1 + .12 * Math.sin(simT * 130);
      for (let i = 0; i < 2; i++) { sk.eye[i].getWorldPosition(_lv); setBeam(LZ.out[i], _lv, aim, w * fl); setBeam(LZ.core[i], _lv, aim, wc * fl) }
      LZ.hit.visible = true; LZ.hit.position.copy(aim); LZ.hit.scale.setScalar(H * (.32 + .08 * Math.sin(simT * 70)) * S.kBeam); LZ.on = true;
      const gy = EL(aim.x, aim.z), R = H * .1 * S.kBeam;
      // damage: a building burns while the beam is inside its height; after a moment it collapses
      queryB(aim.x, aim.z, R, (b, d) => {
        if (b.st > 1 || aim.y > b.base + b.h + 3 || aim.y < b.base - 3) return;
        b.burn = Math.min(1, b.burn + dt * 2.2); igniteB(b); pushState(b); b.lz = (b.lz || 0) + dt;
        if (b.burn >= 1 || b.lz > .5) hitB(b, aim.x, aim.z, 1.4, d / R, { burn: true, delay: rr(.05, .3), slow: 1.2 });
      });
      A.hitT -= dt; if (A.hitT <= 0) { A.hitT = .12; flash(aim.x, aim.y, aim.z, 0xff4020, 380 * H / 40 + 120, .22); agentsEvent(aim.x, aim.z, H * .4) }
      const pn = Math.max(1, Math.round(3 * det().part));
      for (let i = 0; i < pn; i++) { fireP.e(aim.x, aim.y, aim.z, rr(-1, 1) * H * .4, rr(.1, 1) * H * .5, rr(-1, 1) * H * .4, rr(.4, 1), H * .06, H * .01, 1, -6, [1, .75, .4], [.8, .15, .05], 1, 0) }
      if (rnd() < dt * 20) smokeP.e(aim.x, aim.y, aim.z, rr(-1, 1) * 2, rr(2, 6), rr(-1, 1) * 2, rr(1.5, 3), H * .05, H * .25, .6, .3, [.25, .22, .2], [.08, .07, .07], .5);
      if (aim.y - gy < H * .08 && rnd() < dt * 25) puffDust(aim.x, gy, aim.z, 2, H * .15, .8);
      addTrauma(.06 * Math.min(1.2, H / 40 + .3), aim.x, aim.y, aim.z);
    }
  } else sk.glow = lerp(sk.glow || 0, 0, 1 - Math.exp(-dt * 6));
  if (!on && LZ.on) hideLaser();
  const gs = (sk.glow || 0) * (.1 + .02 * Math.sin(simT * 60)); for (const s of sk.spr) { s.scale.set(gs, gs, 1); s.material.opacity = Math.min(1, sk.glow * 1.4) }
}
function resetLaser() { hideLaser() }

/* ---- pose: stiff long-legged walk, arms swing, eyes aim */
function kFoot(side) {
  const H = sk.H, fx = Math.sin(sk.hdg), fz = Math.cos(sk.hdg), lx = fz, lz = -fx, x = sk.x + fx * .06 * H + lx * side * .09 * H, z = sk.z + fz * .06 * H + lz * side * .09 * H;
  addTrauma(.045 * Math.min(1, H / 60), x, EL(x, z), z); puffDust(x, EL(x, z), z, 2, H * .08, .8); agentsBlast(x, z, .07 * H, 0, 'crush'); agentsEvent(x, z, .1 * H); sfx.step(x, z);
  if (S.kTrample) queryB(x, z, .09 * H, (b, d) => { if (b.st === 0) hitB(b, x, z, .8, d / (.2 * H)) });
}
function stickPose(dt) {
  const B = sk.bones, A = sk.atk, wa = sk.walkAmt, ph = sk.phase, s = Math.sin(ph), c = Math.cos(ph), vic = sk.mode === 'victory', T = simT;
  for (let i = 0; i < B.length; i++) { B[i].quaternion.identity(); B[i].position.copy(sk.rest[i]) }
  let lean = .06 * wa, hp = 0, hy = sk.headYaw, tw = -s * .16 * wa, aRx = s * .55 * wa, aLx = -s * .55 * wa, aRz = .5, aLz = -.5, fRx = -.18, fLx = -.18, legA = .5 * wa, drop = 0, sway = s * .04 * wa, shake = 0;
  if (A && A.type === 'laser') {
    const u = A.u, w = sstep(0, .2, u), k = 1 - sstep(.86, 1, u), wk = w * k;
    lean = .16 * wk; aRz = .5 - .72 * wk; aLz = -aRz; aRx = aLx = .1 * wk; fRx = fLx = -.18 - .5 * wk; legA = 0; tw = 0; sway = 0; drop = .02 * wk; shake = (u >= .2 && u < .88) ? 1 : 0;
    if (sk.aim) { // head looks along the beam
      const hx = sk.aim[0] - sk.x, hz = sk.aim[2] - sk.z, ay = Math.atan2(hx, hz), dyaw = wrapA(ay - sk.hdg), dd = Math.hypot(hx, hz) || 1, eyeY = sk.y + sk.H * .81, pit = Math.atan2(eyeY - sk.aim[1], dd);
      hy = clamp(dyaw, -1, 1) * wk; hp = clamp(pit, -.3, .9) * wk;
    }
  } else if (vic) { lean = -.08; hp = -.3; aRz = -2.4 + Math.sin(T * 7) * .12; aLz = -aRz; aRx = aLx = 0; fRx = fLx = -.1; legA = 0; tw = Math.sin(T * 3.5) * .12; sway = 0 }
  const br = Math.sin(T * 1.7) * .01;
  B[0].position.y += .012 * Math.cos(ph * 2) * wa - drop + (vic ? Math.abs(Math.sin(T * 3.5)) * .02 : 0); B[0].rotation.set(0, s * .12 * wa, sway);
  B[1].rotation.set(lean + br, tw + Math.sin(T * 61) * .012 * shake, -sway * .6 + Math.sin(T * 53) * .012 * shake);
  B[2].rotation.set(hp - br, hy, 0);
  B[7].rotation.x = -s * legA; B[9].rotation.x = s * legA; B[8].rotation.x = .08 + .9 * Math.max(0, c) * wa; B[10].rotation.x = .08 + .9 * Math.max(0, -c) * wa;
  B[3].rotation.set(aRx, 0, aRz); B[4].rotation.set(fRx, 0, 0); B[5].rotation.set(aLx, 0, aLz); B[6].rotation.set(fLx, 0, 0);
  sk.g.updateMatrixWorld(true);
}

/* ---- behaviour */
function stickUpdate(dt) {
  const on = !!(S.stick && sk.ready && !world.lab); sk.g.visible = on; if (!on) { if (LZ.on) hideLaser(); return }
  const H = sk.H; sk.cd.laser -= dt;
  let tvel = 0, turn = 0, dist = 0, da = 0, dx = 0, dz = 0, tr = 0, turnRate = 1.3; const atk = sk.atk;
  if (sk.mode === 'victory') { sk.vt -= dt; if (sk.vt <= 0) { sk.vt = 1; if (pickKTarget()) sk.mode = 'walk' } }
  else if (!sk.target || sk.target.st !== 0) { if (!atk && !pickKTarget()) { sk.mode = 'victory'; sk.vt = 1; sk.atk = null } }
  const tgt = sk.mode === 'walk' ? sk.target : null; let d0 = 0, ready = false;
  if (tgt) {
    dx = tgt.cx - sk.x; dz = tgt.cz - sk.z; dist = Math.hypot(dx, dz); da = wrapA(Math.atan2(dx, dz) - sk.hdg); tr = tgt.rad || 0; turn = clamp(da * 2.5, -1, 1);
    d0 = dist - tr * .5; ready = !!S.kLaser && sk.cd.laser <= 0;
    const want = !S.kLaser ? H * .1 : ready ? H * S.kRange * .7 + tr * .5 : H * .8 + tr * .4;
    tvel = dist > want ? S.kSpeed * (1 - Math.min(Math.abs(da) / 1.3, .85)) : 0;
  }
  if (sk.mode === 'victory') tvel = 0;
  if (atk) { tvel = 0; turnRate = .45; atk.u += dt / atk.dur; if (sk.aim && atk.u > .2) turn = clamp(wrapA(Math.atan2(sk.aim[0] - sk.x, sk.aim[2] - sk.z) - sk.hdg) * 1.2, -1, 1); else if (atk.b) turn = clamp(wrapA(Math.atan2(atk.b.cx - sk.x, atk.b.cz - sk.z) - sk.hdg) * 2.5, -1, 1) }
  sk.v = lerp(sk.v, tvel, 1 - Math.exp(-dt * 2.5)); sk.hdg += turn * dt * turnRate;
  const fx = Math.sin(sk.hdg), fz = Math.cos(sk.hdg); sk.x += fx * sk.v * dt; sk.z += fz * sk.v * dt;
  sk.phase += sk.v * dt / (H * .95) * TAU; sk.walkAmt = clamp(sk.v / (S.kSpeed * .5), 0, 1.25);
  sk.headYaw = lerp(sk.headYaw, tgt && !atk ? clamp(da, -.5, .5) * .6 : 0, 1 - Math.exp(-dt * 4));
  if (S.kTrample && sk.v > .5) { const R = .12 * H, cx = sk.x + fx * .08 * H, cz = sk.z + fz * .08 * H; queryB(cx, cz, R, (b, d) => { if (b.st === 0 && (b.h < .9 * H || d < R * .6)) hitB(b, cx, cz, .7, d / R) }) }
  const pr = sk.lastStep; if (sk.v > 1.2) for (let s = 0; s < 2; s++) { const cs = Math.cos(s ? sk.phase + Math.PI : sk.phase); if (pr[s] > 0 && cs <= 0) kFoot(s ? -1 : 1); pr[s] = cs }
  if (!atk && tgt && ready) { sk.think -= dt; if (sk.think <= 0) { sk.think = .3; if (d0 < H * S.kRange * 1.1 && Math.abs(da) < .5) { sk.aim = null; startLaser(tgt) } } }
  placeSk(); stickPose(dt); updateLaser(dt);
  if (sk.atk && sk.atk.u >= 1) { sk.atk = null; sk.aim = null }
  if (sk.mode === 'victory' && Math.random() < dt * 6) { sk.eye[0].getWorldPosition(_lv); sparks(_lv.x, _lv.y, _lv.z, 3, H * .8) }
}

