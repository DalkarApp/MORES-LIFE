// ---------- Banka soygunu: vezne, kasa dairesi, kaçış ----------
const Bank = {
  b: null, i: -1, t: 0, day: {}, peds: [], rob: null, bag: 0,
  reset(day) { this.empty(); this.b = this.rob = null; this.i = -1; this.bag = 0; this.day = day || {}; Snd.alarmAt = null; for (const b of World.spots.banks) if (b.vault) b.vault.open = 0; },
  get shut() { return this.i >= 0 && this.day[this.i] === Sky.day && !this.rob; }, // soyulan banka ertesi güne kadar kapalı
  empty() { for (const p of this.peds) { const i = G.peds.indexOf(p); if (i >= 0) G.peds.splice(i, 1); } this.peds = []; },
  people() {
    const b = this.b, N = (x, z, yaw, o = {}) => { const p = new Ped(b.x + x, World.ground(b.x + x, b.z + z, b.y + 1.5), b.z + z, { look: o.look || mkLook() }); p.keep = 1; p.st = 'idle'; p.tm = 1e9; p.yaw = yaw; p.seed = rnd() * 5; p.vez = o.vez; G.peds.push(p); this.peds.push(p); return p; };
    for (const x of [-5.7, -3.4, 3.8]) { const fem = rnd.chance(.5); N(x, 16.1, PI, { vez: 1, look: { fem, skin: rnd.pick(SKINS), hair: rnd.pick(HAIRS), top: [.03, .06, .13], pants: [.03, .035, .05], st: 32 | (fem ? 3 : 0), logo: 0 } }); } for (let i = 0; i < 3; i++) N(-4.2 + i * 1.7, 10.4 + (i % 2) * .4, rnd.r(-.3, .3)); for (const [x, z, a] of [[-15, 8, 1.2], [14, 11, -1.9], [15.2, 12.2, 1.1]]) N(x, z, a);
  },
  near(x, z, y) { for (const b of World.spots.banks) if (dist2(x, z, b.dx, b.dz) < 5.2 && abs(y - b.y) < 6) return b; return null; },
  boom(x, y, z) { const b = this.near(x, z, y); if (!b || b.vault.open) return; if (b !== this.b) return; if (!this.rob) this.start(); this.crack(); },
  start() {
    const P = G.player, b = this.b; if (this.rob || !b || this.shut) return; this.rob = { b, i: this.i, t: 0, fill: 0, drill: -1, got: [0, 0, 0], take: null }; this.day[this.i] = Sky.day; this.bag = 0; for (const p of this.peds) if (p.st !== 'dead' && p.st !== 'down') { if (!p.vez && rnd.chance(.45)) { p.st = 'out'; p.to = [b.x + rnd.r(-9, 9), b.z - 24]; Snd.scream(p.p); } else p.st = 'hands'; }
    Snd.alarmAt = { x: b.x, y: b.y + 6, z: b.z + 6, r: 60 }; this.al = 75; UI.big('SOYGUN', 'red', b.name); Law.crime(.1, P.p.x, P.p.z, 3, 'banka'); Law.last = [b.x, b.z - 6];
  },
  crack() { const R = this.rob, b = R.b; if (b.vault.open) return; b.vault.open = 1; R.drill = 1; Snd.crash({ x: b.dx, y: b.y + 1, z: b.dz }, 14); UI.big('KASA AÇILDI', 'gold', 'Külçeleri çantaya doldur'); Law.crime(.1, b.dx, b.dz, 4, 'kasa'); },
  add(n) { n = round(n * (this.rob.i ? 1.5 : 1) / 100) * 100; this.bag += n; UI.toast(`Çanta: ${TL(this.bag)}`, 'good'); Snd.ui('cash'); },
  lose() { if (this.bag) UI.toast(`Çantadaki ${TL(this.bag)} gitti`, 'warn'); if (this.rob && !Missions.cur) UI.goal(''); this.rob = null; this.bag = 0; Snd.alarmAt = null; },
  done() { const n = this.bag; this.rob = null; this.bag = 0; Snd.alarmAt = null; UI.goal(''); if (!n) return; Game.cash(n); G.player.stats.rob = (G.player.stats.rob || 0) + 1; UI.big('VURGUN TAMAM', 'gold', TL(n)); Snd.ui('win'); Game.save(true); },
  update(dt) {
    const P = G.player, S = World.spots.banks; if ((this.t -= dt) <= 0) { this.t = .4; let k = -1; S.forEach((b, i) => { if (dist2(P.p.x, P.p.z, b.x, b.z + 14) < (i === this.i ? 130 : 80)) k = i; }); if (k !== this.i) { this.empty(); this.i = k; this.b = S[k] || null; if (this.b && !(this.rob && this.rob.i === k)) { this.b.vault.open = 0; if (!this.shut) this.people(); } } for (const p of this.peds) if (p.st === 'dead') p.keep = 0; }
    const R = this.rob, b = this.b; if (this.al > 0 && (this.al -= dt) <= 0 && !Jail.on) Snd.alarmAt = null; if (R) { R.t += dt; if (!Law.stars && R.t > 3) return this.done(); if (!Missions.cur) UI.goal(this.bag ? `Çantada ${TL(this.bag)} · polisi atlat` : 'Veznede bekle, çanta dolsun'); }
    if (!b || P.dead || P.veh) return; const W = P.W, gun = P.armed && W.c > 1 && !W.thr, X = (x, z, r, n, f, c = [1.4, .25, .2]) => Game.act({ x, z, y: b.y, r, n, f, c, pri: 3 }), dz = b.dz - 1.9, dd = dist2(P.p.x, P.p.z, b.dx, dz);
    if (!R) {
      if (Missions.cur || Jobs.cur || Jail.on) return; if (this.shut) return X(b.tx, b.tz, 2.4, 'Banka bugün kapalı', () => UI.toast('Banka yarın yeniden açılır'), [.4, .4, .45]); X(b.tx, b.tz, 2.6, gun ? 'Soygunu başlat' : 'Soymak için silah çek', () => gun ? this.start() : UI.toast('Önce eline ateşli bir silah al', 'warn'));
      if (gun && P.kick > .5 && rin(P.p.x, P.p.z, b.x - 21, b.x + 21, b.z, b.z + 31) > 0) this.start(); return;
    }
    // vezne: yanında durdukça çanta dolar
    if (R.fill < 1 && this.peds.some(p => p.vez && p.st === 'hands')) { if (dist2(P.p.x, P.p.z, b.tx, b.tz) < 5.5) { R.fill += dt / 10; UI.prog('Veznedar çantayı dolduruyor', R.fill); if (R.fill >= 1) this.add(rnd.r(9e3, 14e3)); } else X(b.tx, b.tz, 2.4, 'Çantayı doldurt', () => { }); }
    // kasa kapısı: matkap ya da patlayıcı
    if (!b.vault.open) { if (R.drill < 0) X(b.dx, dz, 1.9, 'Kasayı matkapla del (22 sn)', () => { R.drill = 0; UI.tip('Matkabın yanından ayrılma. Bomba ya da roket kapıyı hemen açar.'); }); else if (dd < 3.4) { R.drill += dt / 22; Snd.drill = .2; UI.prog('Kasa deliniyor', R.drill); if (rnd() < dt * 30) FXS.sparks(b.dx + .3, b.y + 1.5, b.dz - .5, 2, 0, -5); if (R.drill >= 1) this.crack(); } else X(b.dx, dz, 1.9, 'Delmeye devam et', () => { }, [1.4, 1, .2]); return; }
    [[-4.3, 26, 1], [0, 25.9, 0], [4.3, 26, 2]].forEach(([x, z, k]) => { if (R.got[k]) return; const X0 = b.x + x, Z0 = b.z + z, d = dist2(P.p.x, P.p.z, X0, Z0); if (R.take && R.take.k === k) { if (d > 2.4) { R.take = null; return; } R.take.t += dt / 2.4; UI.prog(k ? 'Külçeler çantaya konuyor' : 'Desteler çantaya konuyor', R.take.t); if (R.take.t >= 1) { R.got[k] = 1; R.take = null; this.add(rnd.r(14e3, 20e3)); } } else X(X0, Z0, 1.7, k ? 'Altın külçeleri al' : 'Para destelerini al', () => { R.take = { k, t: 0 }; }, [1.5, 1.05, .2]); });
  },
};
