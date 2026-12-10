import { useSyncExternalStore } from "react";
import {
  isStandalone,
  subscribeInstall,
  takeInstallPrompt,
} from "./installPrompt";

/**
 * Kunci sementara fitur "INSTALL APLIKASI" (mode preview / versi terbatas).
 *
 * Selama bernilai `false`, tombol Install di beranda tidak memicu dialog install
 * browser: beranda menampilkan pemberitahuan "Versi Uji Coba (Preview)".
 * Ubah menjadi `true` untuk mengaktifkan alur install PWA penuh. Seluruh logika
 * `beforeinstallprompt` di `installPrompt.ts` tetap berjalan, sehingga fitur ini
 * siap dipakai kembali tanpa perubahan kode lain.
 */
export const IS_INSTALL_UNLOCKED = false;

/**
 * Tombol "Install Aplikasi" hanya tampil bila game belum berjalan sebagai
 * aplikasi ter-install (`display-mode: standalone`).
 *
 * Nilai balik `null` berarti tombol disembunyikan. Bila tersedia, fungsi yang
 * dikembalikan menjalankan dialog install resmi browser dan mengembalikan
 * `true` bila dialog tersebut benar-benar tampil; `false` berarti browser tidak
 * menyediakan `beforeinstallprompt` (mis. Safari/iOS) sehingga pemanggil harus
 * menampilkan panduan install manual.
 */
export function useInstallApp(): (() => Promise<boolean>) | null {
  const standalone = useSyncExternalStore(
    subscribeInstall,
    isStandalone,
    () => false,
  );
  if (standalone) return null;

  return async () => {
    const event = takeInstallPrompt();
    if (!event) return false;
    const choice = event.userChoice;
    try {
      await event.prompt();
      await choice?.catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  };
}

