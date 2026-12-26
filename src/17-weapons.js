// ---------- Silahlar, bombalar, izler, toplanabilirler ----------
const WCAT = ['Yakın dövüş', 'Tabancalar', 'Hafif makineliler', 'Pompalılar', 'Taarruz tüfekleri', 'Keskin nişancı', 'Ağır silahlar', 'Bombalar'];
// c: çark dilimi · two: iki elli · rel: şarjör süresi · snd: [güç, frekans, süre, tok ses] · scope: dürbün görüş açısı
const WT = {
  yumruk: [0, 'Yumruk', { dmg: 16, rate: .42, melee: 1, rch: 1.45 }],
  bicak: [0, 'Bıçak', { dmg: 46, rate: .34, melee: 1, rch: 1.5, price: 120 }],
  bat: [0, 'Sopa', { dmg: 34, rate: .62, melee: 1, rch: 1.9, hv: 1, price: 150 }],
  levye: [0, 'Levye', { dmg: 40, rate: .64, melee: 1, rch: 1.8, hv: 1, car: 8, price: 180 }],
  pala: [0, 'Pala', { dmg: 62, rate: .56, melee: 1, rch: 1.85, hv: 1, price: 400 }],
  pistol: [1, 'Tabanca', { dmg: 24, rate: .21, clip: 14, spread: .012, range: 90, rec: .5, rel: 1.15, price: 600, ap: 60, snd: [.55, 2600, .16, 190] }],
  magnum: [1, 'Ağır Tabanca', { dmg: 40, rate: .30, clip: 9, spread: .012, range: 100, rec: 1, rel: 1.3, price: 1400, ap: 90, snd: [.72, 2100, .22, 150] }],
  revolver: [1, 'Altıpatlar', { dmg: 68, rate: .55, clip: 6, spread: .008, range: 120, rec: 1.7, rel: 2, price: 2200, ap: 110, snd: [.85, 1800, .3, 130] }],
  taser: [1, 'Elektroşok', { dmg: 4, rate: .5, clip: 1, spread: .004, range: 17, rec: .3, rel: 1.6, stun: 1, price: 800, ap: 40, pk: 10 }],
  micro: [2, 'Mikro Makineli', { dmg: 12, rate: .062, clip: 24, spread: .042, range: 60, rec: .24, auto: 1, two: 0, rel: 1.2, price: 1700, ap: 90, snd: [.34, 3300, .085, 210] }],
  smg: [2, 'Hafif Makineli', { dmg: 15, rate: .078, clip: 32, spread: .030, range: 85, rec: .28, auto: 1, rel: 1.4, price: 2400, ap: 120, snd: [.38, 3000, .1, 200] }],
  kompakt: [2, 'Kompakt 50', { dmg: 15, rate: .067, clip: 50, spread: .026, range: 95, rec: .22, auto: 1, rel: 1.8, price: 4100, ap: 160, snd: [.36, 3500, .09, 220] }],
  shotgun: [3, 'Pompalı', { dmg: 13, rate: .82, clip: 7, spread: .07, pel: 9, range: 36, rec: 1.6, rel: 1.9, price: 1900, ap: 90, snd: [.85, 1700, .34, 120] }],
  cifte: [3, 'Çifte', { dmg: 17, rate: .28, clip: 2, spread: .115, pel: 12, range: 24, rec: 2.1, rel: 1.7, two: 0, price: 1300, ap: 70, pk: 16, snd: [.95, 1500, .4, 105] }],
  seri12: [3, 'Seri Pompalı', { dmg: 11, rate: .24, clip: 12, spread: .075, pel: 8, range: 32, rec: 1.1, auto: 1, rel: 2.1, price: 6800, ap: 170, snd: [.8, 1800, .28, 125] }],
  rifle: [4, 'Taarruz Tüfeği', { dmg: 31, rate: .105, clip: 30, spread: .017, range: 150, rec: .44, auto: 1, rel: 1.6, price: 5200, ap: 180, snd: [.6, 2300, .19, 160] }],
  karabina: [4, 'Karabina', { dmg: 28, rate: .086, clip: 30, spread: .012, range: 170, rec: .32, auto: 1, rel: 1.5, price: 7400, ap: 190, snd: [.56, 2700, .17, 175] }],
  bullpup: [4, 'Kısa Tüfek', { dmg: 29, rate: .092, clip: 30, spread: .011, range: 185, rec: .30, auto: 1, rel: 1.7, scope: 34, price: 8900, ap: 190, snd: [.56, 2500, .18, 165] }],
  nisanci: [5, 'Nişancı Tüfeği', { dmg: 62, rate: .30, clip: 12, spread: .003, range: 320, rec: .95, rel: 1.9, scope: 19, price: 11000, ap: 220, snd: [.8, 2000, .34, 125] }],
  sniper: [5, 'Keskin Nişancı', { dmg: 140, rate: 1.35, clip: 5, spread: .001, range: 600, rec: 2.2, rel: 2.4, scope: 11, price: 16000, ap: 260, snd: [1.05, 1500, .6, 90] }],
  lmg: [6, 'Ağır Makineli', { dmg: 33, rate: .088, clip: 100, spread: .024, range: 180, rec: .4, auto: 1, rel: 3.2, slow: 1, price: 13500, ap: 320, pk: 200, snd: [.66, 2000, .2, 140] }],
  minigun: [6, 'Minigun', { dmg: 24, rate: .046, clip: 400, spread: .034, range: 160, rec: .16, auto: 1, rel: 3.6, spin: 1, slow: 1, hip: 1, price: 42000, ap: 900, pk: 800, snd: [.42, 2600, .075, 150] }],
  bombaatar: [6, 'Bombaatar', { dmg: 0, rate: .55, clip: 6, spread: .006, range: 160, rec: 1.2, rel: 2.8, gren: 1, price: 17500, ap: 600, pk: 12, snd: [.55, 900, .25, 110] }],
  rpg: [6, 'Roketatar', { dmg: 0, rate: 1.4, clip: 1, spread: .004, range: 260, rec: 2, rel: 2, rocket: 1, slow: 1, price: 14000, ap: 500, pk: 3, snd: [.7, 900, .7, 85] }],
  bomba: [7, 'El Bombası', { thr: 1, fuse: 3, price: 250, pk: 5, max: 25 }],
  molotof: [7, 'Molotof', { thr: 1, hit: 1, price: 180, pk: 5, max: 25 }],
  yapiskan: [7, 'Yapışkan Bomba', { thr: 1, stick: 1, price: 600, pk: 5, max: 25 }],
  sis: [7, 'Sis Bombası', { thr: 1, fuse: 1.3, price: 150, pk: 5, max: 25 }],
};
for (const k in WT) { const [c, n, o] = WT[k]; WT[k] = Object.assign({ id: k, c, n, two: c > 1 && c < 7 ? 1 : 0, rel: 1.4, rate: .5, spread: .02, range: 120, rec: .5, dmg: 0, snd: [.5, 2400, .2, 180] }, o); }
const NPC = { npc: 1 }; // oyuncunun yapmadığı patlamalar için kaynak

