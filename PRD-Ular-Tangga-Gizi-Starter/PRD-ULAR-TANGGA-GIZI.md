# Product Requirements Document (PRD) — Ular Tangga Gizi

**Versi Dokumen:** 1.0 (Final untuk Implementasi v1)  
**Tanggal:** 8 Desember 2026  
**Target Platform:** Web Responsif (Mobile-First, Tablet, Desktop)  
**Target Publikasi:** Cloudflare Pages Free (Rp0/bulan)  
**Lingkungan Kerja Lokal:** `K:\Proyek ular tangga` (Node.js 24.22.1, npm 11.19.1, VS Code + Codex)

---

## 1. Ringkasan Eksekutif & Tujuan Produk

**Ular Tangga Gizi** adalah gim papan edukasi gizi berbasis web yang memadukan mekanik permainan klasik ular tangga 10 × 10 dengan kuis pilihan ganda berdurasi 30 detik yang mengacu pada pedoman *Isi Piringku* dan *Gizi Seimbang* Kementerian Kesehatan RI.

### Tujuan Utama Versi Pertama (v1)
1. Menyediakan gim edukasi gizi yang langsung bisa dimainkan di browser HP, tablet, atau komputer **tanpa perlu login, akun, atau database** (biaya operasional Rp0/bulan).
2. Memberikan variasi permainan yang tidak monoton melalui **3 mode lokal** (*Solo*, *Pass N Play*, *Lawan Komputer*) dan **4 pilihan peta papan** (Klasik, Jalur Baru, Khusus Ular, Khusus Tangga).
3. Menghadirkan pengalaman visual kasual yang cerah, ramah segala usia, serta **animasi dan mikro-interaksi super mulus (60 FPS)**—terutama saat pion melangkah per petak, memanjat tangga bambu, dan meluncur mengikuti lekukan tubuh ular.
4. Menyusun arsitektur *game engine* dan *state* yang terpisah dari UI sehingga siap diperluas ke **Fase 2 (Mode Online / Play With Friends)** menggunakan Firebase Realtime Database tanpa menulis ulang logika inti.

---

## 2. Lingkup Produk (v1 Lokal vs. Fase 2 Online)

| Fitur / Area | Versi 1 (Lingkup Saat Ini) | Fase 2 (Pengembangan Mendatang) |
| --- | --- | --- |
| Mode Permainan | **Solo**, **Pass N Play** (2–4 pemain di 1 perangkat), **Lawan Komputer** (VS Bot) | **Play With Friends** (Create Room, Join Room, Kode Ruang) & sinkronisasi antargawai |
| Pilihan Peta | **4 Peta**: Klasik, Jalur Baru, Khusus Ular, Khusus Tangga | Penambahan peta tematik musiman & editor peta |
| Kuis Gizi | Bank soal lokal berversi (JSON), timer 30 detik berbasis tenggat, pembahasan + sumber | Bank soal dinamis / skor global |
| Audio & Aksesibilitas | Efek suara sintesis (Web Audio API) + mute toggle, *Reduced Motion*, navigasi keyboard | Musik latar opsional |
| Infrastruktur | Build statis Vite → Cloudflare Pages Free (Rp0/bulan) | Adapter Firebase Realtime Database (`runTransaction`, `onValue`, `onDisconnect`) |

---

## 3. Alur Pengguna (*User Flow*) & Spesifikasi Layar + Mockup UI

### Alur Navigasi Utama
`Layar Awal (Home)` → `Pengaturan Sesi & Pilih Peta` → `Layar Papan Permainan` ↔ `Panel Kuis 30 Detik` / `Menu Jeda` → `Layar Kemenangan (Victory)`

### 3.1 Layar 1 — Tampilan Awal (*Home Screen*)

![Mockup Tampilan Awal Ular Tangga Gizi](./docs/mockups/01-tampilan-awal.jpg)

