// ---------- Kolluk: polis, jandarma, sahil güvenlik ----------
const KOL = { // telsiz adı, helikopter rengi, kademeye göre silah ve can (0 devriye · 1 takviye · 2 özel harekât)
  polis: { n: 'Polis', tel: 'Polis telsizi', hc: 0x1b2f5c, g: [['pistol', 'pistol'], ['shotgun', 'smg', 'pistol'], ['rifle', 'smg', 'rifle']], hp: [85, 100, 150] },
  jandarma: { n: 'Jandarma', tel: 'Jandarma telsizi', hc: 0x46552f, g: [['pistol', 'karabina'], ['karabina', 'smg'], ['rifle', 'karabina', 'lmg']], hp: [95, 110, 150] },
  sahil: { n: 'Sahil Güvenlik', tel: 'Sahil Güvenlik', hc: 0xf0f0ee, g: [['pistol', 'smg'], ['smg', 'karabina'], ['rifle', 'smg']], hp: [90, 100, 140] },
};
const kolLook = (k, t) => {
  const fem = t < 2 && rnd.chance(.2), c = k === 'jandarma' ? [[.15, .15, .08], [.15, .15, .08], 144] : k === 'sahil' ? [[.50, .53, .56], [.018, .028, .07], 16] : t === 2 ? [[.02, .021, .024], [.016, .017, .02], 16] : [[.02, .035, .09], [.015, .02, .04], 16];
  return { fem, skin: rnd.pick(SKINS), hair: [.02, .016, .012], logo: 0, top: c[0], pants: c[1], st: c[2] | (fem ? 1 : 0) | (t ? 256 : 0) };
};
const officer = (k, t, i, x, y, z, o = {}) => { const K = KOL[k], p = new Ped(x, y, z, { cop: 1, hp: K.hp[t], gun: o.gun || K.g[t][i % K.g[t].length], look: kolLook(k, t) }); p.kol = k; p.tz = t < 2 && i % 2 === 0; Object.assign(p, o); p.g0 = p.gun; return p; };

// Odalar: yaya kolluk kapılardan geçerek içeri girer
const Rooms = {
  L: [],
  init() {
    const S = World.spots, R = this.L, A = (x0, x1, z0, z1, par, ...d) => R.push({ x0, x1, z0, z1, par, d }) - 1; R.length = 0; // d: [dışX, dışZ, içX, içZ]
    for (const b of S.banks) { const f = b.z, l = A(b.x - 21.5, b.x + 21.5, f, f + 19.6, -1, [b.x, f - 1.9, b.x, f + 1.9]); A(b.x - 7.3, b.x + 7.3, f + 19.6, f + 31.4, l, [b.x, f + 17.7, b.x, f + 21.4]); }
    const J = S.jail, bx = J.door[0] - 88, z = J.door[1], y = A(PRISON[0] + 8, PRISON[1] - 8, PRISON[2] + 8, PRISON[3] - 8, -1, [J.gate[0], J.gate[1] + 4, J.gate[0], J.gate[1] - 4]), k = A(bx, bx + 88, z - 9, z + 9, y, [bx + 90, z, bx + 86, z], [bx - 2, z, bx + 2, z]);
    A(J.cell[0] - 2.2, J.cell[0] + 2.2, z - 9, J.cdoor[1], k, [J.cdoor[0], z, J.cdoor[0], J.cdoor[1] - 1.6]);
  },
  at(x, z) { let r = -1; for (let i = 0; i < this.L.length; i++) { const q = this.L[i]; if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) r = i; } return r; }, // iç oda listede dıştakinden sonra gelir
  way(x, z, tx, tz) { // sıradaki ara nokta ; aynı odadaysa null
    const a = this.at(x, z), b = this.at(tx, tz); if (a === b) return null; const B = []; for (let i = b; i >= 0; i = this.L[i].par) B.push(i);
    const inn = a < 0 ? B.length > 0 : B.includes(a), q = this.L[inn ? (a < 0 ? B[B.length - 1] : B[B.indexOf(a) - 1]) : a]; let m = 1e9, r = null;
    for (const d of q.d) { const p = inn ? d : [d[2], d[3], d[0], d[1]], l = dist2(x, z, p[0], p[1]) + dist2(p[2], p[3], tx, tz); if (l < m) { m = l; const ux = p[2] - p[0], uz = p[3] - p[1], t = clamp(((x - p[0]) * ux + (z - p[1]) * uz) / (ux * ux + uz * uz), 0, 1); r = dist2(x, z, p[0] + ux * t, p[1] + uz * t) < .95 ? [p[2], p[3]] : [p[0], p[1]]; } }
    return r;
  },
};

