import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import Home from "./components/Home";
import { useInstallApp } from "./useInstallApp";
import { Setup } from "./components/Setup";
import { hasHiddenRulesGuide, RulesGuideModal } from "./components/RulesGuideModal";
import { Quiz } from "./components/Quiz";
import { Board, delayFor } from "./components/Board";
import { Dialog } from "./components/Dialog";
import { SettingsModal } from "./components/SettingsModal";
import { Particles } from "./components/Particles";
import { ThemeDecoration } from "./components/ThemeDecoration";
import { PawnIcon } from "./components/PawnIcon";
import { OnlineLobby, type OnlineSession } from "./components/OnlineLobby";
import { dispatchRoomAction, leaveRoom, subscribeRoom, watchPresence, type OnlineRoom } from "./services/onlineRoom";
import { useGame } from "./store";
import {
  appendHistory,
  clearHistoryStorage,
  loadHistory,
  usePreferences,
} from "./settings";
import { maps } from "./data/maps";
import { boardThemes } from "./data/boardThemes";
import notifNaikTangga from "./assets/notif-naik-tangga.png";
import notifTurunUlar from "./assets/notif-turun-ular.png";
import notifKotakMisteri from "./assets/notif-kotak-misteri.png";
import {
  modes,
  type Mode,
  type MovementSpeed,
  type Game,
  type GameRules,
  type Player,
  type Action,
} from "./engine/game";
import bank from "./data/questions/gizi-v1.json";
import { playSfx, syncMusic, syncSfx, type SfxKind } from "./audio";

type PendingLocalGame = {
  mode: Mode;
  map: number;
  players: Player[];
  rules: GameRules;
};

// Opposite faces of a standard die add up to seven.
const dieFaces = [
  { x: 0, y: 0, pips: [4] },
  { x: 0, y: 90, pips: [0, 8] },
  { x: 90, y: 0, pips: [0, 4, 8] },
  { x: -90, y: 0, pips: [0, 2, 6, 8] },
  { x: 0, y: -90, pips: [0, 2, 4, 6, 8] },
  { x: 0, y: 180, pips: [0, 2, 3, 5, 6, 8] },
];

