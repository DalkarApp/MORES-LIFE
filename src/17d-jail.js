// ---------- Cezaevi: ceza süresi, kefalet, kaçış ----------
const Jail = {
  on: 0, left: 0, star: 1, inv: null, look: null, key: 0, esc: 0, alarm: 0, bed: 0, g: null, pt: 0, ph: 0, got: 0, gt: 0, // on: 1 hücrede · 2 firarda
  get cost() { return 400 + 450 * this.star; },
  stash() { const P = G.player; if (!this.inv) this.inv = { inv: P.inv, wp: P.wp, arm: P.armor }; this.look = this.look || P.look; P.inv = { yumruk: { a: 1, c: 1 } }; P.wp = 'yumruk'; P.armor = 0; P.look = { ...this.look, top: [.80, .20, .02], pants: [.80, .20, .02], st: 512, logo: false, dr: 0, col: undefined, hat: undefined }; },
  giveBack(quiet) { const P = G.player; if (this.look) { P.look = this.look; this.look = null; } const I = this.inv; if (!I) return; for (const k in I.inv) { const q = P.inv[k]; if (q) q.a += k === 'yumruk' ? 0 : I.inv[k].a; else P.inv[k] = I.inv[k]; } P.armor = max(P.armor, I.arm); this.inv = null; UI.weapon(); if (!quiet) { UI.toast('Eşyaların ve silahların geri verildi', 'good'); Snd.reload(1); } },
  reset() { const P = G.player; this.on = this.key = this.esc = this.alarm = this.bed = this.got = this.gt = 0; this.inv = this.look = null; this.dropG(); if (P && P.st === 'down') P.st = 'walk'; Snd.alarmAt = null; if (Land.cell) Land.cell.open = Land.gate.open = 0; },
  dropG() { const i = G.peds.indexOf(this.g); if (i >= 0) G.peds.splice(i, 1); this.g = null; },
  enter() { // tutuklanan oyuncu hücrede uyanır
    const P = G.player, J = World.spots.jail; this.on = 1; this.left = 25 + 20 * this.star; this.key = this.esc = this.alarm = this.bed = this.got = 0; this.stash(); Land.cell.open = Land.gate.open = 0; P.p.set(J.cell[0], World.ground(J.cell[0], J.cell[1], J.y + 1.5), J.cell[1]); P.yaw = 0; Cam.reset(0); P.stats.jail = (P.stats.jail || 0) + 1;
    this.dropG(); const g = this.g = officer('jandarma', 0, 1, J.cell[0] - 9, J.y + .1, J.cdoor[1] + 2.6, { keep: 1, gun: 'pistol', god: 1, post: { x: 0, z: 0, yaw: 0 } }); g.onHit = () => { this.left += 15; UI.toast('Gardiyana vurdun: ceza +15 sn', 'warn'); }; G.peds.push(g); this.ph = 0; this.pt = 0; Nobet.reset();
    UI.big('CEZAEVİ', 'blue', `${round(this.left)} saniye ceza`); UI.tip(IS_TOUCH ? 'KULLAN: yatakta uyu, kapıda kefalet öde ya da gardiyan arkasını dönünce anahtarını çal' : 'E: yatakta uyu (süre hızlanır), kapıda kefalet öde ya da gardiyan arkasını dönünce anahtarını çal');
  },
  sleep(on) { const P = G.player, J = World.spots.jail; this.bed = on; if (on) { const x = J.cell[0] - 1.4, z = J.cell[1] - .62; P.knock(0, 0, 0); P.air = 0; P.v.set(0, 0, 0); P.rot = PI / 2; P.gt = -1e9; P.fx = 0; P.fz = -1; P.y0 = 0; P.p.set(x, J.y + .62, z); } else { P.st = 'walk'; P.vy = 0; P.p.set(J.cell[0], J.y + .05, J.cell[1]); } },
  // koridorda volta atan gardiyan: hücrenin önünde durur, önce içeri bakar, sonra sırtını döner
  patrol(dt) {
    const g = this.g, J = World.spots.jail, zc = J.cdoor[1]; if (!g || g.st === 'dead' || this.on !== 1) return; const S = [[-9, 2.8, PI / 2, .6], [0, 1.25, PI, 1.7], [0, 1.25, 0, 3.4], [9, 2.8, -PI / 2, .6], [0, 1.25, PI, 1.7], [0, 1.25, 0, 3.4]], q = S[this.ph], o = g.post; o.x = J.cell[0] + q[0]; o.z = zc + q[1]; o.yaw = q[2]; if (dist2(g.p.x, g.p.z, o.x, o.z) < 1) { this.pt += dt; if (this.pt > q[3]) { this.pt = 0; this.ph = (this.ph + 1) % 6; } } this.back = g.cur < .4 && cos(g.yaw) > .5;
  },
  steal() { if (!this.back) { this.left += 12; UI.toast('Gardiyan fark etti: ceza +12 sn', 'warn'); Snd.ui('fail'); return; } this.key = 1; Snd.ui('pick'); UI.toast('Anahtar sende. Kapıyı aç!', 'good'); },
  open() { this.on = 2; this.esc = 0; this.got = 0; Land.cell.open = 1; const g = this.g; if (g) { g.god = 0; g.st = 'down'; g.fell(0, 1, 2.2); g.gt = -7; } Snd.door(); UI.big('KAÇIŞ', 'gold', 'Emanetten silahlarını al, ana kapıyı aç'); },
  ring() { if (this.alarm) return; this.alarm = 1; const J = World.spots.jail; Law.heat = max(Law.heat, 3.05); Law.upd(); Law.hot = 12; Law.radio('firar', G.player.p.x, G.player.p.z, 1); Snd.alarmAt = { x: J.yard[0], y: J.y + 8, z: J.yard[1], r: 170 }; },
  out(t, sub) { // tahliye: kapının önünde, eşyalarla
    const P = G.player, J = World.spots.jail; if (this.lv) return; this.lv = 1; UI.fade(() => { this.lv = 0; this.on = 0; if (this.bed) this.sleep(0); this.giveBack(1); this.dropG(); P.st = 'walk'; P.air = 0; P.hp = 100; P.p.set(J.out[0], World.ground(J.out[0], J.out[1], J.y + 3), J.out[1]); P.yaw = 0; Cam.reset(0); Sky.day += this.star; Law.clear(); UI.hud(); UI.big(t, 'blue', sub); Nobet.reset(); const r = roadAt(J.out[0], J.out[1] + 10, 160); if (r) { const v = new Vehicle('hatch', r.x, r.y + .05, r.z, r.yaw); v.basis(); v.hold = true; v.used = 1; Traffic.add(v); } Traffic.first = Peds.first = 1; Game.first = .8; Game.save(true); });
  },
  free() { this.on = 0; this.dropG(); Snd.alarmAt = null; const P = G.player; P.stats.esc = (P.stats.esc || 0) + 1; UI.big('FİRAR', 'gold', 'Şimdi jandarmayı atlat'); UI.goal(''); this.gt = 14; },
  // ölüm ya da yeniden yakalanma
  drop() { if (!this.on) return; this.on = 0; this.dropG(); Snd.alarmAt = null; UI.goal(''); Land.cell.open = Land.gate.open = 0; },
  update(dt) {
    const P = G.player, J = World.spots.jail; if (this.gt > 0 && (this.gt -= dt) <= 0) Land.cell.open = Land.gate.open = 0;
    if (!this.on) { if ((this.inv || this.look) && !Law.stars && !P.dead) { const had = this.inv; this.giveBack(1); if (had) UI.toast('Rıza silahlarını emanetten çıkarttı', 'good'); } return; }
    if (P.dead || this.lv) return; this.patrol(dt); const A = (x, z, r, n, f, pri = 2, c = [.3, .9, 1.3]) => Game.act({ x, z, y: J.y, r, n, f, pri, c });
    if (this.on === 1) {
      this.left -= dt * (this.bed ? 6 : 1); if (this.left <= 0) return this.out('SERBESTSİN', 'Cezan bitti');
      if (this.bed) { const I = G.in; if (hypot(I.mx, I.my) > .3) return this.sleep(0); Game.act({ x: P.p.x, z: P.p.z, y: P.p.y, r: 1, n: 'Kalk', hid: 1, pri: 5, f: () => this.sleep(0) }); return; }
      A(J.cell[0] - .9, J.cell[1] - .8, 1.15, 'Uyu: süre hızlanır', () => this.sleep(1)); if (this.key) A(J.cdoor[0], J.cdoor[1] - .9, 1.5, 'Hücre kapısını aç ve kaç', () => this.open(), 6, [1.4, 1, .2]);
      else { const g = this.g; if (g && dist2(g.p.x, g.p.z, P.p.x, P.p.z) < 2.6) Game.act({ x: P.p.x, z: P.p.z, y: P.p.y, r: 1, n: this.back ? 'Anahtarı çal' : 'Gardiyan sana bakıyor…', hid: 1, pri: 5, f: () => this.steal() }); else A(J.cdoor[0] + .5, J.cdoor[1] - .9, 1.2, 'Kefalet öde: ' + TL(this.cost), () => { if (P.money < this.cost) return UI.toast('Paran yetmiyor', 'warn'); Game.cash(-this.cost); Snd.ui('cash'); this.out('SERBESTSİN', 'Kefalet ödendi: ' + TL(this.cost)); }); }
      return;
    }
    this.esc += dt; if (!this.alarm) { let s = this.esc > 16; for (const p of G.peds) if (p.cop && p !== this.g && p.st !== 'dead' && dist2(p.p.x, p.p.z, P.p.x, P.p.z) < 13 && Law.los(p.p.x, p.p.y + 1.5, p.p.z)) s = true; if (s) this.ring(); }
    const lx = J.door[0] - 4.4, lz = J.door[1] - 1.6; if (this.inv) A(lx, lz, 1.7, 'Emanetten silahlarını al', () => { this.giveBack(); this.got = 1; }, 4, [1.4, 1, .2]); if (!Land.gate.open) A(J.gate[0] + 7.6, J.gate[1] - 2.2, 1.9, 'Ana kapıyı aç', () => { Land.gate.open = 1; Snd.door(); this.ring(); }, 4, [1.4, 1, .2]);
    if (!Missions.cur) UI.goal(this.inv && rin(P.p.x, P.p.z, J.door[0] - 88, J.door[0], J.door[1] - 9, J.door[1] + 9) > 0 ? 'Koridorun sonundaki emanet dolabına git' : Land.gate.open ? 'Kapıdan çık!' : 'Avluyu geç, ana kapının yanındaki kolu çek'); if (rin(P.p.x, P.p.z, ...PRISON) < 5) this.free();
  },
};
