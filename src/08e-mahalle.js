// ---------- Prosedürel mahalleler: müstakil evler, sıra evler, alçak apartmanlar, cep parkları ----------
const ROOFS = [[.42, .17, .10], [.45, .24, .15], [.50, .20, .11], [.24, .24, .26], [.33, .20, .15], [.30, .31, .33], [.55, .50, .43], [.20, .24, .27]];
const BRICK = [[.42, .20, .14], [.50, .27, .18], [.36, .19, .15], [.55, .38, .27], [.46, .40, .34]], DOORS = [[.35, .12, .08], [.10, .25, .30], [.40, .30, .20], [.75, .72, .66], [.08, .10, .13], [.45, .33, .06], [.12, .28, .16]];
const WOODC = [.42, .30, .20], FEN = [[.42, .32, .22], [.30, .22, .16], [.80, .78, .73], [.36, .34, .31]];
Object.assign(City, {
  // yerel eksenli küçük parça yerleştirici: ön = +z
  loc(x, z, yaw, gy) { return (lx, y, lz, w, h, d, st, a, b, ry = 0) => { const q = rot(x, z, yaw, lx, lz); return B.det.add(q[0], gy + y, q[1], w, h, d, yaw + ry, [[st, rnd() * 9, 0, 0], a, b || a]); }; },
  bare(x, z, w, d, yaw) { (this.ng = this.ng || []).push([x, z, w / 2 + .7, d / 2 + .7, yaw]); }, // burada çimen bitmez
  brickSd() { let s = 0; do s = rnd() * 97; while (s * 13.7 % 1 < .6); return s; }, plainSd() { let s = 0; do s = rnd() * 97; while (s * 13.7 % 1 > .5); return s; },
  fen(ax, az, bx, bz, y, st, c, h = 1.8) { const L = dist2(ax, az, bx, bz), yaw = -atan2(bz - az, bx - ax), x = (ax + bx) / 2, z = (az + bz) / 2; if (L < 1) return; this.b('det', x, y, z, L, h, st === 16 ? .85 : .13, yaw, st, 1, 0, 0, c); Col.box(x, z, L, .3, yaw, y - 1, y + h, { fence: 1 }); },
  house(x, z, yaw, gy, sc = 1) { // müstakil ev ; ön yerel +z
    World.nb++; World.bx.push(x, z); const R = rnd, P = (lx, lz) => rot(x, z, yaw, lx, lz), D = this.loc(x, z, yaw, gy), k = R(), mod = k > .84 && sc === 1, two = mod || k < .45, w = R.r(10, 13) * sc, d = R.r(8, 10) * sc, h = two ? 6.2 : 3.3, rf = R.pick(ROOFS), br = R.chance(.26), a = mod ? R.pick([WHITE, [.80, .78, .74], [.42, .43, .44]]) : br ? R.pick(BRICK) : R.chance(.6) ? R.pick(PASTEL) : R.pick(STONE), tr = R.chance(.8) ? WHITE : DARK; let dx = w * .12, q;
    Col.box(x, z, w, d, yaw, gy - 1, gy + h, { big: 1 });
    if (mod) { // düz çatılı, geniş camlı çağdaş ev
      this.b('box', x, gy, z, w, 3.05, d, yaw, 5, R() * 97, 3.05, 3.6, a, a); D(0, 3.05, 0, w + .8, .22, d + .8, 0, WHITE); const sx = R.chance(.5) ? 1 : -1; q = P(sx * w * .13, .5); this.b('box', q[0], gy + 3.25, q[1], w * .72, 3, d * .94, yaw, 3, R() * 97, 3, 2.4, a, DARK); D(sx * w * .13, 6.25, .5, w * .72 + .9, .24, d * .94 + .9, 0, WHITE); D(sx * w * .13 - sx * w * .22, 3.25, .5 + d * .47 + .04, w * .22, 3, .12, 14, [.38, .22, .12]); D(-sx * w * .37, 3.27, d * .47, w * .22, .95, .06, 12, [.45, .58, .60]);
    } else {
      this.b('box', x, gy, z, w, h, d, yaw, br ? 2 : 8, br ? this.brickSd() : R() * 97, 3.1, 3.1, a, tr); const rh = R.r(1.9, 2.9);
      if (R.chance(.08)) D(0, h, 0, w + 1.2, .35, d + 1.2, 0, WHITE); else {
        const hip = R.chance(.34); B[hip ? 'hip' : 'prism'].add(x, gy + h - .05, z, w + 1.4, rh, d + 1.4, yaw, [[10, R() * 9, 0, 0], rf, a]);
        if (R.chance(.6)) { const s = R.chance(.5) ? 1 : -1; D(s * w * .3, h + .2, -d * .16, .85, rh + .9, .75, 17, R.pick(BRICK)); D(s * w * .3, h + rh + 1.08, -d * .16, 1.02, .14, .92, 0, [.5, .48, .45]); }
        if (R.chance(.46)) { // öne çıkan kanat: kendi beşik çatısıyla L plan
          const ww = R.r(4.2, 5.2), wd = 3.4, lx = w * .5 - ww * .5 - .15; q = P(lx, d / 2 + wd / 2 - .3); this.b('box', q[0], gy, q[1], ww, 3.3, wd, yaw, br ? 2 : 8, br ? this.brickSd() : 12.4, 3.1, 3.1, a, tr); Col.box(q[0], q[1], ww, wd, yaw, gy - 1, gy + 3.3, { big: 1 }); const L = d * .25 + wd + .25; q = P(lx, d * .25 + L / 2 - .02); B.prism.add(q[0], gy + 3.24, q[1], L, rh * .82, ww + 1, yaw + PI / 2, [[10, 3, 0, 0], rf, a]); dx = -w * .16;
        }
      }
    }
    if (R.chance(.76)) { // garaj
      const gd = d * .8; q = P(-w * .5 - 2.7, .8); this.b('box', q[0], gy, q[1], 5.5, 2.9, gd, yaw, 0, R() * 9, 0, 0, a); Col.box(q[0], q[1], 5.5, gd, yaw, gy - 1, gy + 3, {}); if (mod) D(-w * .5 - 2.7, 2.9, .8, 5.9, .2, gd + .5, 0, WHITE); else B.prism.add(q[0], gy + 2.85, q[1], 6.2, 1.4, gd + .9, yaw, [[10, 1, 0, 0], rf, a]);
      D(-w * .5 - 2.7, 0, .8 + gd / 2 + .04, 4.5, 2.35, .1, 11, mod ? [.30, .31, .32] : [.78, .77, .74]); D(-w * .5 - 2.7, 2.5, .8 + gd / 2 + .1, .3, .16, .16, 9, [1, .62, .30]);
    }
    D(-w * .5 - 2.7, -.1, d * .5 + 5, 4.7, .13, 10.4, 0, [.47, .455, .43]); q = P(-w * .5 - 2.7, d * .5 + 5); this.bare(q[0], q[1], 4.7, 10.4, yaw);
    D(dx, 0, d / 2 + .03, 1.1, 2.2, .12, 14, R.pick(DOORS)); D(dx, -.08, d / 2 + 1.4, 3.2, .2, 2.8, 0, [.55, .53, .5]); D(dx, 2.75, d / 2 + 1.4, 3.7, .16, 2.9, 0, WHITE); for (const s of [-1, 1]) D(dx + s * 1.5, 0, d / 2 + 2.6, .15, 2.8, .15, 0, WHITE); D(dx + .85, 1.9, d / 2 + .1, .16, .26, .14, 9, [1, .62, .30]);
    D(dx, -.1, d * .5 + 6, 1.25, .125, 7, 0, [.52, .5, .47]); q = P(dx, d * .5 + 6); this.bare(q[0], q[1], .6, 7, yaw); D(dx + 1.3, 0, d / 2 + 9.1, .1, 1, .1, 0, DARK); D(dx + 1.3, .96, d / 2 + 9.1, .24, .26, .46, 0, R.pick([[.5, .08, .06], [.08, .16, .34], [.12, .12, .13]]));
    if (R.chance(.5)) D(w * .5 + .55, 0, -d * .2, .8, .82, .85, 11, [.60, .61, .60]);
    return [w, d];
  },
  yard(x, z, yaw, gy, w, d) { // arka bahçe: havuz, kulübe, masa ; yerel z=0 evin arkası, -z bahçe derinliği
    const R = rnd, D = this.loc(x, z, yaw, gy), k = R(); if (k < .34) { const pw = min(w * .5, 7.6), pd = min(d * .42, 4.4), lx = R.r(-.12, .12) * w; D(lx, -.12, -d * .46, pw + 2.4, .2, pd + 2.2, 0, [.68, .64, .58]); D(lx, -.1, -d * .46, pw, .21, pd, 12, [.05, .42, .50]); const q = rot(x, z, yaw, lx, -d * .46); this.bare(q[0], q[1], pw + 2.4, pd + 2.2, yaw); for (const s of [-1, 1]) D(lx + pw * .5 + .8, .1, -d * .46 + s * .8, 1.7, .22, .6, 0, WHITE); }
    else if (k < .62) { const lx = (R.chance(.5) ? 1 : -1) * (w * .5 - 2.4), c = R.pick([[.42, .30, .20], [.30, .36, .34], [.55, .50, .42]]), q = rot(x, z, yaw, lx, -d + 2.2); D(lx, 0, -d + 2.2, 3, 2.2, 2.4, 14, c); B.prism.add(q[0], gy + 2.15, q[1], 3.5, .9, 2.9, yaw, [[10, 1, 0, 0], R.pick(ROOFS), c]); Col.box(q[0], q[1], 3, 2.4, yaw, gy - 1, gy + 2.4, {}); }
    if (R.chance(.5)) { const lx = R.r(-.2, .2) * w; D(lx, -.1, -2.4, 4.6, .16, 3.4, 14, [.40, .29, .20]); D(lx, 0, -2.4, 1.5, .74, .9, 0, [.75, .72, .66]); for (const s of [-1, 1]) D(lx + s * 1.15, 0, -2.4, .5, .85, .5, 0, DARK); const q = rot(x, z, yaw, lx, -2.4); this.bare(q[0], q[1], 4.6, 3.4, yaw); }
  },
  houses(x0, x1, z0, z1, y) { // bir yapı adası: konuma ve rastlantıya göre dört mahalle türünden biri
    const R = rnd, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, k = hash2(floor(cx), floor(cz)), u = cx > 3500 ? .5 : sat((dist2(cx, cz, ...CORE) - 700) / 900);
    if (min(W, D) > 80) { if (k < .05) return this.pocket(x0, x1, z0, z1, y); if (k < lerp(.46, .17, u)) return this.flats(x0, x1, z0, z1, y); if (k < lerp(.76, .42, u)) return this.rows(x0, x1, z0, z1, y); }
    const F = R.pick(FEN), st = R.chance(.3) ? 16 : 14, fc = st === 16 ? [.09, .16, .04] : F, dp = min(33, D * .5), T = ['palmA', 'palmC', 'tree', 'tree2', 'palmB', 'tree', 'tree2'], row = (px, pz, yaw, w, bd, corner) => {
      this.house(px, pz, yaw, y); const P = (lx, lz) => rot(px, pz, yaw, lx, lz), t = (n, lx, lz, s) => { const q = P(lx, lz); this.tree(n, q[0], q[1], y, s); }; t(R.pick(T), R.r(5, 8.5) - 1, 11.5); if (R.chance(.75)) t(R.pick(['tree', 'palmA', 'tree2']), R.r(-7, 7), -R.r(9, 14)); for (let i = 0; i < 4; i++) t('bush', -5 + i * 3.1, 6.2, .7); const q = P(0, -5); this.yard(q[0], q[1], yaw, y, w - 2, bd);
      if (!corner && R.chance(.7)) { const a = P(w / 2, 9), b = P(w / 2, -4); this.fen(a[0], a[1], b[0], b[1], y, 16, [.09, .16, .04], R.r(.9, 1.4)); }
    };
    const n = max(2, round(W / 24)), lw = W / n; for (let i = 0; i < n; i++) { const px = x0 + (i + .5) * lw + 2; row(px, z0 + 15, PI, lw, dp - 21, i === 0); row(px - 4, z1 - 15, 0, lw, dp - 21, i === n - 1); if (i) { this.fen(x0 + i * lw, z0 + 20, x0 + i * lw, z0 + dp, y, st, fc); this.fen(x0 + i * lw, z1 - 20, x0 + i * lw, z1 - dp, y, st, fc); } }
    if (D > 92 && W > 90) { const m = max(1, floor((D - 2 * dp) / 21.5)), sw = (D - 2 * dp) / m; for (let i = 0; i < m; i++) { const pz = z0 + dp + (i + .5) * sw; row(x0 + 15, pz - 2, -PI / 2, sw, W / 2 - 22, i === m - 1); row(x1 - 15, pz + 2, PI / 2, sw, W / 2 - 22, i === m - 1); if (i) { const z = z0 + dp + i * sw; this.fen(x0 + 20, z, x1 - 20, z, y, st, fc); } } this.fen(x0 + 1, z0 + dp, x1 - 1, z0 + dp, y, st, fc); this.fen(x0 + 1, z1 - dp, x1 - 1, z1 - dp, y, st, fc); this.fen(cx, z0 + dp, cx, z1 - dp, y, st, fc); }
    else this.fen(x0 + 1, cz, x1 - 1, cz, y, st, fc);
  },
  rowHouse(x, z, yaw, gy, w, fl, o) { // bitişik nizam: dar cephe, cumba, ön bahçe duvarı
    World.nb++; World.bx.push(x, z); const R = rnd, D = this.loc(x, z, yaw, gy), d = 10.4, h = fl * 3.05 + .3, br = R.chance(o.br), a = br ? R.pick(BRICK) : R.pick(PASTEL), rf = o.rf, s = o.s, rh = o.rh, P = (lx, lz) => rot(x, z, yaw, lx, lz); Col.box(x, z, w, d, yaw, gy - 1, gy + h, { big: 1 });
    this.b('box', x, gy, z, w, h, d, yaw, 2, br ? this.brickSd() : this.plainSd(), 3.05, 2.6, a, DARK); B.prism.add(x, gy + h - .04, z, w + .06, rh, d + .9, yaw, [[10, R() * 9, 0, 0], rf, a]); D(w / 2, h - .1, 0, .28, rh * .55, d * .7, 17, br ? a : [.72, .70, .66]); D(w / 2 - .45, h + rh * .45, 0, .8, rh * .55 + 1.1, 1.3, 17, R.pick(BRICK));
    let q = P(-s * w * .2, d / 2 + .42); const bh = R.chance(.45) ? h - .6 : 2.75; B.det.add(q[0], gy + .1, q[1], 2.7, bh, .95, yaw, [[3, R() * 97, 2.75, 2.7], a, DARK]); D(-s * w * .2, bh + .1, d / 2 + .42, 2.95, .16, 1.15, 0, WHITE);
    D(s * w * .28, .3, d / 2 + .03, 1.05, 2.2, .12, 14, R.pick(DOORS)); D(s * w * .28, 2.62, d / 2 + .45, 1.7, .13, 1, 0, WHITE); D(s * w * .28, -.05, d / 2 + .65, 1.6, .36, 1.3, 0, [.60, .58, .54]); D(s * w * .28 - s * .85, 1.95, d / 2 + .1, .16, .26, .14, 9, [1, .62, .30]);
    D(-s * .75, 0, d / 2 + 4, w - 1.7, .72, .22, 17, br ? a : [.70, .68, .64]); D(s * w * .28, -.1, d / 2 + 2.6, 1.3, .13, 3.2, 0, [.52, .5, .47]); q = P(-s * w * .2, d / 2 + 2.4); this.tree('bush', q[0], q[1], gy, .62); if (R.chance(.3)) D(-s * w * .42, 0, d / 2 + 3.3, .55, 1, .6, 0, R.pick([[.10, .24, .12], [.13, .14, .15]]));
    this.fen(...P(w / 2, -d / 2), ...P(w / 2, -d / 2 - 8), gy, 14, o.fc, 1.7); if (R.chance(.35)) { q = P(R.r(-2, 2), -d / 2 - 5.4); this.tree(R.pick(['tree2', 'tree', 'palmC']), q[0], q[1], gy, .72); }
  },
  rows(x0, x1, z0, z1, y) {
    const R = rnd, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fc = R.pick(FEN), run = (n, w, f) => { let o = null; for (let i = 0; i < n; i++) { if (!o || i % 5 === 0) o = { rf: R.pick(ROOFS), br: R.pick([.1, .5, .95]), rh: R.r(2.2, 3), s: 1, fl: R.i(2, 3), fc }; o.s = i % 2 ? 1 : -1; const [px, pz, yaw] = f((i + .5) * w); this.rowHouse(px, pz, yaw, y, w - .02, o.fl, o); } };
    const g = 5.2, H = (W - g) / 2, n = max(2, round(H / 7.7)), w = H / n; for (const [a, b] of [[x0, 0], [x0 + H + g, 1]]) { run(n, w, s => [a + s, z0 + 9.8, PI]); run(n, w, s => [a + s, z1 - 9.8, 0]); }
    const S = D - 2 * 27, m = floor(S / 7.7); if (m > 1) { const o = z0 + 27, v = S / m; run(m, v, s => [x0 + 9.8, o + s, -PI / 2]); run(m, v, s => [x1 - 9.8, o + s, PI / 2]); }
    // iç avlu: garajlar, asfalt, ağaçlar
    const aw = W - 62, ad = D - 62; if (aw > 20 && ad > 20) { this.det(cx, y - .1, cz, aw, .13, 13, 0, 0, [.10, .10, .105]); this.bare(cx, cz, aw, 13, 0); for (const s of [-1, 1]) { const k = floor(aw / 3.3), z = cz + s * 9.4; this.b('box', cx, y, z, k * 3.3, 2.7, 5.6, 0, 17, 4, 0, 0, R.pick(BRICK)); this.det(cx, y + 2.7, z, k * 3.3 + .3, .16, 5.9, 0, 0, [.35, .35, .36]); Col.box(cx, z, k * 3.3, 5.6, 0, y - 1, y + 2.8, { big: 1 }); for (let i = 0; i < k; i++) this.det(cx - k * 1.65 + (i + .5) * 3.3, y, z - s * 2.83, 2.7, 2.2, .1, 0, 11, R.pick([[.62, .62, .60], [.30, .36, .42], [.42, .30, .24], [.20, .28, .24]])); for (let i = 0; i < 4; i++) this.tree(R.pick(['tree', 'tree2']), cx - aw * .4 + i * aw * .27, z + s * 6, y); } }
  },
  flats(x0, x1, z0, z1, y) { // 3–5 katlı alçak apartmanlar, ortak bahçe
    const R = rnd, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, base = R.i(3, 4), put = (px, pz, w, yaw) => { const st = R.pick([2, 2, 5, 2]); this.mid(px, pz, w, 13, max(2, base + R.i(-1, 1)), yaw, y, { shop: R.chance(.14), st, fh: 3.05, a: R.chance(.35) ? R.pick(BRICK) : R.chance(.5) ? R.pick(PASTEL) : R.pick(STONE), b: R.chance(.7) ? WHITE : DARK, balc: R.chance(.62) }); const P = (lx, lz) => rot(px, pz, yaw, lx, lz); for (const s of [-.32, .32]) { const q = P(s * w, 9.2); this.tree(R.pick(['tree2', 'palmA', 'tree', 'palmC']), q[0], q[1], y, .8); } for (let i = 0; i < 4; i++) { const q = P(-w * .4 + i * w * .26, 7.4); this.tree('bush', q[0], q[1], y, .7); } };
    const n = round(W / 34), lw = W / n; for (let i = 0; i < n; i++) { const w = lw - R.r(6, 11); put(x0 + (i + .5) * lw, z0 + 10.5, w, PI); put(x0 + (i + .5) * lw, z1 - 10.5, w, 0); } if (D > 88) { const S = D - 2 * 25, m = S > 58 ? 2 : 1, sw = S / m; for (let i = 0; i < m; i++) { const w = min(26, sw - 6), pz = z0 + 25 + (i + .5) * sw; put(x0 + 10.5, pz, w, -PI / 2); put(x1 - 10.5, pz, w, PI / 2); } }
    this.det(cx - W * .13, y - .1, cz, 17, .13, D * .40, 0, 0, [.10, .10, .105]); this.bare(cx - W * .13, cz, 17, D * .40, 0); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) this.det(cx - W * .13 + s * 5.9, y + .02, cz - D * .19 + i * D * .054, 4.6, .025, .12, 0, 0, [.8, .8, .78]);
    this.play(cx + W * .16, cz + 6, y); for (let i = 0; i < 9; i++) this.tree(R.pick(['tree', 'tree2', 'palmB', 'tree']), cx + W * .12 + R.r(-12, 14), cz + (i % 2 ? 1 : -1) * R.r(13, D * .24), y); for (let i = 0; i < 3; i++) this.prop('bench', cx + W * .16 - 6 + i * 6, cz - 3, y, 0, 60);
  },
  play(x, z, y) { // çocuk parkı: kum havuzu, salıncak, kaydırak
    const D = this.loc(x, z, 0, y), M = rnd.pick([[.65, .10, .07], [.08, .24, .50], [.75, .48, .05]]), W = rnd.pick([[.10, .36, .20], [.70, .42, .06]]); D(0, -.1, 0, 15, .14, 10, 0, [.66, .57, .40]); this.bare(x, z, 15, 10, 0); for (const s of [-1, 1]) { D(s * 7.5, -.08, 0, .2, .3, 10.2, 14, WOODC); D(0, -.08, s * 5, 15.2, .3, .2, 14, WOODC); }
    for (const s of [-1, 1]) for (const t of [-.7, .7]) D(-3.6 + s * 2.1, 0, t, .1, 2.5, .1, 0, M); D(-3.6, 2.45, 0, 4.4, .1, .1, 0, M); for (const s of [-1, 1]) { D(-3.6 + s, .55, 0, .5, .05, .24, 0, DARK); for (const t of [-.22, .22]) D(-3.6 + s + t, .58, 0, .025, 1.9, .025, 0, GREY); }
    D(3.4, 1.5, -1.2, 1.5, .1, 1.5, 0, W); for (const [a, b] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) D(3.4 + a, 0, -1.2 + b, .1, 2.6, .1, 0, M); D(3.4, 2.6, -1.2, 1.8, .1, 1.8, 0, M); B.det.add(x + 3.4, y + .05, z + 1.25, .7, .07, 3.6, 0, [[0, 1, .3, .4], [.62, .64, .66], WHITE], null, .44); for (let i = 0; i < 4; i++) D(2.45 - i * .12, .3 + i * .32, -1.2, .1, .06, .9, 0, W); Col.box(x + 3.4, z - 1.2, 1.7, 1.7, 0, y - 1, y + 2.6, {}); for (const s of [-1, 1]) Col.pole(x - 3.6 + s * 2.1, z, .2, y - 1, y + 2.5, {});
  },
  pocket(x0, x1, z0, z1, y) { // mahalle parkı
    const R = rnd, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, C = [.50, .45, .38], path = (ax, az, bx, bz, w) => { const L = dist2(ax, az, bx, bz), a = -atan2(bz - az, bx - ax); this.b('far', (ax + bx) / 2, y - .09, (az + bz) / 2, L, .12, w, a, 0, 1, 0, 0, C); this.bare((ax + bx) / 2, (az + bz) / 2, L, w, a); };
    path(x0, z0, x1, z1, 3); path(x0, z1, x1, z0, 3); path(cx, z0, cx, z1, 3); this.b('cyl', cx, y - .1, cz, 22, .15, 22, 0, 0, 1, 0, 0, [.58, .54, .47]); this.bare(cx, cz, 18, 18, 0); this.b('cyl', cx, y, cz, 7, .6, 7, 0, 0, 1, 0, 0, [.62, .60, .55]); this.b('cyl', cx, y + .45, cz, 6.2, .2, 6.2, 0, 12, 1, 0, 0, [.05, .28, .34]); Col.pole(cx, cz, 3.5, y - 1, y + .7, {});
    this.play(cx + W * .3, cz, y); { // basket sahası
      const bx = cx - W * .3, D2 = this.loc(bx, cz, 0, y); D2(0, -.1, 0, 15, .14, 26, 0, [.24, .34, .30]); this.bare(bx, cz, 15, 26, 0); for (const [a, b, w, d] of [[0, 12.6, 14, .08], [0, -12.6, 14, .08], [7, 0, .08, 25.2], [-7, 0, .08, 25.2], [0, 0, 14, .08], [2.4, 9.8, .08, 5.6], [-2.4, 9.8, .08, 5.6], [0, 7, 4.8, .08], [2.4, -9.8, .08, 5.6], [-2.4, -9.8, .08, 5.6], [0, -7, 4.8, .08]]) D2(a, .035, b, w, .02, d, 0, [.85, .85, .82]); for (const s of [-1, 1]) { D2(0, 0, s * 13.2, .16, 3.6, .16, 0, DARK); D2(0, 2.9, s * 12.5, 1.8, 1.1, .06, 0, WHITE); D2(0, 3.05, s * 12.2, .48, .04, .48, 0, [.75, .22, .05]); Col.pole(bx, cz + s * 13.2, .2, y - 1, y + 3.6, {}); } }
    for (let i = 0; i < 46; i++) { const x = R.r(x0 + 3, x1 - 3), z = R.r(z0 + 3, z1 - 3), u = abs((x - cx) * D / W - (z - cz)), v = abs((x - cx) * D / W + (z - cz)); if (min(u, v, abs(x - cx)) < 4 || dist2(x, z, cx, cz) < 13 || abs(z - cz) < 16 && abs(abs(x - cx) - W * .3) < 11) continue; this.tree(R.pick(['tree', 'tree', 'tree2', 'palmA']), x, z, y); }
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; this.prop('bench', cx + cos(a) * 9, cz + sin(a) * 9, y, -a - PI / 2, 60); if (i % 2) this.lamp(cx + cos(a + .4) * 11.5, cz + sin(a + .4) * 11.5, y, 0, 'lamp2'); } for (let i = 0; i < 26; i++) this.tree('bush', R.r(x0, x1), R.chance(.5) ? z0 + 1 : z1 - 1, y);
  },
});
