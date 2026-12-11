import { useState } from "react";
import type { GameRules } from "../engine/game";
import iconTangga from "../assets/icon-tangga.png";
import iconUlar from "../assets/icon-ular.png";
import { Dialog } from "./Dialog";

export const RULES_GUIDE_STORAGE_KEY = "utg_hide_rules_guide";

export function hasHiddenRulesGuide(): boolean {
  try {
    return localStorage.getItem(RULES_GUIDE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function RulesGuideModal({
  rules,
  onClose,
  onSfx,
}: {
  rules: GameRules;
  onClose: (hideNextTime: boolean) => void;
  onSfx?: () => void;
}) {
  const [hideNextTime, setHideNextTime] = useState(false);
  const finish = () => {
    if (hideNextTime) {
      try {
        localStorage.setItem(RULES_GUIDE_STORAGE_KEY, "1");
      } catch {
        // Penyimpanan mungkin tidak tersedia dalam mode privat.
      }
    }
    onClose(hideNextTime);
  };

  const cards = [
    {
      icon: "🎲",
      title: "Lempar Dadu",
      description: rules.forceSix
        ? "Wajib dapat angka 6 dulu untuk mulai masuk papan. Dapat angka 6 juga memberi bonus lempar dadu lagi!"
        : "Klik dadu saat giliranmu. Dapat angka 6 = bonus lempar dadu lagi!",
    },
    {
      icon: <img src={iconTangga} width={46} height={46} alt="" aria-hidden="true" className="rules-guide-image" />,
      title: "Naik Tangga",
      description: rules.quizEnabled
        ? "Jawab kuis gizi pilihan ganda dalam 30 detik dengan benar untuk naik ke puncak tangga. Jika salah atau waktu habis, batal naik tangga."
        : "Mendarat di kaki tangga akan langsung membawa bidakmu naik ke puncak tangga.",
    },
    {
      icon: <img src={iconUlar} width={46} height={46} alt="" aria-hidden="true" className="rules-guide-image" />,
      title: "Hindari Ular",
      description: rules.quizEnabled
        ? "Jawab kuis gizi pilihan ganda dalam 30 detik dengan benar agar selamat. Jika salah atau waktu habis, bidak akan meluncur turun ke ekor ular."
        : "Mendarat di kepala ular akan membuat bidakmu meluncur turun ke ekornya.",
    },
    {
      icon: "🎁",
      title: "Kotak Misteri & Menang",
      description: rules.quizEnabled
        ? "Jawab kuis pilihan ganda dalam 30 detik: benar maju +2 petak, salah atau waktu habis mundur 2 petak. Pertama ke petak 100 menang!"
        : "Pemain pertama yang mencapai petak 100 adalah pemenangnya!",
    },
  ];

  return (
    <Dialog
      title="Petunjuk Bermain"
      close={finish}
      className="rules-guide-dialog"
      ariaModal
    >
      <p className="rules-guide-badge">
        Aturan Permainan · Target Petak 100{rules.quizEnabled ? " · Kuis Pilihan Ganda (30 Detik)" : ""}
      </p>
      <div className="rules-guide-list">
        {cards.map((card) => (
          <article className="rules-guide-card" key={card.title}>
            <span className="rules-guide-icon" aria-hidden="true">{card.icon}</span>
            <span>
              <strong>{card.title}</strong>
              <span className="rules-guide-description">{card.description}</span>
            </span>
          </article>
        ))}
      </div>
      <label className="rules-guide-hide">
        <input
          type="checkbox"
          checked={hideNextTime}
          onChange={(event) => setHideNextTime(event.target.checked)}
        />
        <span>Jangan tampilkan lagi</span>
      </label>
      <button
        type="button"
        className="action green full rules-guide-start"
        onClick={() => {
          onSfx?.();
          finish();
        }}
      >
        Mengerti, Mulai Main!
      </button>
    </Dialog>
  );
}
