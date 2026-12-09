import { maps } from "../data/maps";
import bank from "../data/questions/gizi-v1.json";
export type Mode = "solo" | "pass" | "bot";
export const modes = {
  solo: "Solo",
  pass: "Pass N Play",
  bot: "Lawan Komputer",
};
export const pawnColors = ["Biru", "Merah", "Hijau", "Kuning"];
export type MovementSpeed = "slow" | "medium" | "fast";
export type QuestionLevel = "all" | "SD" | "SD-SMP" | "SMP-SMA";
export interface GameRules {
  forceSix: boolean;
  piecesKill: boolean;
  quizEnabled: boolean;
  questionLevel?: QuestionLevel;
}
export const defaultRules: GameRules = {
  forceSix: false,
  piecesKill: false,
  quizEnabled: true,
};
export interface Player {
  name: string;
  icon: number;
  pos: number;
  correct: number;
  total: number;
  bot: boolean;
  started?: boolean;
}
type Phase =
  | "ready"
  | "roll"
  | "step"
  | "special"
  | "capture"
  | "quiz"
  | "feedback"
  | "victory";
/**
 * Tercatat saat pemain mendarat di pangkal tangga / kepala ular saat mode kuis
 * aktif. Animasi naik/turun ditahan sampai hasil kuis menentukan apakah gerakan
 * itu dijalankan atau dibatalkan.
 */
export interface PendingSpecial {
  kind: "ladder" | "snake";
  dest: number;
}
export interface Game {
  players: Player[];
  map: number;
  mode: Mode;
  rules: GameRules;
  turn: number;
  phase: Phase;
  die: number;
  target: number;
  origin: number;
  captured: string[];
  question: number;
  bag: number[];
  deadline: number;
  remaining: number;
  paused: boolean;
  result: "correct" | "wrong" | "timeout" | null;
  pending: PendingSpecial | null;
  log: string[];
  round: number;
}
export function start(
  mode: Mode,
  map: number,
  players: Player[],
  rules: GameRules = defaultRules,
): Game {
  const normalizedRules = { ...rules };
  const startPos = normalizedRules.forceSix ? 0 : 1;
  return {
    mode,
    map,
    rules: normalizedRules,
    players: players.map((p) => ({
      ...p,
      pos: startPos,
      correct: 0,
      total: 0,
      started: !normalizedRules.forceSix,
    })),
    turn: 0,
    phase: "ready",
    die: 1,
    target: startPos,
    origin: startPos,
    captured: [],
    question: 0,
    bag: [],
    deadline: 0,
    remaining: 0,
    paused: false,
    result: null,
    pending: null,
    log: [
      normalizedRules.forceSix
        ? "Menunggu angka 6 untuk mulai melangkah."
        : "Permainan dimulai di petak 1.",
    ],
    round: 1,
  };
}
function openQuiz(g: Game, now: number, rng: () => number): Game {
  const bag = g.bag.length
    ? [...g.bag]
    : bank.questions.flatMap((question, index) =>
        !g.rules.questionLevel ||
        g.rules.questionLevel === "all" ||
        question.ageGroup === g.rules.questionLevel
          ? [index]
          : [],
      );
  const [question] = bag.splice(Math.floor(rng() * bag.length), 1);
  return {
    ...g,
    phase: "quiz",
    bag,
    question,
    deadline: now + 30000,
    result: null,
  };
}
function nextTurn(g: Game): Game {
  const turn = (g.turn + 1) % g.players.length;
  return {
    ...g,
    turn,
    phase: "ready",
    round: g.round + Number(turn === 0),
    result: null,
    captured: [],
    pending: null,
  };
}
/** Tangga/ular yang menunggu di petak tempat bidak baru saja berhenti. */
function hazardAt(g: Game, pos: number): PendingSpecial | null {
  const map = maps[g.map];
  if (map.ladders[pos]) return { kind: "ladder", dest: map.ladders[pos] };
  if (map.snakes[pos]) return { kind: "snake", dest: map.snakes[pos] };
  return null;
}
/** Kuis hanya menentukan gerakan tangga/ular, bukan setiap kotak biasa. */
function quizBeforeHazard(
  g: Game,
  hazard: PendingSpecial,
  now: number,
  rng: () => number,
): Game {
  return {
    ...openQuiz(g, now, rng),
    origin: g.players[g.turn].pos,
    pending: hazard,
  };
}
/** Jalan otomatis saat mode kuis nonaktif, atau setelah kuis menentukan hasil. */
function applyHazard(g: Game, hazard: PendingSpecial): Game {
  const player = g.players[g.turn];
  return {
    ...g,
    phase: "special",
    origin: player.pos,
    pending: null,
    players: g.players.map((p, i) =>
      i === g.turn ? { ...p, pos: hazard.dest } : p,
    ),
    log: [
      `${player.name} ${hazard.kind === "ladder" ? "naik" : "turun"} dari ${player.pos} ke ${hazard.dest}.`,
      ...g.log,
    ].slice(0, 30),
  };
}
export type Action =
  | { type: "roll" | "advance" | "next" | "pause" | "resume" }
  | { type: "answer"; choice: number };
