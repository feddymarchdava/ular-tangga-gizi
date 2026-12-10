/**
 * Penyimpan event `beforeinstallprompt` tingkat modul.
 *
 * Event ini bisa muncul sebelum React selesai memasang effect pertama, jadi
 * penangkapnya dipasang sedini mungkin (dipanggil dari `main.tsx`) dan hasilnya
 * dibagikan ke komponen lewat `useSyncExternalStore`.
 */

export interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice?: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const listeners = new Set<() => void>();
let deferredPrompt: InstallPromptEvent | null = null;
let standalone = false;
let started = false;

function emit(): void {
  listeners.forEach((listener) => listener());
}

function readStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayMode = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return displayMode || iosStandalone;
}

/** Pasang pendengar global sekali saja (idempoten). */
export function startInstallPrompt(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  standalone = readStandalone();

  window.addEventListener("beforeinstallprompt", (event) => {
    // Cegah mini-infobar bawaan; dialog hanya muncul saat tombol diklik.
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    emit();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    standalone = true;
    emit();
  });

  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", () => {
    const next = readStandalone();
    if (next === standalone) return;
    standalone = next;
    if (next) deferredPrompt = null;
    emit();
  });
}

export function subscribeInstall(listener: () => void): () => void {
  startInstallPrompt();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isStandalone(): boolean {
  if (!started) startInstallPrompt();
  return standalone;
}

/** Ambil event install sekali pakai (browser hanya mengizinkan satu prompt). */
export function takeInstallPrompt(): InstallPromptEvent | null {
  const event = deferredPrompt;
  deferredPrompt = null;
  return event;
}
