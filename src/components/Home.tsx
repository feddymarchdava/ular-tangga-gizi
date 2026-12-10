import { useState } from "react";
import emblem from "../assets/emblem.webp";
import solo from "../assets/solo.webp";
import pass from "../assets/pass.webp";
import bot from "../assets/bot.webp";
import online from "../hero-main-online.png";
import speaker from "../assets/speaker.webp";
import settings from "../assets/settings.webp";
import { Dialog } from "./Dialog";
import { IS_INSTALL_UNLOCKED } from "../useInstallApp";
import "./Home.css";

type HomeMode = "solo" | "pass" | "bot";

interface Props {
  onMode: (mode: HomeMode) => void;
  onOnline: () => void;
  onSettings: () => void;
  sound: boolean;
  onSound: () => void;
  installApp: (() => Promise<boolean>) | null;
}

const modes = [
  { id: "solo", title: "Solo", caption: "1 pemain", art: solo },
  { id: "pass", title: "Pass N Play", caption: "2–4 pemain", art: pass },
  { id: "bot", title: "Lawan Komputer", caption: "Kamu vs Bot Gizi", art: bot },
] as const;

export default function Home({ onMode, onOnline, onSettings, sound, onSound, installApp }: Props) {
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [showPreviewNotice, setShowPreviewNotice] = useState(false);
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  return (
    <main className="gizi-home">
      <div className="gh-pattern" aria-hidden="true" />
      <header className="gh-hud">
        <button
          className={"gh-tool gh-tool-sound" + (sound ? "" : " gh-silent")}
          aria-label="Audio permainan"
          aria-pressed={sound}
          title={sound ? "Matikan audio" : "Nyalakan audio"}
          onClick={onSound}
        >
          <img src={speaker} alt="" />
        </button>
        <button
          className="gh-tool gh-tool-settings"
          aria-label="Pengaturan"
          onClick={onSettings}
        >
          <img src={settings} alt="" />
        </button>
      </header>
      <div className="gh-stage">
        <h1 className="gh-title">
          <img src={emblem} alt="Ular Tangga Gizi" fetchPriority="high" />
        </h1>
        <section className="gh-modes" aria-label="Pilih mode permainan">
          {modes.map((mode) => (
            <button
              className={"gh-mode gh-" + mode.id}
              key={mode.id}
              onClick={() => onMode(mode.id)}
            >
              <span className="gh-mode-inner">
                <img className="gh-character" src={mode.art} alt="" />
                <span className="gh-name">{mode.title}</span>
                <span className="gh-caption">{mode.caption}</span>
              </span>
            </button>
          ))}
          <button className="gh-mode gh-online" onClick={onOnline}>
            <span className="gh-mode-inner">
              <img className="gh-character" src={online} alt="" />
              <span className="gh-name">Main Online</span>
              <span className="gh-caption">2–4 pemain real-time</span>
            </span>
          </button>
        </section>
        {installApp && (
          <button
            className="gh-install"
            type="button"
            onClick={async () => {
              // Mode preview: fitur install dikunci, cukup tampilkan pemberitahuan.
              if (!IS_INSTALL_UNLOCKED) {
                setShowPreviewNotice(true);
                return;
              }
              if (!(await installApp())) setShowInstallHelp(true);
            }}
          >
            <span className="gh-install-inner">
              <svg
                className="gh-install-icon"
                viewBox="0 0 24 32"
                aria-hidden="true"
                focusable="false"
              >
                <rect
                  x="2.6"
                  y="1.6"
                  width="18.8"
                  height="28.8"
                  rx="4.4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                />
                <path
                  d="M12 7.6v9.4m0 0 3.7-3.9M12 17l-3.7-3.9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="26" r="1.5" fill="currentColor" />
              </svg>
              <span className="gh-install-text">
                <span className="gh-install-title">INSTALL APLIKASI</span>
                <span className="gh-install-caption">Main Offline di HP</span>
              </span>
            </span>
          </button>
        )}
      </div>
      {showPreviewNotice && (
        <Dialog
          title="Versi Uji Coba (Preview)"
          close={() => setShowPreviewNotice(false)}
        >
          <p className="gh-help-lead">
            Fitur unduh dan pasang aplikasi ke perangkat belum tersedia pada versi
            saat ini. Silakan perbarui ke versi penuh untuk mengakses fitur Install
            Aplikasi (Mode Offline).
          </p>
          <div className="gh-preview-status">
            <span className="gh-preview-badge">Status: Versi Preview</span>
          </div>
          <button
            className="action green full gh-preview-ok"
            onClick={() => setShowPreviewNotice(false)}
          >
            Mengerti
          </button>
        </Dialog>
      )}
      {showInstallHelp && (
        <Dialog title="Install Ular Tangga Gizi" close={() => setShowInstallHelp(false)}>
          <p className="gh-help-lead">
            Ketuk ikon <strong>Bagikan</strong> atau <strong>Menu</strong> browser, lalu pilih{" "}
            <strong>Tambahkan ke Layar Utama</strong> / <strong>Install App</strong>.
          </p>
          {appleMobile ? (
            <ol>
              <li>Buka game ini di Safari, lalu ketuk ikon <strong>Bagikan</strong>.</li>
              <li>Pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
              <li>Aktifkan <strong>Buka sebagai App Web</strong> jika muncul, lalu ketuk <strong>Tambah</strong>.</li>
            </ol>
          ) : (
            <ol>
              <li>Buka game ini di Chrome atau Edge, lalu ketuk menu <strong>⋮</strong> di kanan atas.</li>
              <li>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
              <li>Ketuk <strong>Instal</strong> untuk menyelesaikan.</li>
            </ol>
          )}
          <p>
            Buka game sekali saat tersambung internet agar seluruh file permainan
            tersimpan untuk dimainkan offline.
          </p>
        </Dialog>
      )}
    </main>
  );
}
