// ---------- Harita verisi: arazi yüksekliği, yol ağı, bloklar, bölgeler ----------
const HALF = 3072, HC = 12, HN = 513, SEA = 0, CITY_Y = 3, CURB = .16;
const COLS = [-900, -770, -640, -520, -400, -280, -160, -40, 90, 220, 350, 480, 610, 730, 850];
const ROWS = [-1000, -880, -750, -630, -500, -380, -250, -120, 0, 120, 240, 370, 500, 620, 740, 870, 1000, 1130, 1260, 1390, 1520, 1650, 1780, 1900];
const AVX = new Set([-400, 90, 480, 850]), AVZ = new Set([-500, 120, 740, 1260]);
const ICOLS = [1580, 1690, 1800], IROWS = [];
{ const A = [-1700, -500, 120, 1260, 1700]; for (let i = 0; i < 4; i++) { const n = round((A[i + 1] - A[i]) / 117); for (let k = 0; k < n; k++) IROWS.push(round(lerp(A[i], A[i + 1], k / n))); } IROWS.push(1700); }
const CX0 = -911, CX1 = 905, CZ0 = -1011, CZ1 = 1960, IX0 = 1540, IX1 = 1812, IZ0 = -1760, IZ1 = 1760;
const CORE = [285, -60];
const rin = (x, z, x0, x1, z0, z1) => min(x - x0, x1 - x, z - z0, z1 - z);
const AIR = [-2260, -1130, 990, 1760], TOWN = [-190, 310, -2090, -1620];
const PEAK = [-1500, -1800];
// Özel büyük alanlar (bloklar birleşir)
const SUPERS = [
  { id: 'park', x0: -400, x1: 90, z0: 240, z1: 620 }, { id: 'stadium', x0: 480, x1: 730, z0: -1000, z1: -750 },
  { id: 'mall', x0: -640, x1: -400, z0: -120, z1: 120 }, { id: 'port', x0: 610, x1: 850, z0: 1520, z1: 1900 },
  { id: 'plaza', x0: 220, x1: 350, z0: -120, z1: 120 }, { id: 'school', x0: -770, x1: -520, z0: 870, z1: 1000 },
];
const ONES = { hospital: [-160, -40, 0, 120], police: [350, 480, 240, 370], gun: [90, 220, 370, 500], garage: [-520, -400, -380, -250], safe: [1690, 1800, -4, 120], dealer: [90, 220, -500, -380], fire: [-280, -160, 740, 870] };

