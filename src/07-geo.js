// ---------- Geometri kurucu + parça (chunk) toplayıcı ----------
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.uv = []; this.f = []; this.M = new M4(); this.st = []; this.col = [1, 1, 1]; this.rm = [.7, 0, 0]; this.ff = [0, 0, 0]; this._v = new V3(); this._n = new M4(); }
  mat(hex, r = .7, m = 0, e = 0) { const c = new C3(hex); this.col = [c.r, c.g, c.b]; this.rm = [r, m, e]; return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.st.push(this.M.clone()); const e = new THREE.Euler(rx, ry, rz, 'YXZ'); this.M.multiply(new M4().compose(new V3(x, y, z), new QT().setFromEuler(e), Array.isArray(s) ? new V3(...s) : new V3(s, s, s))); return this; }
  pop() { this.M = this.st.pop(); return this; }
  geo(g, uvFix) { const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, nm = new THREE.Matrix3().getNormalMatrix(this.M), v = this._v; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(this.M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(...this.col); this.m.push(...this.rm); this.f.push(...this.ff); if (uvFix) this.uv.push(...uvFix); else this.uv.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0); } if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
  box(w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.push(x, y, z, rx, ry, rz); this.geo(new THREE.BoxGeometry(w, h, d)); return this.pop(); }
  cyl(r0, r1, h, x = 0, y = 0, z = 0, seg = 10, rx = 0, rz = 0, open = false) { this.push(x, y, z, rx, 0, rz); this.geo(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open)); return this.pop(); }
  sph(r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, a = 14, b = 10) { this.push(x, y, z, 0, 0, 0, [sx, sy, sz]); this.geo(new THREE.SphereGeometry(r, a, b)); return this.pop(); }
  tor(R, r, x, y, z, rx = 0, ry = 0, a = 8, b = 20) { this.push(x, y, z, rx, ry); this.geo(new THREE.TorusGeometry(R, r, a, b)); return this.pop(); }
  lathe(pts, seg = 24, x = 0, y = 0, z = 0, rx = 0, rz = 0) { this.push(x, y, z, rx, 0, rz); this.geo(new THREE.LatheGeometry(pts.map(p => new V2(p[0], p[1])), seg)); return this.pop(); }
  tube(pts, r, seg = 12, rad = 6) { this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, r, rad)); return this; }
  tri(a, b, c, uva, uvb, uvc, n) { const k = this.p.length / 3, v = this._v; if (!n) { const e = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), f = new V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]); e.cross(f).normalize(); n = [e.x, e.y, e.z]; } for (const [q, t] of [[a, uva], [b, uvb], [c, uvc]]) { v.set(...q).applyMatrix4(this.M); this.p.push(v.x, v.y, v.z); v.set(...n).transformDirection(this.M); this.n.push(v.x, v.y, v.z); this.c.push(...this.col); this.m.push(...this.rm); this.f.push(...this.ff); this.uv.push(...(t || [0, 0])); } this.i.push(k, k + 1, k + 2); return this; }
  quad(a, b, c, d, uv = [0, 0, 1, 1], n) { this.tri(a, b, c, [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], n); return this.tri(a, c, d, [uv[0], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]], n); }
  build(tree) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); if (tree) g.setAttribute('aF', new THREE.Float32BufferAttribute(this.f, 3)); else g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const CHUNK = 384;