- **Nuansa Visual:** Dominan **biru cerah kasual** (*royal blue radial gradient* dengan pola wajik/berlian halus), tanpa elemen pasar/kanopi, tanpa iklan, dan tanpa elemen koin/permata.
- **Baris Atas (HUD):**
  - Kiri atas: Tombol ikon **Suara** (*glossy green*) untuk *mute/unmute* efek suara.
  - Kanan atas: Tombol ikon **Pengaturan** (*glossy sky-blue*) yang membuka modal pengaturan (*Efek Suara* & *Kurangi Gerakan / Reduced Motion*).
- **Logo Tengah:** Emblem **ULAR TANGGA GIZI** bergaya kartun 3D emas & teal dengan ilustrasi dua ular ramah dan tangga menyilang di belakang perisai.
- **3 Kartu Mode Utama (Khusus Lokal v1):**
  1. **SOLO** — bermain sendiri untuk latihan kuis gizi dan menamatkan papan.
  2. **PASS N PLAY** — 2 sampai 4 pemain bergantian pada satu perangkat.
  3. **LAWAN KOMPUTER** — 1 pemain melawan Bot Gizi (AI).
- **Baris Bawah:** Dua tombol kapsul biru berbingkai emas: **ATURAN** (modal cara bermain) dan **INFO GIZI** (ringkasan visual *Isi Piringku* Kemenkes).

### 3.2 Layar 2 — Konfigurasi Sesi & Pemilihan Peta
Muncul setelah pemain memilih salah satu mode di Layar Awal:
- **Pilih Peta (Wajib, default: Peta 1 Klasik):** Carousel atau grid 2×2 menampilkan *thumbnail* 4 peta beserta label singkat (*Klasik*, *Jalur Baru*, *Khusus Ular*, *Khusus Tangga*).
- **Konfigurasi Pemain:**
  - Mode *Solo*: Input nama pemain (default: `Pemain 1`) & pilih pion.
  - Mode *Lawan Komputer*: Input nama pemain (default: `Kamu`) melawan `Bot Gizi`.
  - Mode *Pass N Play*: Pilih jumlah pemain (`2`, `3`, atau `4`), edit nama masing-masing (default: `Pemain 1`, `Pemain 2`, `Pemain 3`, `Pemain 4`), dan pilih ikon pion unik (Tomat, Jagung, Wortel, Brokoli).
- **Tombol Aksi:** Tombol besar hijau mengilap **MULAI BERMAIN**.

### 3.3 Layar 3 — Layar Papan Permainan (*Gameplay*)

![Mockup Layar Papan Permainan — Peta 1 Klasik](./docs/mockups/02-papan-peta-1-klasik.jpg)

- **Tata Letak Mobile-First (320–430 px, Potret):**
  - **Top Bar:** Tombol merah **Home**, tombol hijau **Suara**, lencana status giliran di tengah (`Giliran Rani`), dan tombol biru **Jeda (`||`)**.
  - **Area Atas Papan:** Kartu pemain lawan (avatar, nama, nomor petak aktif, ikon pion).
  - **Area Tengah:** Papan 10 × 10 zig-zag dalam bingkai ungu-emas mengilap.
  - **Area Bawah Papan (*Thumb Zone*):** Kartu pemain aktif yang menyala emas dengan tombol **Dadu 3D** besar di dalam jangkauan ibu jari (dilengkapi panah indikator memantul saat siap diketuk) serta *dock* indikator pion.
- **Adaptasi Tablet & Desktop (`>= 1024px`):**
  - Papan 10 × 10 tampil besar di sisi kiri/tengah, sedangkan daftar seluruh kartu pemain, tombol dadu 3D, dan catatan aktivitas (*game log*) berpindah rapi ke panel samping kanan papan.

### 3.4 Spanduk Giliran & Peristiwa (*Turn & Event Banner*)

![Referensi Spanduk Giliran](./docs/mockups/08-ref-banner-giliran.jpg)

- Spanduk krem berbingkai biru mengilap yang meluncur singkat di tengah papan untuk memberi umpan balik instan tanpa mengganggu ritme permainan:
  - Pergantian giliran: `"Giliran Rani!"` / `"Giliran Bima!"`
  - Efek papan: `"Naik Tangga Bambu! 🪜"` / `"Awas Ular! 🐍"`