const Decal = { // mermi deliği · yanık · leke (çarpma harmanıyla zemine/duvara işlenir)
  N: 200, i: 0, n: 0, q: new QT(), q2: new QT(), z: new V3(0, 0, 1), s: new V3(), m4: new M4(), v: new V3(),
  init() {
    const g = new THREE.PlaneGeometry(1, 1); this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 2), 2); g.setAttribute('aD', this.a);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: U, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'attribute vec2 aD; varying vec2 vP,vD; void main(){ vP=position.xy*2.; vD=aD; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D uNoise; varying vec2 vP,vD; void main(){ float d=length(vP),n=texture2D(uNoise,vP*.21+vD.y).r-.5,r; vec3 c; if(vD.x<.5){ r=smoothstep(1.,.25,d+n*.9); c=mix(vec3(1.),vec3(.6),r*.75); c=mix(c,vec3(.02),smoothstep(.34,.18,d+n*.25)); } else if(vD.x<1.5){ r=smoothstep(1.,.1,d+n*1.1); c=mix(vec3(1.),vec3(.06),r*.92); } else { r=smoothstep(1.,.72,d+n*1.5); c=mix(vec3(1.),vec3(.36,.05,.05),r*.8); } gl_FragColor=vec4(c,1.); }' }), this.N);
    this.m.frustumCulled = false; this.m.count = 0; this.m.renderOrder = 5; scene.add(this.m);
  },
  add(x, y, z, nx, ny, nz, s, k) { const i = this.i; this.i = (i + 1) % this.N; this.n = min(this.N, this.n + 1); this.q.setFromUnitVectors(this.z, this.v.set(nx, ny, nz)); this.q.multiply(this.q2.setFromAxisAngle(this.z, rnd() * TAU)); this.m4.compose(this.v.set(x + nx * .012, y + ny * .012, z + nz * .012), this.q, this.s.set(s, s, 1)); this.m.instanceMatrix.array.set(this.m4.elements, i * 16); this.a.array[i * 2] = k; this.a.array[i * 2 + 1] = rnd(); this.m.count = this.n; this.m.instanceMatrix.needsUpdate = this.a.needsUpdate = true; },
  clear() { this.i = this.n = this.m.count = 0; },
};

