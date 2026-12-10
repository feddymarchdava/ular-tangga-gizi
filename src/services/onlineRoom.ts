import {
  get,
  onDisconnect,
  onValue,
  ref,
  runTransaction,
  set,
  update,
  type Unsubscribe,
} from "firebase/database";
import { firebaseConfigured, getOrCreatePlayerId, realtimeDatabase } from "../lib/firebase";
import { reduce, start, type Action, type Game, type GameRules, type Player, type QuestionLevel } from "../engine/game";

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const PAWN_COLORS = ["Biru", "Merah", "Hijau", "Kuning"];
export interface OnlinePlayer {
  playerId: string;
  name: string;
  icon: number;
  seat: number;
  host: boolean;
  connected: boolean;
  joinedAt: number;
}
export interface OnlineRoom {
  code: string;
  hostId: string;
  status: "waiting" | "playing" | "finished";
  config: { themeIndex: number; quizEnabled: boolean; questionLevel: QuestionLevel; forceSix: boolean };
  players: Record<string, OnlinePlayer | null>;
  game?: Game;
  currentTurnIndex?: number;
  positions?: number[];
  lastRoll?: { value: number; nonce: number; playerId: string; at: number } | null;
  activeQuiz?: { question: number; playerId: string; kind: string } | null;
  lastAction?: string;
  winner?: string | null;
}

function database() {
  if (!firebaseConfigured || !realtimeDatabase) throw new Error("Online belum disiapkan. Admin game perlu mengisi konfigurasi Firebase.");
  return realtimeDatabase;
}
export function onlineAvailable() { return firebaseConfigured && Boolean(realtimeDatabase); }
export function normalizeRoom(code: string) { return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6); }
export function getPlayerId() { return getOrCreatePlayerId(); }

export function isOnlinePlayer(value: unknown): value is OnlinePlayer {
  if (!value || typeof value !== "object") return false;
  const person = value as Partial<OnlinePlayer>;
  return typeof person.playerId === "string" && person.playerId.length > 0 &&
    typeof person.name === "string" && Number.isInteger(person.icon) &&
    person.icon! >= 0 && person.icon! < PAWN_COLORS.length &&
    Number.isInteger(person.seat) && person.seat! >= 0 && person.seat! < 4 &&
    typeof person.host === "boolean" && typeof person.connected === "boolean" &&
    typeof person.joinedAt === "number" && Number.isFinite(person.joinedAt);
}
export function getValidRoomPlayers(players: OnlineRoom["players"] | null | undefined): OnlinePlayer[] {
  return Object.values(players ?? {}).filter(isOnlinePlayer);
}

export function addPlayerToRoom(
  room: OnlineRoom | null,
  playerId: string,
  nameInput: string,
  joinedAt = Date.now(),
): { room: OnlineRoom | null; reason?: "missing" | "not-waiting" | "full" | "no-colors" } {
  if (!room) return { room: null, reason: "missing" };
  const people = getValidRoomPlayers(room.players);
  const current = people.find((person) => person.playerId === playerId);
  if (current) {
    return {
      room: { ...room, players: { ...room.players, [playerId]: { ...current, connected: true } } },
    };
  }
  if (room.status !== "waiting") return { room: null, reason: "not-waiting" };
  if (people.length >= 4) return { room: null, reason: "full" };

  const usedColors = new Set(people.map((person) => PAWN_COLORS[person.icon]).filter((color): color is string => Boolean(color)));
  const icon = PAWN_COLORS.findIndex((color) => !usedColors.has(color));
  if (icon < 0) return { room: null, reason: "no-colors" };
  const usedSeats = new Set(people.map((person) => person.seat));
  const seat = [0, 1, 2, 3].find((candidate) => !usedSeats.has(candidate));
  if (seat === undefined) return { room: null, reason: "full" };
  const player: OnlinePlayer = {
    playerId,
    name: nameInput.trim().slice(0, 18) || `Pemain ${seat + 1}`,
    icon,
    seat,
    host: false,
    connected: true,
    joinedAt,
  };
  return { room: { ...room, players: { ...room.players, [playerId]: player } } };
}

async function armPresence(code: string, playerId: string) {
  const db = database();
  const presence = ref(db, `rooms/${code}/players/${playerId}/connected`);
  await onDisconnect(presence).set(false);
  await set(presence, true);
}
export function watchPresence(code: string, playerId: string): Unsubscribe {
  return onValue(ref(database(), ".info/connected"), (snapshot) => {
    if (snapshot.val()) void armPresence(code, playerId).catch(() => undefined);
  });
}