### 3.5 Layar 4 — Panel Kuis Gizi 30 Detik

![Referensi Panel Kuis](./docs/mockups/06-ref-panel-kuis.jpg)

- **Timer Mengambang di Atas:** Kapsul putih berbingkai oranye (`00 : 30`) dihitung dari **tenggat waktu (`deadlineTimestamp`)**, bukan `setInterval` murni, sehingga tetap akurat meskipun pengguna berpindah tab. Berubah warna merah dan berdenyut halus pada 10 detik terakhir.
- **Kartu Soal:** Kartu putih berbingkai oranye memuat tag pemain & petak (`Kuis untuk Rani · Petak 11`), ilustrasi SVG gizi yang relevan di sisi kiri, dan teks soal berukuran besar serta kontras tinggi di sisi kanan.
- **Tombol Pilihan Jawaban:** 3 tombol kapsul lebar bergaya *glossy* (Hijau, Oranye, Biru Langit) dengan **proteksi klik ganda** (*single-resolution lock*) sehingga satu soal hanya dapat menghasilkan tepat satu hasil.
- **Fase Pembahasan:** Setelah menjawab (atau waktu habis), tombol jawaban benar disorot emas, muncul kotak status (*Benar! Posisi tetap di Petak X* atau *Kurang tepat / Waktu habis! Mundur ke Petak Y*), penjelasan singkat gizi + sumber Kemenkes, dan tombol hijau **LANJUTKAN**.

### 3.6 Layar 5 — Menu Jeda (*Pause Menu*)

![Referensi Menu Jeda](./docs/mockups/07-ref-menu-jeda.jpg)

- Kartu krem berbingkai biru cerah dengan tab judul **Menu Jeda** di atasnya.
- Saat terbuka, **timer kuis otomatis dijeda** (sisa waktu disimpan dalam milidetik dan dilanjutkan kembali saat *Resume*).
- Memuat toggle cepat **Efek Suara** dan **Kurangi Gerakan**, serta 3 tombol persegi besar mengilap: **Beranda (Biru)**, **Mulai Ulang (Merah)**, dan **Lanjut (Hijau)**.

### 3.7 Layar 6 — Layar Kemenangan (*Victory Modal*)
- Menampilkan trofi, nama & ikon pion pemenang, ringkasan statistik tiap pemain (petak akhir dan rasio jawaban kuis benar), serta tombol **Main Lagi** dan **Beranda**.

---

## 4. Spesifikasi 4 Variasi Peta (*Board Maps*)

Seluruh peta menggunakan grid **10 × 10 zig-zag** standar (petak `1` di kiri bawah → `10` di kanan bawah → `11` di kanan baris ke-2 → ... → `100` di kiri atas dengan bendera finis merah). Setiap peta disimpan sebagai konfigurasi data terpisah di `src/data/maps/`.

### 4.1 Peta 1 — Klasik (Seimbang)
![Peta 1 Klasik](./docs/mockups/02-papan-peta-1-klasik.jpg)
- **Karakter:** Keseimbangan antara tangga bambu dan ular bercorak untuk permainan standar.
- **Tangga Bambu (7):** `4→25`, `13→46`, `33→49`, `42→63`, `50→69`, `62→81`, `74→92`
- **Ular Bercorak (8):** `27→5`, `40→3`, `43→18`, `54→31`, `66→45`, `76→58`, `89→53`, `99→78`

### 4.2 Peta 2 — Jalur Baru (Tata Letak & Corak Berbeda)
![Peta 2 Jalur Baru](./docs/mockups/03-papan-peta-2-jalur-baru.jpg)
- **Karakter:** Pola jalur yang sama sekali berbeda dari Peta 1, menonjolkan tangga diagonal panjang di sisi kanan bawah dan corak ular baru (toska, ungu melingkar, oranye, merah muda).
- **Tangga Bambu (6):** `9→47`, `21→41`, `33→49`, `52→72`, `75→95`, `64→83`
- **Ular Bercorak (6):** `24→4`, `65→35`, `83→57`, `89→53`, `96→76`, `98→79`

