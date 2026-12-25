// ---------- Yordamsal dokular ----------
function tileNoiseTex(size = 512) {
  const d = new Uint8Array(size * size * 4), R = RNG(7);
  const grad = n => { const g = new Float32Array(n * n * 2); for (let i = 0; i < n * n; i++) { const a = R() * TAU; g[i * 2] = cos(a); g[i * 2 + 1] = sin(a); } return g; };
  const per = (g, n, x, y) => {
    const xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const x0 = xi % n, y0 = yi % n, x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
    const D = (ix, iy, dx, dy) => { const k = (iy * n + ix) * 2; return g[k] * dx + g[k + 1] * dy; };
    return lerp(lerp(D(x0, y0, fx, fy), D(x1, y0, fx - 1, fy), u), lerp(D(x0, y1, fx, fy - 1), D(x1, y1, fx - 1, fy - 1), u), v);
  };
  const F = [8, 16, 32, 64].map(n => [n, grad(n)]), hi = [64, 128, 256].map(n => [n, grad(n)]);
  const W = 20, wp = new Float32Array(W * W * 2).map(() => R());
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, i = (y * size + x) * 4; let a = .5, s = 0;
    for (const [n, g] of F) { s += a * per(g, n, u * n, v * n); a *= .55; }
    let b = .5, t = 0; for (const [n, g] of hi) { t += b * per(g, n, u * n, v * n); b *= .6; }
    const cx = floor(u * W), cy = floor(v * W); let m1 = 9, m2 = 9;
    for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
      const ix = (cx + k + W) % W, iy = (cy + j + W) % W, q = (iy * W + ix) * 2;
      const dd = hypot(cx + k + wp[q] - u * W, cy + j + wp[q + 1] - v * W); if (dd < m1) { m2 = m1; m1 = dd; } else if (dd < m2) m2 = dd;
    }
    d[i] = clamp((s * .95 + .5) * 255, 0, 255); d[i + 1] = clamp((t * .95 + .5) * 255, 0, 255);
    d[i + 2] = clamp((m2 - m1) * 255, 0, 255); d[i + 3] = R() * 255;
  }
  const tx = new THREE.DataTexture(d, size, size); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.anisotropy = 8; tx.needsUpdate = true;
  return tx;
}
function cloudNoise3D(n = 48) {
  const d = new Uint8Array(n * n * n), R = RNG(99);
  const mk = f => { const p = new Float32Array(f * f * f * 3); for (let i = 0; i < p.length; i++) p[i] = R(); return [f, p]; };
  const W = [mk(4), mk(8), mk(16)];
  const wor = ([f, p], x, y, z) => {
    x *= f; y *= f; z *= f; const X = floor(x), Y = floor(y), Z = floor(z); let m = 9;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
      const i = (((Z + a + f) % f) * f + (Y + b + f) % f) * f + (X + c + f) % f;
      const dx = X + c + p[i * 3] - x, dy = Y + b + p[i * 3 + 1] - y, dz = Z + a + p[i * 3 + 2] - z, q = dx * dx + dy * dy + dz * dz; if (q < m) m = q;
    } return 1 - min(1, sqrt(m));
  };
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const u = x / n, v = y / n, w = z / n; d[i] = clamp((wor(W[0], u, v, w) * .6 + wor(W[1], u, v, w) * .27 + wor(W[2], u, v, w) * .13) * 285 - 14, 0, 255);
  }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