const Law = {
  heat: 0, stars: 0, seen: 0, lost: 0, units: [], t: 0, bust: 0, heli: null, last: [0, 0], off: 0, hot: 0, calm: 0, surr: 0, soft: true, who: 'polis', ban: 0, bt: 14, spk: [], sayT: 0, nc: 99, nct: 0, nor: 0,
  TXT: {
    ates: z => [`${z} civarında silah sesi. En yakın ekip intikal etsin.`, `${z} civarında ateş ediliyor, şüpheli silahlı.`],
    yara: z => [`${z} civarında darp ihbarı var, şüpheliyi durdurun.`], olu: z => [`${z} civarında bir kişi vuruldu. Şüpheli kaçıyor.`, `${z} civarında cinayet ihbarı. Tüm ekipler dikkat.`],
    arac: z => [`${z} civarında araç gaspı. Plaka takibi başladı.`], patlama: z => [`${z} civarında patlama! Çevreyi kapatın.`], polis: () => ['Arkadaşımız yaralandı! Bütün ekipler buraya!'],
    banka: z => [`${z}: bankada silahlı soygun! Bütün çıkışları tutun.`], kasa: () => ['Kasa dairesi açıldı! Özel harekâtı gönderin.'], uss: () => ['Yasak bölgeye izinsiz giriş var. Durmazsa ateş serbest.'], firar: () => ['Mahkûm firarda! Kapıları kapatın, kuleler dikkat!'],
    barikat: () => ['İleride barikat kuruldu, çiviler yolda.'], s4: () => ['Özel harekât yolda. Şüpheliyi kaçırmayın.'], s5: () => ['Zırhlı araç ve hava desteği bölgede. Durdurun!'],
  },
  radio(k, x, z, imp) { if (Missions.cur || Jobs.cur || !imp && G.t < this.sayT) return; this.sayT = G.t + 9; Missions.q.length = 0; Missions.q.push([KOL[this.who].tel, rnd.pick(this.TXT[k](World.zoneName(x, z)))]); Snd.squelch(); },
  reset() { this.heat = this.stars = this.lost = this.bust = this.hot = this.calm = this.surr = this.ban = this.seen = this.sayT = 0; this.heli = null; this.bt = 14; for (const s of this.spk) scene.remove(s.m); this.spk.length = 0; },
  // sorumlu kuvvet: denizde sahil güvenlik, kır ve kasabada jandarma, şehirde polis
  force() {
    const P = G.player, p = P.p, v = P.veh; if (!(v && v.t.air)) { if (v && v.t.boat) return 'sahil'; if (World.hAt(World.H, p.x, p.z) < SEA - 1.2 && (P.swim || !World.near(p.x, p.z, 30))) return 'sahil'; }
    const z = World.zone(p.x, p.z); return z === 'country' || z === 'town' || z === 'base' || z === 'prison' ? 'jandarma' : 'polis';
  },
  // k: ağırlık · lv: olayın en az yıldızı · why: telsiz anonsu
  crime(k, x, z, lv = 0, why) {
    if (!k || G.state !== 'play' || this.off || Game.nocop || Jail.on === 1) return; let near = 1e9, wit = 0;
    for (const p of G.peds) { if (p.st === 'dead') continue; const d = dist2(p.p.x, p.p.z, x, z); if (p.cop) near = min(near, d); else if (d < 45) wit++; }
    for (const v of G.vehicles) if (v.driver && (v.driver.cop || v.driver.patrol)) near = min(near, dist2(v.p.x, v.p.z, x, z) * .8);
    const f = near < 70 ? 1.5 : this.stars ? 1 : wit || k > 1.5 ? .8 : .35, o = this.stars; this.heat = min(6.4, this.heat + k * f * (o >= 3 ? .45 : o >= 2 ? .65 : 1)); if (this.heat < lv) this.heat = lv + .02;
    if (why === 'polis') this.hot = 14; else if (near < 75 && (why === 'ates' || why === 'patlama')) this.hot = max(this.hot, 9); // kolluğun yanında ateş açan karşılık görür
    this.lost = 0; this.last = [x, z]; this.upd(); if (why) this.radio(why, x, z, this.stars > o && this.stars < 4);
  },
  upd() {
    if (Game.nocop) this.heat = 0; const s = min(5, floor(this.heat)), o = this.stars; if (s <= o) return; this.stars = s; const p = G.player.p;
    if (!o) { // ilk yıldız: yakındaki devriyeler hemen peşe düşer
      this.met = 0; this.lost = 0; this.last = [p.x, p.z]; this.who = this.force(); this.t = 1.2; this.nor = 0; UI.toast(`⚠ ${KOL[this.who].n} seni arıyor`, 'warn');
      for (const v of G.vehicles) if (v.driver && v.driver.patrol && dist2(v.p.x, v.p.z, p.x, p.z) < 190) { v.driver = { cop: 1, seats: 2 }; v.siren = 1; v.wake(); }
    }
    Snd.ui('star'); UI.stars(s); if (s >= 4) this.radio(s > 4 ? 's5' : 's4', p.x, p.z, 1);
  },
  carHit(v, imp) { // ekip aracı bize çarptıysa suç bizim değildir
    const q = G.player.veh; if (q && v.driver) { const dx = v.p.x - q.p.x, dz = v.p.z - q.p.z, l = hypot(dx, dz) || 1; if (G.t < (this.chT || 0) || (q.v.x * dx + q.v.z * dz) / l < -(v.v.x * dx + v.v.z * dz) / l + 1) return; this.chT = G.t + 1.2; }
    if (v.driver && v.driver.cop) this.crime(imp > 5 ? .5 : .12, v.p.x, v.p.z); else if (v.driver && imp > 5) this.crime(.10, v.p.x, v.p.z);
  },
  clear() { this.heat = this.stars = this.lost = this.bust = this.hot = this.surr = 0; UI.stars(0); for (const v of G.vehicles) if (v.driver && v.driver.cop) { v.siren = 0; v.driver.leave = 1; } for (const p of G.peds) if (p.cop && p.st !== 'dead' && p.st !== 'down') { p.st = 'walk'; p.wp = null; } },
  // memur yanında: süre dolunca araçtan indirir, sonra kelepçeler
  cuff(dt) {
    if (this.cfc === G.fc) return; this.cfc = G.fc; const P = G.player, v = P.veh; this.bust += dt * (P.st === 'down' || this.surr ? 1.5 : 1); UI.prog(v ? 'Araçtan indiriliyorsun — gaza bas!' : 'Gözaltına alınıyorsun — kaç!', this.bust / 1.6); if (this.bust < 1.6) return;
    if (v) { P.leave(true); P.knock(-v.r.x * 1.6, .8, -v.r.z * 1.6); this.bust = .35; Snd.thud(P.p, 5); UI.toast('Araçtan indirildin', 'warn'); } else { this.bust = 0; P.busted(); }
  },
  // ---- ekip çıkarma
  slot(e, s) {
    const P = G.player.p, o = World.at(e, clamp(s, min(e.ta + 4, e.len / 2), max(e.len - e.tb - 4, e.len / 2)), {}), dd = dist2(o.x, o.z, P.x, P.z); if (dd < 75 || dd > 560) return null; const dir = (P.x - o.x) * o.dx + (P.z - o.z) * o.dz > 0 ? 1 : -1, u = e.lanes[0] * dir, x = o.x - o.dz * u, z = o.z + o.dx * u;
    if (!Traffic.free(x, z, 6)) return null; _a.set(x, o.y, z).sub(camera.position); if (_a.dot(G.camF) > 0 && dd < 120) return null; return { x, y: o.y, z, yaw: atan2(o.dx * dir, o.dz * dir) };
  },
  place() { // çevrede, görüş dışında bir yol noktası ; kırsalda uzak yollara da bakar
    const P = G.player.p, V = G.player.veh; for (let k = 0; k < 16; k++) { let a = rnd() * TAU; if (V && V.v.length() > 8 && rnd.chance(.6)) a = atan2(V.v.x, V.v.z) + rnd.r(-.6, .6); const d = rnd.r(95, 165), n = World.near(P.x + sin(a) * d, P.z + cos(a) * d, 45), q = n && this.slot(n.e, n.s); if (q) return q; }
    const n = World.near(P.x, P.z, 460); if (!n) return this.wild(); for (const d of [130, -130, 190, -190, 95, -95, 0]) { const q = this.slot(n.e, n.s + d); if (q) return q; }
    for (const nd of [n.e.a, n.e.b]) for (const i of World.nodes[nd].e) { const e = World.edges[i], q = this.slot(e, e.len / 2); if (q) return q; } return this.wild();
  },
  wild() { // yakında yol yoksa düz araziden gelir
    const P = G.player.p; for (let k = 0; k < 18; k++) { const a = rnd() * TAU, d = rnd.r(85, 170), x = P.x + sin(a) * d, z = P.z + cos(a) * d, y = World.terrain(x, z); if (y < 1.5 || abs(y - P.y) > 26 || !Traffic.free(x, z, 6)) continue; if (max(abs(World.terrain(x + 5, z) - World.terrain(x - 5, z)), abs(World.terrain(x, z + 5) - World.terrain(x, z - 5))) > 3) continue; let ok = 1; Col.query(x, z, 4, () => { ok = 0; }); if (!ok) continue; _a.set(x, y, z).sub(camera.position); if (_a.dot(G.camF) > 0 && d < 130) continue; return { x, y, z, yaw: atan2(P.x - x, P.z - z) }; } return null;
  },
  pick(L) {
    const s = this.stars, V = G.player.veh, fast = V && V.v.length() > 24, n = id => L.filter(v => v.t.id === id).length; if (this.who === 'jandarma') return s >= 4 && !fast && n('zirhli') < s - 3 ? 'zirhli' : fast && rnd.chance(.35) ? 'avci' : 'jandarma';
    if (s >= 5 && !fast && !n('zirhli')) return 'zirhli'; if (s >= 4 && n('swat') < 2) return 'swat'; return s >= 2 && rnd.chance(fast ? .7 : .25) ? 'avci' : 'police';
  },
  spawnCar(id) { const q = this.place(); if (!q) { this.nor++; return; } const v = new Vehicle(id, q.x, q.y + .05, q.z, q.yaw, id === 'zirhli' && this.who !== 'jandarma' ? 0x1a2437 : undefined); v.wake(); v.driver = { cop: 1, seats: { swat: 3, zirhli: 3, jandarma: 3 }[id] || 2 }; v.siren = 1; v.head = 1; v.v.copy(v.f).multiplyScalar(10); return Traffic.add(v); },
  spawnBoat() {
    const P = G.player.p; for (let k = 0; k < 26; k++) {
      const a = rnd() * TAU, d = rnd.r(120, 210), x = P.x + sin(a) * d, z = P.z + cos(a) * d; if (World.hAt(World.H, x, z) > -3 || World.hAt(World.H, (x + P.x) / 2, (z + P.z) / 2) > -1.5 || !Traffic.free(x, z, 9)) continue; _a.set(x, 0, z).sub(camera.position); if (k < 18 && _a.dot(G.camF) > 0 && d < 160) continue;
      const v = new Vehicle('sahil', x, .2, z, atan2(P.x - x, P.z - z)); v.wake(); v.driver = { cop: 1, boat: 1, seats: 0 }; v.siren = v.head = 1; v.v.copy(v.f).multiplyScalar(9); return Traffic.add(v);
    } this.nor++; return null;
  },
  sees(L) {
    const P = G.player.p; for (const v of L) { const d = dist2(v.p.x, v.p.z, P.x, P.z); if (d < 32 || d < 100 && this.los(v.p.x, v.p.y + 1.6, v.p.z)) return 1; }
    for (const p of G.peds) if (p.cop && p.st !== 'dead' && p.st !== 'down') { const d = dist2(p.p.x, p.p.z, P.x, P.z); if (d < (p.post && p.post.hold ? 130 : 65) && (p.los || d < 12)) return 1; }
    for (const f of Air.foes) if (!f.dead && dist2(f.p.x, f.p.z, P.x, P.z) < 1900) return 1; const h = this.heli; return h && !h.dead && dist2(h.p.x, h.p.z, P.x, P.z) < 85 && this.los(h.p.x, h.p.y - 1.5, h.p.z) ? 1 : 0;
  },
  los(x, y, z) { const P = G.player.p, dx = P.x - x, dy = P.y + 1.2 - y, dz = P.z - z, d = hypot(dx, dy, dz) || 1; return Col.ray(x, y, z, dx / d, dy / d, dz / d, d) >= d - 1 && !Weapons.smoked(x, y, z, P.x, P.y + 1.2, P.z); },
  update(dt) {
    const P = G.player, V = P.veh, L = this.units = G.vehicles.filter(v => v.driver && v.driver.cop && !v.dead), s = this.stars; this.hot = max(0, this.hot - dt); this.zone(dt);
    this.calm = s && !V && P.wp === 'yumruk' && P.cur < .5 && !P.air && !G.in.fire ? this.calm + dt : 0; if (!s) this.surr = 0; this.soft = !!this.surr || this.calm > 1.8 || s <= 2 && this.hot <= 0;
    if (s > 0 && !P.dead) {
      this.seen = this.sees(L); if (this.seen) { this.met = 1; this.lost = 0; this.last = [P.p.x, P.p.z]; this.heat = min(6, this.heat + dt * (s < 3 ? .004 : .002)); this.upd(); }
      else if (Jail.on === 2 || this.ban > 5) this.lost = 0; else { this.lost += this.met ? dt : dt * .45; if (this.lost > 11 + s * 2) { UI.toast(`${KOL[this.who].n} izini kaybetti`, 'good'); this.clear(); Missions.ev('evade'); } }
      if ((this.t -= dt) <= 0) this.dispatch(L); if ((this.nct -= dt) <= 0) { this.nct = .3; this.nc = 99; for (const p of G.peds) if (p.cop && p.st !== 'dead' && p.st !== 'down' && !(p.post && p.post.hold)) this.nc = min(this.nc, dist2(p.p.x, p.p.z, P.p.x, P.p.z)); }
      if (this.nc < 24 && !V && !P.swim && !this.surr && this.stars) Game.act({ x: P.p.x, z: P.p.z, y: P.p.y, r: 1, n: 'Teslim ol', hid: 1, pri: -1, f: () => { P.equip('yumruk'); this.surr = 1; UI.toast('Ellerini kaldırdın · kıpırdarsan bozulur'); } });
      if (s >= 3 && V && !V.t.air && !V.t.boat && V.v.length() > 11 && this.seen && (this.bt -= dt) <= 0) this.bt = this.block() ? rnd.r(26, 42) : 3;
    }
    if (this.bust > 0 && G.fc - (this.cfc || 0) > 3) this.bust = max(0, this.bust - dt * .7);
    if (this.heli) this.flyHeli(dt); this.spikes(dt);
    for (const v of L) { const D = v.driver, d = dist2(v.p.x, v.p.z, P.p.x, P.p.z); if (D.leave || d > (D.boat ? 480 : s > 2 ? 420 : 340)) { this.goHome(v, D, d); continue; } D.boat ? this.driveBoat(v, D, d, dt) : this.drive(v, D, d, dt); if (v.t.arm) this.turret(v, D, d, dt); }
  },
  dispatch(L) {
    this.t = 2.2; const s = this.stars, P = G.player, V = P.veh, air = V && V.t.air && V.p.y - World.ground(V.p.x, V.p.z, V.p.y) > 20; this.who = this.force(); let n = 0; for (const v of L) if (!v.driver.leave) n += v.driver.seats || 1; for (const p of G.peds) if (p.cop && !p.post && p.st !== 'dead' && dist2(p.p.x, p.p.z, P.p.x, P.p.z) < 140) n++;
    const go = this.seen || !this.met, C = L.filter(v => !v.driver.boat).length, B = L.length - C, k = Q.level ? 1 : .75, sea = this.who === 'sahil'; if (sea && go && B < [0, 1, 1, 2, 3, 3][s]) this.spawnBoat();
    if (go && (!sea || this.nor > 2) && !(V && V.t.plane && V.v.length() > 45) && C < (air || sea ? 1 : [0, 1, 2, 4, 5, 7][s] * k)) { const id = this.pick(L); if (n + (id === 'police' || id === 'avci' ? 2 : 3) <= max(3, [0, 3, 6, 9, 12, 15][s] * k)) this.spawnCar(id); }
    if (!this.heli && this.seen && !(V && V.t.plane && V.v.length() > 45) && G.t > (this.hw || 0) && (s >= 3 || s >= 2 && (air || this.nor > 2))) this.mkHeli();
  },
  goHome(v, D, d) { D.leave = 1; v.siren = 0; v.thr = .3; v.brk = 0; if (d > 120) return Traffic.rm(v); if (D.boat || D.path) return; const n = World.near(v.p.x, v.p.z, 60); if (!n) return; const o = World.at(n.e, n.s, {}), dir = v.f.x * o.dx + v.f.z * o.dz > 0 ? 1 : -1; Traffic.drive(v, n.e, dir, 0, clamp(Lane.dist(n.e, dir, n.s), Lane.start(n.e, dir), Lane.end(n.e, dir) - 2)); v.driver.cop = 0; v.driver.leave = 0; v.driver.patrol = 1; },
  // takip sürüşü
  drive(v, D, d, dt) {
    const P = G.player, V = P.veh, tv = V ? V.v : { x: 0, z: 0 }, ts = hypot(tv.x, tv.z), sp = v.spd; D.t = (D.t || 0) - dt; if (D.t <= 0) { D.t = .3; D.los = d < 48 && abs(P.p.y - v.p.y) < 5 && Col.ray(v.p.x, v.p.y + .9, v.p.z, (P.p.x - v.p.x) / d, 0, (P.p.z - v.p.z) / d, d) > d - 2.5; }
    if (!D.los) { D.rt = (D.rt || 0) - dt; const L = D.line, far = L ? dist2(L.tx, L.tz, this.last[0], this.last[1]) : 1e9; if (!L || D.fin || D.rt <= 0 && far > 25) { D.rt = rnd.r(1.4, 2.4); D.line = Racer.plan(v, this.last[0], this.last[1]); D.line.tx = this.last[0]; D.line.tz = this.last[1]; D.i = 0; D.fin = 0; } D.vmax = v.t.arm ? 22 : 30; D.sk = 1.02; Racer.drive(v, D, dt); }
    else {
      D.line = null; const lead = clamp(d / 28, 0, 1.1), tx = P.p.x + tv.x * lead, tz = P.p.z + tv.z * lead, e = wrapA(atan2(tx - v.p.x, tz - v.p.z) - v.yaw), rs = 5 + sp * .75, ray = a => Col.ray(v.p.x, v.p.y + .8, v.p.z, sin(v.yaw + a), 0, cos(v.yaw + a), rs), c = ray(0), l = ray(.35), r = ray(-.35);
      let av = 0; if (min(c, l, r) < rs * .95 && d > rs) av = (l > r ? 1 : -1) * (1 - min(c, l, r) / rs) * 1.2; v.steer = damp(v.steer, clamp(e * 1.5 + av, -.6, .6) * lerp(1, .30, smooth(8, 30, sp)), 10, dt);
      const ram = !this.soft && V && this.stars > 3, vmx = d < 14 && !V ? 3 : d < 13 && !ram ? ts + 1 : min(v.t.vmax, 13 + d * .35 + ts * .9), curv = lerp(1, .32, smooth(.2, 1.2, abs(e))); v.hold = false;
      if (v.back > 0) { v.back -= dt; v.thr = 0; v.brk = .9; v.steer = -clamp(e, -.5, .5); } else if (sp > vmx * curv + 1.5) { v.thr = 0; v.brk = sp > 2 ? .8 : 0; } else { v.brk = 0; v.thr = 1; }
      if (abs(e) > 2.1 && sp < 7 && !(v.back > 0)) v.back = 1.2; if (v.thr > .5 && abs(sp) < 1) { D.stk = (D.stk || 0) + dt; if (D.stk > 1.2) { v.back = 1.1; D.stk = 0; } } else D.stk = 0;
    }
    const slow = V ? ts < 2.5 : true; D.nr = slow && d < 50 ? max(0, (D.nr || 0) + (abs(sp) < 4.5 ? dt : -dt)) : 0; D.end = D.fin && slow && d < 170 ? (D.end || 0) + dt : 0; if (!(slow && d < (V ? 13 : 22) && (D.los || d < 12) || v.hp < 12 || D.nr > 3 || D.end > 1.5)) { D.out = 0; return; }
    v.thr = 0; v.brk = sp > .5 ? 1 : 0; v.hold = sp <= .6; v.back = 0; D.out = (D.out || 0) + dt; if (!D.seats || D.out < .5 || abs(sp) > 1.5) return; const t = v.t.id === 'swat' || v.t.arm ? 2 : this.stars > 2 ? 1 : 0, k = v.t.id === 'jandarma' || v.t.arm && this.who === 'jandarma' ? 'jandarma' : 'polis';
    for (let i = 0; i < D.seats; i++) { const s = i % 2 ? 1 : -1, w = v.t.W / 2 + .65, p = officer(k, t, i, v.p.x + v.r.x * s * w - v.f.x * i * .6, v.p.y + .1, v.p.z + v.r.z * s * w - v.f.z * i * .6); p.yaw = v.yaw; G.peds.push(p); }
    Snd.door(); D.seats = 0; if (v.t.arm) return; v.driver = null; v.hold = true; v.used = 1; v.siren = 1; v.thr = v.brk = 0;
  },
  // zırhlının çatısındaki makineli
  turret(v, D, d, dt) {
    D.tt = (D.tt ?? 2.5) - dt; if (this.soft || G.player.dead || d > 85 || D.tt > 0) return; if (!(D.tb > 0)) { D.tb = this.los(v.p.x, v.p.y + 3, v.p.z) ? rnd.i(6, 11) : 0; D.tt = D.tb ? .05 : .5; return; }
    D.tb--; D.tt = D.tb ? .1 : rnd.r(1.6, 3.2); const P = G.player.p, o = new V3(v.p.x, v.p.y + 3.05, v.p.z), q = new V3(P.x - o.x, P.y + 1 - o.y, P.z - o.z).normalize(); Weapons.fire('lmg', o.addScaledVector(q, 1.5), q, { cop: 1, veh: v }, .05);
  },
  // sahil güvenlik botu: karaya vurmadan yaklaşır, yanaşınca yakalar
  driveBoat(v, D, d, dt) {
    const P = G.player, V = P.veh, tv = V ? V.v : { x: 0, z: 0 }, ts = hypot(tv.x, tv.z), sp = v.spd, k = clamp(d / 22, 0, 2), tx = P.p.x + tv.x * k, tz = P.p.z + tv.z * k;
    if ((D.t = (D.t || 0) - dt) <= 0) { D.t = .25; const a = atan2(tx - v.p.x, tz - v.p.z); let b = 1e9; D.h = a; for (const o of [0, .45, -.45, .95, -.95, 1.6, -1.6, 2.4, -2.4]) { let c = abs(o); for (const q of [12, 26, 46]) if (q < d + 8 && World.hAt(World.H, v.p.x + sin(a + o) * q, v.p.z + cos(a + o) * q) > -1.7) c += 60 / q; if (c < b) { b = c; D.h = a + o; } } D.los = d < 95 && this.los(v.p.x, v.p.y + 2, v.p.z); }
    const e = wrapA(D.h - v.yaw), want = d < 9 ? ts * .8 : d < 26 ? ts + 4 + (d - 9) * .3 : v.t.vmax; v.steer = damp(v.steer, clamp(e * 1.5, -.6, .6), 8, dt); if (sp > want + 1) { v.thr = 0; v.brk = .8; } else { v.brk = 0; v.thr = abs(e) > 1.8 ? .45 : 1; }
    if (d < 11 && ts < 4 && (P.swim || V && V.t.boat && (this.soft || ts < 2.2))) this.cuff(dt);
    if (this.soft || P.swim || P.dead || !D.los || d > 80 || (D.gt = (D.gt ?? 2) - dt) > 0) return; if (!(D.gb > 0)) D.gb = rnd.i(4, 8); D.gb--; D.gt = D.gb ? .11 : rnd.r(1.4, 2.8); const o = new V3(v.p.x + v.f.x, v.p.y + 2.1, v.p.z + v.f.z), q = new V3(P.p.x - o.x, P.p.y + 1 - o.y, P.p.z - o.z).normalize(); Weapons.fire('smg', o.addScaledVector(q, 1), q, { cop: 1, veh: v }, .05);
  },
  // ---- barikat: gidilen yolun ilerisine iki-üç araç ve çivi şeridi
  block() {
    const V = G.player.veh, n = World.near(V.p.x, V.p.z, 24); if (!n) return false; let e = n.e, s = n.s, o = World.at(e, s, {}), dir = V.v.x * o.dx + V.v.z * o.dz > 0 ? 1 : -1, left = rnd.r(170, 250);
    for (let k = 0; k < 9; k++) {
      const end = dir > 0 ? e.len - s : s; if (left < end) { s += dir * left; left = 0; break; } left -= end; const id = dir > 0 ? e.b : e.a, c = World.at(e, dir > 0 ? e.len - 1 : 1, {}); let b = null, bd = .3;
      for (const i of World.nodes[id].e) { const q = World.edges[i]; if (q === e) continue; const f = q.a === id ? 1 : -1, w = World.at(q, f > 0 ? 1 : q.len - 1, {}), t = (w.dx * c.dx + w.dz * c.dz) * f * dir; if (t > bd) { bd = t; b = [q, f]; } } if (!b) return false; [e, dir] = b; s = dir > 0 ? 0 : e.len;
    }
    if (left > 0 || e.len - e.ta - e.tb < 44) return false; s = clamp(s, e.ta + 20, e.len - e.tb - 20); o = World.at(e, s, {}); if (dist2(o.x, o.z, V.p.x, V.p.z) < 110) return false;
    const N = e.hw > 8 ? 3 : 2, step = N > 2 ? e.hw * .64 : e.hw * .52, jan = this.who === 'jandarma', yaw = atan2(o.dx, o.dz) + PI / 2; for (const v of [...G.vehicles]) if (v.driver !== 'player' && !(v.driver && v.driver.cop) && !v.keep && !v.owned && dist2(v.p.x, v.p.z, o.x, o.z) < 16) Traffic.rm(v);
    for (let i = 0; i < N; i++) {
      const u = (i - (N - 1) / 2) * step, x = o.x - o.dz * u, z = o.z + o.dx * u, v = new Vehicle(jan ? 'jandarma' : 'police', x, World.ground(x, z, o.y + 2) + .04, z, yaw + rnd.r(-.14, .14) + (i % 2 ? PI : 0)); v.basis(); v.siren = v.head = 1; v.used = 1; v.hold = true; Traffic.add(v);
      const p = officer(jan ? 'jandarma' : 'polis', 1, i, x + o.dx * dir * 2.1, o.y + .1, z + o.dz * dir * 2.1); p.yaw = atan2(-o.dx * dir, -o.dz * dir); G.peds.push(p);
    }
    const q = World.at(e, s - dir * 17, {}), w = min(6.2, e.hw * .7), u = (e.hw - w - .6) * (rnd.chance(.5) ? 1 : -1), m = new THREE.Mesh(this.spg || (this.spg = this.spikeGeo()), Mats.prop); m.position.set(q.x - q.dz * u, q.y + .02, q.z + q.dx * u); m.rotation.y = atan2(q.dx, q.dz); m.scale.x = w / 6; m.castShadow = true; scene.add(m);
    this.spk.push({ m, x: m.position.x, y: q.y, z: m.position.z, dx: q.dx, dz: q.dz, w, t: 70 }); this.radio('barikat', o.x, o.z, 1); return true;
  },
  spikeGeo() { const g = new GB(); g.mat(0x1b1c1e, .7).box(12, .035, .42, 0, .03, 0); g.mat(0xb9bdc2, .3, .9); for (let i = 0; i < 46; i++) g.cyl(.022, .003, .13, -5.9 + i * .262, .11, i % 3 * .13 - .13, 5); g.mat(0xc8a21a, .6); for (const s of [-1, 1]) g.box(.3, .05, .5, s * 6.05, .035, 0); return g.build(); },
  spikes(dt) {
    const v = G.player.veh, c = camera.position; for (let i = this.spk.length - 1; i >= 0; i--) {
      const q = this.spk[i], d = dist2(q.x, q.z, c.x, c.z); if ((q.t -= dt) < 0 && d > 90 || d > 420) { scene.remove(q.m); this.spk.splice(i, 1); continue; } if (d < 150) for (const s of [-1, 1]) if ((G.t * 2 + s * .25) % 1 < .5) Glow.add(q.x - q.dz * q.w * s, q.y + .25, q.z + q.dx * q.w * s, .35, 3, .25, .1);
      if (!v || v.t.boat || v.t.air || v.flat || v.t.arm) continue; const x = v.p.x - q.x, z = v.p.z - q.z; if (abs(x * q.dx + z * q.dz) > 1.7 || abs(z * q.dx - x * q.dz) > q.w + v.t.W * .4 || v.v.length() < 2 || !v.gnd) continue;
      v.flat = 1; v.w.y += rnd.r(-1.4, 1.4); Snd.noise(v.p, { f0: 1800, f1: 120, d: .3, g: .8 }); FXS.sparks(v.p.x, v.p.y + .2, v.p.z, 14, v.v.x, v.v.z); UI.toast('Lastikler patladı! Garajda onarılır', 'warn'); G.shake = max(G.shake || 0, .5);
    }
    if (v && v.flat && v.gnd && v.v.length() > 7 && rnd() < dt * 26) { const s = rnd.chance(.5) ? 1 : -1, l = rnd.chance(.5) ? v.t.fo : v.t.ro; FXS.sparks(v.p.x + v.r.x * s * v.t.W * .42 + v.f.x * l, v.p.y + .08, v.p.z + v.r.z * s * v.t.W * .42 + v.f.z * l, 2, v.v.x, v.v.z); }
  },
  // hava üssü ve cezaevi: beş saniyelik uyarı, sonra jandarma ateş açar
  zone(dt) {
    const P = G.player, p = P.p; if (Jail.on || P.dead || this.off || Game.nocop || !(rin(p.x, p.z, ...BASE) > 16 || rin(p.x, p.z, ...PRISON) > 9) || p.y > World.terrain(p.x, p.z) + 60) { this.ban = 0; return; }
    const o = this.ban; this.ban += dt; if (!o) { UI.big('YASAK BÖLGE', 'red', 'Beş saniye içinde çık'); Snd.ui('star'); } if (this.ban > 5 && floor(this.ban / 2) !== floor(o / 2)) this.crime(.02, p.x, p.z, 3, o < 6 ? 'uss' : undefined);
  },
  // ---- helikopter
  mkHeli() { const P = G.player.p, K = KOL[this.who], a = rnd() * TAU, v = new Vehicle('heli', P.x + cos(a) * 190, max(70, P.y + 40), P.z + sin(a) * 190, 0, K.hc); v.driver = { cop: 0, heli: 1 }; v.keep = 1; v.rotor = 1; v.wake(); Traffic.add(v); this.heli = v; this.hx = G.t + 80; UI.toast(K.n + ' helikopteri havalandı', 'warn'); },
  flyHeli(dt) {
    const h = this.heli, P = G.player.p, go = this.stars < 2 || G.t > this.hx, S = this.seen ? P : { x: this.last[0], z: this.last[1] }, sr = this.seen ? 24 : 24 + min(80, this.lost * 5); if (h.dead || h.gone) { this.heli = null; h.keep = 0; return; }
    const a = G.t * .22, tx = go ? h.p.x + 60 : S.x + cos(a) * sr, tz = go ? h.p.z + 60 : S.z + sin(a) * sr, ty = go ? 130 : max(World.ground(h.p.x, h.p.z), P.y, 0) + 34, dx = tx - h.p.x, dz = tz - h.p.z, yw = atan2(S.x - h.p.x, S.z - h.p.z), fx = sin(h.yaw), fz = cos(h.yaw), f = dx * fx + dz * fz, r = -(dx * fz - dz * fx), vf = h.v.x * fx + h.v.z * fz, vr = -(h.v.x * fz - h.v.z * fx), hs = hypot(h.v.x, h.v.z) + .01, cl = Col.ray(h.p.x, h.p.y, h.p.z, h.v.x / hs, 0, h.v.z / hs, 45) < 44 ? 1 : 0;
    h.ctl = { hP: clamp(f * .03 - vf * .09, -1, 1), hR: clamp(r * .03 - vr * .09, -1, 1), hY: clamp(wrapA(h.yaw - yw) * 1.4, -1, 1), hUp: cl ? 1 : clamp((ty - h.p.y) * .08 - h.v.y * .1, -1, 1) }; if (go && dist2(h.p.x, h.p.z, P.x, P.z) > 260) { Traffic.rm(h); this.heli = null; this.hw = G.t + 45; return; }
    const n = U.uNight.value; if (n > .05 && !go) { const gy = World.ground(S.x, S.z, P.y + 1); LM.add(S.x, gy, S.z, 2.6 * n, 2.7 * n, 3 * n, 7, 2); G.beam = [h.p.x, h.p.y, h.p.z, S.x, this.seen ? P.y : gy, S.z, n]; }
    if (this.stars < 4 || go || !this.seen || this.soft) return; this.ht = (this.ht || 2) - dt; if (this.ht < 0) { this.ht = this.hb > 0 ? .12 : rnd.r(2, 4); this.hb = this.hb > 0 ? this.hb - 1 : 7; const o = _c.set(h.p.x, h.p.y + .3, h.p.z), d = new V3(P.x - o.x, P.y + .9 - o.y, P.z - o.z).normalize(); Weapons.fire('rifle', o.clone(), d, { cop: 1, veh: h }, .05); }
  },
};