### 4.3 Peta 3 — Khusus Ular (Mode Tantangan)
![Peta 3 Khusus Ular](./docs/mockups/04-papan-peta-3-khusus-ular.jpg)
- **Karakter:** **Hanya ular, nol tangga.** Menguji ketepatan menjawab kuis gizi agar pion tidak mundur ke mulut ular.
- **Tangga Bambu (0):** *Tidak ada*
- **Ular Bercorak (9):** `17→6`, `38→25`, `47→28`, `52→34`, `58→42`, `75→53`, `81→61`, `92→72`, `94→85`

### 4.4 Peta 4 — Khusus Tangga (Mode Santai / Cepat)
![Peta 4 Khusus Tangga](./docs/mockups/05-papan-peta-4-khusus-tangga.jpg)
- **Karakter:** **Hanya tangga bambu, nol ular.** Cocok untuk sesi singkat, pemanasan di kelas, atau pemain usia lebih muda.
- **Tangga Bambu (10):** `4→17`, `8→29`, `22→38`, `34→54`, `36→56`, `42→63`, `51→68`, `65→84`, `73→94`, `79→98`
- **Ular Bercorak (0):** *Tidak ada*

> **Catatan Implementasi:** Koordinat pada tabel di atas adalah baseline deterministik yang harus dirender menggunakan SVG dinamis (tangga bambu & kurva Bézier ular) dari data peta agar **posisi visual ujung tangga/ular selalu 100% presisi dengan logika mesin permainan**.

---

## 5. Mekanika Permainan & Aturan Resmi

1. **Posisi Awal:** Seluruh pion memulai permainan di **Petak 1** (offset berdampingan agar tidak saling menutupi).
2. **Urutan Satu Giliran:**
   - Pemain aktif menekan tombol **Dadu** (atau tombol `Space`/`Enter`). Tombol dadu langsung terkunci hingga giliran selesai.
   - Dadu menghasilkan angka acak bulat `1–6` (melalui *injected RNG* pada engine agar deterministik saat pengujian unit).
   - Pion bergerak langkah demi langkah menuju `Math.min(100, pos + roll)`.
   - **Resolusi Petak Khusus Lebih Dahulu:** Jika petak tujuan adalah pangkal tangga atau kepala ular, pion langsung menjalankan animasi naik tangga / turun ular hingga berhenti di petak tujuan akhir.
   - **Cek Kemenangan:** Jika pion berhenti di **Petak 100**, pemain langsung dinyatakan **Menang** (pemicu layar Victory).
   - **Pemicu Kuis (Tepat 1 Soal per Lemparan):** Jika belum mencapai 100, sistem menampilkan 1 soal pilihan ganda berdurasi **30 detik**.
   - **Hasil Kuis:**
     - **Benar:** Posisi pion tetap aman.
     - **Salah atau Waktu Habis:** Pion mundur 1 petak (`Math.max(1, pos - 1)`). **Tidak ada efek berantai** setelah penalti mundur (tidak memicu ular, tangga, atau soal tambahan lagi).
   - **Pembahasan & Pindah Giliran:** Sistem menampilkan penjelasan singkat jawaban dan posisi akhir pion. Setelah pemain mengetuk **Lanjutkan**, giliran berpindah ke pemain berikutnya.
3. **Perilaku Bot (Mode Lawan Komputer):**
   - Bot otomatis melempar dadu setelah jeda alami (`~600 ms`), bergerak dengan animasi mulus yang sama, lalu menampilkan indikator *"Bot sedang menjawab kuis..."* (`~900 ms`) dengan tingkat akurasi seimbang (`~70%`), sehingga pemain manusia tetap bisa melihat progres dan penalti Bot.

---

## 6. Spesifikasi UX, Mikro-Interaksi & Animasi Super Mulus (60 FPS)

Bagian ini merupakan **persyaratan wajib** agar permainan terasa hidup, responsif, dan menyenangkan seperti gim kasual premium.