const Batches = [];
// Duran nesnelerin kökü: matrisleri hiç değişmez, listesinde yalnız görünenler durur
const Stat = new THREE.Object3D(); Stat.matrixAutoUpdate = false; Stat.updateMatrixWorld = () => { };
// Yalnız gölge düşüren kopyaların küresi kameranın arkasındadır: ana görüntüye hiç girmezler · ShF: yakın gölgenin merkezi ve yarıçapı
const ShS = new THREE.Sphere(new V3(), .5), ShF = { x: 0, z: 0, r: 80 };
const farSh = c => c === Sky.sun2.shadow.camera, noFar = m => { m.onBeforeShadow = function (r, o, c, s) { this.c0 = this.count; if (farSh(s)) this.count = 0; }; m.onAfterShadow = function () { this.count = this.c0; }; return m; };
const TREE_FAR = [90, 130, 240, 420], TREE_NEAR = [13, 24, 42, 75], TREE_TILE = 384; // ağaçlar: bu uzaklıktan sonra en sade model · bu uzaklığa kadar en ayrıntılı model (m)
const matAt = (A, x, y, z, sx, sy, sz, yaw, pitch, roll) => {
  if (!pitch && !roll) { const s = sin(yaw), q = cos(yaw); A.push(q * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, q * sz, 0, x, y, z, 1); }
  else { Batch._m.compose(Batch._p.set(x, y, z), Batch._q.setFromEuler(Batch._e.set(pitch, yaw, roll, 'YXZ')), Batch._s.set(sx, sy, sz)); A.push(...Batch._m.elements); }
};
// Aynı geometriyi bölge bölge InstancedMesh yapan toplayıcı (binalar ve uzak ağaçlar)
class Batch {
  constructor(geo, mat, o = {}) { this.geo = geo; this.mat = mat; this.o = Object.assign({ dist: 0, shadow: true, recv: true, attrs: [] }, o); this.ch = new Map(); this.meshes = new Map(); Batches.push(this); }
  add(x, y, z, sx, sy, sz, yaw, at, tint, pitch = 0, roll = 0) {
    const S = this.o.chunk || CHUNK, a = floor(x / S), b = floor(z / S), k = a * 1000 + b; let c = this.ch.get(k); if (!c) { c = { m: [], a: this.o.attrs.map(() => []), t: [], n: 0, x: (a + .5) * S, z: (b + .5) * S }; this.ch.set(k, c); }
    matAt(c.m, x, y, z, sx, sy, sz, yaw, pitch, roll); if (at) at.forEach((v, i) => c.a[i].push(...v)); if (tint) c.t.push(...tint); return { b: this, k, i: c.n++ };
  }
  sort(c) { // büyükten küçüğe: uzaktan bakınca yalnız baştaki iri parçalar çizilir
    const M = c.m, L = i => hypot(M[i], M[i + 1], M[i + 2]), sz = Float32Array.from({ length: c.n }, (_, i) => { const j = i * 16, x = L(j), y = L(j + 4), z = L(j + 8); return sqrt(max(x * y, y * z, x * z)); }), I = Array.from(sz.keys()).sort((a, b) => sz[b] - sz[a]);
    const re = (A, s) => { const q = new Float32Array(A.length); for (let i = 0; i < I.length; i++) for (let k = 0; k < s; k++) q[i * s + k] = A[I[i] * s + k]; return q; }; c.m = re(M, 16); c.a = c.a.map((A, i) => re(A, this.o.attrs[i][1])); if (c.t.length) c.t = re(c.t, 3); return re(sz, 1);
  }
  build() {
    for (const [k, c] of this.ch) {
      const sz = this.o.sort ? this.sort(c) : null, g = new THREE.BufferGeometry(); g.index = this.geo.index; for (const n in this.geo.attributes) g.setAttribute(n, this.geo.attributes[n]);
      this.o.attrs.forEach(([n, s], i) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(c.a[i]), s))); g.boundingSphere = this.geo.boundingSphere || (this.geo.computeBoundingSphere(), this.geo.boundingSphere);
      const m = new THREE.InstancedMesh(g, this.mat, 0); m.count = c.n; m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(c.m), 16); if (c.t.length) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c.t), 3);
      m.castShadow = this.o.shadow; m.receiveShadow = this.o.recv; if (this.o.depth) m.customDepthMaterial = this.o.depth; m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.frustumCulled = true; m.visible = false; if (this.o.small) noFar(m); this.meshes.set(k, m);
      m.userData = { x: m.boundingSphere.center.x, z: m.boundingSphere.center.z, r: m.boundingSphere.radius, tx: c.x, tz: c.z, b: this, sz }; if (this.geo.userData.lod) m.userData.lod = this.geo.userData.lod; Vis.list.push(m);
    }
    this.ch.clear();
  }
}
Batch._m = new M4(); Batch._p = new V3(); Batch._q = new QT(); Batch._e = new THREE.Euler(); Batch._s = new V3();
// Kamera çevresinden seçilen eşya ve yakın ağaçlar: her tür tek çizim emri; görüş dışındakiler listeye hiç girmez
class Field {
  constructor(geo, mat, o = {}) { this.geo = geo; this.mat = mat; this.o = Object.assign({ dist: 1, shadow: true, recv: true, attrs: [], tile: 128 }, o); this.m = []; this.a = this.o.attrs.map(() => []); this.c = []; this.n = 0; this.T = []; this.L = []; this.R = 0; Batches.push(this); Field.all.push(this); }
  add(x, y, z, sx, sy, sz, yaw, at, tint, pitch = 0, roll = 0) {
    matAt(this.m, x, y, z, sx, sy, sz, yaw, pitch, roll); if (at) at.forEach((v, i) => this.a[i].push(...v)); if (tint || this.c.length) { while (this.c.length < this.n * 3) this.c.push(1); this.c.push(...(tint || [1, 1, 1])); }
    const F = this.o.far; if (F) F[0].add(x, y, z, sx * F[1], sy * F[2], sz * F[1], yaw, null, tint); return { b: this, i: this.n++ };
  }
  build() {
    const n = this.n, S = this.o.tile, M = this.m, G = this.geo, lod = G.userData.lod, T = new Map(); if (!n) return; if (!G.boundingSphere) G.computeBoundingSphere(); const bs = G.boundingSphere, bc = bs.center;
    for (let i = 0; i < n; i++) { const a = floor(M[i * 16 + 12] / S), b = floor(M[i * 16 + 14] / S), k = a * 1000 + b; let t = T.get(k); if (!t) T.set(k, t = { x: (a + .5) * S, z: (b + .5) * S, a: 0, b: 0, L: [] }); t.L.push(i); }
    const ord = new Int32Array(n), P = this.P = new Float32Array(n * 4); let q = 0; for (const t of T.values()) { t.a = q; for (const i of t.L) ord[q++] = i; t.b = q; t.L = null; this.T.push(t); }
    const re = (A, s) => { const r = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let k = 0, o = ord[i] * s; k < s; k++) r[i * s + k] = A[o + k]; return r; }, N = this.M = re(M, 16); this.A = this.a.map((a, i) => re(a, this.o.attrs[i][1])); this.C = this.c.length ? re(this.c, 3) : null; this.at = new Int32Array(n); for (let i = 0; i < n; i++) this.at[ord[i]] = i; this.m = this.a = this.c = null;
    for (let i = 0; i < n; i++) { const j = i * 16; for (let k = 0; k < 3; k++) P[i * 4 + k] = N[j + k] * bc.x + N[j + 4 + k] * bc.y + N[j + 8 + k] * bc.z + N[j + 12 + k]; P[i * 4 + 3] = bs.radius * max(hypot(N[j], N[j + 1], N[j + 2]), hypot(N[j + 4], N[j + 5], N[j + 6]), hypot(N[j + 8], N[j + 9], N[j + 10])); }
    const cap = min(n, this.o.tree ? 3200 : 3000), mk = (ix, sh) => {
      const g = new THREE.BufferGeometry(); g.index = ix; for (const k in G.attributes) g.setAttribute(k, G.attributes[k]); g.boundingSphere = bs; const dy = (s) => new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s).setUsage(THREE.DynamicDrawUsage), at = this.o.attrs.map(([k, s]) => { const b = dy(s); g.setAttribute(k, b); return b; });
      const m = new THREE.InstancedMesh(g, this.mat, 0); m.instanceMatrix = dy(16); if (this.C) m.instanceColor = dy(3); m.castShadow = !!sh; m.receiveShadow = !sh && this.o.recv; if (this.o.depth) m.customDepthMaterial = this.o.depth; m.matrixAutoUpdate = false; m.frustumCulled = !!sh; m.count = 0; m.visible = false; m.userData = { b: this }; scene.add(m);
      if (sh) { m.boundingSphere = ShS; const F = this; m.onBeforeShadow = function (r, o, c, s) { const f = farSh(s); this.count = f ? F.nF : F.nN; if (lod) this.geometry.index = lod[f ? 2 : Q.level > 2 ? 0 : 1]; }; } return { m, at, k: 0, M: m.instanceMatrix.array, C: this.C ? m.instanceColor.array : null };
    };
    this.cap = cap; this.ms = lod ? [mk(lod[0]), mk(lod[1])] : [mk(G.index)]; this.sh = this.o.shadow ? mk(lod ? lod[1] : G.index, 1) : null; this.nN = this.nF = 0;
  }
  tiles(x, z) { const o = this.o, H = o.tile * .7072, R = o.tree ? TREE_FAR[Q.level] : (this.R = Q.detail * o.dist * Q.prop) + 64, L = this.L; L.length = 0; for (const t of this.T) if (dist2(x, z, t.x, t.z) - H < R) L.push(t); }
  put(S, i) { if (S.k >= this.cap) return; const k = S.k++, a = S.M, b = this.M; for (let q = 0, o = k * 16, p = i * 16; q < 16; q++) a[o + q] = b[p + q]; if (S.C) { const c = this.C; S.C[k * 3] = c[i * 3]; S.C[k * 3 + 1] = c[i * 3 + 1]; S.C[k * 3 + 2] = c[i * 3 + 2]; } for (let j = 0; j < S.at.length; j++) { const s = S.at[j].itemSize, d = S.at[j].array, c = this.A[j]; for (let q = 0; q < s; q++) d[k * s + q] = c[i * s + q]; } }
  gather(c) {
    if (!this.n) return; const { P, ms, sh, o } = this, tr = o.tree, R2 = tr ? 1e12 : this.R * this.R, two = ms.length > 1, r0 = two ? (tr ? TREE_NEAR[Q.level] : o.lod * [.5, .7, 1, 1.6][Q.level]) : 0, r02 = r0 * r0, H = o.tile * .7072 + 9, sr2 = ShF.r * ShF.r * (tr ? 2.2 : 1), srt = sqrt(sr2) + H, tf = !!(sh && tr && Q.shadowFar), X = Field.X; let nx = 0; for (const s of ms) s.k = 0; if (sh) sh.k = 0;
    const { x: cx, y: cy, z: cz, fx, fy, fz, rx, ry, rz, t: tn, s: sc } = c, L = this.L;
    for (let q = 0; q < L.length; q++) {
      const t = L[q], dx = t.x - cx, dz = t.z - cz, f0 = dx * fx + dz * fz + c.dn, tv = f0 > -H && abs(dx * rx + dz * rz) < f0 * tn + H * sc, ts = sh !== null && dist2(t.x, t.z, ShF.x, ShF.z) < srt; if (!tv && !ts && !tf) continue;
      for (let i = t.a, j = i * 4; i < t.b; i++, j += 4) {
        const r = P[j + 3]; if (r <= 0) continue; const ax = P[j] - cx, ay = P[j + 1] - cy, az = P[j + 2] - cz, d2 = ax * ax + az * az; if (d2 > R2) continue;
        if (tv) { const f = ax * fx + ay * fy + az * fz; if (f > -r && abs(ax * rx + ay * ry + az * rz) < f * tn + r * sc + 2.4) this.put(two && d2 > r02 ? ms[1] : ms[0], i); }
        if (sh !== null) { const bx = P[j] - ShF.x, bz = P[j + 2] - ShF.z; if (bx * bx + bz * bz < sr2) this.put(sh, i); else if (tf && nx < 8192) X[nx++] = i; }
      }
    }
    if (sh !== null) { this.nN = sh.k; for (let i = 0; i < nx; i++) this.put(sh, X[i]); this.nF = tr ? sh.k : 0; Field.send(sh); } for (const s of ms) Field.send(s);
  }
  hide(ref) { const i = this.at[ref.i], P = this.P; if (P[i * 4 + 3] <= 0) return; ref.sv = this.M.slice(i * 16, i * 16 + 16); P[i * 4 + 3] *= -1; Field.t = 0; }
  show(ref) { const i = this.at[ref.i], P = this.P; if (P[i * 4 + 3] < 0) P[i * 4 + 3] *= -1; ref.sv = null; Field.t = 0; }
  static send(S) { const m = S.m, n = S.k; m.count = n; m.visible = n > 0; if (!n) return; const up = (a, s) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; }; up(m.instanceMatrix, 16); if (m.instanceColor) up(m.instanceColor, 3); for (const a of S.at) up(a, a.itemSize); }
  // kamera 2 m'den ya da 3°'den az oynadıysa eldeki listeler geçerlidir (paylar buna göre)
  static frame(dt) {
    const p = camera.position, F = _a.set(0, 0, -1).applyQuaternion(camera.quaternion), R = _b.set(1, 0, 0).applyQuaternion(camera.quaternion), K = Field.K; ShS.center.copy(p).addScaledVector(F, -6);
    this.t -= dt; if (this.t > 0 && (p.x - K.x) ** 2 + (p.y - K.y) ** 2 + (p.z - K.z) ** 2 < 4 && F.x * K.fx + F.y * K.fy + F.z * K.fz > .9986 && R.y - K.ry < .05 && K.ry - R.y < .05 && abs(camera.fov - K.v) < 1 && K.a === camera.aspect) return;
    this.t = .4; const h = atan2(tan(camera.fov * PI / 360) * camera.aspect, 1) + .075; K.x = p.x; K.y = p.y; K.z = p.z; K.fx = F.x; K.fy = F.y; K.fz = F.z; K.rx = R.x; K.ry = R.y; K.rz = R.z; K.v = camera.fov; K.a = camera.aspect; K.t = tan(min(h, 1.5)); K.s = 1 / cos(min(h, 1.5)); K.dn = abs(F.y) * (abs(p.y - World.terrain(p.x, p.z)) + 60); for (const f of this.all) f.gather(K); Grass.cells(K);
  }
}
Field.all = []; Field.t = 0; Field.X = new Int32Array(8192); Field.K = { x: 1e9, y: 0, z: 0, fx: 0, fy: 0, fz: 0, rx: 0, ry: 0, rz: 0, t: 1, s: 1, dn: 0, v: 0, a: 0 };
// Uzaklığa göre görünürlük
const Vis = {
  list: [], t: 0, x: 1e9, z: 0,
  update(dt, x, z, force) {
    this.t -= dt; if (this.t > 0 && !force && dist2(x, z, this.x, this.z) < 60) return; this.t = .3; this.x = x; this.z = z; const A = Stat.children, l = Q.level, T1 = TREE_FAR[l] + TREE_TILE * .7072; A.length = 0;
    for (const m of this.list) {
      const u = m.userData, o = u.b.o, d = max(0, dist2(x, z, u.x, u.z) - u.r), L = o.dist ? Q.detail * o.dist : Q.view; m.visible = false; if (u.big && !(u.on = d >= Q.view * .24) || u.par && u.par.on || d >= L || o.tier && dist2(x, z, u.tx, u.tz) < T1) continue;
      if (u.sz) { const S = u.sz, th = d * Q.tiny; let a = 0, b = S.length; while (a < b) { const k = a + b >> 1; if (S[k] >= th) a = k + 1; else b = k; } if (!(m.count = a)) continue; }
      if (u.lod) { const q = o.lod ? d < o.lod * [.4, .7, 1, 1.8][l] ? 0 : d < o.lod * [5, 6, 7.5, 11][l] ? 1 : 2 : d < Q.view * (u.big ? .55 : .24) ? 0 : d < Q.view * (u.big ? 1 : .55) ? 1 : 2; if (q !== u.lq) { u.lq = q; m.geometry.setIndex(u.lod[q]); } } if (o.shadow) m.castShadow = d < (o.small ? 90 : 420); m.visible = true; A.push(m);
    }
    for (const f of Field.all) f.tiles(x, z); Field.t = 0;
  },
};
// Serbest üçgen ağları bölgelere ayır (yol, blok)
class TriMesh {
  constructor(mat, attrs, o = {}) { this.mat = mat; this.attrs = attrs; this.o = Object.assign({ dist: 0, shadow: false }, o); this.ch = new Map(); }
  chunk(x, z) { const S = this.o.chunk || 1280, k = floor(x / S) * 1000 + floor(z / S); let c = this.ch.get(k); if (!c) { c = { p: [], n: [], i: [], a: this.attrs.map(() => []) }; this.ch.set(k, c); } return c; }
  vert(c, p, n, at) { c.p.push(...p); c.n.push(...n); at.forEach((v, i) => c.a[i].push(...v)); return c.p.length / 3 - 1; }
  build() { for (const [, c] of this.ch) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.n, 3)); this.attrs.forEach(([n, s], i) => g.setAttribute(n, new THREE.Float32BufferAttribute(c.a[i], s))); g.setIndex(c.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.castShadow = this.o.shadow; m.matrixAutoUpdate = false; m.visible = false; m.userData = { x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, b: this }; Vis.list.push(m); } this.ch.clear(); }
}
const GEO = {};
function unitGeos() {
  const b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); { const u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); } GEO.box = b;
  const c = new THREE.CylinderGeometry(.5, .5, 1, 40, 1); c.translate(0, .5, 0); { const u = c.attributes.uv, n = c.attributes.normal; for (let i = 0; i < u.count; i++) if (abs(n.getY(i)) < .5) u.setY(i, 2); } GEO.cyl = c; c.userData.lod = [1, 2, 4].map(s => { const I = []; for (let x = 0; x < 40; x += s) { const y = x + s; I.push(x, x + 41, y, x + 41, y + 41, y, 122 + x, 122 + y, 82 + x); if (s < 4) I.push(203 + y, 203 + x, 163 + x); } return new THREE.BufferAttribute(new Uint16Array(I), 1); }); c.setIndex(c.userData.lod[0]);
  const pr = new GB(); { const a = [-.5, 0, .5], B = [.5, 0, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], t = [-.5, 1, 0], s = [.5, 1, 0]; pr.quad(a, B, s, t).quad(e, d, t, s).tri(d, a, t).tri(B, e, s).quad(d, e, B, a); } GEO.prism = pr.build(); { const u = GEO.prism.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); }
  const py = new GB(); { const a = [-.5, 0, .5], B = [.5, 0, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], t = [-.22, 1, 0], s = [.22, 1, 0]; py.quad(a, B, s, t).quad(e, d, t, s).tri(d, a, t).tri(B, e, s).quad(d, e, B, a); } GEO.hip = py.build(); { const u = GEO.hip.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); }
  const dm = new THREE.SphereGeometry(.5, 28, 12, 0, TAU, 0, PI / 2); { const u = dm.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); } dm.scale(1, 2, 1); GEO.dome = dm; dm.userData.lod = [[1, 1], [2, 2], [2, 4]].map(([s, t]) => { const I = [], V = (i, j) => j * 29 + i; for (let j = 0; j < 12; j += t) for (let i = 0; i < 28; i += s) { const a = V(i + s, j), b = V(i, j), c = V(i, j + t), d = V(i + s, j + t); if (j) I.push(a, b, d); I.push(b, c, d); } return new THREE.BufferAttribute(new Uint16Array(I), 1); }); dm.setIndex(dm.userData.lod[0]);
}
// ----- Sokak eşyaları -----
function propGeos() {
  let g = new GB(); g.mat(0x2b2f33, .45, .7).cyl(.17, .15, .6, 0, .3, 0, 10).cyl(.085, .06, 7.4, 0, 4, 0, 8).box(2.3, .09, .11, 1.05, 7.75, 0, 0, 0, .07).box(.95, .11, .34, 2.25, 7.83, 0, 0, 0, .05).mat(0xffdcae, .4, 0, 26).box(.78, .03, .26, 2.25, 7.755, 0, 0, 0, .05); GEO.lamp = g.build();
  g = new GB(); g.mat(0x20262b, .5, .6).cyl(.13, .1, .5, 0, .25, 0, 10).cyl(.055, .045, 3.1, 0, 1.8, 0, 8).mat(0xffd3a0, .4, 0, 16).sph(.2, 0, 3.5, 0, 1, 1.15, 1, 12, 9).mat(0x20262b, .5, .6).cyl(.22, .05, .12, 0, 3.75, 0, 10); GEO.lamp2 = g.build();
  g = new GB(); g.mat(0x33383c, .5, .6).cyl(.13, .11, 6, 0, 3, 0, 8).box(4.6, .13, .13, -2.2, 5.85, 0).mat(0x15171a, .6, .2).box(.36, 1.02, .3, -4.2, 5.75, .02).box(.36, 1.02, .3, -1.7, 5.75, .02).box(.34, .98, .28, 0, 2.9, .17); GEO.signal = g.build();
  g = new GB(); for (const [c, y] of [[0xffffff, .32], [0xfffffe, 0], [0xfffffd, -.32]]) { g.mat(c, .5); const q = k => [cos(k * TAU / 10) * .107, y + sin(k * TAU / 10) * .107, .176]; for (let k = 0; k < 10; k++) g.tri([0, y, .176], q(k), q(k + 1)); } GEO.sigLight = g.build(); { const p = GEO.sigLight.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = p.getY(i) > .16 ? 0 : p.getY(i) > -.16 ? 1 : 2; GEO.sigLight.setAttribute('aW', new THREE.BufferAttribute(a, 1)); }
  g = new GB(); g.mat(0xc4231d, .5, .1).cyl(.16, .14, .62, 0, .31, 0, 10).sph(.145, 0, .64, 0, 1, .8, 1, 10, 6).cyl(.055, .055, .42, 0, .43, 0, 8, 0, PI / 2).mat(0xd9d4c8, .5, .2).cyl(.17, .17, .05, 0, .06, 0, 10); GEO.hydrant = g.build();
  g = new GB(); g.mat(0x2c4a3a, .55, .4).cyl(.26, .3, .92, 0, .48, 0, 12).mat(0x1b1f1f, .6, .4).cyl(.32, .26, .12, 0, .99, 0, 12); GEO.bin = g.build();
  g = new GB(); g.mat(0x7a4f2c, .7).box(1.7, .05, .13, 0, .47, -.17).box(1.7, .05, .13, 0, .47, 0).box(1.7, .05, .13, 0, .47, .17).box(1.7, .13, .05, 0, .68, -.29, 0, -.2).box(1.7, .13, .05, 0, .86, -.33, 0, -.2).mat(0x23272a, .5, .7).box(.06, .47, .5, -.72, .23, 0).box(.06, .47, .5, .72, .23, 0).box(.06, .5, .05, -.72, .7, -.31, 0, -.2).box(.06, .5, .05, .72, .7, -.31, 0, -.2); GEO.bench = g.build();
  g = new GB(); g.mat(0xf5f5f5, .8).push(0, 2.45, 0).geo(new THREE.ConeGeometry(1.55, .55, 10, 1, true)).pop().mat(0xe8e8e8, .4, .3).cyl(.03, .03, 2.6, 0, 1.3, 0, 6).mat(0xf0ede4, .75).box(.62, .08, 1.5, .95, .32, .1).box(.62, .08, .65, .95, .52, -.86, 0, .75).box(.05, .3, .05, .7, .15, .7).box(.05, .3, .05, 1.2, .15, .7).box(.05, .3, .05, .7, .15, -.5).box(.05, .3, .05, 1.2, .15, -.5); GEO.umbrella = g.build();
  g = new GB(); g.mat(0x6d7174, .4, .6).box(.09, 2.5, .09, -1.6, 1.25, -.6).box(.09, 2.5, .09, 1.6, 1.25, -.6).box(3.6, .1, 1.7, 0, 2.55, 0).mat(0x9cc3cf, .08, .3).box(3.2, 1.7, .04, 0, 1.4, -.6).mat(0x7a4f2c, .7).box(2.4, .07, .42, 0, .5, -.3).mat(0xffffff, .5, 0, 3).box(.07, 1.7, 1.1, 1.62, 1.35, 0); GEO.stop = g.build();
  g = new GB(); g.mat(0xf26b21, .6).push(0, .36, 0).geo(new THREE.ConeGeometry(.17, .7, 10)).pop().box(.42, .04, .42, 0, .02, 0).mat(0xffffff, .5).cyl(.105, .085, .1, 0, .4, 0, 10); GEO.cone = g.build();
  g = new GB(); g.mat(0xe9e4d8, .75).box(.32, .82, 3, 0, .41, 0).box(.62, .22, 3, 0, .11, 0); GEO.barrier = g.build();
  g = new GB(); g.mat(0xb9bdc0, .4, .7).box(.05, .32, 4, 0, .62, 0).box(.07, .06, 4, .03, .72, 0).mat(0x8a8e90, .5, .6).box(.1, .75, .12, -.06, .37, -1.6).box(.1, .75, .12, -.06, .37, 1.6); GEO.rail = g.build();
  g = new GB(); g.mat(0xf3ead8, .7).box(2.6, 1.8, 2.6, 0, 3.1, 0).mat(0xff5d7a, .6).box(3.3, .16, 3.3, 0, 4.15, 0).box(3.6, .14, 3.6, 0, 2.15, 0).mat(0x35c5c9, .6).box(2.64, .4, 2.64, 0, 3.9, 0).mat(0xf3ead8, .7); for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) g.box(.16, 2.3, .16, x, 1.1, z); g.mat(0x18222a, .1, .3).box(1.7, .8, .05, 0, 3.2, 1.31).box(.05, .8, 1.7, 1.31, 3.2, 0).mat(0xf3ead8, .7).box(1, .12, 3.4, 0, 1.1, 3.1, 0, .68); GEO.guard = g.build();
  g = new GB(); g.mat(0x9a9da0, .5, .6).cyl(.35, .25, 13, 0, 6.5, 0, 10).box(.3, .3, 1.6, 0, 11.6, .6).box(.3, .3, 1.6, 0, 9.2, .6).mat(0x555a5e, .5, .5).box(14.4, .16, .9, 0, 7.9, 1.3); GEO.bbpole = g.build();
  g = new GB(); g.mat(0x2a2d30, .5, .4).box(.95, 1.35, .5, 0, .68, 0).mat(0xff3d6e, .4, 0, -1.1).box(.9, .55, .02, 0, .95, .26).mat(0xdfe6ea, .3, .1).box(.8, .4, .02, 0, .35, .26); GEO.vend = g.build();
  g = new GB(); g.mat(0xf2c21a, .5, .3).cyl(1.1, .9, 42, 0, 21, 0, 4).box(3, 3, 4, 0, 42, 1).box(1.7, 1.9, 46, 0, 45, 14).box(1.7, 1.9, 16, 0, 45, -15).mat(0x83878a, .6, .3).box(3, 3, 3.5, 0, 43.5, -21).mat(0x20262b, .2, .3).box(1.8, 1.8, 1.8, 0, 42.4, 3.5); GEO.crane = g.build();
}