export async function createRoom(args: {
  name: string; icon: number; themeIndex: number; quizEnabled: boolean;
  questionLevel: QuestionLevel; forceSix: boolean;
}) {
  const db = database(), playerId = getPlayerId();
  const player: OnlinePlayer = { playerId, name: args.name.trim() || "Pemain 1", icon: args.icon, seat: 0, host: true, connected: true, joinedAt: Date.now() };
  const room: Omit<OnlineRoom, "code"> = {
    hostId: playerId, status: "waiting",
    config: { themeIndex: args.themeIndex, quizEnabled: args.quizEnabled, questionLevel: args.questionLevel, forceSix: args.forceSix },
    players: { [playerId]: player }, lastRoll: null, activeQuiz: null, winner: null,
  };
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
    const result = await runTransaction(ref(db, `rooms/${code}`), (current) => current === null ? room : undefined);
    if (result.committed) { await armPresence(code, playerId); return { code, playerId }; }
  }
  throw new Error("Kode room belum berhasil dibuat. Coba lagi.");
}

export async function joinRoom(codeInput: string, nameInput: string) {
  const db = database(), code = normalizeRoom(codeInput), playerId = getPlayerId();
  if (code.length !== 6) throw new Error("Masukkan kode room 6 karakter.");
  const roomRef = ref(db, `rooms/${code}`);
  let joined = false;
  let failure: "missing" | "not-waiting" | "full" | "no-colors" | undefined;

  // Warm the local RTDB cache before transacting. The first transaction callback
  // can still receive null while Firebase hydrates its local view; retry after
  // reading the server snapshot instead of interpreting that callback as full.
  const initial = await get(roomRef);
  if (!initial.exists()) throw new Error("Room tidak ditemukan.");

  for (let attemptNumber = 0; attemptNumber < 3; attemptNumber++) {
    joined = false;
    failure = undefined;
    const result = await runTransaction(roomRef, (room: OnlineRoom | null) => {
      // Firebase may rerun the updater with a different snapshot. Never carry
      // a prior iteration's success or error into this invocation.
      joined = false;
      failure = undefined;
      if (room === null) { failure = "missing"; return undefined; }
      const attempt = addPlayerToRoom(room, playerId, nameInput);
      if (!attempt.room) { failure = attempt.reason; return undefined; }
      joined = true;
      return attempt.room;
    });
    if (result.committed && joined) {
      await armPresence(code, playerId);
      return { code, playerId };
    }

    const latestSnapshot = await get(roomRef);
    const latest = latestSnapshot.val() as OnlineRoom | null;
    if (!latest) throw new Error("Room tidak ditemukan.");
    const currentPlayer = getValidRoomPlayers(latest.players).find((person) => person.playerId === playerId);
    if (currentPlayer) {
      await update(ref(db, `rooms/${code}/players/${playerId}`), { connected: true });
      await armPresence(code, playerId);
      return { code, playerId };
    }

    // Retry if a null transaction snapshot raced with an existing server room,
    // or Firebase reran/aborted its updater while the room still has capacity.
    const latestAttempt = addPlayerToRoom(latest, playerId, nameInput);
    if (latestAttempt.room && attemptNumber < 2) continue;
    failure = latestAttempt.reason ?? failure;
    if (failure === "not-waiting") throw new Error("Permainan room ini sudah dimulai.");
    if (failure === "full") throw new Error("Room penuh. Maksimal 4 pemain.");
    if (failure === "no-colors") throw new Error("Tidak ada warna bidak yang tersedia di room ini.");
    throw new Error("Gagal masuk ke room. Coba lagi.");
  }
  throw new Error("Gagal masuk ke room. Coba lagi.");
}

