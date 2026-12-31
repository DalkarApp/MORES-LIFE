// ---------- Grafik Gösterisi: 12 teknik, oyunun kendi haritasında ve motorunda canlı ----------
const mixA = (A, B, k) => A.map((a, i) => a + (B[i] - a) * k), glide = k => k + (smooth(0, 1, k) - k) * .7;
const tnum = n => round(n).toLocaleString('tr-TR'), dnum = (n, d = 1) => n.toFixed(d).replace('.', ',').replace('-', '−');
const HPX = [-2060, 1612, PI / 2]; // yüksek poligon sahnesi: pist başı
const Show = {
  on: 0, i: 0, t: 0, pz: 0, fin: 0, sw: 0, s: null, V: [], fo: null, fr: 10, C: [0, 60, 0, 0, 40, 100, 55], K: null,
  init() {
    const D = $('show'); this.b = {}; for (const e of D.querySelectorAll('[data-sh]')) { const k = e.dataset.sh; this.b[k] = e; e.addEventListener('click', () => { Snd.start(); Snd.ui('click'); this.act(k); e.blur(); }); }
    this.S.forEach((s, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', `${i + 1}. sahne: ${s.n}`); b.append(document.createElement('i')); b.addEventListener('click', () => { Snd.start(); this.go(i); b.blur(); }); $('shq').append(b); }); this.q = [...$('shq').querySelectorAll('i')]; this.ico();
  },
  ico() { this.b.pz.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[this.pz ? 'play' : 'pause']}</svg>`; this.b.pz.setAttribute('aria-label', this.pz ? 'Sürdür' : 'Duraklat'); },
  act(k) { if (k === 'close') this.stop(); else if (k === 'pz') { if (this.fin) return; this.pz = this.pz ? 0 : 1; this.ico(); } else this.go((this.i + (k === 'next' ? 1 : 11)) % 12); },
  key(c) { const k = { ArrowRight: 'next', KeyD: 'next', ArrowLeft: 'prev', KeyA: 'prev', Space: 'pz', KeyP: 'pz', Escape: 'close' }[c]; if (k && !(this.fin && k === 'pz')) this.act(k); },
  start(i = 0) { if (this.on || this.sw) return; this.sw = 1; UI.el.menu.classList.remove('on'); UI.mode('show'); if (IS_TOUCH && Opt.fs) View.full(true); UI.fade(() => this.begin(i)); },
  begin(i) { this.K = { h: Sky.hour, sp: Sky.speed, d: Sky.day, k: Weather.k, t: Weather.t, p: G.player.p.clone() }; this.on = 1; this.sw = this.pz = 0; this.ico(); this.enter(i); },
  go(i) { if (this.pz) { this.pz = 0; this.ico(); } this.nx = i; if (this.sw) return; this.sw = 1; UI.fade(() => { this.sw = 0; if (this.on) this.enter(this.nx); }); },
  stop(f) { if (!this.on) return; this.sw = 1; this.pz = 0; UI.fade(() => { const K = this.K; this.leave(); this.on = this.sw = 0; this.s = null; $('show').className = 'scr'; Sky.hour = K.h; Sky.speed = K.sp; Sky.day = K.d; Weather.set(K.k, true); Weather.t = K.t; G.player.p.copy(K.p); this.cut(); f ? f() : UI.title(); }); },
  cut() { Post.cut = 3; Traffic.first = Peds.first = 1; Game.first = 1; Vis.t = 0; Field.t = 0; Sky.farT = 0; Vol.fog(0); },
  leave() { for (const v of this.V) Traffic.rm(v); this.V.length = 0; if (this.hp) for (const o of this.hp.L) o.visible = false; U.uRise.value.set(0, 0, 0, 0); U.uShO.value = U.uPbr.value = 0; Post.u.uWp.value = 0; U.uCkp.value.w = 0; Vol.fk = 1; Water.am = 1; Water.sa = 9; this.fo = null; },
  enter(i) {
    this.leave(); const s = this.s = this.S[this.i = i], D = $('show'); this.t = this.fin = 0; Sky.speed = 0; Sky.hour = s.h; { const w = Weather.T[s.w || 'acik'], c = w.c; w.c = s.cv ?? c; Weather.set(s.w || 'acik', true); w.c = c; } Weather.t = 1e9; Vol.fk = s.fk ?? 1; G.player.p.set(s.pp[0], 3, s.pp[1]); this.cut(); s.init && s.init(); s.up && s.up(0, 0, 0); this.C = s.cam(0, 0); Cam.fov = this.C[6];
    $('shn').textContent = `${i + 1} / 12`; $('sht').textContent = s.n; $('shp').textContent = s.tr; $('shw').textContent = s.wh; this.rl = null; this.rT = 0; this.read(0, 0); D.className = 'scr on' + (s.cmp ? ' cmp' : ''); if (s.cmp) { $('shla').textContent = s.cmp[0]; $('shlb').textContent = s.cmp[1]; } void D.offsetWidth; D.classList.add('in'); this.q.forEach((e, j) => { e.style.transform = `scaleX(${j < i ? 1 : 0})`; });
  },
  read(t, k) { const r = this.s.rd ? this.s.rd(t, k) : ''; if (r !== this.rl) { this.rl = r; $('shr').textContent = r; } },
  tick(dt) {
    const s = this.s; if (!s) return; this.t += dt; const t = this.t, k = sat(t / s.d); s.up && s.up(t, k, dt); this.C = s.cam(t, k); this.q[this.i].style.transform = `scaleX(${k.toFixed(3)})`; if ((this.rT -= dt) <= 0) { this.rT = .1; this.read(t, k); }
    if (t >= s.d && !this.sw && !this.fin) { if (this.i < 11) this.go(this.i + 1); else this.end(); }
  },
  cam() { return this.C; },
  end() {
    this.fin = 1; $('show').classList.add('fin'); const h = UI.h.bind(UI), m = $('she').querySelector('.ml'), sv = Game.load(); m.replaceChildren(h('button', { on: () => this.stop(() => Game.start(!!sv)) }, sv ? 'Oyuna devam et' : 'Oyna'), h('button', { on: () => this.go(0) }, 'Baştan izle'), h('button', { on: () => this.stop() }, 'Ana menü')); if (Input.last !== 'touch') m.firstChild.focus({ preventScroll: true });
  },
  // karşılaştırma çizgisi: x = ekranın solundan 0-1
  wipe(x) { $('show').style.setProperty('--x', (x * 100).toFixed(2) + '%'); return x; },
  put(id, x, z, yaw, col, y) { const v = new Vehicle(id, x, (y ?? World.ground(x, z, 1e9)) + .03, z, yaw, col); v.basis(); v.keep = 1; this.V.push(v); return Traffic.add(v); },
  // ---- senaryolu jet: hız ve dönüş oranından yatış, G ve hücum açısı
  jet(x, y, z, h, V) { const v = this.put('savas', x, z, h, undefined, y); v.gr = v.gW = v.rotor = 1; v.lev = .9; v.ab = 0; this.j = { v, x, y, z, h, V }; this.fly(0, V, 0); this.fo = new V3(x, y, z); this.fr = v.t.L * .56; return v; },
  fly(dt, V, om, cl = 0) {
    const j = this.j, v = j.v; j.V = V; j.h += om * dt; const c = cos(cl), fx = sin(j.h) * c, fy = sin(cl), fz = cos(j.h) * c; j.x += fx * V * dt; j.y += fy * V * dt; j.z += fz * V * dt;
    const a = V * om, F = _a.set(fx, fy, fz), L = _b.set(cos(j.h) * a, GRAV, -sin(j.h) * a), G1 = L.length() / GRAV; L.addScaledVector(F, -L.dot(F)).normalize(); const X = _c.crossVectors(L, F).normalize(); _m4.makeBasis(X, L, F); v.q.setFromRotationMatrix(_m4).multiply(_q1.setFromAxisAngle(_d.set(1, 0, 0), -.018 - .015 * G1));
    v.p.set(j.x, j.y, j.z); v.v.set(fx * V, fy * V, fz * V); v.basis(); v.kv = v.spd = V; v.gl = G1; v.alt = j.y; this.fo && this.fo.set(j.x, j.y + 1.6, j.z);
  },
  // özneyi yazının sağına al: bakış noktasını sola kaydır
  off(C, o = .15) { const x = C[3] - C[0], z = C[5] - C[2]; C[3] += z * o; C[5] -= x * o; return C; },
  // jete göre kamera: ileri, iç yan, yukarı
  rel(a, b, c, ta = 0, tb = 0, tc = 1.8, fov = 50) { const j = this.j, s = sin(j.h), k = cos(j.h); return this.off([j.x + s * a + k * b, j.y + c, j.z + k * a - s * b, j.x + s * ta + k * tb, j.y + tc, j.z + k * ta - s * tb, fov]); },
  // ---- oyuncak uçak, tel kafes ve tarama halkası
  hpMake() {
    if (this.hp) return this.hp; const P = [], C = [], tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(...k); }, quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
    const R = [.74, .045, .035], Y = [.90, .56, .04], B = [.03, .15, .60], W = [.80, .80, .76], N = 6, K = [.025, .025, .03], ring = (z, w, h, y) => Array.from({ length: N }, (_, i) => { const a = (i + .5) / N * TAU; return [cos(a) * w, y + sin(a) * h, z]; });
    const G4 = [ring(6.1, .62, .66, 2.2), ring(2.2, 1.30, .98, 2.2), ring(-6, 1.55, .92, 2.15), ring(-8.4, 1.15, .66, 2.15)], n0 = [0, 2.08, 9.9]; for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(n0, G4[0][j], G4[0][i], Y); for (let q = 0; q < 3; q++) quad(G4[q][i], G4[q][j], G4[q + 1][j], G4[q + 1][i], q === 1 ? W : R); } for (let i = 1; i < N - 1; i++) tri(G4[3][0], G4[3][i], G4[3][i + 1], K);
    const slab = (A, B2, C2, D2, h, k) => { const u = p => [p[0] + h[0], p[1] + h[1], p[2]], d = p => [p[0] - h[0], p[1] - h[1], p[2]]; quad(u(A), u(B2), u(C2), u(D2), k); quad(d(D2), d(C2), d(B2), d(A), k); quad(u(A), d(A), d(B2), u(B2), k); quad(u(C2), d(C2), d(D2), u(D2), k); };
    for (const s of [-1, 1]) { slab([s * 1.2, 2.1, 2.6], [s * 6.2, 2.05, -2.3], [s * 6.2, 2.05, -4.3], [s * 1.2, 2.1, -5.0], [0, .10], B); slab([s * 1.2, 2.05, -5.0], [s * 3.4, 2.02, -6.9], [s * 3.4, 2.02, -8.7], [s * 1.2, 2.05, -8.3], [0, .09], B); slab([s * 1.0, 2.6, -3.4], [s * 2.2, 5.1, -6.3], [s * 2.2, 5.1, -7.6], [s * 1.0, 2.6, -7.2], [.08, 0], Y); }
    { const a = [0, 3.62, 3.9], q = [[.55, 2.95, 5.3], [.62, 2.95, 2.4], [-.62, 2.95, 2.4], [-.55, 2.95, 5.3]]; for (let i = 0; i < 4; i++) tri(a, q[i], q[(i + 1) % 4], K); }
    for (const [x, z, r] of [[0, 4.85, .36], [1.42, -1.75, .42], [-1.42, -1.75, .42]]) { const w = .14, L = [[-r, 0], [0, r], [r, 0], [0, -r]].map(([u, v]) => [r + v, z + u]); for (const e of [-w, w]) { const q = L.map(([y, zz]) => [x + e, y, zz]); quad(q[0], q[1], q[2], q[3], K); } for (let i = 0; i < 4; i++) { const m = L[i], n = L[(i + 1) % 4]; quad([x - w, m[0], m[1]], [x + w, m[0], m[1]], [x + w, n[0], n[1]], [x - w, n[0], n[1]], K); } quad([x - .05, r + .1, z], [x + .05, r + .1, z], [x + .05, 1.7, z], [x - .05, 1.7, z], W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const uC = { value: 99 }, u = { uB: { value: new V2(99, 99) }, uA: { value: 1 } }, add = { transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
    const toy = new THREE.Mesh(g, mlMat({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }, { key: 'toy', snow: 0, uniforms: { uToy: uC }, vPars: 'varying float vTz;\n', vPos: 'vTz=position.z;', fPars: 'varying float vTz; uniform float uToy;\n', fColor: 'if(vTz>uToy) discard;', fRough: 'roughnessFactor=.42; metalnessFactor=0.;' })); toy.castShadow = toy.receiveShadow = true;
    const wire = new THREE.Mesh(VT.savas.geo, new THREE.ShaderMaterial({ ...add, wireframe: true, uniforms: u, vertexShader: 'varying float vZ; void main(){ vZ=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec2 uB; uniform float uA; varying float vZ; void main(){ float k=smoothstep(uB.x-.05,uB.x+.10,vZ)*smoothstep(uB.y+1.6,uB.y-.4,vZ); if(k<.01) discard; gl_FragColor=vec4(mix(vec3(.10,.75,1.),vec3(.85,1.,1.),smoothstep(uB.x+.9,uB.x,vZ))*k*uA,1.); }' }));
    const ringG = new THREE.TorusGeometry(1, .012, 6, 90), rm = new THREE.ShaderMaterial({ ...add, uniforms: { uA: u.uA }, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor=vec4(vec3(.35,.95,1.)*uA*2.4,1.); }' }), rg = new THREE.Mesh(ringG, rm);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 60), new THREE.ShaderMaterial({ ...add, uniforms: { uA: u.uA }, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uA; varying vec2 vQ; void main(){ float r=length(vQ); gl_FragColor=vec4(vec3(.08,.55,.8)*uA*(.05+.32*pow(r,7.)),1.); }' }));
    const L = [toy, wire, rg, disc]; for (const o of L) { o.frustumCulled = false; o.visible = false; scene.add(o); if (o !== toy) { o.renderOrder = 947; Post.fxLayer(o); } } return this.hp = { L, toy, wire, rg, disc, uC, u, n: P.length / 9 };
  },
  // bina dalgasının her binaya varış süresi: gölgelendiricideki mlCap ile aynı
  bldT() { if (this.bt) return this.bt; const b = World.bx, a = new Float32Array(b.length / 2); for (let i = 0; i < a.length; i++) { const x = b[i * 2], z = b[i * 2 + 1]; a[i] = sqrt(dist2(x, z, CORE[0], CORE[1])) * .062 + .22 * (sin(x * .023 + 1) * sin(z * .019) + 1); } return this.bt = a.sort(); },
  S: [
    { n: 'Displacement', tr: 'Düz zemini tepelere çevirir', wh: 'Oyunda: dağlar, vadiler ve yamaçlar', d: 11, h: 16.4, pp: [-1180, -1500],
      up(t) { const k = smooth(1.7, 7, t), q = smooth(.1, .8, t) * (1 - smooth(7.2, 9, t)); U.uRise.value.set(k < 1 || q > .003 ? 2 : 0, k, q * .9 / Sky.expo, 0); U.uShO.value = 1 - smooth(7, 8.4, t); },
      cam: (t, k) => mixA([-1150, 170, -1450, -1500, 120, -1800, 60], [-1030, 235, -1530, -1500, 190, -1800, 60], glide(k)), rd: t => `Zirve ${tnum(lerp(6, World.terrain(PEAK[0], PEAK[1]), smooth(1.7, 7, t)))} m` },
    { n: 'High-poly mesh', tr: 'Oyuncak uçağı gerçek jete çevirir', wh: 'Oyunda: havalimanı ve hava üssündeki Yıldırım F-9', d: 11.5, h: 8.3, pp: [HPX[0], HPX[1]],
      init() { const H = Show.hpMake(), y = World.ground(HPX[0], HPX[1], 1e9) + .03; Show.hy = y; Show.hv = null; for (const o of [H.toy, H.wire, H.rg, H.disc]) { o.position.set(HPX[0], y, HPX[1]); o.rotation.set(0, HPX[2], 0); } },
      up(t) { const H = Show.hp, k = (t - 2.6) / 4.4, s = lerp(10.6, -11.6, k), c = s + 2.6; H.toy.visible = k < 1; H.uC.value = k > 0 ? s : 99; const on = k > 0 && k < 1.02 || t < .3; H.wire.visible = H.rg.visible = H.disc.visible = on; if (k > 0 && !Show.hv) { Show.hv = Show.put('savas', HPX[0], HPX[1], HPX[2], undefined, Show.hy - .03); } if (on) { H.u.uB.value.set(s, c); H.u.uA.value = k > 0 ? .55 / Sky.expo * smooth(1.02, .94, k) : 0; const z = clamp(s, -9.4, 10.4), w = 7.2; for (const o of [H.rg, H.disc]) { o.position.set(HPX[0] + sin(HPX[2]) * z, Show.hy + 2.5, HPX[1] + cos(HPX[2]) * z); o.scale.set(w, 3.4, 1); } } U.uCkp.value.set(HPX[0], Show.hy, HPX[1], k > 0 && k < 1.06 ? 2 : 0); U.uCkb.value.set(0, k >= 1 ? -99 : c, 0, 0); },
      cam(t, k) { const a = HPX[2] + .62 - k * 1.9, r = lerp(17.5, 14.5, glide(k)); return Show.off([HPX[0] + sin(a) * r, Show.hy + lerp(3.4, 5.6, k), HPX[1] + cos(a) * r, HPX[0], Show.hy + 1.5, HPX[1], 56], .17); },
      rd: t => { const n = Show.hp.n, g = VT.savas.geo, m = (g.index ? g.index.count : g.attributes.position.count) / 3; return `${tnum(lerp(n, m, smooth(2.6, 7, t)))} üçgen`; } },
    { n: 'Procedural generation', tr: 'Binlerce binayı dizer', wh: 'Oyunda: Mores şehri, Yeni Mores ve bütün kasabalar', d: 12, h: 10.4, pp: [285, -60],
      up(t) { const q = max(0, t - 1); U.uRise.value.set(t < 11 ? 1 : 0, q, CORE[0], CORE[1]); U.uShO.value = 1 - smooth(9, 10.6, t); },
      cam: (t, k) => mixA([780, 430, 1010, 250, 20, -60, 60], [620, 205, 640, 235, 62, -90, 60], glide(k)), rd(t) { const a = Show.bldT(), q = t - 1; let l = 0, h = a.length; while (l < h) { const m = (l + h) >> 1; if (a[m] < q) l = m + 1; else h = m; } return `${tnum(l)} bina`; } },
    { n: 'PBR', tr: 'Metali metal, camı cam yapar', wh: 'Oyunda: bütün araçlar, kuleler ve silahlar', d: 11, h: 9.6, cv: .14, pp: [262, 26], cmp: ['PBR kapalı', 'PBR açık'],
      init() { Show.put('super', 266.1, 17, .30, 0x0a2c86); Show.put('coupe', 271.4, 13.4, .16, 0xaab0b6); },
      up(t) { const x = 1 - .36 * smooth(1.6, 4, t) - .64 * smooth(7, 9.6, t); U.uPbr.value = Show.wipe(x) * Post.w; },
      cam: (t, k) => mixA([261.6, 4.0, 24.6, 268.6, 6.4, -6, 47], [264.4, 4.2, 25.2, 268.4, 6.3, -6, 47], glide(k)) },
    { n: 'Gerstner waves', tr: 'Boğaz’ı dalgalandırır', wh: 'Oyunda: Boğaz ve açık deniz, fırtınada daha da kabarır', d: 11, h: 9.2, w: 'parcali', fk: 0, pp: [2705, -3564],
      init() { Show.yt = Show.put('yat', 2668, -3636, 1.15, undefined, 0); },
      up(t, k, dt) { Water.sea = Water.seaT = .86; Water.am = lerp(.03, 1.25, smooth(1, 7.5, t)); Water.amps(); const v = Show.yt, T = U.uTime.value, h = 1.15, V = 3.4, f = [sin(h), cos(h)], p = v.p; p.x += f[0] * V * dt; p.z += f[1] * V * dt; const L = v.t.L, a = Water.h(p.x + f[0] * L * .3, p.z + f[1] * L * .3, T), b = Water.h(p.x - f[0] * L * .3, p.z - f[1] * L * .3, T), c = Water.h(p.x + f[1] * 3, p.z - f[0] * 3, T), d = Water.h(p.x - f[1] * 3, p.z + f[0] * 3, T); p.y = (a + b) * .4; v.q.setFromAxisAngle(UP, h).multiply(_q1.setFromAxisAngle(_a.set(1, 0, 0), -atan2(a - b, L * .6) * .9)).multiply(_q2.setFromAxisAngle(_a.set(0, 0, 1), atan2(c - d, 6) * .35)); v.basis(); v.kv = v.spd = V; v.v.set(f[0] * V, 0, f[1] * V); },
      cam(t, k) { const C = mixA([2712, 3.3, -3562, 2580, 10.5, -3745, 58], [2702, 3.7, -3566, 2600, 10.5, -3752, 58], glide(k)), y = Water.h(C[0], C[2], U.uTime.value); C[1] += y * .82; C[4] += y * .5; return C; },
      rd() { let a = 9, b = -9; const T = U.uTime.value; for (let i = 0; i < 60; i++) { const y = Water.h(2620 + (i % 10) * 9, -3580 - floor(i / 10) * 11, T); a = min(a, y); b = max(b, y); } Show.wv = Show.t < .2 ? b - a : lerp(Show.wv, b - a, .16); return `Dalga yüksekliği ${dnum(Show.wv)} m`; } },
    { n: 'Atmospheric scattering', tr: 'Güneşi doğurur', wh: 'Oyunda: her sabah saat 6’da', d: 12, h: 5.35, pp: [1830, 300],
      up(t, k, dt) { Sky.hour = 5.35 + 1.75 * pow(k, .92); if ((this.e = (this.e || 0) + dt) > 1.6) { this.e = 0; Sky.envT = 9; } },
      cam: (t, k) => mixA([1960, 14, 900, 2060, 17.5, 863, 58], [1960, 12, 860, 2060, 15.5, 838, 58], glide(k)), rd: () => { const m = floor(Sky.hour * 60 + .5); return `Saat ${String(floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')} · Güneş ${dnum(asin(clamp(Sky.sunDir.y, -1, 1)) * 57.2958)}°`; } },
    { n: 'Volumetric clouds', tr: 'Gökyüzünü bulutla doldurur', wh: 'Oyunda: uçakla içinden geçebilirsin', d: 13, h: 9.4, w: 'parcali', cv: .04, pp: [300, 1200],
      up(t) { Sky.cover = Sky.coverT = lerp(.04, .52, smooth(.6, 5.6, t)); },
      cam(t) { const k = smooth(5.2, 12.6, t); return mixA([300, 300, 1200, 100, 372, 300, 64], [300, 2950, 1200, 60, 2790, 300, 64], k); }, rd: () => `Bulut örtüsü %${round(Sky.cover * 100)} · ${tnum(Show.C[1])} m` },
    { n: 'Wingtip vortices', tr: 'Kanat uçlarından iz bırakır', wh: 'Oyunda: jetle sert dön', d: 10.5, h: 16.2, w: 'parcali', pp: [1900, 0],
      init() { Show.jet(2300, 420, 900, PI, 205); },
      up(t, k, dt) { Show.j.v.lev = 1; Show.fly(dt, 205, .33 * smooth(.6, 2.2, t)); },
      cam: (t, k) => Show.rel(lerp(-25, 22, glide(k)), lerp(12, 15.5, glide(k)) + 4.5 * sin(k * PI), lerp(6, 3, k), lerp(-3, -15, glide(k)), lerp(0, -4.5, k), 1.3, 56), rd: () => `${dnum(Show.j.v.gl)} G` },
    { n: 'Vapor cone', tr: 'Ses duvarında buhar patlatır', wh: 'Oyunda: jetle 1.224 km/sa hızı geç', d: 10.5, h: 15.6, pp: [1800, 0],
      init() { Show.jet(2035, 24, 1650, PI, 306); },
      up(t, k, dt) { const M = lerp(.90, 1.045, smooth(.2, 9.6, t)); Show.j.v.lev = 1; Show.j.v.ab = smooth(.2, 1.2, t); Show.fly(dt, M * MACH, 0); },
      cam: (t, k) => Show.rel(lerp(13, -7, glide(k)), lerp(-21, -24, k), lerp(3.4, 5, k), lerp(1, -1, k), 0, 2.2, 52), rd: () => `Mach ${dnum(Show.j.V / MACH, 2)} · ${tnum(Show.j.V * 3.6)} km/sa` },
    { n: 'Shock diamonds', tr: 'Motorun alevini ateşler', wh: 'Oyunda: jette Boşluk tuşunu ya da GAZ düğmesini basılı tut', d: 10.5, h: 17.95, w: 'parcali', pp: [1800, 300],
      init() { Show.jet(4300, 170, 330, -PI / 2, 215); },
      up(t, k, dt) { const a = smooth(1.2, 2.2, t); Show.j.v.lev = lerp(.75, 1, a); Show.j.v.ab = a; Show.fly(dt, 215 + 45 * smooth(1.5, 8, t), .02 * sin(t * .5), .035); },
      cam: (t, k) => Show.rel(lerp(-12, -25, glide(k)), lerp(12.5, 6.5, glide(k)), lerp(2.2, 5.4, k), lerp(-8, 3, glide(k)), 0, 2.1, 48), rd: () => `Art yakıcı %${round(Show.j.v.ab * 100)}` },
    { n: 'Volumetric fog', tr: 'Köprüyü sise gömer', wh: 'Oyunda: sabahları Boğaz Köprüsü', d: 11.5, h: 7.1, pp: [3300, -3420],
      up(t) { Vol.fk = smooth(.8, 7.5, t) * 1.15; Vol.fog(0); },
      cam: (t, k) => mixA([3318, 90, -3404, 2600, 52, -3782, 52], [3286, 103, -3432, 2600, 47, -3780, 52], glide(k)), rd: () => `Sis %${round(sat(Vol.fk / 1.15) * 100)}` },
    { n: 'ACES tone mapping', tr: 'Oyunu filme çevirir', wh: 'Oyunda: her karede açık', d: 12, h: 17.8, w: 'parcali', fk: .25, pp: [1100, 0], cmp: ['ACES kapalı', 'ACES açık'],
      up(t) { Post.u.uWp.value = Show.wipe(1 - .5 * smooth(1.6, 4, t) - .5 * smooth(7.4, 10, t)); },
      cam: (t, k) => mixA([1262, 58, -112, 400, 92, 6, 52], [1206, 46, -96, 400, 92, 10, 52], glide(k)) },
  ],
};