const Weapons = Object.assign({}, WT, {
  list: Object.keys(WT), rockets: [], thr: [], clouds: [],
  cat(c) { return this.list.filter(k => this[k].c === c); },
  // en yakın çarpışma: duvar / zemin / yaya / araç
  trace(o, d, L, who) {
    let t = Col.ray(o.x, o.y, o.z, d.x, d.y, d.z, L), kind = t < L ? 'wall' : null, obj = Col.hit;
    { const n = clamp(ceil(t / 6), 24, 70); let p = 0; for (let i = 1; i <= n; i++) { const s = t * i / n; if (o.y + d.y * s < World.ground(o.x + d.x * s, o.z + d.z * s, o.y + d.y * s + 1.5)) { let a = p, b = s; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (o.y + d.y * m < World.ground(o.x + d.x * m, o.z + d.z * m, o.y + d.y * m + 1.5)) b = m; else a = m; } t = b; kind = 'ground'; obj = null; break; } p = s; } }
    const peds = who === G.player ? G.peds : who.cop || who.foe ? [G.player, ...G.peds.filter(p => p.foe !== who.foe && !(p.cop && who.cop))] : G.peds;
    for (const p of peds) { if (p === who || p.st === 'dead' || (p === G.player && p.veh && !p.veh.t.bike)) continue; const x = p.p.x - o.x, z = p.p.z - o.z, q = x * d.x + z * d.z, D = d.x * d.x + d.z * d.z || 1e-6, s = q / D; if (s < 0 || s > t) continue; const e = hypot(p.p.x - o.x - d.x * s, p.p.z - o.z - d.z * s), y = o.y + d.y * s - p.p.y, H = p.st === 'down' ? .5 : 1.82; if (e < .30 && y > 0 && y < H) { t = s; kind = 'ped'; obj = p; p._hd = y > 1.50; } }
    for (const v of G.vehicles) { if (v === who.veh || v === who) continue; const dx = v.p.x - o.x, dz = v.p.z - o.z; if (dx * dx + dz * dz > (t + v.R + 3) * (t + v.R + 3)) continue; _q1.copy(v.q).invert(); _a.set(o.x - v.p.x, o.y - v.p.y, o.z - v.p.z).applyQuaternion(_q1); _b.set(d.x, d.y, d.z).applyQuaternion(_q1); let a = 0, b = t; const S = (p, q, l, h) => { if (abs(q) < 1e-6) { if (p < l || p > h) b = -1; return; } let u = (l - p) / q, w = (h - p) / q; if (u > w) { const k = u; u = w; w = k; } a = max(a, u); b = min(b, w); }; const w = v.t.hw ?? v.t.W / 2; S(_a.x, _b.x, -w, w); S(_a.y, _b.y, v.t.cl, v.t.H * .97); S(_a.z, _b.z, -v.t.L / 2, v.t.L / 2); if (b > a && a > 0 && a < t) { t = a; kind = 'veh'; obj = v; } }
    return { t, kind, obj };
  },
  // çarpma noktasındaki yüzey yönü
  nrm(h, x, y, z) { const o = _c; if (h.kind === 'ground') return World.normal(x, z, y + 1, o); const c = h.obj; if (!c) return o.set(0, 1, 0); const dx = x - c.x, dz = z - c.z; if (c.r) return o.set(dx, 0, dz).normalize(); const a = dx * c.c - dz * c.s, b = dx * c.s + dz * c.c, ea = abs(c.hw - abs(a)), eb = abs(c.hd - abs(b)), ey = abs(c.y1 - y); if (ey < ea && ey < eb) return o.set(0, 1, 0); const u = ea < eb ? sign(a) : 0, w = ea < eb ? 0 : sign(b); return o.set(u * c.c + w * c.s, 0, -u * c.s + w * c.c); },
  smoked(ax, ay, az, bx, by, bz) { for (const c of this.clouds) { if (c.r < 2) continue; const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1, t = clamp(((c.x - ax) * dx + (c.y - ay) * dy + (c.z - az) * dz) / L, 0, 1); if (hypot(ax + dx * t - c.x, ay + dy * t - c.y, az + dz * t - c.z) < c.r * .8) return true; } return false; },
  fire(id, from, dir0, who, spr) {
    const dir = this._dr.copy(dir0), W = this[id], me = who === G.player, m = _d.copy(from), near = me || dist2(from.x, from.z, G.player.p.x, G.player.p.z) < 150; if (near) Snd.shot(id, from);
    if (W.stun) { this.zap(from, dir, who); return; }
    const big = W.c === 6 || W.pel || W.scope && W.c === 5 ? 1.5 : 1;
    if (near) { FXS.flash(m.x + dir.x * .1, m.y, m.z + dir.z * .1, 24 * big, 14 * big, 5.5 * big, 10, .05); for (let i = 0; i < 3; i++) FXS.p({ x: m.x + dir.x * .1 * i, y: m.y + dir.y * .1 * i, z: m.z + dir.z * .1 * i, vx: dir.x * 3, vy: dir.y * 3, vz: dir.z * 3, s: (.13 - i * .03) * big, gs: .6, l: .045, r: 15, g: 8.5, b: 2.6, k: 1, a: .95 }); FXS.smoke(m.x, m.y, m.z, { a: .16, s: .05, gs: .7, l: .6, vx: dir.x * 2, vz: dir.z * 2, vy: .4 }); if (W.clip > 2 && !W.rocket && !W.gren) FXS.p({ x: m.x - dir.x * .35, y: m.y, z: m.z - dir.z * .35, vx: -dir.z * rnd.r(1.4, 2.6), vy: rnd.r(1.2, 2.4), vz: dir.x * rnd.r(1.4, 2.6), s: W.c > 3 ? .017 : .011, gs: 0, l: 1.3, r: .8, g: .55, b: .16, k: 3, gv: 9.8, dr: .2, ro: 14, bn: 1 }); }
    if (W.rocket) { this.rockets.push({ x: m.x, y: m.y, z: m.z, dx: dir.x, dy: dir.y, dz: dir.z, t: 0, who, v: 68 }); }
    else if (W.gren) this.toss('bomba', from, dir.x * 40, dir.y * 40 + 4.5 * min(2, (who.tgd || 30) / 40), dir.z * 40, who, 1);
    else {
      const mx = m.x, my = m.y, mz = m.z, s = spr ?? W.spread;
      for (let k = 0; k < (W.pel || 1); k++) {
        const dx = dir.x + rnd.r(-s, s), dy = dir.y + rnd.r(-s, s) * .7, dz = dir.z + rnd.r(-s, s), l = hypot(dx, dy, dz), D = new V3(dx / l, dy / l, dz / l), h = this.trace(new V3(mx, my, mz), D, W.range, who), hx = mx + D.x * h.t, hy = my + D.y * h.t, hz = mz + D.z * h.t, dm = W.dmg * lerp(1, .55, sat((h.t / W.range - .45) / .55));
        const tl = min(h.t, 26), tm = rnd.r(.15, .7) * max(0, h.t - tl); if (near) FXS.p({ x: mx + D.x * (tm + tl / 2), y: my + D.y * (tm + tl / 2), z: mz + D.z * (tm + tl / 2), s: W.c === 5 ? .02 : .012, gs: 0, l: .05, r: 7, g: 5, b: 2.4, k: 2, len: 1, dx: D.x * tl, dy: D.y * tl, dz: D.z * tl, a: .5 });
        this.impact(h, D, hx, hy, hz, dm, W, who);
      }
    }
    if (me) { Peds.scare(m.x, m.z, W.c > 2 ? 70 : 52); Law.crime(.14, m.x, m.z, 1, 'ates'); }
  },
  impact(h, D, hx, hy, hz, dm, W, who) {
    const me = who === G.player;
    if (h.kind === 'ped') { const p = h.obj, d = dm * (p._hd ? 2.6 : 1) * (me ? 1 : .42); if (p === G.player) p.damage(d, 'kurşun'); else { const k = W.pel ? 1.2 : W.dmg > 60 ? 2.2 : .5; p.hit(d, D.x * k, .4, D.z * k, 'kurşun', me ? 1 : 0); if (me) UI.hitmark(p.st === 'dead'); } for (let i = 0; i < 4; i++) FXS.p({ x: hx, y: hy, z: hz, vx: rnd.r(-1, 1) - D.x, vy: rnd.r(0, 1.4), vz: rnd.r(-1, 1) - D.z, s: .03, gs: .3, l: .35, r: .32, g: .02, b: .02, a: .5, k: 4, gv: 4 }); }
    else if (h.kind === 'veh') { FXS.sparks(hx, hy, hz, 4); const v = h.obj; v.dmgHp(dm * (v.t.arm ? .05 : v.t.siren ? .16 : .24)); v.byPlayer = me; if (v.driver === 'player') G.player.damage(dm * (v.t.arm ? .02 : .11), 'kurşun'); else if (v.driver && me) { Snd.ping(v.p); if (v.driver.path) v.driver.panic = 8; if (!v.driver.cop && rnd.chance(.10)) Traffic.kick = v; } if (me && v.driver && v.driver.cop) Law.crime(.25, hx, hz, 2); }
    else if (h.kind) { FXS.sparks(hx - D.x * .05, hy + .02, hz - D.z * .05, 2); FXS.smoke(hx, hy, hz, { c: .6, a: .25, s: .05, gs: .7, l: .5 }); if (hy > SEA + .05) { const n = this.nrm(h, hx, hy, hz); Decal.add(hx, hy, hz, n.x, n.y, n.z, W.c === 5 ? .16 : .1, 0); } else FXS.p({ x: hx, y: SEA + .1, z: hz, vy: rnd.r(2, 4), s: .1, gs: .5, l: .6, r: .9, g: .95, b: 1, a: .5, k: 4, gv: 7 }); if (h.kind === 'wall' && h.obj && h.obj.brk && h.obj.small && rnd.chance(.3)) FXS.breakProp(h.obj, { v: { x: D.x * 3, z: D.z * 3 } }, 3); }
  },
  _dr: new V3(),
  zap(o, d, who) { const h = this.trace(o, d, 17, who), n = 9; for (let i = 0; i < n; i++) { const s = h.t * (i + .5) / n; FXS.p({ x: o.x + d.x * s, y: o.y + d.y * s, z: o.z + d.z * s, s: .012, gs: 0, l: .16, r: 2, g: 6, b: 16, k: 2, len: 1, dx: d.x * h.t / n + rnd.r(-.12, .12), dy: rnd.r(-.12, .12), dz: d.z * h.t / n + rnd.r(-.12, .12) }); } const x = o.x + d.x * h.t, y = o.y + d.y * h.t, z = o.z + d.z * h.t; FXS.flash(x, y, z, 6, 14, 30, 6, .2); if (h.kind === 'ped' && h.obj !== G.player) { const p = h.obj; p.hit(4, d.x * 3, 1.2, d.z * 3, 'şok', who === G.player ? 1 : 0); if (p.st !== 'dead') { p.gt = -6; p.shock = 1.6; } UI.hitmark(0); } else if (h.kind === 'ped') h.obj.knock(d.x * 2, 1, d.z * 2); if (who === G.player) Law.crime(.1, o.x, o.z); },
  // ---- bombalar
  toss(id, o, vx, vy, vz, who, imp) { const W = this[id]; this.thr.push({ id, W, x: o.x, y: o.y, z: o.z, vx, vy, vz, t: 0, who, imp, rx: rnd() * TAU, ry: rnd() * TAU, wr: rnd.r(5, 12), rest: 0, on: null }); if (who === G.player && !imp) Snd.whoosh(); },
  detonate() { let k = 0; for (const b of this.thr) if (b.W.stick && b.who === G.player && !b.boom) b.boom = .05 + .14 * k++; return k; },
  arc(o, vx, vy, vz) { let x = o.x, y = o.y, z = o.z; for (let i = 0; i < 34; i++) { const s = .055; vy -= 11 * s; x += vx * s; y += vy * s; z += vz * s; if (y < World.ground(x, z, y + 1)) { Glow.add(x, World.ground(x, z, y + 1) + .1, z, .5, 2.4, 1.2, .3); break; } if (i % 2) Glow.add(x, y, z, .10, 1.8, 1.5, .9); } },
  thrown(dt) {
    for (let i = this.thr.length - 1; i >= 0; i--) {
      const b = this.thr[i], W = b.W; b.t += dt; let done = 0;
      if (b.on) { const v = b.on.v; if (v) { if (v.gone) { this.thr.splice(i, 1); continue; } _a.copy(b.on.l).applyQuaternion(v.q).add(v.p); b.x = _a.x; b.y = _a.y; b.z = _a.z; } }
      else if (!b.rest) {
        b.vy -= (b.imp ? 9 : 11) * dt; const sx = b.vx * dt, sy = b.vy * dt, sz = b.vz * dt, L = hypot(sx, sy, sz) || 1e-5, d = new V3(sx / L, sy / L, sz / L), h = this.trace(new V3(b.x, b.y, b.z), d, L + .06, b.who); b.rx += b.wr * dt; b.ry += b.wr * .6 * dt;
        if (h.kind) {
          const x = b.x + d.x * h.t, y = b.y + d.y * h.t, z = b.z + d.z * h.t; if (b.imp || W.hit) done = 1; else if (W.stick) { b.x = x; b.y = y; b.z = z; b.on = h.kind === 'veh' ? { v: h.obj, l: new V3(x, y, z).sub(h.obj.p).applyQuaternion(_q1.copy(h.obj.q).invert()) } : {}; Snd.ui('check'); }
          else { const n = h.kind === 'ped' || h.kind === 'veh' ? _c.set(-d.x, .3, -d.z).normalize() : this.nrm(h, x, y, z), q = b.vx * n.x + b.vy * n.y + b.vz * n.z; b.x = x + n.x * .05; b.y = y + n.y * .05; b.z = z + n.z * .05; b.vx = (b.vx - n.x * q * 1.36) * .72; b.vy = (b.vy - n.y * q * 1.36) * .8; b.vz = (b.vz - n.z * q * 1.36) * .72; b.wr *= .7; if (abs(q) > 1.5) Snd.ping({ x, y, z }); if (hypot(b.vx, b.vy, b.vz) < .5 && n.y > .7) b.rest = 1; }
        } else { b.x += sx; b.y += sy; b.z += sz; }
        if (b.id === 'molotof') { Glow.add(b.x, b.y, b.z, .5, 3, 1.3, .3); if (rnd() < dt * 40) FXS.p({ x: b.x, y: b.y, z: b.z, s: .08, gs: .3, l: .3, r: 9, g: 3.4, b: .7, k: 1, a: .8 }); }
      }
      if (b.id === 'yapiskan' && b.t * 2 % 1 < .3) Glow.add(b.x, b.y + .05, b.z, .16, 5, .3, .2);
      if (b.boom && (b.boom -= dt) <= 0 || W.fuse && !b.imp && b.t > W.fuse || b.imp && b.t > 7 || W.stick && b.t > 120) done = 1; if (!done) continue;
      this.thr.splice(i, 1); const src = b.who === G.player ? null : NPC;
      if (b.id === 'molotof') { const y = World.ground(b.x, b.z, b.y + 1); Snd.glass(b); FXS.fires.push({ x: b.x, y: y + .1, z: b.z, t: 11, r: 3.3, who: b.who }); for (let k = 0; k < 22; k++) { const a = rnd() * TAU, s = rnd.r(1, 5); FXS.p({ x: b.x, y: b.y + .2, z: b.z, vx: cos(a) * s, vz: sin(a) * s, vy: rnd.r(1, 4), s: .3, gs: 1.2, l: rnd.r(.4, .8), r: 11, g: 4.4, b: .9, k: 1, a: .9, gv: 4 }); } Decal.add(b.x, y, b.z, 0, 1, 0, 5.5, 1); if (!src) { Law.crime(.6, b.x, b.z, 2); Peds.scare(b.x, b.z, 45); } }
      else if (b.id === 'sis') { this.clouds.push({ x: b.x, y: b.y + 1.4, z: b.z, r: .5, t: 0 }); Snd.noise(b, { f0: 3000, f1: 800, d: 2.4, g: .4, type: 'bandpass' }); }
      else FXS.boom(b.x, b.y + .2, b.z, b.id === 'yapiskan' ? 1.05 : .82, src);
    }
    for (let i = this.clouds.length - 1; i >= 0; i--) { const c = this.clouds[i]; c.t += dt; c.r = 5.2 * smooth(0, 2.5, c.t) * smooth(17, 13, c.t); if (c.t > 17) { this.clouds.splice(i, 1); continue; } if (c.t < 14 && rnd() < dt * 26) { const a = rnd() * TAU, q = sqrt(rnd()) * c.r * .7; FXS.smoke(c.x + cos(a) * q, c.y - .9 + rnd() * 1.4, c.z + sin(a) * q, { c: .86, a: .42, s: .8, gs: 1, l: 3, vx: cos(a) * .6 + Wind.x * .12, vz: sin(a) * .6 + Wind.z * .12, vy: .35, dr: .5 }); } }
  },
  // çizim: uçuştaki bombalar silah örneklerini kullanır
  draw() { for (const b of this.thr) { const I = Crowd.gun[b.id]; if (!I || I.count >= 24) continue; Decal.q.setFromEuler(this._e.set(b.rx, b.ry, 0)); if (b.imp) continue; Decal.m4.compose(Decal.v.set(b.x, b.y, b.z), Decal.q, Decal.s.set(1, 1, 1)); I.instanceMatrix.array.set(Decal.m4.elements, I.count++ * 16); } }, _e: new THREE.Euler(),
  update(dt) {
    this.thrown(dt);
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i]; if (r.va) r.v = min(r.va, r.v + 190 * dt); const s = r.v * dt; r.t += dt; if (r.hom && !r.hom.dead && !r.hom.gone) { const q = _a.set(r.hom.p.x - r.x, r.hom.p.y + .8 - r.y, r.hom.p.z - r.z).normalize(), k = min(1, dt * (r.hk || 3.4)); r.dx = lerp(r.dx, q.x, k); r.dy = lerp(r.dy, q.y, k); r.dz = lerp(r.dz, q.z, k); const l = hypot(r.dx, r.dy, r.dz); r.dx /= l; r.dy /= l; r.dz /= l; }
      const h = this.trace(new V3(r.x, r.y, r.z), new V3(r.dx, r.dy, r.dz), s + .4, r.who); { const N = clamp(ceil(s / 2.4), 1, 4); for (let j = 0; j < N; j++) FXS.smoke(r.x + r.dx * s * j / N, r.y + r.dy * s * j / N, r.z + r.dz * s * j / N, { c: .8, a: .5, s: r.big ? .3 : .15, gs: r.big ? 1.9 : 1.4, l: r.big ? 2.4 : 1.6, vx: 0, vz: 0, vy: .2 }); } FXS.p({ x: r.x, y: r.y, z: r.z, s: .2, gs: -.8, l: .12, r: 14, g: 6, b: 1.6, k: 1, a: .9 }); Glow.add(r.x, r.y, r.z, 1.4, 6, 3, .8); LM.add(r.x, r.y - 1, r.z, 1.6, .8, .2, 12);
      const nr = r.big && r.hom && r.hom.p && hypot(r.hom.p.x - r.x, r.hom.p.y + 1 - r.y, r.hom.p.z - r.z) < s + 4 && (h.t = 0, 1); if (h.kind || nr || r.t > (r.life || 5)) { this.rockets.splice(i, 1); FXS.boom(r.x + r.dx * h.t, r.y + r.dy * h.t, r.z + r.dz * h.t, r.big ? 1.25 : 1.05, r.who === G.player || r.who.driver === 'player' ? null : NPC); } else { r.x += r.dx * s; r.y += r.dy * s; r.z += r.dz * s; }
    }
  },
  reset() { this.rockets.length = this.thr.length = this.clouds.length = 0; Decal.clear(); },
});

