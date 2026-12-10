import { useEffect, useState } from "react";
import bank from "../data/questions/gizi-v1.json";
import { type Action, type Game } from "../engine/game";
import { useGame } from "../store";
import { Dialog } from "./Dialog";
const pictures: Record<string, string> = {
  isi_piringku: "🍽️",
  lauk: "🥚",
  sayur: "🥦",
  buah: "🍊",
  air: "💧",
  makanan_pokok: "🍚",
  sarapan: "🥣",
  kebersihan: "🧼",
  aktivitas: "🚴",
  kebiasaan: "🥗",
};
export function Quiz({ g, onSfx, canInteract = true, allowPause = true, onAction }: { g: Game; onSfx?: () => void; canInteract?: boolean; allowPause?: boolean; onAction?: (action: Action) => void }) {
  const storeAct = useGame((s) => s.act),
    act = onAction ?? storeAct,
    q = bank.questions[g.question],
    p = g.players[g.turn],
    pending = g.pending,
    feedback = g.phase === "feedback";
  // Konteks singkat mengapa kuis muncul: menahan naik tangga / turun ular / Kotak Misteri.
  const context =
    !feedback && pending
      ? pending.kind === "ladder"
        ? "🪜 Jawab benar untuk naik tangga!"
        : pending.kind === "snake"
          ? "🐍 Jawab benar agar selamat dari ular!"
          : "🎁 Kotak Misteri! Jawab benar maju +2 kotak, salah mundur 2 kotak."
      : null;
  const outcome = pending
    ? pending.kind === "mystery"
      ? g.result === "correct"
        ? `Kamu maju +2 kotak ke petak ${Math.min(100, g.origin + 2)}.`
        : `Kamu mundur 2 kotak ke petak ${Math.max(1, g.origin - 2)}.`
      : pending.kind === "ladder"
        ? g.result === "correct"
          ? `Kamu naik tangga ke petak ${pending.dest}.`
          : `Kamu batal naik dan tetap di petak ${g.origin}.`
        : g.result === "correct"
          ? `Kamu selamat dari ular dan tetap di petak ${g.origin}.`
          : `Kamu turun ke petak ${pending.dest}.`
    : null;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (feedback) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (canInteract && t >= g.deadline) act({ type: "answer", choice: -1 });
    };
    tick();
    const timer = setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [g.deadline, act, feedback, canInteract]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!e.repeat && canInteract && !feedback && !p.bot && /^[123]$/.test(e.key)) {
        e.preventDefault();
        act({ type: "answer", choice: +e.key - 1 });
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [p.bot, feedback, act, canInteract]);
  const seconds = Math.min(
    30,
    Math.max(0, Math.ceil((g.deadline - now) / 1000)),
  );
  return (
    <Dialog
      title={feedback ? "Pembahasan" : "Kuis gizi"}
      className="quiz-dialog"
    >
      <div className="quiz-top">
        <span className="quiz-player-pill">
          {p.name} · Petak {feedback ? g.origin : p.pos}
        </span>
        {allowPause && canInteract && <button
          className="pill"
          onClick={() => {
            onSfx?.();
            act({ type: "pause" });
          }}
        >
          Ⅱ Jeda
        </button>}
      </div>
      {!feedback && context && <p className="quiz-context">{context}</p>}
      {!feedback && (
        <div
          className={"timer " + (seconds <= 10 ? "urgent" : "")}
          role="timer"
        >
          00 : {String(seconds).padStart(2, "0")}
        </div>
      )}
      <div className="question">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="31" fill="#fff0bd" />
          <text x="32" y="45" textAnchor="middle" fontSize="38">
            {pictures[q.illustrationKey] ?? "🥗"}
          </text>
        </svg>
        <h3>{q.question}</h3>
      </div>
      <div className="answers">
        {q.options.map((o, i) => (
          <button
            key={i}
            className={`answer a${i} ${
              feedback
                ? i === q.correctIndex
                  ? "right"
                  : "muted"
                : ""
            }`}
            disabled={feedback || p.bot || !canInteract}
            onClick={() => act({ type: "answer", choice: i })}
          >
            <b>
              {feedback && i === q.correctIndex
                ? "✓"
                : String.fromCharCode(65 + i)}
            </b>
            {o}
          </button>
        ))}
      </div>
      {p.bot && !feedback && <p role="status">Bot sedang menjawab kuis…</p>}
      {!canInteract && !feedback && <p role="status">Menunggu giliran {p.name}...</p>}
      {feedback && (
        <>
          <div
            className={`explain ${g.result === "correct" ? "is-correct" : "is-wrong"}`}
            role="status"
          >
            <strong>
              {g.result === "correct"
                ? "Benar!"
                : g.result === "timeout"
                  ? "Waktu habis."
                  : "Kurang tepat."}
            </strong>
            <p>{q.explanation}</p>
            {outcome && <p className="quiz-outcome">{outcome}</p>}
          </div>
          {canInteract && <button
            className="action green full"
            onClick={() => {
              onSfx?.();
              act({ type: "next" });
            }}
          >
            Lanjutkan
          </button>}
        </>
      )}
    </Dialog>
  );
}