### 6.1 Prinsip Performa Rendering
- Seluruh animasi gerak wajib GPU-accelerated: **hanya memanipulasi `transform` (`translate3d`, `scale`, `rotate`) dan `opacity`**. Dilarang menganimasikan properti *layout* (`top`, `left`, `width`, `height`) secara berulang per frame.
- Koordinat pion dihitung relatif terhadap ukuran kontainer papan (`0..1000` pada sistem koordinat virtual SVG/papan lalu dipetakan ke `translate3d(x%, y%, 0)`), sehingga animasi tetap presisi di semua ukuran layar (320 px hingga desktop).

### 6.2 Detail Koreografi Animasi per Aksi

| Aksi | Spesifikasi Gerak & Easing | Durasi & Umpan Balik |
| --- | --- | --- |
| **Tekan & Lempar Dadu** | *Anticipation squish* (`scale: 0.92`) saat ditekan → putaran 3D/tumble acak dengan *spring bounce* (`stiffness: 320, damping: 22`) → *pop settle* (`1.12 → 1.0`) pada angka hasil akhir. | `~450 ms` + efek suara kocokan dadu (*roll click*). |
| **Gerak Pion per Petak (*Step Hop*)** | Pion melangkah **satu per satu petak** (tidak melompat langsung ke tujuan). Di setiap langkah, pion melengkung ke atas (*parabolic arc* `translateY(-14px)` pada puncak tengah) lalu mendarat dengan *squash & stretch* lembut (`scaleX: 1.1, scaleY: 0.9` → `1, 1`). Petak yang diinjak memancarkan *highlight pulse* singkat. | `~220 ms` per petak (`cubic-bezier(0.34, 1.56, 0.64, 1)`) + suara *pop* lembut per langkah. |
| **Naik Tangga Bambu (*Smooth Ladder Climb*)** | Jeda antisipasi `180 ms` + spanduk `"Naik Tangga!"` → pion meluncur naik secara **kontinu dan mulus sepanjang sumbu diagonal/vertikal tangga** menggunakan interpolasi linier halus (`easeInOutCubic`), disertai ayunan tubuh kecil bolak-balik (`rotate: -5deg ↔ +5deg`) seolah sedang memanjat dan jejak partikel kilau emas (*sparkle*). | `650–900 ms` (proporsional terhadap jarak petak) + arpeggio nada naik (*chime*). |
| **Turun Lewat Ular (*Smooth Bezier Snake Slide*)** | Jeda antisipasi `200 ms` + getaran kecil (*micro-shake*) pada pion di kepala ular + spanduk `"Awas Ular!"` → pion **meluncur mulus mengikuti tepat sepanjang kurva Cubic Bézier tubuh ular** dengan mengambil titik koordinat per frame via `SVGPathElement.getPointAtLength(progress * totalLength)` (dari kepala ke ekor). Pion sedikit memiringkan sudut rotasinya (`±10°`) mengikuti arah lekukan ular, dengan *easing* `easeInOutSine`. | `750–1050 ms` (proporsional terhadap panjang kurva ular) + efek suara meluncur turun (*slide whoosh*). |
| **Penalti Mundur 1 Petak** | Setelah kuis salah/waktu habis, pion meluncur mundur 1 petak dengan lengkungan rendah (`easeOutCubic`) disertai kilatan lembut warna merah muda pada petak asal. | `~280 ms` + suara penalti lembut (tidak memekakkan telinga). |
| **Pion Bertumpuk (*Multi-Pawn Offset*)** | Jika 2–4 pion berada pada petak yang sama, sistem otomatis menghitung *sub-slot* offset (misal kiri-atas & kanan-bawah untuk 2 pion, grid 2×2 untuk 3–4 pion) dan menggeser pion secara mulus (`200 ms ease-out`) dengan sedikit penyesuaian skala (`0.82`) agar semua pion dan nomor petak tetap terbaca. | Transisi otomatis `200 ms`. |
| **Modal Kuis & Menu Jeda** | Backdrop *fade-in* (`180 ms`) + kartu muncul dari `scale(0.92), translateY(16px)` ke `scale(1), translateY(0)` menggunakan *spring* lembut. Tombol jawaban memiliki efek tekan taktil (`translateY(3px)`). | `220–280 ms`. |