const World = {
  H: new Float32Array(HN * HN), HR: new Float32Array(HN * HN), nodes: [], edges: [], blocks: [], cols: [], lamps: [], signals: [], spots: {}, parks: [], park: [],
  rawH(x, z) {
    const n = (fbm(x / 420 + 11, z / 420 + 5, 4) - .5) * 300 + (fbm(x / 90, z / 90, 2) - .5) * 26;
    const dA = rin(x, z, -2720, -700, -2720, 2280) + n, dC = rin(x, z, -2500, 872, -2720, -880) + min(n, 40), dB = rin(x, z, -1050, CX1, CZ0 - 60, CZ1);
    const nat = max(dA, dC); let h = nat > 0 ? 3 * smooth(0, 60, nat) + .02 : max(-16, nat * .11);
    const w = smooth(70, 480, -rin(x, z, CX0, CX1, CZ0, CZ1)) * smooth(30, 340, nat);
    if (w > 0) {
      const wd = lerp(.32, 1, smooth(-500, -1050, z)) * (z > -300 ? smooth(1900, -200, z) * .8 + .2 : 1);
      const dm = hypot(x - PEAK[0], z - PEAK[1]), rg = 1 - abs(fbm(x / 260 + 3, z / 260 + 8, 4) * 2 - 1);
      h += w * (fbm(x / 620 + 40, z / 620, 4) * 62 * wd + 215 * exp(-(dm * dm) / (2 * 470 * 470)) * (.62 + .55 * rg) + rg * rg * 34 * smooth(1400, 500, dm));
    }
    const lk = hypot((x + 1880) / 1.35, z + 60); if (lk < 260) h = lerp(-4.5, h, smooth(110, 235, lk + (fbm(x / 60, z / 60, 2) - .5) * 50));
    const fl = (r, y, b) => { const d = rin(x, z, r[0], r[1], r[2], r[3]); if (d > -b) h = lerp(h, y, smooth(-b, 0, d)); };
    fl(AIR, 5, 150); fl(TOWN, 12, 170);
    if (dB > -14) h = max(h, lerp(-9, CITY_Y, smooth(-13, -1, dB)));
    const dI = rin(x, z, IX0 - 6, 1822, IZ0 - 30, IZ1 + 30);
    if (dI > -260) { const e = x - 1816; let q = dI > 0 && e < 0 ? CITY_Y : -9; if (e >= 0 && z > IZ0 - 60 && z < IZ1 + 60) q = lerp(2.75, -9, pow(sat(e / 210), .92)); else if (dI <= 0) q = lerp(CITY_Y, -9, smooth(0, z < IZ0 || z > IZ1 ? 90 : 12, -dI)); h = max(h, q); }
    return h;
  },
  hAt(A, x, z) { const u = clamp((x + HALF) / HC, 0, HN - 1.001), v = clamp((z + HALF) / HC, 0, HN - 1.001), i = floor(u), j = floor(v), f = u - i, g = v - j, k = j * HN + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + HN] * (1 - f) + A[k + HN + 1] * f) * g; },
  node(x, z, o = {}) { const n = Object.assign({ id: this.nodes.length, x, z, y: CITY_Y, e: [], city: false }, o); this.nodes.push(n); return n; },
  edge(a, b, type, pts) {
    const T = { street: [6, [1.95], 4.9], avenue: [10.4, [2.95, 6.25], 9.15], highway: [8.6, [2.3, 5.9], 0], country: [4.7, [2.2], 0], bridge: [10.4, [2.95, 6.25], 0] }[type];
    const e = { id: this.edges.length, a: a.id, b: b.id, type, hw: T[0], lanes: T[1], parkO: T[2], pts: pts || [[a.x, a.y, a.z], [b.x, b.y, b.z]], city: !pts, cum: [0] };
    for (let i = 1; i < e.pts.length; i++) e.cum.push(e.cum[i - 1] + hypot(e.pts[i][0] - e.pts[i - 1][0], e.pts[i][2] - e.pts[i - 1][2]));
    e.len = e.cum[e.cum.length - 1]; e.ta = e.tb = 0; this.edges.push(e); a.e.push(e.id); b.e.push(e.id); return e;
  },
  at(e, s, o) { // yol üzerindeki nokta + yön
    const P = e.pts, C = e.cum; let i = 1; if (P.length > 2) { let l = 1, r = C.length - 1; while (l < r) { const m = (l + r) >> 1; if (C[m] < s) l = m + 1; else r = m; } i = l; }
    const a = P[i - 1], b = P[i], L = C[i] - C[i - 1] || 1, t = clamp((s - C[i - 1]) / L, 0, 1); o.x = lerp(a[0], b[0], t); o.y = lerp(a[1], b[1], t); o.z = lerp(a[2], b[2], t); o.dx = (b[0] - a[0]) / L; o.dz = (b[2] - a[2]) / L; o.dy = (b[1] - a[1]) / L; return o;
  },
  other(e, n) { return e.a === n ? e.b : e.a; },
  superOf(x, z) { for (const s of SUPERS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return s.id; return null; },
  zone(x, z) {
    if (x > 1500) return x > 1815 ? 'beach' : z > 700 ? 'condo' : 'deco';
    if (x > CX0 && z > CZ0 && z < CZ1) { const r = dist2(x, z, ...CORE); if (r < 420) return 'downtown'; if (z > 1260 && x > 220) return 'industrial'; if (r < 760) return 'midtown'; if (x < -520 || z > 870 || z < -630) return 'residential'; return 'midtown'; }
    if (rin(x, z, ...AIR) > -20) return 'airport'; if (rin(x, z, ...TOWN) > -40) return 'town'; return 'country';
  },
  zoneName(x, z) {
    const n = { downtown: 'Mores Merkez', midtown: x < 0 ? 'Batı Yakası' : 'Orta Şehir', residential: z < -600 ? 'Kuzey Bahçeler' : z > 850 ? 'Güney Mahalle' : 'Gardenya', industrial: 'Liman Bölgesi', deco: 'Mores Sahili', condo: 'Altın Kum', beach: 'Uzun Plaj', airport: 'Mores Havalimanı', town: 'Çamlık Kasabası' }[this.zone(x, z)];
    if (n) return n; if (x > 905) return 'Mores Körfezi'; if (dist2(x, z, ...PEAK) < 700) return 'Kartal Tepe'; if (z < -1000) return 'Kuzey Ormanı'; return z > 700 ? 'Mangrov' : 'Yeşil Ova';
  },
  streetName(e) {
    if (!e) return ''; const a = this.nodes[e.a], b = this.nodes[e.b]; if (e.type === 'bridge') return ['Kuzey Köprüsü', 'Güneş Köprüsü', 'Güney Köprüsü'][a.z < 0 ? 0 : a.z < 700 ? 1 : 2]; if (e.type === 'highway') return 'Çevre Yolu'; if (e.type === 'country') return 'Tepe Yolu';
    const V = a.x === b.x, S = ['Lale', 'Yasemin', 'Mercan', 'Turunç', 'Fener', 'Yıldız', 'Nergis', 'Martı', 'İncir', 'Menekşe', 'Poyraz', 'Zeytin', 'Defne', 'Akasya', 'Sümbül', 'Ihlamur', 'Kiraz', 'Mimoza', 'Pınar', 'Çınar', 'Lodos', 'Meltem', 'Safir', 'Kumru'];
    if (a.x > 1500) return V ? ['Körfez Yolu', 'Flamingo Cd.', 'Okyanus Cd.'][ICOLS.indexOf(a.x)] || 'Ada Yolu' : S[(IROWS.indexOf(a.z) + 24) % 24] + ' Sk.';
    if (V) { const i = COLS.indexOf(a.x); return i < 0 ? 'Çamlık Cd.' : AVX.has(a.x) ? ['Palmiye Bulvarı', 'Atlas Bulvarı', 'Merkez Bulvarı', 'Sahil Bulvarı'][[...AVX].indexOf(a.x)] : (i + 1) + '. Cadde'; }
    const i = ROWS.indexOf(a.z); return i < 0 ? 'Kasaba Sk.' : AVZ.has(a.z) ? ['Kuzey Bulvarı', 'Güneş Bulvarı', 'Barış Bulvarı', 'Liman Bulvarı'][[...AVZ].indexOf(a.z)] : S[i] + ' Sk.';
  },
  gen() {
    const H = this.H; for (let j = 0, k = 0; j < HN; j++) for (let i = 0; i < HN; i++, k++) H[k] = this.rawH(i * HC - HALF, j * HC - HALF);
    // --- şehir ızgarası
    const grid = (X, Z, cfg) => {
      const N = {}; for (const x of X) for (const z of Z) { let inside = false; for (const s of SUPERS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) inside = true; if (!inside) N[x + ',' + z] = this.node(x, z, { city: true }); }
      const link = (x0, z0, x1, z1) => { const a = N[x0 + ',' + z0], b = N[x1 + ',' + z1]; if (!a || !b) return; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; const s = this.superOf(mx, mz); if (s) return; this.edge(a, b, cfg(x0 === x1, x0 === x1 ? x0 : z0)); };
      for (let i = 0; i < X.length; i++) for (let j = 0; j < Z.length; j++) { if (i + 1 < X.length) link(X[i], Z[j], X[i + 1], Z[j]); if (j + 1 < Z.length) link(X[i], Z[j], X[i], Z[j + 1]); }
      return N;
    };
    const G = grid(COLS, ROWS, (v, c) => (v ? AVX : AVZ).has(c) ? 'avenue' : 'street');
    const I = grid(ICOLS, IROWS, (v, c) => v && c === 1690 ? 'avenue' : [-500, 120, 1260].includes(c) && !v ? 'avenue' : 'street');
    this.G = G; this.I = I;
    for (const z of [-500, 120, 1260]) { const a = G['850,' + z], b = I['1580,' + z], p = []; for (let i = 0; i <= 60; i++) { const t = i / 60; p.push([lerp(a.x, b.x, t), CITY_Y + 13 * smooth(.05, .38, t) * smooth(.95, .62, t), z]); } const e = this.edge(a, b, 'bridge', p); e.elev = true; }
    // --- kırsal yollar
    const gh = (x, z) => max(2.6, this.hAt(H, x, z)), cn = (x, z, o = {}) => { let s = 0; for (let i = 0; i < 9; i++) s += gh(x + (i % 3 - 1) * 14, z + (floor(i / 3) - 1) * 14); return this.node(x, z, Object.assign({ y: s / 9 }, o)); };
    const W1 = cn(-1950, -520), W2 = cn(-2370, 330), W3 = cn(-1420, 190), A1 = cn(-1700, 850), A2 = cn(-1480, 1060), N2 = cn(-900, -2360), N3 = cn(-2280, -1880), M1 = cn(-1480, -1640), NE = cn(800, -1560);
    const T = [[-60, -1750], [180, -1750], [180, -1960], [-60, -1960]].map(p => this.node(p[0], p[1], { y: 12, town: true })); for (let i = 0; i < 4; i++) this.edge(T[i], T[(i + 1) % 4], 'street');
    const road = (a, b, type, via) => {
      const c = new THREE.CatmullRomCurve3([[a.x, a.z], ...via, [b.x, b.z]].map(p => new V3(p[0], 0, p[1])), false, 'centripetal'), n = ceil(c.getLength() / 9), P = c.getSpacedPoints(n).map(p => [p.x, gh(p.x, p.z), p.z]);
      P[0][1] = a.y; P[n][1] = b.y; for (let k = 0; k < 46; k++) { const q = P.map(p => p[1]); for (let i = 1; i < n; i++) P[i][1] = (q[i - 1] + q[i] * 1.4 + q[i + 1]) / 3.4; }
      // eğim sınırı: tepeleri yar, çukurları doldur
      const ds = c.getLength() / n, g = max(type === 'highway' ? .085 : .125, abs(b.y - a.y) / (n * ds) * 1.12) * ds, lo = P.map(p => p[1]), up = P.map(p => p[1]);
      for (let i = 1; i <= n; i++) { lo[i] = min(lo[i], lo[i - 1] + g); up[i] = max(up[i], up[i - 1] - g); } for (let i = n - 1; i >= 0; i--) { lo[i] = min(lo[i], lo[i + 1] + g); up[i] = max(up[i], up[i + 1] - g); }
      for (let i = 0; i <= n; i++) P[i][1] = clamp((lo[i] + up[i]) / 2, max(a.y - g * i, b.y - g * (n - i)), min(a.y + g * i, b.y + g * (n - i)));
      for (let k = 0; k < 14; k++) { const q = P.map(p => p[1]); for (let i = 1; i < n; i++) P[i][1] = (q[i - 1] + q[i] * 2 + q[i + 1]) / 4; } return this.edge(a, b, type, P);
    };
    road(G['-900,-500'], W1, 'highway', [[-1090, -515], [-1330, -640], [-1650, -560]]); road(W1, W2, 'highway', [[-2230, -420], [-2420, -120]]); road(W2, A1, 'highway', [[-2330, 610], [-2060, 800]]); road(A1, G['-900,740'], 'highway', [[-1390, 850], [-1090, 755]]);
    road(A1, A2, 'country', [[-1640, 990]]); road(A2, G['-900,1130'], 'country', [[-1290, 1050], [-1060, 1120]]); road(G['-900,120'], W3, 'country', [[-1080, 125], [-1260, 215]]); road(W3, W2, 'country', [[-1600, 270], [-1900, 330], [-2150, 280]]); road(W3, A1, 'country', [[-1460, 420], [-1660, 610]]);
    road(G['-160,-1000'], T[0], 'highway', [[-165, -1130], [-240, -1330], [-80, -1560]]); road(T[1], NE, 'highway', [[330, -1745], [560, -1690]]); road(NE, G['850,-1000'], 'highway', [[930, -1420], [852, -1160]]);
    road(T[3], N2, 'highway', [[-75, -2110], [-300, -2290], [-620, -2400]]); road(N2, N3, 'highway', [[-1250, -2370], [-1760, -2400], [-2130, -2210]]); road(N3, W1, 'highway', [[-2440, -1550], [-2330, -1130], [-2050, -800]]);
    road(G['-900,-1000'], M1, 'country', [[-1010, -1040], [-1290, -1130], [-1420, -1240], [-1200, -1330], [-1010, -1390], [-1130, -1520], [-1310, -1500]]); road(M1, N2, 'country', [[-1640, -1690], [-1760, -1850], [-1560, -2020], [-1270, -2030], [-1080, -2190]]);
    // --- araziyi yola göre oy
    const wm = new Float32Array(HN * HN), hr = new Float32Array(HN * HN), dm = new Float32Array(HN * HN).fill(1e9), cap = new Float32Array(HN * HN).fill(1e9), o = {};
    for (const e of this.edges) if (!e.city && !e.elev) for (let s = 0; s <= e.len; s += 3) {
      this.at(e, s, o); const R = e.hw + 46, i0 = max(0, floor((o.x - R + HALF) / HC)), i1 = min(HN - 1, ceil((o.x + R + HALF) / HC)), j0 = max(0, floor((o.z - R + HALF) / HC)), j1 = min(HN - 1, ceil((o.z + R + HALF) / HC));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = dist2(i * HC - HALF, j * HC - HALF, o.x, o.z), k = j * HN + i; if (d < dm[k]) { dm[k] = d; wm[k] = 1 - smooth(e.hw + 13, R, d); hr[k] = o.y - .22; } if (d < e.hw + 14) { const u = abs(-(i * HC - HALF - o.x) * o.dz + (j * HC - HALF - o.z) * o.dx); if (d < u + 2.5) cap[k] = min(cap[k], o.y - .22); } }
    }
    for (let k = 0; k < H.length; k++) if (wm[k] > 0) H[k] = min(cap[k], lerp(H[k], hr[k], wm[k]));
    for (let j = 0, k = 0; j < HN; j++) for (let i = 0; i < HN; i++, k++) { const x = i * HC - HALF, z = j * HC - HALF, inC = max(rin(x, z, CX0, CX1, CZ0, CZ1), rin(x, z, IX0, IX1, IZ0, IZ1), rin(x, z, TOWN[0] + 60, TOWN[1] - 60, TOWN[2] + 60, TOWN[3] - 60)); this.HR[k] = H[k] - (inC > 5 ? .9 : inC > -13 ? .06 : 0); }
    // --- bloklar
    const cells = (X, Z, isl) => {
      const done = new Set();
      for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) {
        let x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1]; const s = this.superOf((x0 + x1) / 2, (z0 + z1) / 2); if (s) { if (done.has(s)) continue; done.add(s); const q = SUPERS.find(q => q.id === s); x0 = q.x0; x1 = q.x1; z0 = q.z0; z1 = q.z1; }
        const wx = c => isl ? (c === 1690 ? 10.4 : 6) : AVX.has(c) ? 10.4 : 6, wz = c => isl ? ([-500, 120, 1260].includes(c) ? 10.4 : 6) : AVZ.has(c) ? 10.4 : 6; let kind = s; if (!s) for (const k in ONES) { const q = ONES[k]; if (q[0] === x0 && q[2] === z0) kind = k; }
        this.blocks.push({ x0: x0 + wx(x0), x1: x1 - wx(x1), z0: z0 + wz(z0), z1: z1 - wz(z1), kind, zone: this.zone((x0 + x1) / 2, (z0 + z1) / 2), r: 6, sw: 4, isl, y: CITY_Y });
      }
    };
    cells(COLS, ROWS, false); cells(ICOLS, IROWS, true);
    for (let j = 0; j + 1 < ROWS.length; j++) this.blocks.push({ x0: 860.4, x1: 903.5, z0: ROWS[j] + (AVZ.has(ROWS[j]) ? 10.4 : 0), z1: ROWS[j + 1] - (AVZ.has(ROWS[j + 1]) ? 10.4 : 0), kind: 'prom', zone: 'prom', r: .1, sw: 60, y: CITY_Y });
    this.blocks.push({ x0: -906, x1: 903.5, z0: 1906, z1: 1958, kind: 'proms', zone: 'prom', r: .1, sw: 60, y: CITY_Y });
    for (let j = 0; j + 1 < IROWS.length; j++) { const w = c => [-500, 120, 1260].includes(c) ? 10.4 : 0; this.blocks.push({ x0: 1542, x1: 1574, z0: IROWS[j] + w(IROWS[j]), z1: IROWS[j + 1] - w(IROWS[j + 1]), kind: 'iprom', zone: 'prom', r: .1, sw: 60, y: CITY_Y }, { x0: 1806, x1: 1817, z0: IROWS[j], z1: IROWS[j + 1], kind: 'bprom', zone: 'prom', r: .1, sw: 60, y: CITY_Y }); }
    this.blocks.push({ x0: -54, x1: 174, z0: -1954, z1: -1756, kind: 'town', zone: 'town', r: 6, sw: 4, y: 12 }, { x0: -130, x1: -66, z0: -1954, z1: -1756, kind: 'town', zone: 'town', r: 5, sw: 4, y: 12 }, { x0: 186, x1: 250, z0: -1954, z1: -1756, kind: 'town', zone: 'town', r: 5, sw: 4, y: 12 });
    this.bix = new Map(); this.blocks.forEach((b, n) => { for (let i = floor(b.x0 / 64); i <= floor(b.x1 / 64); i++) for (let j = floor(b.z0 / 64); j <= floor(b.z1 / 64); j++) { const k = i * 1000 + j; (this.bix.get(k) || this.bix.set(k, []).get(k)).push(n); } });
    // köprü tablası + yakın yol sorgusu için hücre dizini
    this.eix = new Map(); for (const e of this.edges) for (let s = 0; ; s += 20) { const q = min(s, e.len); this.at(e, q, o); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (floor(o.x / 64) + i) * 1000 + floor(o.z / 64) + j, l = this.eix.get(k) || this.eix.set(k, []).get(k); if (!l.includes(e.id)) l.push(e.id); } if (s >= e.len) break; }
    this.nodes.forEach(n => { n.light = (n.city) && n.e.length >= 3; n.off = (n.id * 7) % 16; });
    this.trims();
  },
  trims() { for (const n of this.nodes) { let m = 0; for (const i of n.e) m = max(m, this.edges[i].hw); for (const i of n.e) { const e = this.edges[i], t = n.e.length > 1 ? m + (n.city || n.town ? 6 : 3) : 0; if (e.a === n.id) e.ta = t; else e.tb = t; } n.R = m; } },
  blockAt(x, z) { const l = this.bix.get(floor(x / 64) * 1000 + floor(z / 64)); if (l) for (const n of l) { const b = this.blocks[n]; if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) { const cx = max(b.x0 + b.r - x, x - b.x1 + b.r), cz = max(b.z0 + b.r - z, z - b.z1 + b.r); if (cx > 0 && cz > 0 && cx * cx + cz * cz > b.r * b.r) continue; return b; } } return null; },
  // en yakın yol: {e,s,d,side}
  near(x, z, R = 60) {
    const l = this.eix.get(floor(x / 64) * 1000 + floor(z / 64)); let best = null, bd = R; if (!l) return null;
    for (const id of l) { const e = this.edges[id], P = e.pts; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz, t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / L2, 0, 1), d = dist2(x, z, a[0] + dx * t, a[2] + dz * t); if (d < bd) { bd = d; best = { e, s: e.cum[i - 1] + t * sqrt(L2), d, side: sign((x - a[0]) * dz - (z - a[2]) * dx) }; } } }
    return best;
  },
  terrain(x, z) { const b = this.blockAt(x, z); if (b) return b.y + CURB; return this.hAt(this.H, x, z); },
  // y'nin altındaki zemin (köprü, çatı, rampa dahil)
  ground(x, z, y = 1e9) {
    let h = this.terrain(x, z); this.gs = 0;
    if (x > 840 && x < 1590) for (const e of this.brs || (this.brs = this.edges.filter(e => e.elev))) { const z0 = e.pts[0][2]; if (abs(z - z0) < 12.6 && x > 850 && x < 1580) { const u = (x - 850) / 730 * 60, i = min(59, floor(u)), d = lerp(e.pts[i][1], e.pts[i + 1][1], u - i); if (d < y + 1.4 && d > h) { h = d; this.gs = 1; } } }
    else { const l = this.eix.get(floor(x / 64) * 1000 + floor(z / 64)); if (l && h > 3.3 && !(x > CX0 && z > CZ0 && z < CZ1)) { for (const id of l) { const e = this.edges[id]; if (e.city) continue; const P = e.pts; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz, t = ((x - a[0]) * dx + (z - a[2]) * dz) / L2; if (t >= -.1 && t <= 1.1 && dist2(x, z, a[0] + dx * t, a[2] + dz * t) < e.hw + .4) { h = max(h, lerp(a[1], b[1], sat(t))); this.gs = 1; } } } } }
    const c = Col.top(x, z, y); if (c > h) { h = c; this.gs = 2; } return h;
  },
  normal(x, z, y, o) { const e = .7, a = this.ground(x - e, z, y), b = this.ground(x + e, z, y), c = this.ground(x, z - e, y), d = this.ground(x, z + e, y); return o.set(clamp(a - b, -1.4, 1.4), 2 * e, clamp(c - d, -1.4, 1.4)).normalize(); },
  // yol ağı üzerinde A*
  route(a, b) {
    const N = this.nodes, g = new Map([[a, 0]]), from = new Map(), open = [[0, a]], T = N[b], cl = new Set();
    while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, n] = open.splice(bi, 1)[0]; if (n === b) break; if (cl.has(n)) continue; cl.add(n); for (const i of N[n].e) { const e = this.edges[i], m = this.other(e, n), c = g.get(n) + e.len * (e.type === 'street' ? 1.1 : e.type === 'country' ? 1.15 : .92); if (c < (g.get(m) ?? 1e12)) { g.set(m, c); from.set(m, [n, i]); open.push([c + dist2(N[m].x, N[m].z, T.x, T.z) * .9, m]); } } }
    if (a !== b && !from.has(b)) return null; const r = []; let n = b; while (n !== a) { const [p, i] = from.get(n); r.push({ e: this.edges[i], from: p, to: n }); n = p; } return r.reverse();
  },
  nearestNode(x, z) { let b = 0, d = 1e9; for (const n of this.nodes) { const q = dist2(x, z, n.x, n.z); if (q < d) { d = q; b = n.id; } } return b; },
};

