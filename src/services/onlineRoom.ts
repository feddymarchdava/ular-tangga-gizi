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
  playerIds?: string[] | Record<string, boolean>;
  game?: Game;
  currentTurnIndex?: number;
  positions?: number[];
  lastRoll?: { value: number; nonce: number; playerId: string; at: number } | null;
  activeQuiz?: { question: number; playerId: string; kind: string } | null;
  lastAction?: string;
  winner?: string | null;
}

/** Remove undefined values before passing data to Firebase Realtime Database. */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => stripUndefined(item)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .map(([key, item]) => [key, stripUndefined(item)])) as T;
  }
  return value;
}

/** Firebase omits empty arrays, so restore every Game array after reading it. */
export function hydrateGame(raw: Partial<Game> | null | undefined): Game | undefined {
  if (!raw) return undefined;
  const game = raw as Game;
  return {
    ...game,
    players: Array.isArray(game.players) ? game.players : [],
    captured: Array.isArray(game.captured) ? game.captured : [],
    bag: Array.isArray(game.bag) ? game.bag : [],
    log: Array.isArray(game.log) ? game.log : [],
  };
}

function hydrateRoom<T extends Omit<OnlineRoom, "code"> | OnlineRoom>(raw: T, code: string): OnlineRoom {
  return { ...raw, game: hydrateGame(raw.game), code };
}

function database() {
  if (!firebaseConfigured || !realtimeDatabase) throw new Error("Online belum disiapkan. Admin game perlu mengisi konfigurasi Firebase.");
  return realtimeDatabase;
}
export function onlineAvailable() { return firebaseConfigured && Boolean(realtimeDatabase); }
export function normalizeRoom(code: string) { return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6); }
export function getPlayerId() { return getOrCreatePlayerId(); }
function roomPlayerKey(code: string) { return `utg_room_pid_${code}`; }
function storedRoomPlayerId(code: string): string | null {
  try { return localStorage.getItem(roomPlayerKey(code)); } catch { return null; }
}
function rememberRoomPlayer(code: string, playerId: string) {
  try { localStorage.setItem(roomPlayerKey(code), playerId); } catch { /* storage may be unavailable */ }
}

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
function roomHasPlayerId(room: OnlineRoom, playerId: string): boolean {
  if (isOnlinePlayer(room.players?.[playerId])) return true;
  return Array.isArray(room.playerIds)
    ? room.playerIds.includes(playerId)
    : Boolean(room.playerIds && Object.hasOwn(room.playerIds, playerId));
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
    const result = await runTransaction(ref(db, `rooms/${code}`), (current) => current === null ? stripUndefined(room) : undefined);
    if (result.committed) { rememberRoomPlayer(code, playerId); await armPresence(code, playerId); return { code, playerId }; }
  }
  throw new Error("Kode room belum berhasil dibuat. Coba lagi.");
}

export async function joinRoom(codeInput: string, nameInput: string) {
  const db = database(), code = normalizeRoom(codeInput);
  if (code.length !== 6) throw new Error("Masukkan kode room 6 karakter.");
  const roomRef = ref(db, `rooms/${code}`);
  const snapshot = await get(roomRef);
  const raw = snapshot.val() as OnlineRoom | null;
  const room = raw ? { ...raw, game: hydrateGame(raw.game) } : null;
  if (!room) throw new Error("Room tidak ditemukan.");

  // A room-scoped ID lets this browser reclaim its seat after a tab/browser
  // restart, while sessionStorage IDs still distinguish new tabs by default.
  const rememberedId = storedRoomPlayerId(code);
  const playerId = rememberedId && roomHasPlayerId(room, rememberedId)
    ? rememberedId
    : getPlayerId();
  const isRegistered = roomHasPlayerId(room, playerId);

  if (room.status === "playing" || room.status === "finished") {
    if (!isRegistered) {
      if (room.status === "playing") {
        throw new Error("Permainan sudah dimulai. Hanya pemain yang sebelumnya ada di room ini yang bisa masuk kembali.");
      }
      throw new Error("Permainan di room ini sudah selesai.");
    }
    // Reconnect only toggles presence. Keep the player's seat, color, and game
    // state untouched while making the disconnect notice disappear promptly.
    rememberRoomPlayer(code, playerId);
    await armPresence(code, playerId);
    return { code, playerId };
  }

  const attempt = addPlayerToRoom(room, playerId, nameInput);
  if (!attempt.room) {
    if (attempt.reason === "not-waiting") throw new Error("Permainan room ini sudah dimulai.");
    if (attempt.reason === "full") throw new Error("Room penuh. Maksimal 4 pemain.");
    if (attempt.reason === "no-colors") throw new Error("Tidak ada warna bidak yang tersedia di room ini.");
    throw new Error("Gagal masuk ke room. Coba lagi.");
  }

  const nextPlayer = attempt.room.players[playerId];
  if (!nextPlayer) throw new Error("Gagal masuk ke room. Coba lagi.");
  await set(ref(db, `rooms/${code}/players/${playerId}`), stripUndefined(nextPlayer));
  rememberRoomPlayer(code, playerId);
  await armPresence(code, playerId);
  return { code, playerId };
}