### 6.3 Dukungan *Reduced Motion* (Aksesibilitas)
- Menghormati preferensi OS `prefers-reduced-motion: reduce` secara otomatis dan dapat diubah manual melalui toggle **Kurangi Gerakan** di Pengaturan / Menu Jeda.
- Saat aktif: *shake*, *bounce*, *wobble*, dan *sparkle* dimatikan; gerak pion/tangga/ular disederhanakan menjadi *glide* cepat dan lembut (`<= 150 ms`) agar tetap jelas tanpa memicu ketidaknyamanan visual.

---

## 7. Sistem Desain Visual (*Design System*)

- **Palet Warna Utama:**
  - Latar Biru Kasual: Radial `#2575FC` → `#0E44B5` → `#07266B` + pola wajik tipis `rgba(255,255,255,0.04)`.
  - Bingkai Papan: Ungu gradien `#7C5CFF` → `#5B3CC4` dengan aksen sudut emas `#FACC15`.
  - Ubin Papan (Kontras Tinggi): Krem hangat `#FFF3D6` (teks gelap `#3B2F2F`) diselingi warna cerah Teal `#16A085`, Oranye `#F59E0B`, Hijau `#22C55E`, Biru Langit `#0EA5E9`, Koral `#F97316`, Pink `#EC4899`, dan Ungu `#8B5CF6` (teks putih dengan *text-shadow* halus agar angka tetap terbaca di balik ular/tangga).
  - Tombol Pilihan Kuis: Hijau `#22C55E → #15803D`, Oranye `#FB923C → #EA580C`, Biru `#38BDF8 → #0284C7`.
- **Tipografi:**
  - Judul, angka papan, tombol aksi, timer: **Fredoka** (Bold/SemiBold, ramah dan bulat).
  - Teks soal kuis, pembahasan, aturan: **Inter** (Regular/SemiBold, keterbacaan tinggi di layar kecil).
- **Keterbacaan Angka Papan:** Layer ular dan tangga diberi `opacity: 0.92` dengan *drop shadow* halus serta sudut/jalur yang tidak menutupi seluruh angka petak secara masif; saat diuji pada HP 320–360 px, seluruh angka 1–100 wajib terbaca jelas.

---

## 8. Arsitektur Teknis & Tumpukan Teknologi

### 8.1 Tumpukan Teknologi (*Tech Stack*)
- **Framework:** React 19 + Vite (template React–TypeScript)
- **Bahasa:** TypeScript (`"strict": true`), pemeriksaan tipe dijalankan terpisah (`tsc --noEmit`) dari bundling Vite.
- **Styling:** Tailwind CSS (plugin resmi `@tailwindcss/vite`).
- **Animasi:** Motion (`motion/react`) + `requestAnimationFrame` untuk *SVG path interpolation* pada ular & tangga.
- **State Management:** Zustand (store bertipe TypeScript).
- **Audio:** Web Audio API murni (tanpa aset MP3 eksternal agar ukuran bundle ringan dan *offline-ready*).
- **Testing:** Vitest (unit test mesin permainan, peta, & simulasi timer) + Playwright (uji E2E & fase online mendatang).
- **Hosting:** Cloudflare Pages Free (samakan versi Node.js di pengembangan lokal dan build Pages).