// Bitki atlası 1024: [0]=palmiye yaprağı [1]=yaprak kümesi [2]=çam dalı [3]=çalı/çiçek ; her hücre 512x512
function foliageAtlas() {
  const [c, g] = canvas2d(1024, 1024), R = RNG(5);
  const cell = (i, fn) => { g.save(); g.beginPath(); g.rect((i % 2) * 512, (i >> 1) * 512, 512, 512); g.clip(); g.translate((i % 2) * 512, (i >> 1) * 512); fn(); g.restore(); };
  cell(0, () => { // palmiye: u boyunca sap, iki yana yaprakçık
    g.lineCap = 'round';
    for (let k = 0; k < 2; k++) for (let i = 0; i < 37; i++) {
      const t = i / 37, x = 10 + t * 440 + R() * 3, L = (sin(t * PI * .84 + .34) * .9 + .1) * 250, sg = k ? 1 : -1, g0 = 74 + R() * 52, w = 7.2 - t * 1.6, ex = x + L * (.42 + t * .32) + R() * 8, ey = 256 + sg * L * (.95 - .09 * R() - t * .1);
      g.fillStyle = `rgb(${g0 * .66 | 0},${g0 + 18 | 0},${g0 * .34 | 0})`; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x + L * .12 - w, 256 + sg * L * .5, ex, ey); g.quadraticCurveTo(x + L * .12 + w * 1.5, 256 + sg * L * .5, x + w, 256); g.fill();
    }
    g.strokeStyle = '#8f9a4c'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 256); g.lineTo(490, 256); g.stroke();
  });
  const leaf = (x, y, r, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * .5, -r * .42, r, 0); g.quadraticCurveTo(r * .5, r * .42, 0, 0); g.fill(); g.strokeStyle = 'rgba(190,210,120,.25)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(r, 0); g.stroke(); g.restore(); };
  cell(1, () => {
    for (let i = 0; i < 520; i++) { const a = R() * TAU, q = sqrt(R()) * 205, v = 48 + R() * 74 + (205 - q) * .05; leaf(256 + cos(a) * q, 256 + sin(a) * q, 34 + R() * 26, a + R.r(-1.1, 1.1), `rgb(${v * .62 | 0},${v * 1.18 | 0},${v * .3 | 0})`); }
  });
  cell(2, () => {
    for (let b = 0; b < 15; b++) { const t = b / 15, x = 20 + t * 440, L = 215 * (1 - t * .72); for (const s of [-1, 1]) {
      const ex = x + L * .55, ey = 256 + s * L; g.strokeStyle = '#4a3a26'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 256); g.lineTo(ex, ey); g.stroke();
      for (let i = 0; i < 46; i++) { const k = R(), px = lerp(x, ex, k), py = lerp(256, ey, k), a = atan2(ey - 256, ex - x) + R.r(-1, 1), v = 38 + R() * 52; g.strokeStyle = `rgb(${v * .55 | 0},${v | 0},${v * .52 | 0})`; g.lineWidth = 3.2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + cos(a) * 34, py + sin(a) * 34); g.stroke(); } } }
  });
  cell(3, () => {
    for (let i = 0; i < 430; i++) { const x = 40 + R() * 432, y = 500 - pow(R(), .8) * 400 * (1 - pow(abs(x - 256) / 240, 2)), v = 50 + R() * 70; leaf(x, y, 30 + R() * 22, -PI / 2 + R.r(-1.2, 1.2), `rgb(${v * .6 | 0},${v * 1.15 | 0},${v * .34 | 0})`); }
    for (let i = 0; i < 26; i++) { const x = 70 + R() * 372, y = 470 - R() * 330 * (1 - pow(abs(x - 256) / 240, 2)); g.fillStyle = R.pick(['#ff4f93', '#ff7ab8', '#ffb13d', '#f43b6b']); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + cos(k * 1.257) * 8, y + sin(k * 1.257) * 8, 7.5, 0, TAU); g.fill(); } g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  });
  // Saydam piksellerin rengini doldur (mip kenarlarında siyah hale olmasın)
  const im = g.getImageData(0, 0, 1024, 1024), D = im.data;
  for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 8) { D[i] = 52; D[i + 1] = 84; D[i + 2] = 28; }
  const t = new THREE.DataTexture(new Uint8Array(D.buffer.slice(0)), 1024, 1024); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Tabela atlası: üst yarı 32 tabela (512x128), alt yarı 16 reklam panosu (512x256)
const SIGNS = ['MORES KAFE', 'OCEAN 88', 'DENİZ BAR', 'TAKO LOKO', 'NEON KULÜP', 'KEBAPÇI ALİ', 'PALMİYE OTEL', 'FLAMİNGO', '24 SAAT MARKET', 'ECZANE', 'SURF DÜKKÂNI', 'DÖVME & CO', 'KUAFÖR SU', 'OTO GALERİ', 'SİLAH DEPOSU', 'BURGER KRALI', 'GÜN BATIMI', 'HOTEL MARLIN', 'ÇİÇEKÇİ', 'BANKA MORES', 'PİZZA NAPO', 'LUNA MOTEL', 'KARAOKE', 'BALIKÇI', 'GECE MAVİSİ', 'JIM 305', 'RAMEN YA', 'TAMİRHANE', 'EMLAK 7', 'PLAK EVİ', 'DONDURMA', 'CASINO ROYA',
  'MORES BANK', 'JANDARMA', 'POLİS', 'HASTANE', 'CEZAEVİ', 'HAVA ÜSSÜ', 'MARİNA', 'SAĞLIK OCAĞI', 'YENİ MORES', 'KAYAK EVİ', 'BAYRAK MEYDANI', 'UÇUŞ KULÜBÜ', 'BOZOVA PAZARI', 'DENİZ FENERİ', 'BANKAMATİK', 'YASAK BÖLGE'];
