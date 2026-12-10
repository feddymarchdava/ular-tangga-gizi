import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Dialog } from "./Dialog";
import { boardNumbers, boardStyles } from "../data/maps";
import { boardThemes } from "../data/boardThemes";
import { MapArt } from "./Board";
import { PawnIcon, pawnPalettes } from "./PawnIcon";
import {
  modes,
  pawnColors,
  type GameRules,
  type Mode,
  type QuestionLevel,
} from "../engine/game";
import { useGame } from "../store";

/** Dropdown pemilih bidak (pion) bergaya tema game, menggantikan native <select>. */
function PawnSelect({
  value,
  onChange,
  ariaLabel,
  onSfx,
}: {
  value: number;
  onChange: (icon: number) => void;
  ariaLabel: string;
  onSfx?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = pawnPalettes[value % pawnPalettes.length];

  // Buka ke atas bila ruang di bawah tidak cukup (layar pendek / baris terakhir),
  // supaya daftar tidak terpotong oleh area gulir modal.
  useLayoutEffect(() => {
    if (!open) return;
    const trigger = wrapRef.current?.getBoundingClientRect();
    if (!trigger) return;
    const scroller = wrapRef.current?.closest<HTMLElement>(".dialog-body");
    const limit = scroller
      ? scroller.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight };
    const menuHeight = 4 * 34 + 16;
    const below = limit.bottom - trigger.bottom;
    const above = trigger.top - limit.top;
    setDropUp(below < menuHeight && above > below);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      // Cukup tutup daftar; jangan sampai dialog pengaturan ikut tertutup.
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div className="pawn-select" ref={wrapRef}>
      <button
        type="button"
        className="pawn-select-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-value={value}
        onClick={() => {
          onSfx?.();
          setOpen((v) => !v);
        }}
      >
        <PawnIcon icon={value} size={20} />
        <span className="pawn-select-label">{active.name}</span>
        <svg
          className={"pawn-select-caret" + (open ? " open" : "")}
          width="12"
          height="12"
          viewBox="0 0 12 12"
          aria-hidden="true"
        >
          <path
            d="M2.5 4.5 6 8l3.5-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <ul
          className={"pawn-select-menu" + (dropUp ? " up" : "")}
          role="listbox"
        >
          {pawnColors.map((label, j) => (
            <li key={label}>
              <button
                type="button"
                role="option"
                aria-selected={value === j}
                className={
                  "pawn-select-option" + (value === j ? " selected" : "")
                }
                onClick={() => {
                  onSfx?.();
                  onChange(j);
                  setOpen(false);
                }}
              >
                <PawnIcon icon={j} size={20} />
                <span>{label}</span>
                {value === j && (
                  <svg
                    className="pawn-select-check"
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    aria-hidden="true"
                  >
                    <path
                      d="M2.5 7.5 5.5 10.5 11.5 3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Setup({
  mode,
  rules,
  boardTheme,
  onSelectTheme,
  onToggleForceSix,
  onToggleQuiz,
  onSfx,
  close,
}: {
  mode: Mode;
  rules: GameRules;
  boardTheme: number;
  onSelectTheme: (themeIndex: number) => void;
  onToggleForceSix: (enabled: boolean) => void;
  onToggleQuiz: (enabled: boolean) => void;
  onSfx?: () => void;
  close: () => void;
}) {
  const defaults =
    mode === "bot"
      ? ["Kamu", "Robot 1", "Robot 2", "Robot 3"]
      : ["Pemain 1", "Pemain 2", "Pemain 3", "Pemain 4"];
  const [count, setCount] = useState(mode === "solo" ? 1 : 2),
    [names, setNames] = useState(defaults),
    [icons, setIcons] = useState([0, 1, 2, 3]),
    [stage, setStage] = useState(0),
    [board, setBoard] = useState(0),
    [style, setStyle] = useState(0),
    [questionLevel, setQuestionLevel] = useState<QuestionLevel>("all");
  const map = board * boardStyles.length + style;
  const choices = stage === 0 ? boardThemes.map(theme => theme.name) : boardNumbers.map(n => `Papan ${n}`);
  function swap(i: number, icon: number) {
    setIcons((old) => {
      const next = [...old],
        other = next.indexOf(icon);
      if (other !== -1) next[other] = next[i];
      next[i] = icon;
      return next;
    });
  }
  const activeRules = [
    rules.forceSix ? "Wajib Dadu 6" : null,
    rules.piecesKill && mode !== "solo" ? "Makan Bidak" : null,
  ].filter(Boolean);
  return (
    <Dialog title={modes[mode]} close={close} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (stage !== 2) return;
          onSfx?.();
          useGame.getState().begin(
            mode,
            map,
            names.slice(0, count).map((n, i) => ({
              name: n.trim() || defaults[i],
              icon: icons[i],
              pos: 1,
              total: 0,
              correct: 0,
              bot: mode === "bot" && i >= 1,
            })),
            { ...rules, questionLevel },
          );
          close();
        }}
      >
        {stage < 2 && (
          <div className="board-picker">
            <h3>{stage === 0 ? "Pilih tema papan" : "Pilih jalur permainan"}</h3>
            <div className="board-picker-preview" style={{ background: boardThemes[boardTheme].pageBg, borderColor: boardThemes[boardTheme].frameBorder }}>
              <svg viewBox="0 0 1000 1000" role="img" aria-label={`Pratinjau ${boardThemes[boardTheme].name}, Papan ${board + 1}, ${boardStyles[style].name}`}>
                <MapArt
                  index={map}
                  themeIndex={boardTheme}
                  showMystery={rules.quizEnabled}
                />
              </svg>
            </div>
            <div className="board-picker-caption" aria-live="polite">
              {stage === 0 ? boardThemes[boardTheme].name : `Papan ${board + 1} · ${boardStyles[style].name}`}
            </div>
            {stage === 0 && (
              <div className="board-picker-tagline">
                {boardThemes[boardTheme].tagline}
              </div>
            )}
            <div className="board-picker-options" aria-label={stage === 0 ? "Tema" : "Papan"}>
              {choices.map((label, i) => (
                <button type="button" key={label}
                  aria-label={label}
                  aria-pressed={(stage === 0 ? boardTheme : board) === i}
                  onClick={() => stage === 0 ? onSelectTheme(i) : setBoard(i)}>
                  {stage === 0 && <span className="theme-sample" aria-hidden="true" style={{ background: `linear-gradient(90deg, ${boardThemes[i].tiles.slice(0, 4).map(t => t.bg).join(", ")})` }} />}
                  {i + 1}
                </button>
              ))}
            </div>
            {stage === 1 && <div className="board-picker-styles">
              {boardStyles.map((item, i) => (
                <button type="button" key={item.name} aria-pressed={style === i} onClick={() => setStyle(i)}>
                  {item.name}<small>{item.detail}</small>
                </button>
              ))}
            </div>}
            <div className="picker-actions">
              {stage === 1 && <button type="button" onClick={() => setStage(0)}>Kembali</button>}
              <button type="button" className="action green" onClick={() => { onSfx?.(); setStage(stage + 1); }}>
                {stage === 0 ? "Pilih tema ini" : "Pilih papan ini"}
              </button>
            </div>
          </div>
        )}
        {stage === 2 && <>
        <button type="button" className="picker-back" onClick={() => setStage(1)}>← Ubah papan</button>
        <p>{boardThemes[boardTheme].name} · Papan {board + 1} · {boardStyles[style].name}</p>
        <div className="players-title">
          <h3>Pemain</h3>
          {mode !== "solo" && (
            <label>
              Jumlah{" "}
              <select value={count} onChange={(e) => setCount(+e.target.value)}>
                {[2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        {names.slice(0, count).map((n, i) => (
          <div className="player-edit" key={i}>
            <span className="player-edit-icon" aria-hidden="true">
              <PawnIcon icon={icons[i]} size={26} />
            </span>
            <input
              aria-label={"Nama pemain " + (i + 1)}
              value={n}
              maxLength={18}
              disabled={mode === "bot" && i >= 1}
              onChange={(e) =>
                setNames(names.map((v, j) => (j === i ? e.target.value : v)))
              }
            />
            <PawnSelect
              ariaLabel={"Pion pemain " + (i + 1)}
              value={icons[i]}
              onSfx={onSfx}
              onChange={(icon) => swap(i, icon)}
            />
          </div>
        ))}
        <label className="setup-quiz-toggle">
          <span>
            <strong>Wajib dadu 6 untuk mulai jalan</strong>
            <small>
              {rules.forceSix
                ? "Bidak di dok tengah, harus dapat angka 6 dulu untuk jalan"
                : "Bidak langsung mulai dari petak 1"}
            </small>
          </span>
          <input
            type="checkbox"
            checked={rules.forceSix}
            onChange={(e) => onToggleForceSix(e.target.checked)}
          />
        </label>
        <label className="setup-quiz-toggle">
          <span>
            <strong>Pertanyaan kuis di tangga, ular & Kotak Misteri</strong>
            <small>
              {rules.quizEnabled
                ? "Kuis muncul saat naik tangga / turun ular / mendarat di Kotak Misteri (🎁 benar maju +2, salah mundur 2)"
                : "Main biasa tanpa pertanyaan kuis"}
            </small>
          </span>
          <input
            type="checkbox"
            checked={rules.quizEnabled}
            onChange={(e) => onToggleQuiz(e.target.checked)}
          />
        </label>
        {rules.quizEnabled && (
          <label className="setup-quiz-toggle">
            <span>
              <strong>Jenjang pertanyaan</strong>
              <small>Pilih soal sesuai usia pemain</small>
            </span>
            <select
              aria-label="Jenjang pertanyaan"
              value={questionLevel}
              onChange={(event) =>
                setQuestionLevel(event.target.value as QuestionLevel)
              }
            >
              <option value="all">Semua jenjang</option>
              <option value="SD">SD</option>
              <option value="SD-SMP">SD–SMP</option>
              <option value="SMP-SMA">SMP–SMA</option>
            </select>
          </label>
        )}
        {activeRules.length > 0 && (
          <p className="setup-rules-note">
            Aturan aktif: <strong>{activeRules.join(" · ")}</strong>
          </p>
        )}
        <button className="action green full">Mulai bermain</button>
        </>}
      </form>
    </Dialog>
  );
}