export function subscribeRoom(code: string, callback: (room: OnlineRoom | null) => void): Unsubscribe {
  return onValue(ref(database(), `rooms/${normalizeRoom(code)}`), (snapshot) => {
    const value = snapshot.val() as Omit<OnlineRoom, "code"> | null;
    callback(value ? hydrateRoom(value, normalizeRoom(code)) : null);
  });
}
export async function readRoom(code: string): Promise<OnlineRoom | null> {
  const snapshot = await get(ref(database(), `rooms/${normalizeRoom(code)}`));
  const value = snapshot.val() as Omit<OnlineRoom, "code"> | null;
  return value ? hydrateRoom(value, normalizeRoom(code)) : null;
}
export async function leaveRoom(code: string, playerId: string) {
  const db = database();
  await onDisconnect(ref(db, `rooms/${code}/players/${playerId}/connected`)).cancel();
  const snapshot = await get(ref(db, `rooms/${code}`));
  const raw = snapshot.val() as OnlineRoom | null;
  const room = raw ? { ...raw, game: hydrateGame(raw.game) } : null;
  if (!room) return;
  if (room.hostId === playerId && room.status === "waiting") {
    await set(ref(db, `rooms/${code}`), null);
    return;
  }
  await update(ref(db, `rooms/${code}/players/${playerId}`), { connected: false });
}
export async function changeRoomColor(code: string, playerId: string, icon: number) {
  if (icon < 0 || icon >= PAWN_COLORS.length) throw new Error("Warna bidak tidak valid.");
  const db = database();
  const playersRef = ref(db, `rooms/${code}/players`);
  const snapshot = await get(playersRef);
  const players = snapshot.val() as OnlineRoom["players"] | null;
  const person = players?.[playerId];
  if (!isOnlinePlayer(person)) throw new Error("Pemain tidak ditemukan di room.");
  const selectedColor = PAWN_COLORS[icon];
  if (getValidRoomPlayers(players).some((other) => other.playerId !== playerId && PAWN_COLORS[other.icon] === selectedColor)) {
    throw new Error("Warna itu sudah dipakai pemain lain.");
  }
  await update(playersRef, stripUndefined({ [playerId]: { ...person, icon } }));
}
export async function updateRoomConfig(code: string, playerId: string, config: OnlineRoom["config"]) {
  const db = database();
  const roomRef = ref(db, `rooms/${code}`);
  const snapshot = await get(roomRef);
  const room = snapshot.val() as OnlineRoom | null;
  if (!room || room.hostId !== playerId || room.status !== "waiting") throw new Error("Pengaturan lobby hanya bisa diubah Host.");
  await update(roomRef, stripUndefined({ config }));
}
export async function startRoom(code: string, playerId: string) {
  const db = database();
  const roomRef = ref(db, `rooms/${code}`);
  const snapshot = await get(roomRef);
  const room = snapshot.val() as OnlineRoom | null;
  const roster = getValidRoomPlayers(room?.players).sort((a, b) => a.seat - b.seat);
  if (!room || room.hostId !== playerId || room.status !== "waiting" || roster.length < 2) {
    throw new Error("Host dapat mulai setelah minimal 2 pemain bergabung.");
  }
  const players: Player[] = roster.map((person) => ({ playerId: person.playerId, name: person.name, icon: person.icon, pos: 1, correct: 0, total: 0, bot: false }));
  const rules: GameRules = { forceSix: room.config.forceSix, piecesKill: false, quizEnabled: room.config.quizEnabled, questionLevel: room.config.questionLevel };
  const game = start("pass", 0, players, rules);
  const positions = game.players.map((person) => person.pos);
  await update(roomRef, stripUndefined({ status: "playing", game, currentTurnIndex: 0, positions, lastRoll: null, activeQuiz: null, lastAction: "Permainan dimulai.", winner: null }));
}
export async function dispatchRoomAction(code: string, playerId: string, action: Action, _hostId: string) {
  const db = database();
  const gameRef = ref(db, `rooms/${code}`);
  const snapshot = await get(gameRef);
  const raw = snapshot.val() as OnlineRoom | null;
  const room = raw ? { ...raw, game: hydrateGame(raw.game) } : null;
  if (!room || room.status !== "playing" || !room.game) return;
  const roster = getValidRoomPlayers(room.players).sort((a, b) => a.seat - b.seat);
  const active = room.game.players[room.game.turn]?.playerId;
  // Every action that advances a turn, including quiz answer/continue and
  // animation steps, belongs to the active player. Host status is unrelated.
  if (playerId !== active) return;
  const nextGame = reduce(room.game, action, Date.now(), Math.random);
  if (nextGame === room.game) return;
  const rolled = action.type === "roll" && nextGame.phase === "roll";
  const positions = nextGame.players.map((person) => person.pos);
  const activeQuiz = nextGame.phase === "quiz" || nextGame.phase === "feedback"
    ? { question: nextGame.question, playerId: nextGame.players[nextGame.turn]?.playerId ?? "", kind: nextGame.pending?.kind ?? "" }
    : null;
  const lastAction = nextGame.log[0] ?? room.lastAction ?? "";
  const lastRoll = rolled ? { value: nextGame.die, nonce: (room.lastRoll?.nonce ?? 0) + 1, playerId, at: Date.now() } : room.lastRoll ?? null;
  const status = nextGame.phase === "victory" ? "finished" : room.status;
  const winner = nextGame.phase === "victory" ? nextGame.players[nextGame.turn]?.playerId ?? null : room.winner ?? null;
  await set(gameRef, stripUndefined({ ...room, players: Object.fromEntries(roster.map((p) => [p.playerId, p])), game: nextGame, currentTurnIndex: nextGame.turn, positions, lastRoll, activeQuiz, lastAction, winner, status }));
}
