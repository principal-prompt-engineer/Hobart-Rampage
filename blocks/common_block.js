/* ============================================================ shared actor helpers (registry, target claims, separation, shadow window) */
const ACTORS = [mon, wit, gr, sk];
const claimed = (b, self) => !!b.gpz || ACTORS.some(a => a !== self && a.target === b); // another actor is already on this building (or it is poisoned and about to fall)
function separate(a) { // keep the actors from standing inside each other
  if (!a.g.visible) return;
  for (const o of ACTORS) { if (o === a || !o.g.visible) continue; const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz) || .01, m = (a.H + o.H) * .2; if (d < m) { const k = (m - d) / d * .5; a.x += dx * k; a.z += dz * k } }
}
function shadowCenter(F) { // centre the shadow window on the followed actor, pulled toward the others, and only let actors inside it cast shadows
  let sx = F.x, sz = F.z, n = 1;
  for (const a of ACTORS) if (a !== F && a.g.visible && Math.hypot(a.x - F.x, a.z - F.z) < 600) { sx += a.x; sz += a.z; n++ }
  let cx = sx / n, cz = sz / n; const dx = cx - F.x, dz = cz - F.z, d = Math.hypot(dx, dz), m = 220; if (d > m) { cx = F.x + dx / d * m; cz = F.z + dz / d * m }
  for (const a of ACTORS) if (a.mesh) a.mesh.castShadow = Math.hypot(a.x - cx, a.z - cz) < 400;
  return tv.set(cx, F.y, cz);
}