const Pick = {
  L: [], init() { const c = new GB(); c.mat(0x3f9a4c, .7).box(.30, .02, .15, 0, 0, 0).box(.30, .02, .15, .01, .022, .01, .1).mat(0xe9e4cf, .7).box(.05, .05, .155, 0, .01, 0); const h = new GB(); h.mat(0xf2f2f0, .4).box(.36, .26, .16, 0, .05, 0).mat(0xd21f2c, .4, 0, .4).box(.18, .06, .17, 0, .05, 0).box(.06, .18, .17, 0, .05, 0); const a = new GB(); a.mat(0x2a3d63, .6, .1).box(.42, .5, .14, 0, .1, 0).box(.12, .16, .14, .14, .4, 0).box(.12, .16, .14, -.14, .4, 0); const s = new GB(); s.mat(0x17c8d6, .15, .3, -1.6).push(0, .1, 0, 0, 0, 0).geo(new THREE.OctahedronGeometry(.26)).pop(); this.geo = { cash: c.build(), health: h.build(), armor: a.build(), gem: s.build() }; for (const k in Crowd.gun) this.geo[k] = Crowd.gun[k].geometry; },
  drop(x, y, z, kind, n, keep) { if (this.L.filter(p => !p.keep).length > 40) this.rm(this.L.find(p => !p.keep)); const m = new THREE.Mesh(this.geo[kind], Mats.prop); if (WT[kind]) m.scale.setScalar(1.25); m.position.set(x, y + .4, z); m.castShadow = true; scene.add(m); const p = { m, x, y, z, kind, n, keep, t: 0 }; this.L.push(p); return p; },
  rm(p) { const i = this.L.indexOf(p); if (i >= 0) { this.L.splice(i, 1); scene.remove(p.m); } },
  update(dt) { const P = G.player; for (let i = this.L.length - 1; i >= 0; i--) { const p = this.L[i]; p.t += dt; const d = dist2(p.x, p.z, P.p.x, P.p.z); p.m.visible = d < 120; if (d > 120) { if (!p.keep) this.rm(p); continue; } p.m.rotation.y += dt * 2; p.m.position.y = p.y + .55 + .08 * sin(p.t * 3); if (p.kind === 'gem') { Glow.add(p.x, p.y + .65, p.z, 1.1, .2, 1.6, 1.8); } if (d < (P.veh ? 2.6 : 1.3) && abs(P.p.y - p.y) < 2.4 && p.t > .3 && !P.dead && !Jail.on) { if (p.kind === 'cash') { Game.cash(p.n); } else if (p.kind === 'health') { if (P.hp >= 100) continue; P.hp = min(100, P.hp + 60); UI.toast('Sağlık +60'); } else if (p.kind === 'armor') { if (P.armor >= 100) continue; P.armor = 100; UI.toast('Zırh yenilendi'); } else if (p.kind === 'gem') Game.gem(p); else P.give(p.kind, p.n); Snd.ui(p.kind === 'cash' ? 'cash' : 'pick'); if (p.respawn) { p.t = -60; p.m.visible = false; p.hide = 1; } else this.rm(p); } } },
};
