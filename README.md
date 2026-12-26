# DEADLINE STUDIO: H-1 Sidang

Game strategi dan puzzle maket 2D bertema lembur H-1 sidang arsitektur, bagian dari **Buddybud Prompt Battle**.

- **Live URL:** https://sidang.hallojanu.me
- **Buddybud Hub:** https://buddybud.hallojanu.me
- **Vote Game Ini:** https://buddybud.hallojanu.me/?vote=sidang
- **Pembuat Asli:** Nabighah ([nabighahnailatulchrisnagara/nabighahnailatulchrisnagara](https://github.com/nabighahnailatulchrisnagara/nabighahnailatulchrisnagara))

## Fitur

- Puzzle maket 6x6 dengan dukungan sentuh (ketuk atau geser di layar HP) dan mouse/keyboard (`R` putar, `1-4` aksi darurat).
- 100% statis (Vite + React + `localStorage`), tanpa database atau API key runtime.
- Skor terbaik dan arsip sertifikat kelulusan tersimpan lokal di browser.
- Sertifikat akhir bisa diunduh sebagai PNG dan dibagikan lewat Web Share API / clipboard.
- Integrasi opsional ke Buddybud Hub (`/api/plays` dan `/api/scores`) yang gagal diam-diam bila hub tidak tersedia.
- Dukungan PWA (manifest + ikon SVG/PNG) dan metadata Open Graph.

## Pengembangan Lokal

```bash
npm ci
npm run dev
```

## Build & Typecheck

```bash
npm run lint
npm run build
```

## Menjalankan dengan Docker

```bash
docker compose up -d --build
```

Stack melayani file statis melalui Nginx di port 80 (tanpa publish port host) pada external network `gateway-net`.