export function reduce(
  g: Game,
  a: Action,
  now: number,
  rng: () => number,
): Game {
  if (a.type === "resume")
    return g.paused ? { ...g, paused: false, deadline: now + g.remaining } : g;
  if (g.paused || g.phase === "victory") return g;
  if (a.type === "pause")
    return { ...g, paused: true, remaining: Math.max(0, g.deadline - now) };
  const player = g.players[g.turn];
  const update = (delta: Partial<Player>) =>
    g.players.map((p, i) => (i === g.turn ? { ...p, ...delta } : p));
  const log = (line: string) => [line, ...g.log].slice(0, 30);
  if (a.type === "roll" && g.phase === "ready") {
    const die = Math.floor(rng() * 6) + 1;
    const started = player.started ?? !g.rules.forceSix;
    if (!started && die !== 6) {
      return {
        ...g,
        die,
        origin: player.pos,
        target: player.pos,
        captured: [],
        phase: "roll",
        log: log(`${player.name} melempar ${die} · butuh 6 untuk mulai.`),
      };
    }
    const unlockedNow = !started && die === 6;
    return {
      ...g,
      die,
      origin: player.pos,
      target: Math.min(100, player.pos + die),
      captured: [],
      players: unlockedNow ? update({ started: true }) : g.players,
      phase: "roll",
      log: log(
        unlockedNow
          ? `${player.name} melempar 6 dan mulai melangkah!`
          : `${player.name} melempar ${die}.`,
      ),
    };
  }
  if (a.type === "advance") {
    if (g.phase === "roll") {
      if (player.pos >= g.target) return nextTurn(g);
      return {
        ...g,
        phase: "step",
        origin: player.pos,
        players: update({ pos: player.pos + 1 }),
      };
    }
    if (g.phase === "step" && player.pos < g.target)
      return {
        ...g,
        origin: player.pos,
        players: update({ pos: player.pos + 1 }),
      };
    const hazard = hazardAt(g, player.pos);
    if (g.phase === "step" && hazard) {
      // Kuis menentukan dulu; animasi tangga/ular ditahan sampai hasilnya jelas.
      if (g.rules.quizEnabled) return quizBeforeHazard(g, hazard, now, rng);
      return applyHazard(g, hazard);
    }
    if (g.phase === "step" || g.phase === "special") {
      if (player.pos === 100) return { ...g, phase: "victory" };
      if (g.rules.piecesKill && player.pos > 1) {
        const victims = g.players.filter(
          (p, i) => i !== g.turn && p.pos === player.pos,
        );
        if (victims.length > 0) {
          const names = victims.map((v) => v.name);
          return {
            ...g,
            phase: "capture",
            origin: player.pos,
            captured: names,
            players: g.players.map((p, i) =>
              i !== g.turn && p.pos === player.pos
                ? {
                    ...p,
                    pos: g.rules.forceSix ? 0 : 1,
                    started: !g.rules.forceSix,
                  }
                : p,
            ),
            log: log(
              `${player.name} memakan bidak ${names.join(", ")} di petak ${player.pos}!`,
            ),
          };
        }
      }
      return nextTurn(g);
    }
    if (g.phase === "capture") return nextTurn(g);
  }
  if (a.type === "answer" && g.phase === "quiz") {
    const timeout = now >= g.deadline;
    if (a.choice < 0 && !timeout) return g;
    const correct =
      !timeout && a.choice === bank.questions[g.question].correctIndex;
    return {
      ...g,
      phase: "feedback",
      origin: player.pos,
      result: timeout ? "timeout" : correct ? "correct" : "wrong",
      players: update({
        total: player.total + 1,
        correct: player.correct + Number(correct),
      }),
      log: log(
        `${player.name} ${correct ? "menjawab benar" : "menjawab kurang tepat"}.`,
      ),
    };
  }
  if (a.type === "next" && g.phase === "feedback") {
    const pending = g.pending;
    // Tangga hanya naik saat benar; ular hanya menelan saat salah/kurang tepat.
    const proceed =
      pending !== null &&
      (pending.kind === "ladder"
        ? g.result === "correct"
        : g.result !== "correct");
    if (pending && proceed) return applyHazard(g, pending);
    return nextTurn(g);
  }
  return g;
}