### 8.2 Struktur Folder Proyek yang Direkomendasikan
```text
K:\Proyek ular tangga\
├── PRD-ULAR-TANGGA-GIZI.md
├── docs/
│   └── mockups/
│       ├── 01-tampilan-awal.jpg
│       ├── 02-papan-peta-1-klasik.jpg
│       ├── 03-papan-peta-2-jalur-baru.jpg
│       ├── 04-papan-peta-3-khusus-ular.jpg
│       ├── 05-papan-peta-4-khusus-tangga.jpg
│       ├── 06-ref-panel-kuis.jpg
│       ├── 07-ref-menu-jeda.jpg
│       └── 08-ref-banner-giliran.jpg
├── src/
│   ├── engine/
│   │   ├── types.ts            # Kontrak state, action, player, map, quiz
│   │   ├── boardGeometry.ts    # Konversi nomor petak 1..100 <-> koordinat zig-zag & SVG path
│   │   ├── gameReducer.ts      # Mesin permainan murni (pure functions, injected RNG & clock)
│   │   └── gameReducer.test.ts # Unit test Vitest lengkap
│   ├── data/
│   │   ├── maps/
│   │   │   └── index.ts        # Definisi 4 peta (Klasik, Jalur Baru, Khusus Ular, Khusus Tangga)
│   │   └── questions/
│   │       └── gizi-v1.json    # Bank soal berversi (Isi Piringku Kemenkes)
│   ├── store/
│   │   └── useGameStore.ts     # Store Zustand menghubungkan engine ke UI + timer deadline
│   ├── audio/
│   │   └── soundEngine.ts      # Efek suara Web Audio API + mute toggle
│   ├── components/
│   │   ├── HomeScreen.tsx
│   │   ├── SetupModal.tsx
│   │   ├── GameBoard.tsx       # Grid 10x10 + SVG ladders/snakes + animated pawns
│   │   ├── DiceControl.tsx
│   │   ├── QuizModal.tsx
│   │   ├── PauseModal.tsx
│   │   ├── VictoryModal.tsx
│   │   └── TurnBanner.tsx
│   └── App.tsx
└── package.json
```

### 8.3 Skema Data Soal Berversi (`gizi-v1.json`)
```json
{
  "version": "1.0.0",
  "sourceReference": "https://ayosehat.kemkes.go.id/poster-isi-piringku",
  "questions": [
    {
      "id": "gizi-001",
      "category": "isi_piringku",
      "illustrationKey": "isi_piringku",
      "question": "Dalam panduan Isi Piringku Kemenkes, setengah bagian piring makan sebaiknya diisi oleh ...",
      "options": ["Sayur dan Buah", "Nasi dan Mie", "Gorengan dan Kerupuk"],
      "correctIndex": 0,
      "explanation": "Setengah piring diisi sayur (2/3 bagian) dan buah (1/3 bagian) untuk memenuhi vitamin, mineral, dan serat.",
      "source": "Kemenkes RI — Isi Piringku"
    }
  ]
}
```

---

## 9. Tahapan Implementasi & Kriteria Penerimaan (QA)

| Tahap | Pekerjaan Utama | Kriteria Penerimaan |
| --- | --- | --- |
| **1. Fondasi & Engine** | Setup Vite + React 19 + TS strict + Tailwind + Zustand + Motion + Vitest; bangun `boardGeometry.ts`, 4 data peta, dan `gameReducer.ts`. | `tsc --noEmit`, `npm run build`, dan seluruh unit test Vitest lulus (100 petak zig-zag, dadu 1–6, 4 peta, 1 soal/lemparan, benar/salah, batas petak 1 & 100). |
| **2. Layar Awal & Pilih Peta** | Bangun `HomeScreen.tsx` & `SetupModal.tsx` sesuai `01-tampilan-awal.jpg` (3 mode lokal + pemilih 4 peta + modal Aturan & Info Gizi). | Seluruh tombol aktif, konfigurasi 1–4 pemain dan pilihan 4 peta tersimpan ke store dengan benar. |
| **3. Papan & Animasi 60 FPS** | Bangun `GameBoard.tsx` (grid 10×10, SVG tangga bambu & ular bercorak dinamis, animasi *step hop*, *smooth ladder climb*, *Bezier snake slide*, offset pion bertumpuk). | Animasi berjalan mulus 60 FPS tanpa patah-patah; pion menempel presisi pada lintasan tangga & kurva ular di semua 4 peta. |
| **4. Kuis 30 Detik, Timer & Jeda** | Bangun `QuizModal.tsx`, `PauseModal.tsx`, `TurnBanner.tsx`, dan `VictoryModal.tsx`. | Uji jam simulasi 30 detik, pindah tab, klik ganda (hanya 1 hasil/soal), jawaban bersamaan dengan tenggat, dan jeda timer saat *Pause*. |
| **5. Pengujian Perangkat & Aksesibilitas** | Uji di layar 320–360 px, tablet, desktop, navigasi keyboard (`Space`, `1/2/3`, `Esc`), *Reduced Motion*, dan cek keterbacaan angka di HP asli. | Tidak ada *horizontal scroll*, angka papan terbaca jelas, dan mode *Reduced Motion* berfungsi. |
| **6. Rilis Lokal (Cloudflare Pages)** | Konfigurasi build Vite ke Cloudflare Pages Free dengan versi Node.js seragam. | Aplikasi aktif secara publik dengan biaya Rp0/bulan tanpa error konsol. |
| **7. Fase 2 Online (Opsional)** | Tambah adapter Firebase RTDB terpisah (Create/Join Room, kode ruang, sinkronisasi giliran/timer, `onDisconnect`). | Lulus uji emulator Firebase RTDB & Playwright multi-konteks setelah lingkup Fase 2 disetujui. |