export function subscribeRoom(code: string, callback: (room: OnlineRoom | null) => void): Unsubscribe {
  return onValue(ref(database(), `rooms/${normalizeRoom(code)}`), (snapshot) => {
    const value = snapshot.val() as Omit<OnlineRoom, "code"> | null;
    callback(value ? { ...value, code: normalizeRoom(code) } : null);
  });
}
export async function readRoom(code: string): Promise<OnlineRoom | null> {
  const snapshot = await get(ref(database(), `rooms/${normalizeRoom(code)}`));
  const value = snapshot.val() as Omit<OnlineRoom, "code"> | null;
  return value ? { ...value, code: normalizeRoom(code) } : null;
}
export async function leaveRoom(code: string, playerId: string) {
  const db = database();
  await onDisconnect(ref(db, `rooms/${code}/players/${playerId}/connected`)).cancel();
  const snapshot = await get(ref(db, `rooms/${code}`));
  const room = snapshot.val() as OnlineRoom | null;
  if (!room) return;
  if (room.hostId === playerId && room.status === "waiting") {
    await set(ref(db, `rooms/${code}`), null);
    return;
  }
  await update(ref(db, `rooms/${code}/players/${playerId}`), { connected: false });
}
export async function changeRoomColor(code: string, playerId: string, icon: number) {
  if (icon < 0 || icon >= PAWN_COLORS.length) throw new Error("Warna bidak tidak valid.");
  const result = await runTransaction(ref(database(), `rooms/${code}/players`), (players: OnlineRoom["players"] | null) => {
    const person = players?.[playerId];
    if (!isOnlinePlayer(person)) return;
    const selectedColor = PAWN_COLORS[icon];
    if (getValidRoomPlayers(players).some((other) => other.playerId !== playerId && PAWN_COLORS[other.icon] === selectedColor)) return;
    return { ...players, [playerId]: { ...person, icon } };
  });
  if (!result.committed) throw new Error("Warna itu sudah dipakai pemain lain.");
}
export async function updateRoomConfig(code: string, playerId: string, config: OnlineRoom["config"]) {
  const roomRef = ref(database(), `rooms/${code}`);
  const result = await runTransaction(roomRef, (room: OnlineRoom | null) => {
    if (!room || room.hostId !== playerId || room.status !== "waiting") return;
    return { ...room, config };
  });
  if (!result.committed) throw new Error("Pengaturan lobby hanya bisa diubah Host.");
}
export async function startRoom(code: string, playerId: string) {
  const roomRef = ref(database(), `rooms/${code}`);
  const result = await runTransaction(roomRef, (room: OnlineRoom | null) => {
    const roster = getValidRoomPlayers(room?.players).sort((a, b) => a.seat - b.seat);
    if (!room || room.hostId !== playerId || room.status !== "waiting" || roster.length < 2) return;
    const players: Player[] = roster.map((person) => ({ playerId: person.playerId, name: person.name, icon: person.icon, pos: 1, correct: 0, total: 0, bot: false }));
    const rules: GameRules = { forceSix: room.config.forceSix, piecesKill: false, quizEnabled: room.config.quizEnabled, questionLevel: room.config.questionLevel };
    const game = start("pass", 0, players, rules);
    const positions = game.players.map((person) => person.pos);
    return { ...room, status: "playing", game, currentTurnIndex: 0, positions, lastRoll: null, activeQuiz: null, lastAction: "Permainan dimulai.", winner: null };
  });
  if (!result.committed) throw new Error("Host dapat mulai setelah minimal 2 pemain bergabung.");
}
export async function dispatchRoomAction(code: string, playerId: string, action: Action, hostId: string) {
  const gameRef = ref(database(), `rooms/${code}`);
  const result = await runTransaction(gameRef, (room: OnlineRoom | null) => {
    if (!room || room.status !== "playing" || !room.game) return;
    const roster = getValidRoomPlayers(room.players).sort((a, b) => a.seat - b.seat);
    const active = room.game.players[room.game.turn]?.playerId;
    const isAdvance = action.type === "advance";
    if (isAdvance ? playerId !== hostId : playerId !== active) return;
    const nextGame = reduce(room.game, action, Date.now(), Math.random);
    if (nextGame === room.game) return room;
    const rolled = action.type === "roll" && nextGame.phase === "roll";
    const positions = nextGame.players.map((person) => person.pos);
    const activeQuiz = nextGame.phase === "quiz" || nextGame.phase === "feedback"
      ? { question: nextGame.question, playerId: nextGame.players[nextGame.turn]?.playerId ?? "", kind: nextGame.pending?.kind ?? "" }
      : null;
    const lastAction = nextGame.log[0] ?? room.lastAction ?? "";
    const lastRoll = rolled ? { value: nextGame.die, nonce: (room.lastRoll?.nonce ?? 0) + 1, playerId, at: Date.now() } : room.lastRoll ?? null;
    const status = nextGame.phase === "victory" ? "finished" : room.status;
    const winner = nextGame.phase === "victory" ? nextGame.players[nextGame.turn]?.playerId ?? null : room.winner ?? null;
    return { ...room, players: Object.fromEntries(roster.map((p) => [p.playerId, p])), game: nextGame, currentTurnIndex: nextGame.turn, positions, lastRoll, activeQuiz, lastAction, winner, status };
  });
  if (!result.committed) return;
}
