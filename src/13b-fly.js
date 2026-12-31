// ---------- Uçak ve tekne fiziği ----------
const CTL0 = { hUp: 0, hP: 0, hR: 0, hY: 0 };
const _p1 = new V3(), _w1 = new V3(), _w2 = new V3();
Object.assign(Vehicle.prototype, {
  // gövde noktası → dünya · dünya → gövde
  pt(lx, ly, lz, o = new V3()) { const r = this.r, u = this.u, f = this.f, p = this.p; return o.set(p.x - r.x * lx + u.x * ly + f.x * lz, p.y - r.y * lx + u.y * ly + f.y * lz, p.z - r.z * lx + u.z * ly + f.z * lz); },
  loc(x, y, z, o = new V3()) { const dx = x - this.p.x, dy = y - this.p.y, dz = z - this.p.z, r = this.r, u = this.u, f = this.f; return o.set(-(dx * r.x + dy * r.y + dz * r.z), dx * u.x + dy * u.y + dz * u.z, dx * f.x + dy * f.y + dz * f.z); },
  // noktanın hızı
  vel(q, o) { const w = this.w, v = this.v, h = this.hc, x = q.x - this.p.x - this.u.x * h, y = q.y - this.p.y - this.u.y * h, z = q.z - this.p.z - this.u.z * h; return o.set(v.x + w.y * z - w.z * y, v.y + w.z * x - w.x * z, v.z + w.x * y - w.y * x); },
  // Uçak: hız burnun baktığı yere döner; irtifa hıza, hız irtifaya çevrilir. Tuş bırakılınca kendini düzeltir.
  stepPlane(dt) {
    this.basis(); const t = this.t, p = this.p, v = this.v, w = this.w, f = this.f, u = this.u, r = this.r, m = t.mass, me = this.driver === 'player', live = !!this.driver && !this.dead, L = !live ? CTL0 : me ? G.in : this.ctl || CTL0;
    if ((this.an = (this.an || 0) - 1) <= 0) { this.an = this.alt < 60 ? 2 : 6; const h = World.hAt(World.H, p.x, p.z); this.wat = h < SEA - .4 && World.ground(p.x, p.z, p.y + 2) < SEA - .3; this.alt = p.y - (this.wat ? SEA : World.ground(p.x, p.z, p.y + 2)); }
    const spd = this.spd, V = v.length(), gnd = this.gnd > 1, q = sat(max(0, spd) * max(0, spd) / (t.vs * t.vs)), alt = this.alt, ao = .11 * sat(1.9 - spd / t.vs), bank = atan2(-r.y, u.y), th = asin(clamp(f.y, -1, 1)); let up = L.hUp, pi = L.hP, ro = L.hR, yw = L.hY;
    if (me) { const y = Opt.fi ? -pi : pi; if (gnd && spd < t.vs * 1.7 && y > .3) this.gw = 1; else if (y < .3) this.gw = 0; if (this.gw) { up = max(up, y); pi = 0; } else if (gnd && y < -.3 && spd < t.vs * .8) { up = min(up, y); pi = 0; } }
    if (this.burn && !me) { pi = .2; ro = .9; up = 0; }
    // haritanın dışına çıkınca geri döner
    const far = max(abs(p.x), abs(p.z)); if (live && !gnd && far > 6900) { const e = wrapA(atan2(-p.x, -p.z) - this.yaw); if (abs(e) > .6) { ro = clamp((clamp(-e * 1.6, -1.1, 1.1) - bank) * 1.8, -1, 1); if (abs(pi) > .2) pi *= .3; if (me && !(this.bT > G.t)) { this.bT = G.t + 8; UI.toast('Haritanın sonu: uçak geri dönüyor'); } } }
    // ---- motor
    const slow = up < 0 ? -up : 0; let lv = !live ? 0 : gnd ? max(0, up) : up > 0 ? lerp(.42, 1, up) : lerp(.42, 0, slow); if (!gnd && slow && live) lv = clamp((t.vs * 1.3 - spd) * .25, 0, .9);
    this.rotor = damp(this.rotor || 0, live ? 1 : 0, t.jet ? .9 : 1.3, dt); const run = sat((this.rotor - .25) / .5); this.lev = damp(this.lev || 0, lv * run, t.jet ? 1.7 : 2.6, dt); this.ab = damp(this.ab || 0, t.ab && up > .85 && !gnd && live ? 1 : 0, 2.2, dt); const kb = 1 + ((t.ab || 1) - 1) * this.ab, full = t.acc * (1 + .35 * this.ab), vm = t.vmax * kb;
    const dr = (t.acc * pow(max(0, spd) / t.vmax, 2) * (1 + .35 * this.ab) / (kb * kb) + t.acc * .02) * (1 + slow * (gnd ? 2 : 1.7)) * (spd > 0 ? 1 : -1); v.addScaledVector(f, (full * this.lev - (abs(spd) > .2 ? dr : 0)) * dt); void vm;
    // ---- kaldırma, yer çekimi
    if (gnd) { v.y -= GRAV * dt; v.addScaledVector(u, GRAV * q * clamp(.5 + th * 6, 0, 1.5) * dt); }
    else {
      const k = min(1, lerp(.12, t.jet ? 2.4 : 3, q) * dt), Vb = v.length(), D = _w2.copy(f).addScaledVector(u, -ao).normalize(), a = v.dot(D), x = v.x - D.x * a, y = v.y - D.y * a, z = v.z - D.z * a; v.x -= x * k; v.y -= y * k; v.z -= z * k; const V1 = v.length(); if (V1 > 1) v.multiplyScalar(lerp(1, Vb / V1, .85 * q)); v.y -= GRAV * dt * (1 - q); v.addScaledVector(f, -GRAV * f.y * .8 * q * dt);
      const top = t.ab ? 3700 : t.jet ? 2900 : 1500; if (p.y > top && v.y > 0) v.y *= 1 - 1.6 * dt;
    }
    // ---- kumandalar: istenen gövde dönüş hızları
    const ce = sat(spd / (t.vs * .85)), np = abs(pi) < .08, nr = abs(ro) < .08; let P = -pi * min(t.pr, (t.jet ? 13 : 9) * GRAV / max(V, 20)), R = ro * t.rr, Y = -yw * t.yr; const W = _w1.set(0, 0, 0);
    if (gnd) {
      const s = clamp(ro + yw, -1, 1), as = abs(spd); Y = -s * min(as / (abs(t.fo - t.ro) * 1.15 + 1.5), .75, 16 / max(as, 1)) * (spd < 0 ? -1 : 1); w.addScaledVector(u, (Y - w.dot(u)) * min(1, 7 * dt)); const rot = spd > 1.06 * t.vs && up > 0;
      if (spd > t.vs * .7 || t.tail && spd > t.vs * .45) { if (np) P = rot ? (.15 - th) * 2.4 : t.tail ? (.02 - th) * 1.8 : 0; if (!np || rot || t.tail) w.addScaledVector(r, (P - w.dot(r)) * min(1, 4.5 * dt)); }
    } else {
      if (nr) R += clamp(-bank, -1, 1) * (t.lv ?? .95) * (1 - sat(abs(pi) * 1.5)) * smooth(.93, .6, abs(f.y));
      if (np && live) { let tt = 0, g = .16 + .75 * sat((abs(th) - .2) * 2.5) * sat(2 - spd / t.vs); if (up > 0 && alt < 130) { tt = .17; g = .9; } else if (slow && spd < t.vs * 1.8 && alt < 320) { tt = alt > 16 ? -.085 : lerp(-.018, -.075, sat((alt - .5) / 15)); g = 1.5; } else if (alt < 45 && th < 0) g = 1.7; P += (tt + ao * smooth(0, .6, u.y) - th) * g * clamp(u.y * 1.5, -1, 1); }
      if (p.y > (t.ab ? 3700 : t.jet ? 2900 : 1500)) P = min(P, (-.04 - th) * .9);
      W.addScaledVector(UP, -sin(bank) * max(1.6 * GRAV / max(V, 25), .34 * min(1, t.pr)) * q * sqrt(max(0, 1 - f.y * f.y)));
      if (q < .97) { _w2.set(v.x, v.y - 4, v.z).normalize(); _w2.set(f.y * _w2.z - f.z * _w2.y, f.z * _w2.x - f.x * _w2.z, f.x * _w2.y - f.y * _w2.x); W.addScaledVector(_w2, (1 - q) * 1.5); }
      W.addScaledVector(r, P * ce).addScaledVector(f, R * ce).addScaledVector(u, Y * ce); w.lerp(W, min(1, lerp(.5, 6.5, ce) * dt)); this.gl = abs(P) * ce * V / GRAV;
    }
    const wm = w.length(); if (wm > 5) w.multiplyScalar(5 / wm);
    // ---- iniş takımı
    if (t.ret) { let want = this.gW || 0; if (gnd) want = 0; else if (slow && alt < 260 || alt < 60 && spd < t.vs * 1.6 && v.y < .5) want = 0; else if (alt > 16 && spd > t.vs * 1.12) want = 1; this.gW = want; this.gr = clamp((this.gr || 0) + clamp(want - (this.gr || 0), -dt / 1.2, dt / 1.2), 0, 1); }
    if (alt < 16 + abs(v.y) * .3 || gnd) this.wheels(dt, slow, live, up); else this.gnd = 0;
    if (alt < 26 + t.span * .5 && (V > 4 || !gnd)) this.shell(dt);
    this.integrate(dt); this.spin = (this.spin + this.rotor * (16 + 26 * this.lev) * dt) % TAU; this.rpm = this.rotor * (.24 + .76 * this.lev); this.slip = 0; this.brake = slow ? 1 : 0;
  },
  // üç tekerlek: yay + sönüm, yanal tutunma, fren
  wheels(dt, slow, live, up) {
    const t = this.t, m = t.mass, v = this.v, was = this.gnd, C = this.W3 || (this.W3 = t.tail ? [[t.tw, 0, t.fo, .37], [-t.tw, 0, t.fo, .37], [0, t.tail, t.ro, .26]] : [[t.tw, 0, t.ro - (t.cm || 0), .38], [-t.tw, 0, t.ro - (t.cm || 0), .38], [0, 0, t.fo - (t.cm || 0), .24]]), cr = World.spots.carrier, hook = slow && this.spd > 12 && cr && abs(this.p.x - cr[0]) < 40 && abs(this.p.z - cr[2]) < 160 ? 1.5 : 0; let g = 0; if ((this.gr || 0) > .55) { this.gnd = 0; return; }
    const fl = hypot(this.f.x, this.f.z) || 1, fx = this.f.x / fl, fz = this.f.z / fl;
    for (let i = 0; i < 3; i++) {
      const [lx, ly, lz, sh] = C[i], q = this.pt(lx, ly, lz, _p1), gy = World.ground(q.x, q.z, q.y + 1.1), c = gy - q.y + .13; if (c <= 0 || c > 1.4 || gy < SEA - .3) continue; g++; const o = this.vel(q, _w2), K = GRAV / .13, N = clamp(m * sh * (K * min(c, .5) - o.y * 9), 0, m * sh * GRAV * 7); if (was === 0 && i < 2 && o.y < -3.8) this.bump(-o.y);
      const vl = o.x * fx + o.z * fz, vs = o.x * -fz + o.z * fx, free = i === 2, js = free ? clamp(-vs * m * sh * .8 * dt, -N * .3 * dt, N * .3 * dt) : clamp(-vs * m * sh * 8 * dt, -N * .95 * dt, N * .95 * dt), hold = !live || !up && abs(vl) < 1.2, b = hook || (slow ? .55 * slow : hold ? .35 : .012); let jl = -sign(vl) * min(abs(vl) * m * sh * .9, b * N * dt); if (slow && live && this.spd < 1 && this.spd > -4) jl = -m * sh * 2.2 * dt * slow; this.impulse(q.x, q.y, q.z, fx * jl - fz * js, N * dt, fz * jl + fx * js, .8); if (c > .3) this.p.y += (c - .3) * .2;
    }
    this.gnd = g;
  },
  // gövde ve kanat uçları: yer, duvar, su
  shell(dt) {
    const t = this.t, v = this.v, w = this.w, V = v.length(), n = t.nav, B = this.SH || (this.SH = [[0, t.prop ? t.prop[0][1] * .8 : t.eye[0] * .62, t.L / 2 - .3], [0, n[3] * .45, n[4] + .4], [n[0], n[1], n[2]], [-n[0], n[1], n[2]], [0, n[3], n[4]], [0, t.prop ? .55 : t.H * .16, 0]]); if (this.dead && this.gnd) return;
    if (this.wat && (this.p.y < SEA + .2 || this.alt < 1.2)) { const s = V > 25 || v.y < -8; if (s && !this.dead) { for (let i = 0; i < 26; i++) FXS.p({ x: this.p.x + rnd.r(-3, 3), y: SEA + .3, z: this.p.z + rnd.r(-3, 3), vx: v.x * .2 + rnd.r(-4, 4), vy: rnd.r(5, 14), vz: v.z * .2 + rnd.r(-4, 4), s: .6, gs: 2.2, l: 1.5, r: .92, g: .97, b: 1, a: .5, k: 4, gv: 9 }); this.explode(); v.multiplyScalar(.2); return; } v.multiplyScalar(1 - 1.8 * dt); w.multiplyScalar(1 - 1.5 * dt); this.flo = (this.flo || 0) + dt; if (this.p.y < SEA - .2 && this.flo < 9) v.y += (GRAV + 3) * dt; return; }
    for (let i = 0; i < 6; i++) {
      const q = this.pt(B[i][0], B[i][1], B[i][2], _p1), gy = World.ground(q.x, q.z, q.y + 1.6), d = gy - q.y; if (d <= 0) continue; const o = this.vel(q, _w2), N = World.normal(q.x, q.z, q.y + 1.6, _n), vn = o.x * N.x + o.y * N.y + o.z * N.z; if (vn < -3) { this.bump(-vn * (i === 5 ? .8 : 1)); if (this.dead) return; }
      const m = t.mass, jn = max(0, m * .2 * (-o.y * 1.1 + min(d, .4) * 8)), h = hypot(o.x, o.z) || 1, fr = min(jn * .5 + m * GRAV * dt * .15, h * m * .1); this.impulse(q.x, q.y, q.z, -o.x / h * fr, jn, -o.z / h * fr, .5); if (d > .3) this.p.y += (d - .25) * .3; if (h > 6) { this.dmgHp(h * dt * .5); if (rnd() < .3) FXS.sparks(q.x, gy + .1, q.z, 2, o.x, o.z); }
    }
    // kanat duvara / direğe çarparsa
    if (this.driver && V > 3 && (G.fc + this.id) % 2 === 0) for (const s of [-1, 1]) {
      const a = this.pt(0, n[1], n[2] * .5, _p1), dx = -this.r.x * s, dy = -this.r.y * s, dz = -this.r.z * s, h = Col.ray(a.x, a.y, a.z, dx, dy, dz, n[0]); if (h >= n[0] || h < t.W * .5) continue; const c = Col.hit; if (c && c.brk) { FXS.breakProp(c, this, V); this.dmgHp(c.small ? .5 : min(16, V * .28)); continue; } this.bump(V * .55); if (this.dead) return; const vf = v.dot(this.f); v.addScaledVector(this.f, -vf * .5); w.addScaledVector(this.u, s * min(1.6, V * .05)); this.p.addScaledVector(this.r, s * .3);
    }
  },
  // hava aracı çarpması: yüzeye dik hız (m/s)
  bump(vn) { if (this.dead || G.t < (this.bpT || 0)) return; this.bpT = G.t + .12; if (vn > 17) { this.byPlayer = this.driver === 'player'; if (this.driver === 'player') G.shake = 1; this.explode(); return; } if (vn < 3.6) return; this.dmgHp(pow(vn - 3.4, 1.35) * 2.6); FXS.crash(this, vn); if (this.driver === 'player') { G.shake = max(G.shake || 0, min(1, vn * .06)); if (vn > 9) G.player.damage((vn - 9) * 3, 'kaza'); } },
  // Tekne: dört noktadan yüzer; büyük tekne yavaş döner, küçük tekne yatarak döner
  stepBoat(dt) {
    this.basis(); const t = this.t, p = this.p, v = this.v, w = this.w, m = t.mass, k = t.bk || 19, de = GRAV / (2 * k), [hw, zf, zr] = t.bp || [.9, 2.4, -2.6], cd = 1.3 * sqrt(k / 19), T = U.uTime.value, dp = World.hAt(World.H, p.x, p.z), big = t.L > 20, inW = dp < SEA - (big ? 1.5 : .3); let sub = 0;
    for (let i = 0; i < 4; i++) { const q = this.pt(i & 1 ? hw : -hw, .1 - de, i & 2 ? zf : zr, _p1), d = clamp(Water.h(q.x, q.z, T) + .1 - q.y, 0, de * 3.4); if (d > 0 && inW) { sub++; const o = this.vel(q, _w2); this.impulse(q.x, q.y, q.z, 0, m * (d * k - o.y * cd) * dt * .5, 0); } }
    if (!inW) { const g = World.terrain(p.x, p.z) + (big ? 1.2 : .2); if (p.y < g) { p.y = g; v.y = max(0, v.y); v.multiplyScalar(1 - 3 * dt); } if (big) { const n = World.normal(p.x, p.z, 0, _n); v.x += n.x * 2 * dt; v.z += n.z * 2 * dt; } }
    v.y -= GRAV * dt; const as = this.spd, thr = this.dead ? 0 : this.thr - this.brk * .5;
    if (sub) {
      const F = thr * min(t.pow / max(abs(as), 6), m * (t.ac || 7)) * (inW ? 1 : .1); v.x += this.f.x * F / m * dt; v.z += this.f.z * F / m * dt; const tr = t.tr || 1.14, st = this.steer / .6; w.y += (st * tr * clamp(as / (t.vmax * .28), -.6, 1) * lerp(1, .62, sat(as / t.vmax)) - w.y) * min(1, (big ? .9 : 2.4) * dt); const lat = v.dot(this.r); v.addScaledVector(this.r, -lat * min(1, (big ? 1 : 1.5) * dt)); const kd = t.pow / pow(t.vmax, 3) / m * v.length() + (this.driver ? .06 : .4); v.x -= v.x * kd * dt; v.z -= v.z * kd * dt;
      w.addScaledVector(this.r, thr * (big ? .04 : .35) * dt * sat(1 - as / 20)); w.addScaledVector(this.f, -st * sat(as / 14) * (t.ski ? 3.6 : big ? .10 : 1.3) * dt);
    }
    w.x *= 1 - 1.8 * dt; w.z *= 1 - 1.8 * dt; this.integrate(dt); this.gnd = sub; this.rpm = damp(this.rpm, .2 + .7 * abs(thr) + .1 * sat(as / 25), 5, dt); this.slip = 0; this.brake = 0; if (this.u.y < .5) this.setYaw(this.yaw);
  },
});
