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
// Aynı geometriyi bölge bölge InstancedMesh yapan toplayıcı
class Batch {
  constructor(geo, mat, o = {}) { this.geo = geo; this.mat = mat; this.o = Object.assign({ dist: 0, shadow: true, recv: true, attrs: [] }, o); this.ch = new Map(); this.meshes = new Map(); Batches.push(this); }
  add(x, y, z, sx, sy, sz, yaw, at, tint, pitch = 0, roll = 0) {
    const S = this.o.chunk || CHUNK, k = floor(x / S) * 1000 + floor(z / S); let c = this.ch.get(k); if (!c) { c = { m: [], a: this.o.attrs.map(() => []), t: [], n: 0 }; this.ch.set(k, c); }
    if (!pitch && !roll) { const s = sin(yaw), q = cos(yaw); c.m.push(q * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, q * sz, 0, x, y, z, 1); }
    else { Batch._m.compose(Batch._p.set(x, y, z), Batch._q.setFromEuler(Batch._e.set(pitch, yaw, roll, 'YXZ')), Batch._s.set(sx, sy, sz)); c.m.push(...Batch._m.elements); }
    if (at) at.forEach((v, i) => c.a[i].push(...v)); if (tint) c.t.push(...tint); return { b: this, k, i: c.n++ };
  }
  build() {
    for (const [k, c] of this.ch) {
      const g = new THREE.BufferGeometry(); g.index = this.geo.index; for (const n in this.geo.attributes) g.setAttribute(n, this.geo.attributes[n]);
      this.o.attrs.forEach(([n, s], i) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(c.a[i]), s))); g.boundingSphere = this.geo.boundingSphere || (this.geo.computeBoundingSphere(), this.geo.boundingSphere);
      const m = new THREE.InstancedMesh(g, this.mat, 0); m.count = c.n; m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(c.m), 16); if (c.t.length) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c.t), 3);
      m.castShadow = this.o.shadow; m.receiveShadow = this.o.recv; if (this.o.depth) m.customDepthMaterial = this.o.depth; m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.frustumCulled = true; scene.add(m); this.meshes.set(k, m);
      m.userData = { x: m.boundingSphere.center.x, z: m.boundingSphere.center.z, r: m.boundingSphere.radius, b: this }; Vis.list.push(m);
    }
    this.ch.clear();
  }
  hide(ref) { const m = this.meshes.get(ref.k); if (!m) return; const a = m.instanceMatrix.array; ref.sv = a.slice(ref.i * 16, ref.i * 16 + 16); a.fill(0, ref.i * 16, ref.i * 16 + 15); m.instanceMatrix.needsUpdate = true; }
  show(ref) { const m = this.meshes.get(ref.k); if (!m || !ref.sv) return; m.instanceMatrix.array.set(ref.sv, ref.i * 16); m.instanceMatrix.needsUpdate = true; ref.sv = null; }
}
Batch._m = new M4(); Batch._p = new V3(); Batch._q = new QT(); Batch._e = new THREE.Euler(); Batch._s = new V3();
// Uzaklığa göre görünürlük
const Vis = {
  list: [], t: 0, x: 1e9, z: 0,
  update(dt, x, z, force) { this.t -= dt; if (this.t > 0 && !force && dist2(x, z, this.x, this.z) < 60) return; this.t = .3; this.x = x; this.z = z; for (const m of this.list) { const u = m.userData, o = u.b.o, d = max(0, dist2(x, z, u.x, u.z) - u.r), L = o.dist ? Q.detail * o.dist : Q.view; m.visible = d < L; if (u.lod && m.visible) { const q = d < Q.view * .24 ? 0 : d < Q.view * .55 ? 1 : 2; if (q !== u.lq) { u.lq = q; m.geometry.setIndex(u.lod[q]); } } if (o.shadow) m.castShadow = d < 420; } },
};
// Serbest üçgen ağları bölgelere ayır (yol, blok)
class TriMesh {
  constructor(mat, attrs, o = {}) { this.mat = mat; this.attrs = attrs; this.o = Object.assign({ dist: 0, shadow: false }, o); this.ch = new Map(); }
  chunk(x, z) { const S = this.o.chunk || 768, k = floor(x / S) * 1000 + floor(z / S); let c = this.ch.get(k); if (!c) { c = { p: [], n: [], i: [], a: this.attrs.map(() => []) }; this.ch.set(k, c); } return c; }
  vert(c, p, n, at) { c.p.push(...p); c.n.push(...n); at.forEach((v, i) => c.a[i].push(...v)); return c.p.length / 3 - 1; }
  build() { for (const [, c] of this.ch) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.n, 3)); this.attrs.forEach(([n, s], i) => g.setAttribute(n, new THREE.Float32BufferAttribute(c.a[i], s))); g.setIndex(c.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.castShadow = this.o.shadow; m.matrixAutoUpdate = false; scene.add(m); m.userData = { x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, b: this }; Vis.list.push(m); } this.ch.clear(); }
}
const GEO = {};
function unitGeos() {
  const b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); { const u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); } GEO.box = b;
  const c = new THREE.CylinderGeometry(.5, .5, 1, 40, 1); c.translate(0, .5, 0); { const u = c.attributes.uv, n = c.attributes.normal; for (let i = 0; i < u.count; i++) if (abs(n.getY(i)) < .5) u.setY(i, 2); } GEO.cyl = c;
  const pr = new GB(); { const a = [-.5, 0, .5], B = [.5, 0, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], t = [-.5, 1, 0], s = [.5, 1, 0]; pr.quad(a, B, s, t).quad(e, d, t, s).tri(d, a, t).tri(B, e, s); } GEO.prism = pr.build(); { const u = GEO.prism.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); }
  const py = new GB(); { const a = [-.5, 0, .5], B = [.5, 0, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], t = [-.22, 1, 0], s = [.22, 1, 0]; py.quad(a, B, s, t).quad(e, d, t, s).tri(d, a, t).tri(B, e, s); } GEO.hip = py.build(); { const u = GEO.hip.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); }
  const dm = new THREE.SphereGeometry(.5, 28, 12, 0, TAU, 0, PI / 2); { const u = dm.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); } dm.scale(1, 2, 1); GEO.dome = dm;
}
// ----- Ağaçlar -----
const BARK = [100 / 1024, 256 / 1024];
function frond(g, len, droop, w, seg, yaw, pitch, y0, uvc = 0) {
  const u0 = .008, v0 = 0; const pts = []; let a = pitch, x = 0, y = y0; for (let i = 0; i <= seg; i++) { pts.push([x, y, a]); x += cos(a) * len / seg; y += sin(a) * len / seg; a -= droop / seg * (1 + i * .22); }
  const cy = cos(yaw), sy = sin(yaw), P = (r, h, s) => [r * cy - s * sy, h, r * sy + s * cy];
  for (let i = 0; i < seg; i++) { const [xa, ya, aa] = pts[i], [xb, yb, ab] = pts[i + 1], ta = i / seg, tb = (i + 1) / seg; for (const s of [-1, 1]) { const fold = .42; const A = P(xa, ya, 0), B = P(xb, yb, 0), C = P(xb - sin(ab) * 0, yb - w * fold, s * w), D = P(xa, ya - w * fold, s * w); const n = [cy * -.25 + -s * sy * .25, .93, sy * -.25 + s * cy * .25]; const ua = u0 + ta * .485, ub = u0 + tb * .485, vm = .25, ve = s > 0 ? .5 : 0; g.ff = [1, 1, ta]; const k0 = g.p.length / 3; g.tri(A, B, C, [ua, vm], [ub, vm], [ub, ve], n); g.tri(A, C, D, [ua, vm], [ub, ve], [ua, ve], n); for (let q = 0; q < 6; q++) g.f[(k0 + q) * 3 + 2] = [ta, tb, tb, ta, tb, ta][q]; } }
}
function treeGeos() {
  const R = RNG(31);
  const palm = (h, lean, n, seg) => { const g = new GB(), P = []; for (let i = 0; i <= 5; i++) { const t = i / 5; P.push(new V3(lean * t * t, h * t, 0)); } g.mat(0x8d7a63); g.ff = [0, 1, 0]; const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 9, 1, 7), pp = tg.attributes.position; for (let i = 0; i < pp.count; i++) { const t = floor(i / 8) / 9, c = new V3(lean * t * t, h * t, 0), r = lerp(.23, .13, t) * (1 + (t < .12 ? (.12 - t) * 5 : 0)); pp.setXYZ(i, c.x + (pp.getX(i) - c.x) * r, c.y + (pp.getY(i) - c.y) * r, pp.getZ(i) * r); } tg.computeVertexNormals(); g.geo(tg, BARK); g.push(lean, h, 0); g.mat(0x6d5a3e); g.push(0, -.15, 0, 0, 0, 0, [1, 1.7, 1]).geo(new THREE.SphereGeometry(.24, 7, 5), BARK).pop(); for (let i = 0; i < n; i++) { const t = i / n, d = .72 + R() * .35; g.col = [d, d * (.95 + R() * .12), d * .9]; frond(g, 2.7 + R() * .8, 1.25 + R() * .4 + (1 - t) * .5, .62, seg, i * 2.39996 + R() * .3, lerp(-.55, 1.15, t) + R() * .15, .12); } return g.pop().build(true); };
  const cards = (g, cx, cy, cz, rx, ry, rz, n, s, cell) => { const uu = [(cell % 2) * .5 + .004, floor(cell / 2) * .5 + .004, (cell % 2) * .5 + .496, floor(cell / 2) * .5 + .496]; for (let i = 0; i < n; i++) { const t = (i + .5) / n, ph = Math.acos(1 - 1.72 * t), th = i * 2.39996, q = .62 + .38 * R(), nx = sin(ph) * cos(th), ny = cos(ph), nz = sin(ph) * sin(th), x = cx + nx * rx * q, y = cy + ny * ry * q, z = cz + nz * rz * q, z0 = s * (.75 + R() * .5), ax = R() * TAU, tl = R.r(-.7, .7); const a = new V3(cos(ax), tl * .5, sin(ax)).normalize(), b = new V3(-sin(ax) * tl, 1, cos(ax) * tl).normalize(); const p = (u, v) => [x + a.x * u + b.x * v, y + a.y * u + b.y * v, z + a.z * u + b.z * v]; const sh = (.42 + .58 * smooth(-.9, .8, ny)) * (.7 + .3 * q) * R.r(.85, 1.15); g.col = [sh * R.r(.9, 1.15), sh, sh * .9]; g.ff = [1, .6, .6]; const l = hypot(nx, ny + .45, nz); g.quad(p(-z0, -z0), p(z0, -z0), p(z0, z0), p(-z0, z0), uu, [nx / l, (ny + .45) / l, nz / l]); } };
  const broad = (h, r, n) => { const g = new GB(); g.mat(0x57493a); g.ff = [0, .4, 0]; g.push(0, h * .25, 0).geo(new THREE.CylinderGeometry(.15, .3, h * .5, 7), BARK).pop(); for (let i = 0; i < 4; i++) { g.push(0, h * .46, 0, .6, i * 1.7 + .4).push(0, h * .13, 0).geo(new THREE.CylinderGeometry(.06, .13, h * .3, 5), BARK).pop().pop(); } cards(g, 0, h * .7, 0, r, h * .3, r, n, 1.05, 1); return g.build(true); };
  const pine = (h, tiers, per) => { const g = new GB(); g.mat(0x4b3a2c); g.ff = [0, .5, 0]; g.push(0, h * .5, 0).geo(new THREE.CylinderGeometry(.04, .24, h, 6), BARK).pop(); for (let i = 0; i < tiers; i++) { const t = i / tiers, y = h * lerp(.16, .93, t), L = lerp(2.9, .55, pow(t, .85)); for (let k = 0; k < per; k++) { const a = k / per * TAU + i * 1.3, c = cos(a), s = sin(a), w = L * .55, d = .55 + .45 * t + R() * .15; g.col = [d, d, d]; g.ff = [1, .5, .5]; const P = (r, sd, dy) => [c * r - s * sd, y + dy, s * r + c * sd]; g.quad(P(0, -w, .1), P(L, -w, -L * .42), P(L, w, -L * .42), P(0, w, .1), [.004, .504, .496, .996], [c * .45, .85, s * .45]); } } return g.build(true); };
  const bush = () => { const g = new GB(); for (let i = 0; i < 4; i++) { const a = i * PI / 4, c = cos(a), s = sin(a); g.col = [.95, .95, .95]; g.ff = [1, .5, .25]; g.quad([-c, -.03, -s], [c, -.03, s], [c, 1.55, s], [-c, 1.55, -s], [.504, .996, .996, .504], [0, 1, 0]); } return g.build(true); };
  GEO.palmA = palm(8.6, 1.1, 19, 5); GEO.palmB = palm(11.5, .5, 21, 5); GEO.palmC = palm(5.2, 1.9, 17, 5); GEO.tree = broad(8.2, 3.1, 74); GEO.tree2 = broad(6.2, 2.5, 56); GEO.pine = pine(12.5, 9, 6); GEO.bush = bush();
}
// ----- Sokak eşyaları -----
function propGeos() {
  let g = new GB(); g.mat(0x2b2f33, .45, .7).cyl(.17, .15, .6, 0, .3, 0, 10).cyl(.085, .06, 7.4, 0, 4, 0, 8).box(2.3, .09, .11, 1.05, 7.75, 0, 0, 0, .07).box(.95, .11, .34, 2.25, 7.83, 0, 0, 0, .05).mat(0xffdcae, .4, 0, 26).box(.78, .03, .26, 2.25, 7.755, 0, 0, 0, .05); GEO.lamp = g.build();
  g = new GB(); g.mat(0x20262b, .5, .6).cyl(.13, .1, .5, 0, .25, 0, 10).cyl(.055, .045, 3.1, 0, 1.8, 0, 8).mat(0xffd3a0, .4, 0, 16).sph(.2, 0, 3.5, 0, 1, 1.15, 1, 12, 9).mat(0x20262b, .5, .6).cyl(.22, .05, .12, 0, 3.75, 0, 10); GEO.lamp2 = g.build();
  g = new GB(); g.mat(0x33383c, .5, .6).cyl(.13, .11, 6, 0, 3, 0, 8).box(4.6, .13, .13, -2.2, 5.85, 0).mat(0x15171a, .6, .2).box(.36, 1.02, .3, -4.2, 5.75, .02).box(.36, 1.02, .3, -1.7, 5.75, .02).box(.34, .98, .28, 0, 2.9, .17); GEO.signal = g.build();
  g = new GB(); g.mat(0xffffff, .5).cyl(.105, .105, .03, 0, .32, .16, 12, PI / 2).mat(0xfffffe, .5).cyl(.105, .105, .03, 0, 0, .16, 12, PI / 2).mat(0xfffffd, .5).cyl(.105, .105, .03, 0, -.32, .16, 12, PI / 2); GEO.sigLight = g.build(); { const p = GEO.sigLight.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = p.getY(i) > .16 ? 0 : p.getY(i) > -.16 ? 1 : 2; GEO.sigLight.setAttribute('aW', new THREE.BufferAttribute(a, 1)); }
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
