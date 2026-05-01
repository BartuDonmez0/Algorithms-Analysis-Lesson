**Canlı:** [https://algorithms-analysis-lesson.vercel.app](https://algorithms-analysis-lesson.vercel.app)

# Missing Number Visualization (React + Vite)

0..n aralığında **1 sayının eksik** olduğu problemi için:
- **Bit matrisi** ile adım adım görselleştirme
- **LSB→MSB** ve **MSB→LSB** “bit say + daralt” algoritmaları
- Her adım için **n0 / n1 / Δ**, aday daraltma ve **maliyet (scan/bit check/compare)** tablosu
- TR/EN arayüz

## Özellikler

- **Dizi üretimi**: sıralı veya karışık (shuffled)
- **Eksik sayı seçimi**: manuel veya random
- **Adım oynatma**: ileri/geri, play/pause
- **Kod analizi paneli**: farklı dillerde (TS/Python/Java/C++/C) akış gösterimi
- **Bellek görünümü**: tutarlı “sahte adres” gösterimi (görselleştirme amaçlı)

## Kurulum

```bash
npm install
```

## Geliştirme (local)

```bash
npm run dev
```

## Production build

```bash
npm run build
```

## Deploy (Vercel)

- **Framework**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

Vercel otomatik algılamazsa bu değerleri elle girip deploy edebilirsin.

## Notlar

- Bu proje bir ders/ödev kapsamında hazırlanmıştır.
- Teorik karmaşıklık metinleri UI’da gösterim amaçlıdır (algoritma görselleştirmesiyle bire bir aynı maliyet modelini hedeflemez).
