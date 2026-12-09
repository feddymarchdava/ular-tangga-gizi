# Ular Tangga Gizi

Gim papan edukasi lokal untuk satu sampai empat pemain. Pilih Solo, Pass N Play, atau Lawan Komputer. Setiap lemparan yang belum mencapai petak 100 diikuti kuis gizi.

## Menjalankan di Windows

Gunakan Node.js 24.22.1 dari folder proyek.

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka alamat lokal yang ditampilkan Vite. Tekan Spasi atau Enter untuk melempar dadu, angka 1–3 untuk menjawab kuis, dan Esc untuk menjeda permainan. Pengaturan audio dan gerakan disimpan pada browser. Progres permainan berlangsung selama halaman tetap terbuka.

## Pengujian

```powershell
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
```

Pengujian browser memakai Microsoft Edge melalui Playwright. Build memeriksa TypeScript dan menghasilkan situs statis di `dist/`.

## Cloudflare Pages

Pilih folder yang berisi `package.json` sebagai root proyek, gunakan `npm run build` sebagai build command dan `dist` sebagai output directory. Versi Node lokal tercantum di `.node-version`. Paket `dist` juga bisa diunggah menggunakan Direct Upload Cloudflare Pages.

## Konten

Konfigurasi keempat papan tersedia di `src/data/maps/`. Bank soal berversi di `src/data/questions/gizi-v1.json` memuat penjelasan dan tautan sumber tiap jawaban. Mockup dan dokumen desain asli berada di `PRD-Ular-Tangga-Gizi-Starter/`.
