# MORES LIFE

Tarayıcıda çalışan, üçüncü şahıs açık dünya oyunu. Tek dosya: `index.html`. Kurulum yok, internet gerekmez; dosyaya çift tıkla ve oyna.

12 × 12 km'lik haritada iki şehir, üç kasaba, hava üssü, cezaevi, havalimanı, adalar, kanyon, karlı dağlar ve bir uçak gemisi var. Araba, motosiklet, tekne ve helikopter kullanılır. Tüm isimler ve markalar bu oyun için uyduruldu.

## Neler var

- 7 hikâye görevi, 4 sokak yarışı, kurye ve taksi işleri, toplanacak elmaslar
- 27 silah ve ağır çekimde açılan silah çarkı
- Polis, jandarma, sahil güvenlik; barikat, çivi şeridi, özel harekât, zırhlı araç, helikopter
- Banka soygunu; yakalanınca hapis, kefalet ve firar
- Trafik, yayalar, hastaneler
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
| Silah çarkı | Tab (basılı tut) |
| Silah değiştir | Fare tekerleği veya 1–8 |
| Teslim ol, banka soy, hücreden çık | E |
| Şarjör (yaya), radyo (araçta) | R |
| Kamera, arkaya bak | V, B |
| Korna, siren, far | H, G, L |
| Takla atan aracı çevir | X |
| Taksi işi (takside) | T |
| Harita, duraklat | M, Esc |
| Helikopter: yüksel, alçal, dön | Boşluk, Shift, Q ve E |

Telefonu yan tut. Yürürken solda oyun çubuğu, arabada solda ◀ ▶ yön tuşları ve sağda gaz ile fren çıkar. Boş alanı kaydırınca kamera döner, SİLAH düğmesi çarkı açar.

Oyun yavaşsa: Ayarlar'dan grafik kalitesini düşür. WebGL 2 destekleyen güncel bir tarayıcı gerekir.

## Geliştirme

```sh
npm install
npm run build   # src/ altındakileri tek index.html dosyasında birleştirir
```

`src/*.js` dosyaları ada göre sıralanır ve tek kapsamda birleşir. `index.html` üretilen dosyadır; değişikliği `src/` içinde yap.
