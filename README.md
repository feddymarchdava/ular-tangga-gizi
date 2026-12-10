# Ular Tangga Gizi

Gim papan edukasi lokal untuk satu sampai empat pemain. Pilih Solo, Pass N Play, atau Lawan Komputer. Jika kuis aktif, kuis gizi muncul saat bidak berhenti di pangkal tangga, kepala ular, atau Kotak Misteri (🎁 benar maju +2 kotak, salah mundur 2 kotak). Angka 6 memberi lemparan lagi setelah giliran tersebut selesai diproses. Untuk menang, bidak harus tiba tepat di petak 100. Jika langkah berlebih, bidak tetap di tempat dan giliran berakhir.

## Menjalankan di Windows

Gunakan Node.js 24.22.1 dari folder proyek.

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka alamat lokal yang ditampilkan Vite. Tekan Spasi atau Enter untuk melempar dadu, angka 1–3 untuk menjawab kuis, dan Esc untuk menjeda permainan. Pengaturan audio dan gerakan disimpan pada browser. Progres permainan berlangsung selama halaman tetap terbuka.

## Mode Multiplayer Online

Mode online memakai Firebase Realtime Database. Buat project Firebase dan Realtime Database, salin `.env.example` menjadi `.env.local`, lalu isi tujuh nilai `VITE_FIREBASE_*` dari konfigurasi aplikasi web Firebase (termasuk URL Realtime Database). Pastikan aturan Realtime Database mengizinkan aplikasi membaca dan menulis path `rooms`; tanpa Firebase yang terkonfigurasi, kartu **MAIN ONLINE** menampilkan petunjuk dan mode lokal tetap tersedia. Pemain tidak memakai Firebase Authentication; ID lokal disimpan di browser untuk mempertahankan identitas dan progres room saat halaman dimuat ulang.

Kode undangan dapat dibuka lewat `?room=KODEROOM`. Setiap room menampung maksimal empat pemain.

## Pengujian

```powershell
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
```

Pengujian browser memakai Microsoft Edge melalui Playwright. Build memeriksa TypeScript dan menghasilkan situs statis di `dist/`.

## Cloudflare Pages

Pilih folder yang berisi `package.json` sebagai root proyek, gunakan `npm run build` sebagai build command dan `dist` sebagai output directory. Versi Node lokal tercantum di `.node-version`. Paket `dist` juga bisa diunggah menggunakan Direct Upload Cloudflare Pages.

## Install di HP & Main Offline

Beranda punya tombol pil **INSTALL APLIKASI** tepat di bawah kartu *Lawan Komputer*.

- Android (Chrome/Edge): klik tombol untuk membuka dialog install resmi browser
  (`beforeinstallprompt` → `prompt()`).
- iPhone/Safari atau browser tanpa event tersebut: klik tombol membuka panduan
  singkat *Bagikan/Menu → Tambahkan ke Layar Utama / Install App*.
- Tombol otomatis disembunyikan bila game sudah berjalan sebagai aplikasi
  ter-install (`display-mode: standalone`).

### Mode Preview (fitur install dikunci sementara)

Konstanta `IS_INSTALL_UNLOCKED` di `src/useInstallApp.ts` bernilai `false` pada
versi ini. Selama bernilai `false`, tombol **INSTALL APLIKASI** tidak memicu
dialog install browser, melainkan menampilkan modal *Versi Uji Coba (Preview)*
dengan tombol **Mengerti**. Seluruh logika `beforeinstallprompt` tetap aktif;
ubah konstanta tersebut menjadi `true` untuk mengaktifkan kembali alur install
PWA penuh. Semua mode bermain (Solo, Pass N Play, Lawan Komputer, kuis, dan
Kotak Misteri) tetap berjalan normal di browser.

Service Worker menyimpan `index.html`, seluruh JS/CSS hasil build, semua gambar
(pion PNG, logo, tema papan), dan berkas audio, sehingga game tetap terbuka dan
bisa dimainkan saat HP offline / mode pesawat. Setelah build pertama, buka game
sekali dengan internet agar cache terisi.

`manifest.webmanifest` memakai `start_url: "/"`, `display: "standalone"`, warna
tema biru `#1244b5`, dan ikon `public/icons/icon-192.png` + `icon-512.png`.
Favicon (`favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`) serta
`apple-touch-icon.png` juga disajikan dari `public/icons/`. `build/pwaIcons.ts`
hanya menjadi cadangan: ikon dibuat otomatis saat `npm run dev` / `npm run build`
bila berkas tersebut belum ada, dan berkas yang sudah tersedia tidak ditimpa.

Untuk menguji penyimpanan offline secara lokal:

```powershell
npm.cmd run build
npx.cmd vite preview
```

## Konten

Konfigurasi keempat papan tersedia di `src/data/maps/`. Bank soal berversi di `src/data/questions/gizi-v1.json` memuat penjelasan dan tautan sumber tiap jawaban. Mockup dan dokumen desain asli berada di `PRD-Ular-Tangga-Gizi-Starter/`.