---

## 10. Panduan Prompt Siap Pakai untuk Codex di VS Code

Setelah mengekstrak paket ini ke `K:\Proyek ular tangga` dan membukanya di VS Code, jalankan perintah ke Codex secara bertahap agar hasil kode rapi dan minim bug:

1. **Prompt 1 (Fondasi & Engine):**
   > *"Baca `PRD-ULAR-TANGGA-GIZI.md`. Inisialisasi proyek Vite React 19 + TypeScript strict + Tailwind CSS + Motion (`motion/react`) + Zustand + Vitest di folder ini. Buat mesin permainan murni di `src/engine/`, definisi 4 peta di `src/data/maps/`, bank soal awal minimal 15 soal di `src/data/questions/gizi-v1.json`, dan unit test Vitest yang menguji seluruh aturan permainan. Pastikan `tsc --noEmit`, `vitest run`, dan `npm run build` lulus."*
2. **Prompt 2 (Layar Awal & Pilih Peta):**
   > *"Berdasarkan `PRD-ULAR-TANGGA-GIZI.md` dan gambar referensi di `docs/mockups/01-tampilan-awal.jpg`, bangun `HomeScreen`, `SetupModal` (pemilihan 4 peta dan pengaturan 1–4 pemain), modal `Aturan`, modal `Info Gizi`, dan modal `Pengaturan` (Suara & Kurangi Gerakan) dengan tema biru cerah kasual."*
3. **Prompt 3 (Papan Permainan & Animasi Mulus 60 FPS):**
   > *"Berdasarkan `PRD-ULAR-TANGGA-GIZI.md` Bagian 4 dan 6 serta `docs/mockups/02-papan-peta-1-klasik.jpg` sampai `05-papan-peta-4-khusus-tangga.jpg`, bangun `GameBoard` dan `DiceControl` responsif (mobile-first lalu sidebar di desktop). Pastikan gerak pion per petak menggunakan animasi loncatan mulus, naik tangga meluncur kontinu sepanjang tangga dengan efek sparkle, dan turun ular meluncur mulus mengikuti kurva SVG Cubic Bézier (`getPointAtLength`) dari kepala ke ekor, serta mendukung `Reduced Motion`."*
4. **Prompt 4 (Kuis 30 Detik, Menu Jeda, Audio & QA):**
   > *"Bangun `QuizModal` (timer 30 detik berbasis deadline timestamp, anti klik ganda, 3 pilihan warna, pembahasan), `PauseModal` (menjeda timer kuis), `TurnBanner`, `VictoryModal`, dan `soundEngine.ts` (Web Audio API). Setelah selesai, jalankan `tsc --noEmit`, `vitest run`, dan `npm run build` untuk verifikasi akhir."*