// ---------- Statik çarpışma: yönlü kutular ve daireler ----------
const Col = {
  list: [], grid: new Map(), S: 32, stamp: 0,
  add(c) { c.id = this.list.length; c.q = 0; this.list.push(c); const r = c.r || hypot(c.hw, c.hd), S = this.S; for (let i = floor((c.x - r) / S); i <= floor((c.x + r) / S); i++) for (let j = floor((c.z - r) / S); j <= floor((c.z + r) / S); j++) { const k = i * 4096 + j; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(c); } return c; },
  box(x, z, w, d, yaw, y0, y1, o = {}) { return this.add(Object.assign({ x, z, hw: w / 2, hd: d / 2, c: cos(yaw), s: sin(yaw), y0, y1 }, o)); },
  pole(x, z, r, y0, y1, o = {}) { return this.add(Object.assign({ x, z, r, y0, y1 }, o)); },
  query(x, z, R, fn) { const S = this.S, st = ++this.stamp; for (let i = floor((x - R) / S); i <= floor((x + R) / S); i++) for (let j = floor((z - R) / S); j <= floor((z + R) / S); j++) { const l = this.grid.get(i * 4096 + j); if (l) for (const c of l) if (c.q !== st && !c.dead) { c.q = st; if (fn(c)) return; } } },
  top(x, z, y) { const l = this.grid.get(floor(x / 32) * 4096 + floor(z / 32)); let h = -1e9; if (l) for (const c of l) if (!c.r && !c.dead && c.y1 <= y + .55 && c.y1 > h) { const dx = x - c.x, dz = z - c.z; if (abs(dx * c.c - dz * c.s) < c.hw && abs(dx * c.s + dz * c.c) < c.hd) h = c.y1 + (c.ramp ? 0 : 0); } return h; },
  // ışın: başlangıç o, yön d (birim), en fazla L ; en yakın mesafe
  ray(ox, oy, oz, dx, dy, dz, L) {
    let best = L; this.hit = null; const st = ++this.stamp, S = this.S; let i = floor(ox / S), j = floor(oz / S); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1; let tx = dx ? ((i + (dx > 0)) * S - ox) / dx : 1e9, tz = dz ? ((j + (dz > 0)) * S - oz) / dz : 1e9; const ax = dx ? S / abs(dx) : 1e9, az = dz ? S / abs(dz) : 1e9; let t = 0;
    while (t < best) {
      const l = this.grid.get(i * 4096 + j); if (l) for (const c of l) if (c.q !== st && !c.dead) {
        c.q = st; const px = ox - c.x, pz = oz - c.z; let a0 = 0, a1 = best;
        const slab = (p, d, h0, h1) => { if (abs(d) < 1e-7) { if (p < h0 || p > h1) a1 = -1; return; } let u = (h0 - p) / d, v = (h1 - p) / d; if (u > v) { const w = u; u = v; v = w; } if (u > a0) a0 = u; if (v < a1) a1 = v; };
        slab(oy, dy, c.y0, c.y1); if (a1 <= a0) continue;
        if (c.r) { const B = px * dx + pz * dz, A = dx * dx + dz * dz, D = B * B - A * (px * px + pz * pz - c.r * c.r); if (D < 0 || A < 1e-9) continue; const u = (-B - sqrt(D)) / A; if (u < a0 || u > a1) continue; best = u; this.hit = c; }
        else { slab(px * c.c - pz * c.s, dx * c.c - dz * c.s, -c.hw, c.hw); slab(px * c.s + pz * c.c, dx * c.s + dz * c.c, -c.hd, c.hd); if (a1 > a0 && a0 > 0 && a0 < best) { best = a0; this.hit = c; } }
      }
      if (tx < tz) { t = tx; tx += ax; i += si; } else { t = tz; tz += az; j += sj; }
    }
    return best;
  },
};
