import { useState } from "react";
import { Dialog } from "./Dialog";
import { modes, type MovementSpeed } from "../engine/game";
import { PawnIcon } from "./PawnIcon";
import { playSfx, syncSfx } from "../audio";
import type { HistoryEntry, Preferences } from "../settings";
import "./SettingsModal.css";

type SubView = "main" | "sound" | "rules" | "customize" | "history";

interface Props {
  prefs: Preferences;
  onUpdate: <K extends keyof Preferences>(
    key: K,
    value: Preferences[K],
  ) => void;
  onTestSound: () => void;
  onSfx?: () => void;
  history: HistoryEntry[];
  onClearHistory: () => void;
  close: () => void;
}

const speedOptions: { value: MovementSpeed; label: string }[] = [
  { value: "slow", label: "Lambat" },
  { value: "medium", label: "Sedang" },
  { value: "fast", label: "Cepat" },
];

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
    </svg>
  );
}

function MusicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
    </svg>
  );
}

function formatDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export function SettingsModal({
  prefs,
  onUpdate,
  onTestSound,
  onSfx,
  history,
  onClearHistory,
  close,
}: Props) {
  const [view, setView] = useState<SubView>("main");
  const go = (next: SubView) => {
    onSfx?.();
    setView(next);
  };
  const toggleSfx = () => {
    const next = !prefs.sfx;
    onUpdate("sfx", next);
    if (next) playSfx("click", true, prefs.sfxVolume / 100);
    else syncSfx(false, prefs.sfxVolume / 100);
  };

  const title =
    view === "main"
      ? "Pengaturan"
      : view === "sound"
        ? "Pengaturan Suara"
        : view === "rules"
          ? "Aturan Bermain"
          : view === "customize"
            ? "Kustomisasi"
            : "Riwayat Gim";

  return (
    <Dialog title={title} close={close} className="settings-dialog">
      <div className="sm-shell">
        <div className="sm-topbar">
          <button
            type="button"
            className="sm-close"
            aria-label="Tutup"
            onClick={close}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
              <path d="M5 5 19 19M19 5 5 19" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </button>
          <h2>Pengaturan</h2>
          <span aria-hidden="true" />
        </div>

        {view === "main" && (
          <div className="sm-panel">
            <div className="sm-row">
              <span className="sm-label">Audio</span>
              <div className="sm-audio-group">
                <button
                  type="button"
                  className={"sm-icon-btn" + (prefs.sfx ? "" : " is-off")}
                  aria-label="Efek suara"
                  aria-pressed={prefs.sfx}
                  title={
                    prefs.sfx ? "Matikan efek suara" : "Nyalakan efek suara"
                  }
                  onClick={toggleSfx}
                >
                  <SpeakerIcon />
                </button>
                <button
                  type="button"
                  className={"sm-icon-btn" + (prefs.music ? "" : " is-off")}
                  aria-label="Musik"
                  aria-pressed={prefs.music}
                  title={prefs.music ? "Matikan musik" : "Nyalakan musik"}
                  onClick={() => {
                    onSfx?.();
                    onUpdate("music", !prefs.music);
                  }}
                >
                  <MusicIcon />
                </button>
              </div>
            </div>

            <div className="sm-row">
              <span className="sm-label">Suara</span>
              <button
                type="button"
                className="sm-pill blue"
                onClick={() => go("sound")}
              >
                Suara
              </button>
            </div>

            <div className="sm-row">
              <span className="sm-label">Permainan</span>
              <button
                type="button"
                className="sm-pill green"
                onClick={() => go("rules")}
              >
                Aturan
              </button>
            </div>

            <div className="sm-row">
              <span className="sm-label">Aturan Gim</span>
              <button
                type="button"
                className="sm-pill blue"
                onClick={() => go("customize")}
              >
                Kustomisasi
              </button>
            </div>

            <div className="sm-row">
              <span className="sm-label">Riwayat Gim</span>
              <button
                type="button"
                className="sm-pill blue"
                onClick={() => go("history")}
              >
                Riwayat
              </button>
            </div>
          </div>
        )}

        {view === "customize" && (
          <div className="sm-subcard">
            <div className="sm-subtab">Kustomisasi</div>
            <div className="sm-subrows">
              <div className="sm-row">
                <span className="sm-label">Kecepatan Gerak</span>
                <div
                  className="sm-speed-group"
                  role="group"
                  aria-label="Kecepatan Gerak"
                >
                  {speedOptions.map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      className={
                        "sm-speed-btn" +
                        (prefs.speed === opt.value ? " active" : "")
                      }
                      aria-pressed={prefs.speed === opt.value}
                      onClick={() => {
                        onSfx?.();
                        onUpdate("speed", opt.value);
                      }}
                    >
                      {opt.label}
                      {prefs.speed === opt.value && (
                        <span aria-hidden="true">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm-row">
                <span className="sm-label">Wajib Dadu 6</span>
                <button
                  type="button"
                  role="switch"
                  aria-label="Wajib Dadu 6"
                  aria-checked={prefs.forceSix}
                  className={"sm-switch" + (prefs.forceSix ? " on" : "")}
                  onClick={() => {
                    onSfx?.();
                    onUpdate("forceSix", !prefs.forceSix);
                  }}
                >
                  <span className="sm-switch-knob" aria-hidden="true" />
                  <span className="sm-switch-text">
                    {prefs.forceSix ? "Aktif" : "Mati"}
                  </span>
                </button>
              </div>

              <div className="sm-row">
                <span className="sm-label">Makan Bidak</span>
                <div
                  className="sm-radios"
                  role="radiogroup"
                  aria-label="Makan Bidak"
                >
                  <div className="sm-radio-item">
                    <span>Ya</span>
                    <button
                      type="button"
                      role="radio"
                      aria-label="Ya"
                      aria-checked={prefs.piecesKill}
                      className={
                        "sm-checkbox-btn" + (prefs.piecesKill ? " checked" : "")
                      }
                      onClick={() => {
                        onSfx?.();
                        onUpdate("piecesKill", true);
                      }}
                    >
                      {prefs.piecesKill ? "✓" : ""}
                    </button>
                  </div>
                  <div className="sm-radio-item">
                    <span>Tidak</span>
                    <button
                      type="button"
                      role="radio"
                      aria-label="Tidak"
                      aria-checked={!prefs.piecesKill}
                      className={
                        "sm-checkbox-btn" +
                        (!prefs.piecesKill ? " checked" : "")
                      }
                      onClick={() => {
                        onSfx?.();
                        onUpdate("piecesKill", false);
                      }}
                    >
                      {!prefs.piecesKill ? "✓" : ""}
                    </button>
                  </div>
                </div>
              </div>

              <div className="sm-row">
                <span className="sm-label">Pertanyaan Kuis</span>
                <button
                  type="button"
                  role="switch"
                  aria-label="Pertanyaan Kuis"
                  aria-checked={prefs.quizEnabled}
                  className={"sm-switch" + (prefs.quizEnabled ? " on" : "")}
                  onClick={() => {
                    onSfx?.();
                    onUpdate("quizEnabled", !prefs.quizEnabled);
                  }}
                >
                  <span className="sm-switch-knob" aria-hidden="true" />
                  <span className="sm-switch-text">
                    {prefs.quizEnabled ? "Aktif" : "Mati"}
                  </span>
                </button>
              </div>

              <p className="sm-note">
                <strong>Catatan:</strong> <em>Wajib Dadu 6</em> menahan bidak
                di dok tengah sampai pemain mendapat angka 6 untuk mulai
                melangkah ke petak 1. <em>Makan Bidak</em> mengembalikan bidak
                lawan jika terhenti di petak yang sama.
              </p>
            </div>
            <div className="sm-footer">
              <button
                type="button"
                className="sm-pill blue"
                onClick={() => go("main")}
              >
                Kembali
              </button>
            </div>
          </div>
        )}

        {view === "sound" && (
          <div className="sm-subcard">
            <div className="sm-subtab">Suara</div>
            <div className="sm-subrows">
              <div className="sm-row-col">
                <div className="sm-row-head">
                  <span className="sm-label">Efek Suara (SFX)</span>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Efek Suara (SFX)"
                    aria-checked={prefs.sfx}
                    className={"sm-switch" + (prefs.sfx ? " on" : "")}
                    onClick={toggleSfx}
                  >
                    <span className="sm-switch-knob" aria-hidden="true" />
                    <span className="sm-switch-text">
                      {prefs.sfx ? "Aktif" : "Mati"}
                    </span>
                  </button>
                </div>
                <div className="sm-slider-wrap">
                  <input
                    type="range"
                    className="sm-range"
                    aria-label="Volume efek suara"
                    min={0}
                    max={100}
                    step={5}
                    value={prefs.sfxVolume}
                    onChange={(e) =>
                      onUpdate("sfxVolume", Number(e.target.value))
                    }
                  />
                  <span className="sm-vol-val">{prefs.sfxVolume}%</span>
                </div>
              </div>

              <div className="sm-row-col">
                <div className="sm-row-head">
                  <span className="sm-label">Musik Latar</span>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Musik Latar"
                    aria-checked={prefs.music}
                    className={"sm-switch" + (prefs.music ? " on" : "")}
                    onClick={() => {
                      onSfx?.();
                      onUpdate("music", !prefs.music);
                    }}
                  >
                    <span className="sm-switch-knob" aria-hidden="true" />
                    <span className="sm-switch-text">
                      {prefs.music ? "Aktif" : "Mati"}
                    </span>
                  </button>
                </div>
                <div className="sm-slider-wrap">
                  <input
                    type="range"
                    className="sm-range"
                    aria-label="Volume musik latar"
                    min={0}
                    max={100}
                    step={5}
                    value={prefs.musicVolume}
                    onChange={(e) =>
                      onUpdate("musicVolume", Number(e.target.value))
                    }
                  />
                  <span className="sm-vol-val">{prefs.musicVolume}%</span>
                </div>
              </div>
            </div>
            <div className="sm-footer">
              <button
                type="button"
                className="sm-pill green"
                onClick={onTestSound}
              >
                Tes Suara
              </button>
              <button
                type="button"
                className="sm-pill blue"
                onClick={() => go("main")}
              >
                Kembali
              </button>
            </div>
          </div>
        )}

        {view === "rules" && (
          <div className="sm-subcard">
            <div className="sm-subtab">Aturan Bermain</div>
            <div className="sm-subrows">
              <ol className="sm-rules-list">
                <li>
                  Mulai di petak 1 dan lempar dadu untuk melangkah 1–6 petak
                  secara bergiliran.
                </li>
                <li>
                  {prefs.forceSix
                    ? "Wajib Dadu 6 aktif: bidak menunggu di dok tengah dan butuh angka 6 dulu untuk mulai jalan."
                    : "Aturan Wajib Dadu 6 (opsional): jika diaktifkan, bidak menunggu di dok tengah dan harus dapat angka 6 dulu untuk mulai jalan."}
                </li>
                <li>
                  Berhenti di pangkal tangga untuk naik lebih cepat, atau turun
                  jika berhenti di kepala ular.
                </li>
                <li>
                  {prefs.piecesKill
                    ? "Makan Bidak aktif: mendarat di petak lawan mengembalikan bidak lawan ke awal."
                    : "Makan Bidak (opsional): jika diaktifkan, mendarat di petak lawan mengembalikan bidak lawan ke awal."}
                </li>
                {prefs.quizEnabled && (
                  <li>
                    Jawab kuis gizi dalam 30 detik sebelum naik tangga, turun
                    ular, atau saat mendarat di Kotak Misteri (benar maju +2,
                    salah mundur 2 kotak).
                  </li>
                )}
                <li>Angka 6 memberi satu lemparan lagi setelah bidak selesai bergerak.</li>
                <li>Untuk menang, hasil dadu harus tepat membawa bidak ke petak 100. Jika langkah berlebih, bidak tetap di tempat dan giliran berakhir, termasuk saat mendapat angka 6.</li>
              </ol>
            </div>
            <div className="sm-footer">
              <button
                type="button"
                className="sm-pill blue"
                onClick={() => go("main")}
              >
                Kembali
              </button>
            </div>
          </div>
        )}

        {view === "history" && (
          <div className="sm-subcard">
            <div className="sm-subtab">Riwayat Gim</div>
            {history.length === 0 ? (
              <p className="sm-note">
                Belum ada riwayat permainan. Selesaikan satu pertandingan untuk
                mencatat pemenangnya di sini.
              </p>
            ) : (
              <div className="sm-history-list">
                {history.map((item) => (
                  <div className="sm-history-item" key={item.id}>
                    <div>
                      <strong>
                        <PawnIcon
                          icon={item.winnerIcon}
                          size={18}
                          className="history-pawn"
                        />{" "}
                        {item.winnerName} menang
                      </strong>
                      <small>
                        {modes[item.mode]} · {item.mapName} · {item.rounds}{" "}
                        putaran
                      </small>
                    </div>
                    <small>{formatDate(item.timestamp)}</small>
                  </div>
                ))}
              </div>
            )}
            <div className="sm-footer">
              {history.length > 0 && (
                <button
                  type="button"
                  className="sm-pill red"
                  onClick={onClearHistory}
                >
                  Hapus Riwayat
                </button>
              )}
              <button
                type="button"
                className="sm-pill blue"
                onClick={() => go("main")}
              >
                Kembali
              </button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
