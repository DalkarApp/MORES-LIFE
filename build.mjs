// Kaynakları tek bir index.html dosyasında birleştirir (oyun kodu küçültülmez, three.js küçültülür).
import { build } from 'esbuild';
import { readFileSync as rd, writeFileSync as wr, readdirSync } from 'node:fs';
const r = await build({ entryPoints: ['vendor-entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, target: 'es2022', legalComments: 'inline' });
const esc = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const font = (p, fam, w, rng) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${rd('node_modules/' + p).toString('base64')}) format("woff2");unicode-range:${rng}}`;
const LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122', EXT = 'U+0100-0130,U+0132-0151,U+0154-02C5,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0';
const bc = '@fontsource/barlow-condensed/files/barlow-condensed-', an = '@fontsource/anton/files/anton-';
const fonts = [font(an + 'latin-400-normal.woff2', 'Anton', 400, LAT), font(an + 'latin-ext-400-normal.woff2', 'Anton', 400, EXT), ...[500, 700].flatMap(w => [font(`${bc}latin-${w}-normal.woff2`, 'Barlow Condensed', w, LAT), font(`${bc}latin-ext-${w}-normal.woff2`, 'Barlow Condensed', w, EXT)])].join('\n');
const src = readdirSync('src').filter(f => f.endsWith('.js')).sort().map(f => rd('src/' + f, 'utf8')).join('\n');
const fill = (s, k, v) => s.split(k).join(v);
let html = rd('src/template.html', 'utf8'); html = fill(html, '/*FONTS*/', fonts); html = fill(html, '/*CSS*/', rd('src/style.css', 'utf8')); html = fill(html, '/*THREE*/', esc(r.outputFiles[0].text)); html = fill(html, '/*GAME*/', esc(src));
wr('index.html', html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
