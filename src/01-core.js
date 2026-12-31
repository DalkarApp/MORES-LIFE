// ---------- MORES LIFE : çekirdek yardımcılar ----------
const V3 = THREE.Vector3, V2 = THREE.Vector2, M4 = THREE.Matrix4, QT = THREE.Quaternion, C3 = THREE.Color;
const PI = Math.PI, TAU = PI * 2;
const { sin, cos, abs, min, max, floor, sqrt, exp, atan2, sign, tan, pow, round, ceil } = Math;
const hypot = (a, b, c) => c === undefined ? sqrt(a * a + b * b) : sqrt(a * a + b * b + c * c); // Math.hypot'tan kat kat hızlı
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt));
const wrapA = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - exp(-k * dt));
const dist2 = (ax, az, bx, bz) => hypot(ax - bx, az - bz);
const $ = id => document.getElementById(id);
const UP = new V3(0, 1, 0);

function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => floor(a + (b - a + 1) * f());
  f.pick = arr => arr[floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}
const rnd = RNG(20261225);
function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s / n; }

// Kalite ayarları: 0 Düşük, 1 Orta, 2 Yüksek, 3 Ultra
const QLEVELS = [
  { name: 'Düşük', scale: .7, msaa: 0, shadow: 1024, shadowFar: 0, ssr: 0, ao: 0, bloom: 1, sky: 512, cloudSteps: 14, vol: [4, 0, 9], view: 1500, detail: 170, prop: .62, tiny: .011, traffic: 14, peds: 14, grass: 0, cube: 0, blur: 0 },
  { name: 'Orta', scale: .85, msaa: 0, shadow: 1536, shadowFar: 1024, ssr: 1, ao: 0, bloom: 1, sky: 512, cloudSteps: 14, vol: [3, 20, 14], view: 2300, detail: 260, prop: .78, tiny: .0072, traffic: 22, peds: 22, grass: 9000, cube: 0, blur: 1 },
  { name: 'Yüksek', scale: 1, msaa: 4, shadow: 2048, shadowFar: 2048, ssr: 1, ao: 1, bloom: 1, sky: 1024, cloudSteps: 20, vol: [3, 26, 20], view: 3200, detail: 380, prop: 1, tiny: .0034, traffic: 30, peds: 32, grass: 26000, cube: 128, blur: 1 },
  { name: 'Ultra', scale: 1, msaa: 4, shadow: 4096, shadowFar: 2048, ssr: 2, ao: 2, bloom: 1, sky: 2048, cloudSteps: 28, vol: [2, 34, 28], view: 4500, detail: 560, prop: 1.15, tiny: .0018, traffic: 40, peds: 46, grass: 52000, cube: 256, blur: 1 },
];
let Q = Object.assign({ level: 2 }, QLEVELS[2]);
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || /[?&]touch/.test(location.search);

// Tüm malzemelerin paylaştığı uniform'lar
const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uRm: { value: new THREE.Vector4(1e9, 1e9, 1e9, 1e9) },
  uNoise: { value: null }, uSkyA: { value: null }, uSkyB: { value: null }, uSkyC: { value: null }, uVol: { value: 0 }, uCSh: { value: null }, uCSk: { value: 0 }, uSkyMix: { value: 0 },
  uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new V3(1, 1, 1) }, uAmb: { value: new V3(.5, .5, .5) },
  uFog: { value: new V3(.00012, 320, 1) }, // yoğunluk, yükseklik, güç
  uWind: { value: new THREE.Vector4(1.6, .6, 0, 0) }, // x,z hız (m/s) · sağanak 0-1 · akış evresi
  uHz: { value: new THREE.Vector4(.5, .5, .5, 0) }, uHp: { value: new V2(.005, 0) }, // olay pusu: renk + yoğunluk · 1/kalınlık + dikey geçiş
  uCkp: { value: new THREE.Vector4() }, uCkb: { value: new THREE.Vector4() }, // kokpit kuyusu: göz + açık · kutu
  uRise: { value: new THREE.Vector4() }, uShO: { value: 0 }, uPbr: { value: 0 }, // gösteri: 1 şehir büyür (süre, merkez) · 2 arazi yükselir (oran, ağ) · gölge kapalı · malzeme karşılaştırma çizgisi (piksel)
  uSnow: { value: 0 }, uLM: { value: null }, uLMRect: { value: new V3(0, 0, 256) }, uLMW: { value: new V3(0, 0, 2304) }, uFlash: { value: 0 },
};
const Wind = { x: 1.6, z: .6, s: 1.7, a: .36, g: 0, t: 0, base: 1.8 }; // rüzgâr: her şey aynı esintiyi kullanır
let scene, camera, renderer;

// ---------- Ekran: telefonda oyun hep yatay ----------
// Telefon dik tutuluyorsa bütün sahne CSS ile 90° döner; dokunma noktaları da aynı eksene çevrilir.
const View = {
  w: innerWidth, h: innerHeight, sw: innerWidth, rot: false, bs: 1, u: 1,
  update() {
    const W = innerWidth, H = innerHeight, B = document.body.classList, s = $('app').style;
    this.rot = IS_TOUCH && H > W; this.sw = W; this.w = this.rot ? H : W; this.h = this.rot ? W : H; this.u = clamp(this.h / 390, .8, 1.55) * this.bs;
    B.toggle('touch', IS_TOUCH); B.toggle('rot', this.rot); B.toggle('sm', this.h <= 560); B.toggle('nar', this.w < 700);
    s.width = this.w + 'px'; s.height = this.h + 'px'; s.transform = this.rot ? `translateX(${W}px) rotate(90deg)` : ''; s.setProperty('--vw', this.w / 100 + 'px'); s.setProperty('--vh', this.h / 100 + 'px'); s.setProperty('--u', this.u.toFixed(3) + 'px');
  },
  x(e) { return this.rot ? e.clientY : e.clientX; },
  y(e) { return this.rot ? this.sw - e.clientX : e.clientY; },
  mid(el) { const r = el.getBoundingClientRect(), c = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; return [this.x(c), this.y(c)]; },
  // tam ekran + yön kilidi (yalnızca dokunuşla çağrılır, izin yoksa sessizce geçer)
  async full(on = true) {
    const d = document, e = d.documentElement;
    try { if (!on) { if (d.fullscreenElement) await d.exitFullscreen(); return; } if (!d.fullscreenElement) await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen?.()); } catch { }
    try { await screen.orientation?.lock?.('landscape'); } catch { }
  },
};
View.update();