const SIGN = k => SIGNS.indexOf(k);
const ADS = [['MORES COLA', 'buz gibi hayat'], ['VORTEX GT', '0–100: 2.8 sn'], ['RADYO MORES', '98.6 FM'], ['PALM AIR', 'cennete tek yön'], ['SAHİL EVLERİ', 'deniz manzaralı'], ['GECE KULÜBÜ', 'NEON'], ['BRONZ', 'güneş kremi'], ['TOROS XL', 'yol bitmez'], ['HIZLI KARGO', 'dün teslim'], ['AVUKAT KAYA', '555-0142'], ['MORES LIFE', 'bu şehir senin'], ['KRİPTO KEDİ', 'yatırım değildir'], ['BURGER KRALI', 'iki kat'], ['SÖRF FEST', 'yaz boyu'], ['TELE-MORES', 'hep açık'], ['LOTO', '₺50.000.000']];
function signAtlas() {
  const [c, g] = canvas2d(2048, 2560), R = RNG(12); g.textAlign = 'center'; g.textBaseline = 'middle';
  const pal = [['#ff2f7d', '#1b0b20'], ['#25e6ff', '#07141f'], ['#ffd23f', '#2a0d12'], ['#ff6a3d', '#190d0d'], ['#9dff5a', '#0b1a10'], ['#ffffff', '#c2274b'], ['#ffffff', '#14657a'], ['#ff9ad5', '#26103a'], ['#fff1cf', '#0f3d3e'], ['#ffe600', '#1d1d1d']];
  SIGNS.forEach((s, i) => {
    const x = (i % 4) * 512, y = (i < 32 ? floor(i / 4) : 16 + floor((i - 32) / 4)) * 128, sp = { 32: ['#ffd98a', '#33230c'], 33: ['#ffffff', '#4a5a34'], 34: ['#ffffff', '#4a5fae'], 35: ['#ffffff', '#c2274b'], 36: ['#e9e4d8', '#4a4d52'], 37: ['#ffffff', '#45606e'], 47: ['#ffffff', '#b3201c'] }[i], p = sp || pal[(i * 7 + 3) % pal.length], neon = p[1][1] < '3';
    g.fillStyle = p[1]; g.fillRect(x, y, 512, 128); g.strokeStyle = p[0]; g.lineWidth = 6; g.globalAlpha = .9; g.strokeRect(x + 12, y + 12, 488, 104); g.globalAlpha = 1;
    let f = 78; const fam = ['"Anton"', 'italic 700 "Barlow Condensed"', '"Anton"'][i % 3]; const setF = () => g.font = fam.startsWith('italic') ? `italic 700 ${f}px "Barlow Condensed",sans-serif` : `${f}px "Anton","Arial Narrow",sans-serif`; setF();
    while (g.measureText(s).width > 440) { f -= 4; setF(); }
    if (neon) { g.shadowColor = p[0]; g.shadowBlur = 22; } g.fillStyle = p[0]; g.fillText(s, x + 256, y + 68); g.fillText(s, x + 256, y + 68); g.shadowBlur = 0;
    if (neon) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(s, x + 256, y + 68); }
  });
  const bg = [['#e3123a', '#7a0320'], ['#101726', '#3a4d7a'], ['#ff7a2f', '#c91f6b'], ['#38b6e8', '#0a5fa8'], ['#ffb27a', '#e0557b'], ['#1a0638', '#e0218a'], ['#ffd34d', '#ff8a2b'], ['#8a9a7a', '#2c3a2c'], ['#f7c500', '#e08a00'], ['#20323f', '#0d161d'], ['#ff4f8b', '#ff9d4d'], ['#13d6b0', '#0a4a6a'], ['#b51f1f', '#5a0b0b'], ['#18c0d8', '#ff7fa8'], ['#5a2de0', '#1a0a55'], ['#0f8f4a', '#063f22']];
  ADS.forEach((a, i) => {
    const x = (i % 4) * 512, y = 1024 + floor(i / 4) * 256, gr = g.createLinearGradient(x, y, x + 512, y + 256); gr.addColorStop(0, bg[i][0]); gr.addColorStop(1, bg[i][1]);
    g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip(); g.fillStyle = gr; g.fillRect(x, y, 512, 256);
    if (i % 3 === 0) { g.fillStyle = 'rgba(255,255,255,.14)'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + R() * 512, y + R() * 256, 10 + R() * 55, 0, TAU); g.fill(); } }
    else if (i % 3 === 1) { g.fillStyle = 'rgba(255,235,190,.85)'; g.beginPath(); g.arc(x + 400, y + 150, 74, 0, TAU); g.fill(); g.fillStyle = bg[i][1]; for (let k = 0; k < 6; k++) g.fillRect(x + 310, y + 142 + k * 15, 200, 3 + k * 1.6); }
    else { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 16; for (let k = -2; k < 9; k++) { g.beginPath(); g.moveTo(x + k * 80, y + 256); g.lineTo(x + k * 80 + 190, y); g.stroke(); } }
    let f = 96; do { g.font = `${f}px "Anton","Arial Narrow",sans-serif`; f -= 4; } while (g.measureText(a[0]).width > 460);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(a[0], x + 260, y + 108); g.fillStyle = '#fff'; g.fillText(a[0], x + 256, y + 104);
    g.font = '600 44px "Barlow Condensed",sans-serif'; g.fillText(a[1], x + 256, y + 192); g.restore();
  });
  return canvasTex(c);
}
