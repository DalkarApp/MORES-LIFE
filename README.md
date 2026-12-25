# MORES LIFE

Tarayıcıda çalışan, üçüncü şahıs açık dünya oyunu. Tek dosya: `index.html`. Kurulum yok, internet gerekmez; dosyaya çift tıkla ve oyna.

6 × 6 km'lik haritada sahil şehri, gökdelenler, liman, kırsal, dağ yolu ve köprüler var. Araba, motosiklet, tekne ve helikopter kullanılır. Tüm isimler ve markalar bu oyun için uyduruldu.

## Neler var

- 7 hikâye görevi, 4 sokak yarışı, kurye ve taksi işleri, toplanacak elmaslar
- Trafik, yayalar, 5 yıldızlı polis takibi
- Garaj (onarım, boya, yükseltme), galeri, silahçı, güvenli ev
- Gündüz, gece, yağmur ve fırtına; otomatik kayıt
- Klavye ve fare, oyun kolu, telefon ve tablet

## Kontroller

| İş | Tuş |
| --- | --- |
| Yürü, sür | W A S D |
| Koş, nitro | Shift |
| Zıpla, el freni | Boşluk |
| Araca bin, in | F |
| Kullan, görev başlat | E |
| Nişan, ateş | Sağ tık, sol tık |
| Silah değiştir | Tekerlek veya 1–7 |
| Şarjör (yaya), radyo (araçta) | R |
| Kamera, arkaya bak | V, B |
| Korna, siren, far | H, G, L |
| Takla atan aracı çevir | X |
| Taksi işi (takside) | T |
| Harita, duraklat | M, Esc |
| Helikopter: yüksel, alçal, dön | Boşluk, Shift, Q ve E |

Telefonda ekranın solu yürütür ve direksiyonu çevirir, sağı bakışı döndürür. Telefonu yan tut.

Oyun yavaşsa: Ayarlar'dan grafik kalitesini düşür. WebGL 2 destekleyen güncel bir tarayıcı gerekir.

## Geliştirme

```sh
npm install
npm run build   # src/ altındakileri tek index.html dosyasında birleştirir
```

`src/*.js` dosyaları ada göre sıralanır ve tek kapsamda birleşir. `index.html` üretilen dosyadır; değişikliği `src/` içinde yap.
