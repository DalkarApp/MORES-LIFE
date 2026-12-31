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
// 64³ bulut gürültüsü · R: Perlin-Worley gövde · G: kenarları aşındıran ince Worley
function cloudNoise3D(n = 64) {
  const R = RNG(99), N = n * n * n, O = [0, -1, 1];
  const wor = f => { // her göze en yakın noktanın uzaklığı; uzak hücreler baştan elenir
    const P = new Float32Array(f * f * f * 3), o = new Float32Array(N), s = f / n; for (let i = 0; i < P.length; i++) P[i] = R(); let i = 0;
    for (let z = 0; z < n; z++) { const fz = (z + .5) * s, Z = floor(fz), rz = fz - Z; for (let y = 0; y < n; y++) { const fy = (y + .5) * s, Y = floor(fy), ry = fy - Y; for (let x = 0; x < n; x++, i++) { const fx = (x + .5) * s, X = floor(fx), rx = fx - X; let m = 9;
      for (const a of O) { const ez = a < 0 ? rz : a ? 1 - rz : 0, z2 = ez * ez; if (z2 >= m) continue; const kz = (Z + a + f) % f * f; for (const b of O) { const ey = b < 0 ? ry : b ? 1 - ry : 0, y2 = z2 + ey * ey; if (y2 >= m) continue; const ky = (kz + (Y + b + f) % f) * f; for (const c of O) { const ex = c < 0 ? rx : c ? 1 - rx : 0; if (y2 + ex * ex >= m) continue; const k = (ky + (X + c + f) % f) * 3, dx = c + P[k] - rx, dy = b + P[k + 1] - ry, dz = a + P[k + 2] - rz, q = dx * dx + dy * dy + dz * dz; if (q < m) m = q; } } }
      o[i] = 1 - min(1, sqrt(m)); } } } return o;
  };
  const per = (f, o, amp) => { const P = new Float32Array(f * f * f * 3), s = f / n, F = t => t * t * t * (t * (t * 6 - 15) + 10); for (let i = 0; i < P.length; i += 3) { const a = R() * TAU, u = R() * 2 - 1, q = sqrt(1 - u * u); P[i] = cos(a) * q; P[i + 1] = sin(a) * q; P[i + 2] = u; } let i = 0;
    for (let z = 0; z < n; z++) { const fz = (z + .5) * s, Z = floor(fz), rz = fz - Z, w = F(rz), z0 = Z * f, z1 = (Z + 1) % f * f; for (let y = 0; y < n; y++) { const fy = (y + .5) * s, Y = floor(fy), ry = fy - Y, v = F(ry), Y1 = (Y + 1) % f; for (let x = 0; x < n; x++, i++) { const fx = (x + .5) * s, X = floor(fx), rx = fx - X, u = F(rx), X1 = (X + 1) % f, g = (k, a, b, c) => P[k *= 3] * a + P[k + 1] * b + P[k + 2] * c;
      o[i] += amp * lerp(lerp(lerp(g((z0 + Y) * f + X, rx, ry, rz), g((z0 + Y) * f + X1, rx - 1, ry, rz), u), lerp(g((z0 + Y1) * f + X, rx, ry - 1, rz), g((z0 + Y1) * f + X1, rx - 1, ry - 1, rz), u), v), lerp(lerp(g((z1 + Y) * f + X, rx, ry, rz - 1), g((z1 + Y) * f + X1, rx - 1, ry, rz - 1), u), lerp(g((z1 + Y1) * f + X, rx, ry - 1, rz - 1), g((z1 + Y1) * f + X1, rx - 1, ry - 1, rz - 1), u), v), w); } } } };
  const w4 = wor(4), w8 = wor(8), w16 = wor(16), w32 = wor(32), p = new Float32Array(N), b = new Float32Array(N), d = new Uint8Array(N * 2); per(4, p, 1); per(8, p, .5); per(16, p, .25); let lo = 9, hi = -9;
  for (let i = 0; i < N; i++) { const q = sat(p[i] * .62 + .5), l = w8[i] * .625 + w16[i] * .25 + w32[i] * .125, pw = w4[i] + q * (1 - w4[i]), v = (pw + 1 - l) / (2 - l); b[i] = v; lo = min(lo, v); hi = max(hi, v); d[i * 2 + 1] = clamp(l * 300 - 22, 0, 255); }
  for (let i = 0; i < N; i++) d[i * 2] = clamp((b[i] - lo) / (hi - lo) * 255, 0, 255);
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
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
  const rgb = (v, a, b) => `rgb(${v * a | 0},${v | 0},${v * b | 0})`;
  cell(0, () => { // palmiye: sap boyunca ince yaprakçıklar
    for (let k = 0; k < 2; k++) for (let i = 0; i < 52; i++) {
      const t = i / 52, x = 8 + t * 452 + R() * 3, L = (sin(t * PI * .84 + .34) * .9 + .1) * 250, sg = k ? 1 : -1, v = 66 + R() * 44, w = 5.0 - t * 1.4, ex = x + L * (.40 + t * .36) + R() * 10, ey = 256 + sg * L * (.96 - .10 * R() - t * .1), mx = x + L * .13, my = 256 + sg * L * .5;
      g.fillStyle = rgb(v, .74, .40); g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(mx - w, my, ex, ey); g.quadraticCurveTo(mx + w * 1.5, my, x + w, 256); g.fill(); g.strokeStyle = rgb(v * 1.42, .82, .48); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
    }
    g.strokeStyle = '#8b8a4e'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 256); g.lineTo(490, 256); g.stroke(); g.strokeStyle = '#b1ac68'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 254); g.lineTo(480, 254); g.stroke();
  });
  const leaf = (x, y, r, a, v, h) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = rgb(v, h, .38); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .22, -r * .40, r * .70, -r * .30, r, 0); g.bezierCurveTo(r * .70, r * .30, r * .22, r * .40, 0, 0); g.fill(); g.fillStyle = rgb(v * 1.18, h * 1.02, .40); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .22, -r * .40, r * .70, -r * .30, r, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(196,204,128,.42)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * .94, 0); g.stroke(); g.restore(); };
  // sürgün: ana dal soldan sağa, yanlara ince dallar, her birinde yapraklar ; önce koyu arka, sonra açık ön
  const spray = (n, rl, hue, flower) => { const tw = []; for (let i = 0; i < 17; i++) { const t = .05 + i / 17 * .92, s = i & 1 ? 1 : -1, x = 8 + t * 440, L = (120 + 125 * sin(PI * min(1, t * .95 + .16))) * R.r(.75, 1.05), a = s * lerp(1.12, .42, t) + R.r(-.1, .1); tw.push([x, 256 + sin(t * 3) * 7, a, L * (.72 + .5 * R())]); } g.lineCap = 'round'; g.strokeStyle = '#4a3c2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 256); g.quadraticCurveTo(230, 268, 460, 257); g.stroke(); g.lineWidth = 2.6; for (const [x, y, a, L] of tw) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * L, y + sin(a) * L); g.stroke(); }
    for (let i = 0; i < n; i++) { const f = i / n, [x, y, a, L] = tw[floor(R() * tw.length)], k = pow(R(), .7), px = x + cos(a) * L * k + R.r(-9, 9), py = y + sin(a) * L * k + R.r(-9, 9), v = lerp(26, 106, f) + R.r(-16, 20); leaf(clamp(px, 12, 478), clamp(py, 30, 482), rl * R.r(.75, 1.2), a + R.r(-1.25, 1.25), v, hue + R.r(-.10, .14)); }
    if (flower) for (let i = 0; i < 46; i++) { const [x, y, a, L] = tw[floor(R() * tw.length)], k = .45 + .55 * R(), px = clamp(x + cos(a) * L * k + R.r(-14, 14), 24, 478), py = clamp(y + sin(a) * L * k + R.r(-14, 14), 34, 478), c = R.pick(['#d83a86', '#c42e78', '#e5629f', '#b8296f']); for (let q = 0; q < 5; q++) { g.fillStyle = c; g.globalAlpha = .82 + .18 * R(); g.beginPath(); g.ellipse(px + cos(q * 1.257) * 6.5, py + sin(q * 1.257) * 6.5, 6.6, 4.6, q * 1.257, 0, TAU); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#f4dc8a'; g.beginPath(); g.arc(px, py, 2.6, 0, TAU); g.fill(); } };
  cell(1, () => spray(290, 35, .72));
  cell(2, () => { // iğne yapraklı dal: aralıklı yan sürgünler, ince iğneler
    g.lineCap = 'round'; const need = (x, y, ex, ey, n, l, v0) => { const A = atan2(ey - y, ex - x); for (let i = 0; i < n * 2; i++) { const k = (i >> 1) / n, px = lerp(x, ex, k), py = lerp(y, ey, k), a = A + (i & 1 ? .62 : -.62) + R.r(-.25, .25), v = v0 + R() * 44 + k * 22, q = l * (.75 + .5 * R()) * (1 - .35 * k); g.strokeStyle = rgb(v, .70, .60); g.lineWidth = 1.9; g.beginPath(); g.moveTo(px, py); g.lineTo(px + cos(a) * q, py + sin(a) * q); g.stroke(); } };
    g.strokeStyle = '#4a3b2d'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 256); g.lineTo(470, 256); g.stroke();
    for (let b = 0; b < 13; b++) { const t = b / 13; for (const s of [-1, 1]) { const x = 14 + (t + (s > 0 ? .035 : 0)) * 440, L = 238 * (1 - t * .78) * R.r(.82, 1.06), ex = x + L * .60, ey = 256 + s * L * .92; g.strokeStyle = '#4a3b2d'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 256); g.lineTo(ex, ey); g.stroke(); need(x, 256, ex, ey, 12 + L * .17 | 0, 21, 34); for (const k of [.38, .66]) { const mx = lerp(x, ex, k), my = lerp(256, ey, k), l2 = L * .26; need(mx, my, mx + l2 * .95, my + s * l2 * .25, 9, 15, 40); } } }
    need(0, 256, 486, 256, 46, 20, 44);
  });
  cell(3, () => spray(210, 32, .72, 1));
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
