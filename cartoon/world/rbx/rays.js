// world/rbx/rays.js: the first hit of a ray on the static set, for world/rbx/dress.js (B-0169 / B-0311, 2026-11-25).
// The dressing casts thousands of rays (floor and wall decals, where each painted card may stand, the clearance round every card)
// and three.js tested each one against EVERY triangle of the whole set (Raycaster.intersectObjects has no spatial index): a dressed
// town took 2 to 3 minutes of one thread at every start of a page that draws the film (the preview, each of Claude's checks, every
// export); measured on a member's film, 135 s of a 142 s start were these rays.
// firstHit(raycaster, meshes) answers the hit raycaster.intersectObjects(meshes, false)[0] answers (or null), number for number in
// what the dressing reads of it (distance, point, object, face with its normal; no uv or interpolated normal):
// three's own steps per mesh (its layers, its bounding sphere in world space, the ray taken into the mesh's own space, its bounding
// box), then three's own triangle test, hit point and distance, but only on the triangles a box tree over the mesh's geometry says
// the ray can reach (the tree's boxes are padded, so it only ever leaves out triangles the ray cannot touch). The nearest hit wins;
// at the same distance the one three's stable sort put first (the earlier mesh, then the earlier triangle). A mesh three tests
// another way (several materials, morph targets, skinning, a raycast of its own) is tested by three itself. A geometry's tree is
// made again when its positions, index or draw range change (their version: set needsUpdate after editing them in place, as
// three's own drawing needs too).
// Pure: no DOM, no WebGL (scripts/dress-rays-test.mjs runs it in node against three's own answer).
export function rayIndex(THREE) {
  const trees = new WeakMap(), views = new WeakMap(), own = THREE.Mesh.prototype.raycast;
  const R = new THREE.Ray(), at = new THREE.Vector3();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), pL = new THREE.Vector3(), pW = new THREE.Vector3();
  const plain = o => o.isMesh && o.raycast === own && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.geometry.morphAttributes?.position && !!o.geometry.attributes.position;

  // ---- the box tree of one geometry (local space), rebuilt when its positions, index or draw range change ----
  function treeOf(g) {
    // (an interleaved position (a glb's) keeps its version on the buffer it shares: P.data)
    const P = g.attributes.position, I = g.index, dr = g.drawRange, iv = I ? I.version : -1, pd = P.isInterleavedBufferAttribute ? P.data : P, pv = pd.version;
    const c = trees.get(g);
    if (c && c.P === P && c.pd === pd && c.pv === pv && c.I === I && c.iv === iv && c.ds === dr.start && c.dc === dr.count) return c;
    const n = I ? I.count : P.count, start = Math.max(0, dr.start), end = Math.min(n, dr.start + dr.count);
    const tri = [];                                   // the loop positions three tests, in its own order (Mesh._computeIntersections)
    for (let i = start; i < end; i += 3) tri.push(i);
    const m = tri.length, bb = new Float64Array(m * 6), loose = [], ids = [];
    let ext = 1;
    for (let k = 0; k < m; k++) {
      const i = tri[k];
      vA.fromBufferAttribute(P, I ? I.getX(i) : i); vB.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1); vC.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2);
      const lo = [Math.min(vA.x, vB.x, vC.x), Math.min(vA.y, vB.y, vC.y), Math.min(vA.z, vB.z, vC.z)], hi = [Math.max(vA.x, vB.x, vC.x), Math.max(vA.y, vB.y, vC.y), Math.max(vA.z, vB.z, vC.z)];
      if (![...lo, ...hi].every(Number.isFinite)) { loose.push(k); continue; }   // (a cut-off index: three tests it, so it is always tested)
      for (let a = 0; a < 3; a++) { bb[k * 6 + a] = lo[a]; bb[k * 6 + 3 + a] = hi[a]; ext = Math.max(ext, Math.abs(lo[a]), Math.abs(hi[a])); }
      ids.push(k);
    }
    // nodes: [lo x, y, z, hi x, y, z] boxes padded by far more than any rounding of three's triangle test, then either two children
    // (left = l, right = r) or a leaf of triangles first..first + count in `order`
    const pad = ext * 1e-6, order = Int32Array.from(ids), box = [], kid = [], leaf = [];
    const build = (a, b) => {
      const id = kid.length; kid.push(null); leaf.push(null);
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], clo = [Infinity, Infinity, Infinity], chi = [-Infinity, -Infinity, -Infinity];
      for (let j = a; j < b; j++) { const o = order[j] * 6; for (let x = 0; x < 3; x++) { const l = bb[o + x], h = bb[o + 3 + x], mid = (l + h) / 2;
        if (l < lo[x]) lo[x] = l; if (h > hi[x]) hi[x] = h; if (mid < clo[x]) clo[x] = mid; if (mid > chi[x]) chi[x] = mid; } }
      box[id] = [lo[0] - pad, lo[1] - pad, lo[2] - pad, hi[0] + pad, hi[1] + pad, hi[2] + pad];
      if (b - a <= 4) { leaf[id] = [a, b - a]; return id; }
      let ax = 0; for (let x = 1; x < 3; x++) if (chi[x] - clo[x] > chi[ax] - clo[ax]) ax = x;
      const cut = (clo[ax] + chi[ax]) / 2; let i = a, j = b - 1;
      while (i <= j) { const o = order[i] * 6; if ((bb[o + ax] + bb[o + 3 + ax]) / 2 < cut) i++; else { const t = order[i]; order[i] = order[j]; order[j] = t; j--; } }
      if (i === a || i === b) i = (a + b) >> 1;      // (every centre on one side: halves by count)
      kid[id] = [build(a, i), build(i, b)];
      return id;
    };
    if (order.length) build(0, order.length);
    const t = { P, pd, pv, I, iv, ds: dr.start, dc: dr.count, tri, order, box, kid, leaf, loose };
    trees.set(g, t);
    return t;
  }
  /** the triangles (indices into tree.tri) whose padded boxes the local ray R passes through, plus the loose ones */
  function reach(t, out) {
    out.length = 0; for (const k of t.loose) out.push(k);
    if (!t.kid.length) return out;
    const o = [R.origin.x, R.origin.y, R.origin.z], d = [R.direction.x, R.direction.y, R.direction.z], inv = d.map(v => 1 / v);
    const stack = [0];
    while (stack.length) {
      const id = stack.pop(), b = t.box[id];
      let t0 = -Infinity, t1 = Infinity, miss = false;
      for (let x = 0; x < 3 && !miss; x++) {
        if (d[x] === 0) { if (o[x] < b[x] || o[x] > b[3 + x]) miss = true; continue; }
        let a = (b[x] - o[x]) * inv[x], c = (b[3 + x] - o[x]) * inv[x]; if (a > c) { const s = a; a = c; c = s; }
        if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1 || t1 < 0) miss = true;
      }
      if (miss) continue;
      const l = t.leaf[id];
      if (l) { for (let j = l[0]; j < l[0] + l[1]; j++) out.push(t.order[j]); } else stack.push(t.kid[id][0], t.kid[id][1]);
    }
    return out;
  }
  // ---- per mesh: its world bounding sphere and the inverse of its world matrix, kept while its matrix and sphere stay the same ----
  function viewOf(mesh) {
    const g = mesh.geometry;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    const e = mesh.matrixWorld.elements, bs = g.boundingSphere;
    let v = views.get(mesh);
    if (v && v.bs === bs && v.r === bs.radius && v.cx === bs.center.x && v.cy === bs.center.y && v.cz === bs.center.z) { let same = true; for (let i = 0; i < 16 && same; i++) same = v.e[i] === e[i]; if (same) return v; }
    v = { bs, r: bs.radius, cx: bs.center.x, cy: bs.center.y, cz: bs.center.z, e: e.slice(), sphere: new THREE.Sphere().copy(bs).applyMatrix4(mesh.matrixWorld), inv: new THREE.Matrix4().copy(mesh.matrixWorld).invert() };
    views.set(mesh, v);
    return v;
  }
  const cand = [];
  /** raycaster.intersectObjects(meshes, false)[0] ?? null, without testing what the ray cannot reach */
  return function firstHit(raycaster, meshes) {
    let best = null;
    for (let mi = 0; mi < meshes.length; mi++) {
      const mesh = meshes[mi];
      if (!mesh.layers.test(raycaster.layers)) continue;
      if (!plain(mesh)) {                             // three's own test, in its own order
        const list = []; mesh.raycast(raycaster, list);
        list.forEach((h, k) => { if (!best || h.distance < best.distance || (h.distance === best.distance && best.mi === mi && k < best.k)) best = { ...h, mi, k, own: true }; });
        continue;
      }
      const material = mesh.material, g = mesh.geometry;
      if (material === undefined) continue;
      // (Mesh.raycast: the bounding sphere in world space, from where the ray starts at `near`, within far - near of it)
      const v = viewOf(mesh);
      R.copy(raycaster.ray).recast(raycaster.near);
      if (v.sphere.containsPoint(R.origin) === false) {
        if (R.intersectSphere(v.sphere, at) === null) continue;
        if (R.origin.distanceToSquared(at) > (raycaster.far - raycaster.near) ** 2) continue;
      }
      // (the ray in the mesh's own space; its bounding box when it has one)
      R.copy(raycaster.ray).applyMatrix4(v.inv);
      if (g.boundingBox !== null && R.intersectsBox(g.boundingBox) === false) continue;
      const t = treeOf(g), P = g.attributes.position, I = g.index, side = material.side;
      for (const k of reach(t, cand)) {
        const i = t.tri[k], a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
        vA.fromBufferAttribute(P, a); vB.fromBufferAttribute(P, b); vC.fromBufferAttribute(P, c);
        // (checkIntersection: three's triangle test, its point in world space, its distance and the near / far limits)
        const hit = side === THREE.BackSide ? R.intersectTriangle(vC, vB, vA, true, pL) : R.intersectTriangle(vA, vB, vC, side === THREE.FrontSide, pL);
        if (hit === null) continue;
        pW.copy(pL).applyMatrix4(mesh.matrixWorld);
        const distance = raycaster.ray.origin.distanceTo(pW);
        if (distance < raycaster.near || distance > raycaster.far) continue;
        if (!best || distance < best.distance || (distance === best.distance && best.mi === mi && i < best.k)) best = { distance, point: pW.clone(), object: mesh, mi, k: i, a, b, c };
      }
    }
    if (!best) return null;
    if (best.own) { const { mi, k, own: _, ...h } = best; return h; }
    // (the face as three makes it: the triangle's corners in the mesh's own space, its normal from them)
    const P = best.object.geometry.attributes.position, face = { a: best.a, b: best.b, c: best.c, normal: new THREE.Vector3(), materialIndex: 0 };
    vA.fromBufferAttribute(P, best.a); vB.fromBufferAttribute(P, best.b); vC.fromBufferAttribute(P, best.c);
    THREE.Triangle.getNormal(vA, vB, vC, face.normal);
    return { distance: best.distance, point: best.point, object: best.object, face, faceIndex: Math.floor(best.k / 3) };
  };
}