// ---------- Nöbet yerleri: üs, cezaevi, karakollar, bankalar ----------
const Nobet = {
  L: [], t: 0,
  init() {
    const S = World.spots, J = S.jail, A = (x, z, yaw, k, t, o = {}) => this.L.push(Object.assign({ x, z, yaw, k, tier: t, p: null, cd: 0 }, o)); this.L.length = 0;
    S.sentries.forEach((q, i) => A(q[0], q[1], i < 2 ? 0 : i * 1.3, 'jandarma', 2, { gun: i % 2 ? 'rifle' : 'karabina' })); S.guards.forEach((q, i) => { if (i !== 2) A(q[0], q[1], i < 2 ? PI : i * 1.7, 'jandarma', i % 2); }); // koridordaki gardiyan Jail'de
    for (const q of S.towers) A(q[0], q[2], atan2(J.gate[0] - q[0], J.door[1] + 90 - q[2]), 'jandarma', 2, { gun: 'nisanci', hold: 1, y: q[1], r: 240 });
    for (const q of S.stations) for (const s of [-1, 1]) q[2] === 'Emniyet' ? A(q[0] + s * 3, q[1] - .6, 0, 'polis', s > 0 ? 1 : 0) : A(q[0] - .8, q[1] + s * 2.6, PI / 2, 'jandarma', s > 0 ? 1 : 0); for (const b of S.banks) for (const s of [-1, 1]) A(b.x + s * 3.6, b.z + 2.6, 0, 'polis', 0, { gun: 'pistol', y: b.y, bank: 1 });
  },
  reset() { for (const q of this.L) { q.p = null; q.cd = 0; } this.t = 0; },
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .4; const P = G.player.p; for (const q of this.L) {
      const d = dist2(P.x, P.z, q.x, q.z), r = q.r || 130; if (!q.p) {
        if (q.cd) { if (d > 300) q.cd = 0; continue; } if (d > r || q.bank && Bank.shut) continue; const y = q.hold ? q.y : World.ground(q.x, q.z, q.y !== undefined ? q.y + 1.5 : 40), o = { keep: 1, post: q, yaw: q.yaw }; if (q.gun) o.gun = q.gun; q.p = officer(q.k, q.tier, 0, q.x, y, q.z, o); G.peds.push(q.p);
      } else if (!G.peds.includes(q.p)) { q.p = null; q.cd = 1; } else if (q.p.st === 'dead') { q.p.keep = 0; q.p = null; q.cd = 1; } else if (d > r + 60) { G.peds.splice(G.peds.indexOf(q.p), 1); q.p = null; }
    }
  },
};