function Dice({ value, rollMs, paused }: { value: number; rollMs: number; paused: boolean }) {
  const result = dieFaces[value - 1];
  return (
    <span className="die" aria-hidden="true" style={{
      "--land-x": `${-result.x}deg`,
      "--land-y": `${-result.y}deg`,
    } as CSSProperties}>
      <span className="die-angle">
        <span className={rollMs ? "die-cube rolling" : "die-cube"} style={{
          animationDuration: `${rollMs}ms`,
          animationPlayState: paused ? "paused" : "running",
        }}>
          {dieFaces.map((face, index) => (
            <span className="die-face" key={index} style={{
              transform: `rotateY(${face.y}deg) rotateX(${face.x}deg) translateZ(calc(var(--edge) / 2))`,
            }}>
              {Array.from({ length: 9 }, (_, i) => (
                <i className={face.pips.includes(i) ? "pip" : ""} key={i} />
              ))}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

const DICE_ROLL_ANIMATION_MS = 1000;
function playTurn(
  g: Game,
  reduced: boolean,
  speed: MovementSpeed,
  act: ReturnType<typeof useGame.getState>["act"],
) {
  if (g.paused) return;
  const bot = g.players[g.turn].bot;
  const finish = delayFor(g, reduced, speed);
  if (finish) return setTimeout(() => act({ type: "advance" }), finish);
  const botScale = speed === "fast" ? 0.55 : speed === "slow" ? 1.35 : 1;
  if (g.phase === "ready" && bot)
    return setTimeout(
      () => act({ type: "roll" }),
      Math.round(600 * botScale),
    );
  // Bot tidak memakai modal kuis; peluang benar disimulasikan lalu notifikasi singkat ditampilkan.
  if (g.phase === "quiz" && bot)
    return setTimeout(() => {
      const correct = bank.questions[g.question].correctIndex;
      // Kotak Misteri memakai peluang benar 65% (tangga/ular tetap 70%).
      const chance = g.pending?.kind === "mystery" ? 0.65 : 0.7;
      act({
        type: "answer",
        choice:
          Math.random() < chance
            ? correct
            : (correct + 1 + Math.floor(Math.random() * 2)) % 3,
      });
    }, Math.round(900 * botScale));
  if (g.phase === "feedback" && bot)
    return setTimeout(
      () => act({ type: "next" }),
      Math.round(1600 * botScale),
    );
}
export default function App() {
  const { game: g, begin, act: localAct, home } = useGame();
  const installApp = useInstallApp();
  const [mode, setMode] = useState<Mode | null>(null),
    [onlineOpen, setOnlineOpen] = useState(() => new URLSearchParams(location.search).has("room")),
    [inviteCode, setInviteCode] = useState(() => new URLSearchParams(location.search).get("room") ?? ""),
    [onlineSession, setOnlineSession] = useState<OnlineSession | null>(null),
    [onlineRoom, setOnlineRoom] = useState<OnlineRoom | null>(null),
    [showSettings, setShowSettings] = useState(false),
    [confirm, setConfirm] = useState<"home" | "restart" | null>(null),
    [pendingGame, setPendingGame] = useState<PendingLocalGame | null>(null),
    [showRulesGuide, setShowRulesGuide] = useState(false),
    [history, setHistory] = useState(loadHistory);
  const { prefs, updatePref, toggleAllAudio } = usePreferences();
  const reduced = Boolean(useReducedMotion());
  const recordedVictory = useRef(false);
  const previousPhase = useRef<Game["phase"] | undefined>(undefined);
  const previousPlayerPos = useRef<number | null>(null);
  const rulesGuideRoom = useRef<string | null>(null);
  const sfxRef = useRef({ enabled: prefs.sfx, volume: prefs.sfxVolume / 100 });
  sfxRef.current = { enabled: prefs.sfx, volume: prefs.sfxVolume / 100 };
  const player = g?.players[g.turn];
  const act = useCallback((action: Action) => {
    if (!onlineSession) { localAct(action); return; }
    void dispatchRoomAction(onlineSession.code, onlineSession.playerId, action, onlineSession.hostId).catch((error) => console.warn("Aksi online gagal disinkronkan.", error));
  }, [localAct, onlineSession]);
  const enterOnlineGame = useCallback((session: OnlineSession, room: OnlineRoom) => {
    rulesGuideRoom.current = null;
    setOnlineSession(session);
    setOnlineRoom(room);
    if (room.game) useGame.setState({ game: room.game });
    setOnlineOpen(false);
  }, []);
  useEffect(() => {
    if (!onlineSession) return;
    const stopPresence = watchPresence(onlineSession.code, onlineSession.playerId);
    const stopRoom = subscribeRoom(onlineSession.code, (room) => {
      if (!room) return;
      setOnlineRoom(room);
      if (room.game) useGame.setState({ game: room.game });
    });
    return () => { stopPresence(); stopRoom(); };
  }, [onlineSession]);
  useEffect(() => {
    if (!onlineSession || onlineRoom?.status !== "playing" || !onlineRoom.game) return;
    if (rulesGuideRoom.current === onlineSession.code) return;
    rulesGuideRoom.current = onlineSession.code;
    if (!hasHiddenRulesGuide()) setShowRulesGuide(true);
  }, [onlineSession, onlineRoom?.status, onlineRoom?.game]);
  // Titik slot tray di koordinat layar. Nilainya tetap tersimpan setelah pion
  // meninggalkan tray sehingga portal bisa mulai dari posisi slot yang sama.
  const dockRects = useRef<Record<number, { x: number; y: number }>>({});
  useLayoutEffect(() => {
    const svg = document.querySelector<SVGSVGElement>("svg.board");
    if (!svg) return;
    document
      .querySelectorAll<HTMLElement>("[data-dock-player]")
      .forEach((el) => {
        const index = Number(el.dataset.dockPlayer);
        const r = el.getBoundingClientRect();
        dockRects.current[index] = {
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
        };
      });
  });

  useEffect(() => {
    syncSfx(prefs.sfx, prefs.sfxVolume / 100);
  }, [prefs.sfx, prefs.sfxVolume]);

  useEffect(() => {
    // Musik kuis hanya berganti untuk pemain manusia; bot berjalan tanpa modal.
    const quizOpen = Boolean(
      g && !player?.bot && (g.phase === "quiz" || g.phase === "feedback"),
    );
    syncMusic(
      Boolean(!g?.paused && prefs.music),
      quizOpen,
      prefs.musicVolume / 100,
    );
  }, [g?.phase, g?.paused, player?.bot, prefs.music, prefs.musicVolume]);

  useEffect(() => {
    if (!g || g.phase !== "victory") {
      recordedVictory.current = false;
      return;
    }
    if (recordedVictory.current) return;
    recordedVictory.current = true;
    const winner = g.players[g.turn];
    setHistory(
      appendHistory({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        mode: g.mode,
        mapName: maps[g.map].name,
        winnerName: winner.name,
        winnerIcon: winner.icon,
        rounds: g.round,
        players: g.players.map((p) => ({
          name: p.name,
          icon: p.icon,
          pos: p.pos,
          correct: p.correct,
          total: p.total,
        })),
      }),
    );
  }, [g]);

  const myOnlineTurn = !onlineSession || player?.playerId === onlineSession.playerId;
  const ready = g?.phase === "ready" && !player?.bot && !g.paused && myOnlineTurn;
  useEffect(() => {
    if (!g) return;
    const timer = playTurn(g, reduced, prefs.speed, act);
    return () => clearTimeout(timer);
  }, [g, reduced, prefs.speed, act]);

  useEffect(() => {
    const justRolled = previousPhase.current === "roll";
    previousPhase.current = g?.phase;
    if (!g || g.paused) return;
    // Deteksi bidak keluar dari dok tunggu (aturan Wajib Dadu 6) menuju Kotak 1.
    const leavingDock =
      g.rules.forceSix &&
      previousPlayerPos.current === 0 &&
      (player?.pos ?? 0) >= 1 &&
      g.phase === "step";
    previousPlayerPos.current = player?.pos ?? null;
    // Suara geser "srek" saat bidak meluncur dari dok ke Kotak 1, tetap
    // mengikuti status Mute/Suara lewat sfxRef.
    if (leavingDock)
      playSfx("dockSlide", sfxRef.current.enabled, sfxRef.current.volume);
    const kind: SfxKind | null =
      g.phase === "roll"
        ? "roll"
        : g.phase === "step"
          ? (justRolled ? "rollEnd" : "step")
          : g.phase === "capture"
            ? "capture"
            : g.phase === "special"
              ? g.origin > g.players[g.turn].pos
                ? "snake"
                : "ladder"
              : g.phase === "feedback"
                ? g.result === "correct"
                  ? "correct"
                  : "wrong"
                : g.phase === "victory"
                  ? "victory"
                  : null;
    if (kind) playSfx(kind, sfxRef.current.enabled, sfxRef.current.volume);
  }, [g?.phase, player?.pos]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!g || e.repeat || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape" && g.phase !== "victory") {
        e.preventDefault();
        act({ type: "pause" });
      }
      if (
        ready &&
        [" ", "Enter"].includes(e.key) &&
        !(
          e.target instanceof HTMLElement &&
          e.target.closest("button,input,select,a")
        )
      ) {
        e.preventDefault();
        act({ type: "roll" });
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [g, act, ready]);
  useEffect(() => {
    if (!g || g.paused || !["quiz", "feedback"].includes(g.phase)) return;
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        act({ type: "pause" });
      }
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [g, act]);

  const anyAudio = prefs.sfx || prefs.music;
  const triggerClick = () =>
    playSfx("click", prefs.sfx, prefs.sfxVolume / 100);
  function handleToggleAudio() {
    const enabling = !anyAudio;
    toggleAllAudio();
    if (enabling) {
      syncSfx(true, prefs.sfxVolume / 100);
      playSfx("click", true, prefs.sfxVolume / 100);
    } else {
      syncSfx(false, prefs.sfxVolume / 100);
    }
  }

  const pauseSettings = (
    <div className="toggles">
      <label>
        Efek suara (SFX)
        <input
          type="checkbox"
          checked={prefs.sfx}
          onChange={(e) => {
            updatePref("sfx", e.target.checked);
            if (e.target.checked) playSfx("click", true, prefs.sfxVolume / 100);
            else syncSfx(false, prefs.sfxVolume / 100);
          }}
        />
      </label>
      <label>
        Volume efek suara ({prefs.sfxVolume}%)
        <input
          type="range"
          aria-label="Volume efek suara"
          min={0}
          max={100}
          step={5}
          value={prefs.sfxVolume}
          onChange={(e) => updatePref("sfxVolume", Number(e.target.value))}
        />
      </label>
      <label>
        Musik latar
        <input
          type="checkbox"
          checked={prefs.music}
          onChange={(e) => {
            triggerClick();
            updatePref("music", e.target.checked);
          }}
        />
      </label>
      <label>
        Volume musik ({prefs.musicVolume}%)
        <input
          type="range"
          aria-label="Volume musik"
          min={0}
          max={100}
          step={5}
          value={prefs.musicVolume}
          onChange={(e) => updatePref("musicVolume", Number(e.target.value))}
        />
      </label>
      <label>
        Kecepatan gerak
        <select
          aria-label="Kecepatan gerak"
          value={prefs.speed}
          onChange={(e) => {
            triggerClick();
            updatePref("speed", e.target.value as MovementSpeed);
          }}
        >
          <option value="slow">Lambat</option>
          <option value="medium">Sedang</option>
          <option value="fast">Cepat</option>
        </select>
      </label>
    </div>
  );

  function startSetupGame(map: number, players: Player[], rules: GameRules) {
    if (!mode) return;
    const next: PendingLocalGame = { mode, map, players, rules };
    if (hasHiddenRulesGuide()) {
      begin(next.mode, next.map, next.players, next.rules);
      return;
    }
    setPendingGame(next);
    setShowRulesGuide(true);
  }

  function closeRulesGuide() {
    setShowRulesGuide(false);
    if (!pendingGame) return;
    begin(pendingGame.mode, pendingGame.map, pendingGame.players, pendingGame.rules);
    setPendingGame(null);
  }

  if (!g || !player)
    return (
      <>
        <Home
          onMode={(m) => {
            triggerClick();
            setMode(m);
          }}
          onOnline={() => { triggerClick(); setOnlineOpen(true); }}
          onSettings={() => {
            triggerClick();
            setShowSettings(true);
          }}
          sound={anyAudio}
          onSound={handleToggleAudio}
          installApp={installApp}
        />
        {onlineOpen && <OnlineLobby
          initialCode={inviteCode}
          themeIndex={prefs.boardTheme}
          quizEnabled={prefs.quizEnabled}
          questionLevel="all"
          forceSix={prefs.forceSix}
          onEnterGame={enterOnlineGame}
          onSfx={triggerClick}
          close={() => {
            setOnlineOpen(false);
            setInviteCode("");
            const url = new URL(location.href);
            url.searchParams.delete("room");
            window.history.replaceState(null, "", url);
          }}
        />}
        {mode && (
          <Setup
            mode={mode}
            rules={{
              forceSix: prefs.forceSix,
              piecesKill: prefs.piecesKill,
              quizEnabled: prefs.quizEnabled,
            }}
            boardTheme={prefs.boardTheme}
            onSelectTheme={(idx) => {
              triggerClick();
              updatePref("boardTheme", idx);
            }}
            onToggleForceSix={(v) => {
              triggerClick();
              updatePref("forceSix", v);
            }}
            onToggleQuiz={(v) => {
              triggerClick();
              updatePref("quizEnabled", v);
            }}
            onSfx={triggerClick}
            onStart={startSetupGame}
            close={() => {
              triggerClick();
              setMode(null);
            }}
          />
        )}
        {showRulesGuide && pendingGame && (
          <RulesGuideModal
            rules={pendingGame.rules}
            onClose={closeRulesGuide}
            onSfx={triggerClick}
          />
        )}
        {showSettings && (
          <SettingsModal
            prefs={prefs}
            onUpdate={updatePref}
            onTestSound={() =>
              playSfx("victory", prefs.sfx, prefs.sfxVolume / 100)
            }
            onSfx={triggerClick}
            history={history}
            onClearHistory={() => {
              triggerClick();
              setHistory(clearHistoryStorage());
            }}
            close={() => {
              triggerClick();
              setShowSettings(false);
            }}
          />
        )}
      </>
    );

  const pause = () => {
      triggerClick();
      act({ type: "pause" });
    },
    resume = () => {
      triggerClick();
      setConfirm(null);
      act({ type: "resume" });
    };
  function restart() {
    if (!g) return;
    triggerClick();
    setConfirm(null);
    begin(g.mode, g.map, g.players, g.rules);
  }
  function goHome() {
    if (onlineSession) {
      void leaveRoom(onlineSession.code, onlineSession.playerId).catch(() => undefined);
      setOnlineSession(null);
      setOnlineRoom(null);
    }
    home();
  }

  function renderPod(
    game: Game,
    index: number | null,
    labelPos: "top" | "bottom",
    align: "left" | "right",
  ) {
    if (index === null || !game.players[index]) {
      return <div className="pod-spacer" aria-hidden="true" />;
    }
    const p = game.players[index];
    const isTurn = index === game.turn;
    const colorIdx = index % 4;
    const avatarBadge = (
      <span className="pod-avatar" aria-hidden="true">
        <span className="pod-face">
          {p.bot ? (
            "🤖"
          ) : (
            <PawnIcon icon={p.icon} size={30} className="pod-pawn" />
          )}
        </span>
        {p.bot && (
          <span className="pod-mini-pawn">
            <PawnIcon icon={p.icon} size={13} className="pod-pawn-mini" />
          </span>
        )}
      </span>
    );
    const die = isTurn && <Dice value={game.die} paused={game.paused}
      rollMs={game.phase === "roll" ? DICE_ROLL_ANIMATION_MS : 0} />;
    const box = (
      <div className="pod-box">
        {isTurn ? (
          p.bot ? (
            <div className="pod-dice-static">
              {die}
            </div>
          ) : (
            <button
              type="button"
              className="pod-dice-btn"
              aria-label="Lempar dadu"
              disabled={!ready}
              onClick={() => act({ type: "roll" })}
            >
              {die}
            </button>
          )
        ) : (
          <div className="pod-idle" aria-hidden="true" />
        )}
      </div>
    );

    return (
      <div
        className={`pod pod-c${colorIdx} pod-${align} ${isTurn ? "active" : ""}`}
      >
        {labelPos === "top" && <span className="pod-name">{p.name}</span>}
        <div className="pod-card">
          {align === "left" ? (
            <>
              {avatarBadge}
              {box}
            </>
          ) : (
            <>
              {box}
              {avatarBadge}
            </>
          )}
        </div>
        {labelPos === "bottom" && <span className="pod-name">{p.name}</span>}
      </div>
    );
  }

  const topLeftIdx = g.players.length >= 3 ? 2 : null;
  const topRightIdx = g.players.length >= 2 ? 1 : null;
  const bottomRightIdx = g.players.length >= 4 ? 3 : null;
  const waitingPlayers = g.players.filter((p) => p.pos === 0);
  const activeTheme = boardThemes[prefs.boardTheme] ?? boardThemes[0];
  const gameThemeIndex = onlineRoom?.config.themeIndex ?? prefs.boardTheme;
  const gameTheme = boardThemes[gameThemeIndex] ?? activeTheme;
  const disconnectedPlayers = onlineSession && onlineRoom?.status === "playing"
    ? Object.values(onlineRoom.players ?? {}).filter((person): person is NonNullable<typeof person> =>
        Boolean(person && person.playerId !== onlineSession.playerId && !person.connected),
      )
    : [];
  // Bot tidak membuka modal kuis; hasil kuisnya diringkas jadi notifikasi singkat.
  const botNotice = !player.bot || g.paused
    ? ""
    : g.phase === "quiz"
      ? g.pending?.kind === "mystery"
        ? `🎁 ${player.name} membuka Kotak Misteri…`
        : `🤖 ${player.name} sedang menjawab kuis…`
      : g.phase === "feedback"
        ? g.pending?.kind === "mystery"
          ? g.result === "correct"
            ? `✅ ${player.name} menjawab benar di Kotak Misteri! Maju +2 kotak`
            : `❌ ${player.name} ${g.result === "timeout" ? "kehabisan waktu" : "menjawab salah"} di Kotak Misteri! Mundur 2 kotak`
          : g.result === "correct"
            ? g.pending?.kind === "snake"
              ? `✅ ${player.name} benar · selamat dari ular!`
              : `✅ ${player.name} benar · naik tangga!`
            : `❌ ${player.name} ${g.result === "timeout" ? "kehabisan waktu" : "menjawab salah"} · ${
                g.pending?.kind === "snake"
                  ? "turun ular!"
                  : "batal naik tangga."
              }`
        : "";

  return (
    <main className="play" style={{ background: gameTheme.pageBg }}>
      <div className="play-pattern" aria-hidden="true" />
      <ThemeDecoration kind={gameTheme.decoration} />
      <Particles kind={gameTheme.particle} reduced={reduced} />
      <header className="game-head">
        <div>
          <button
            type="button"
            className="hud-btn hud-home"
            aria-label="Beranda"
            onClick={() => {
              if (!onlineSession) pause();
              setConfirm("home");
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 3.2 2.8 10.9a1 1 0 0 0 .64 1.77H5.5V19.5A1.5 1.5 0 0 0 7 21h3.2v-5.2h3.6V21H17a1.5 1.5 0 0 0 1.5-1.5v-6.83h2.06a1 1 0 0 0 .64-1.77L18 8.23V5.2a1 1 0 0 0-1-1h-1.6a1 1 0 0 0-1 1v.06L12 3.2Z"
              />
            </svg>
          </button>
          <button
            type="button"
            className={"hud-btn hud-sound" + (anyAudio ? "" : " is-muted")}
            aria-label="Suara permainan"
            aria-pressed={anyAudio}
            onClick={handleToggleAudio}
          >
            {anyAudio ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M3.5 9.5v5a1.5 1.5 0 0 0 1.5 1.5h3l4.6 3.7a1 1 0 0 0 1.6-.78V5.08a1 1 0 0 0-1.6-.78L8 8H5a1.5 1.5 0 0 0-1.5 1.5Zm13.4-1.6a1.1 1.1 0 0 0-.1 1.55 3.8 3.8 0 0 1 0 5.1 1.1 1.1 0 1 0 1.65 1.45 6 6 0 0 0 0-8 1.1 1.1 0 0 0-1.55-.1Zm2.8-2.6a1.1 1.1 0 0 0-.08 1.55 7.4 7.4 0 0 1 0 10.3 1.1 1.1 0 1 0 1.63 1.48 9.6 9.6 0 0 0 0-13.26 1.1 1.1 0 0 0-1.55-.07Z"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M3.5 9.5v5a1.5 1.5 0 0 0 1.5 1.5h3l4.6 3.7a1 1 0 0 0 1.6-.78V5.08a1 1 0 0 0-1.6-.78L8 8H5a1.5 1.5 0 0 0-1.5 1.5Z"
                />
                <path
                  stroke="#ff5c5c"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  d="M16.5 9.5 21 14.5m0-5-4.5 5"
                />
              </svg>
            )}
          </button>
        </div>
        {!onlineSession && <button
          type="button"
          className="hud-btn hud-pause"
          aria-label="Jeda"
          onClick={pause}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="6" y="4.5" width="4.4" height="15" rx="2.2" fill="currentColor" />
            <rect x="13.6" y="4.5" width="4.4" height="15" rx="2.2" fill="currentColor" />
          </svg>
        </button>}
      </header>
      <div className="minimal-stage">
        <div className="pods-row pods-top">
          {renderPod(g, topLeftIdx, "bottom", "left")}
          <div className="pod-center-gap" aria-hidden="true" />
          {renderPod(g, topRightIdx, "bottom", "right")}
        </div>
        <div className="board-slot">
        <div
          className="board-frame"
          style={{
            background: gameTheme.frameBg,
            borderColor: gameTheme.frameBorder,
            boxShadow: `inset 0 0 0 2px ${gameTheme.frameAccent}, 0 5px ${gameTheme.frameAccent}, 0 12px 24px #15336666`,
          }}
        >
          <Board
            g={g}
            reduced={reduced}
            speed={prefs.speed}
            themeIndex={gameThemeIndex}
            dockOrigins={dockRects.current}
          />
          {g.phase === "capture" && (
            <span
              key={g.round + "-" + g.turn + "-" + g.phase}
              className="banner"
            >
              {`\u{1F4A5} ${g.captured.join(", ")}`}
            </span>
          )}
          {g.phase === "special" && (
            <span
              key={g.round + "-" + g.turn + "-" + g.phase}
              className="banner special-image-banner"
              role="status"
              aria-live="polite"
            >
              <img
                src={g.effect === "mystery"
                  ? notifKotakMisteri
                  : g.origin < player.pos
                    ? notifNaikTangga
                    : notifTurunUlar}
                alt={g.effect === "mystery"
                  ? "Kotak Misteri!"
                  : g.origin < player.pos
                    ? "Naik tangga!"
                    : "Turun ular!"}
              />
            </span>
          )}
          {botNotice && (
            <span
              key={"bot-" + g.round + "-" + g.turn + "-" + g.phase}
              className="banner banner-bot"
              role="status"
              aria-live="polite"
            >
              {botNotice}
            </span>
          )}
          {disconnectedPlayers.map((disconnected) => (
            <div key={disconnected.playerId} className="online-disconnect-banner" role="alert" aria-live="assertive">
              {disconnected.name} keluar dari permainan — menunggu masuk kembali (Kode Room: {onlineSession?.code})
            </div>
          ))}
          <div role="status">
            {!onlineSession && g.rollNotice && (
              <span className="banner banner-turn banner-roll">
                {g.rollNotice}
              </span>
            )}
          </div>
        </div>
        </div>
        <div className="pods-row pods-bottom">
          {renderPod(g, 0, "top", "left")}
          {g.rules.forceSix ? (
            <div
              className="pawn-dock"
              role="group"
              aria-label={`Dok tunggu bidak, ${waitingPlayers.length} bidak menunggu dadu 6`}
            >
              {Array.from({ length: 4 }, (_, slot) => {
                const p = g.players[slot];
                const waiting = Boolean(p && p.pos === 0);
                return (
                  <span
                    key={slot}
                    className={
                      "dock-slot" +
                      (waiting ? ` filled dock-c${slot % 4}` : "")
                    }
                    title={waiting ? `${p.name} menunggu dadu 6` : undefined}
                    data-dock-player={waiting ? slot : undefined}
                    data-empty={waiting ? undefined : "true"}
                  >
                    {waiting ? (
                      <PawnIcon icon={p.icon} size={24} className="dock-pawn" />
                    ) : (
                      <span className="dock-slot-hole" aria-hidden="true" />
                    )}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="pod-center-gap" aria-hidden="true" />
          )}
          {renderPod(g, bottomRightIdx, "top", "right")}
        </div>
      </div>
      {!g.paused && !player.bot && myOnlineTurn && ["quiz", "feedback"].includes(g.phase) && (
        <Quiz g={g} onSfx={triggerClick} canInteract={myOnlineTurn} allowPause={!onlineSession} onAction={act} />
      )}
      {(g.paused || (onlineSession && confirm === "home")) && (
        <Dialog
          title={
            confirm
              ? confirm === "home"
                ? "Kembali ke beranda?"
                : "Mulai dari awal?"
              : "Menu jeda"
          }
          close={
            confirm
              ? () => {
                  triggerClick();
                  setConfirm(null);
                }
              : resume
          }
        >
          {confirm ? (
            <>
              <p>Progres sesi ini akan berakhir.</p>
              {!onlineSession && <button
                className="action blue full"
                onClick={() => {
                  triggerClick();
                  setConfirm(null);
                }}
              >
                Kembali ke jeda
              </button>}
              <button
                className="action red full"
                onClick={
                  confirm === "home"
                    ? () => {
                        triggerClick();
                        setConfirm(null);
                        goHome();
                      }
                    : restart
                }
              >
                {confirm === "home" ? "Ke beranda" : "Mulai ulang"}
              </button>
            </>
          ) : (
            <>
              {pauseSettings}
              {!onlineSession && <div className="pause-actions">
                <button
                  className="action blue"
                  onClick={() => {
                    triggerClick();
                    setConfirm("home");
                  }}
                >
                  Beranda
                </button>
                <button
                  className="action red"
                  onClick={() => {
                    triggerClick();
                    setConfirm("restart");
                  }}
                >
                  Mulai ulang
                </button>
                <button className="action green" onClick={resume}>
                  Lanjut
                </button>
              </div>}
              {onlineSession && <button className="action red full" onClick={goHome}>Ke beranda</button>}
            </>
          )}
        </Dialog>
      )}
      {g.phase === "victory" && (
        <Dialog title="Pemenang!">
          <div className="victory">
            🏆
            <h3>
              <PawnIcon icon={player.icon} size={28} className="victory-pawn" />{" "}
              {player.name} menang!
            </h3>
          </div>
          <p>Petak akhir dan jawaban benar tiap pemain</p>
          {g.players.map((p, i) => (
            <div className="player-row" key={i}>
              <b>
                <PawnIcon icon={p.icon} size={20} className="row-pawn" />{" "}
                {p.name}
              </b>
              <small>
                Petak {p.pos} · {p.correct}/{p.total} benar
              </small>
            </div>
          ))}
          {!onlineSession && <button className="action green full" onClick={restart}>Main lagi</button>}
          <button
            className="action blue full"
            onClick={() => {
              triggerClick();
              goHome();
            }}
          >
            Beranda
          </button>
        </Dialog>
      )}
      {showRulesGuide && (
        <RulesGuideModal
          rules={g.rules}
          onClose={closeRulesGuide}
          onSfx={triggerClick}
        />
      )}
    </main>
  );
}
