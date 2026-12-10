import { beforeEach, describe, expect, it, vi } from "vitest";

const fakeRtdb = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  playerIds: [] as string[],
  returnNullOnce: new Set<string>(),
  storage: new Map<string, string>(),
}));

vi.mock("../lib/firebase", () => ({
  firebaseConfigured: true,
  realtimeDatabase: {},
  getOrCreatePlayerId: () => fakeRtdb.playerIds.shift() ?? "unexpected-player",
}));

vi.mock("firebase/database", () => {
  const read = (path: string) => {
    if (fakeRtdb.data.has(path)) return fakeRtdb.data.get(path);
    const parts = path.split("/");
    const rootPath = parts.slice(0, 2).join("/");
    let value: any = fakeRtdb.data.get(rootPath);
    for (const part of parts.slice(2)) value = value?.[part];
    return value ?? null;
  };
  const firebaseValue = (value: unknown): unknown => {
    if (value === undefined) throw new Error("Firebase RTDB does not accept undefined values.");
    if (Array.isArray(value)) return value.length ? value.map(firebaseValue) : undefined;
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value)
        .filter(([, child]) => child !== undefined && !(Array.isArray(child) && child.length === 0))
        .map(([key, child]) => [key, firebaseValue(child)]));
    }
    return value;
  };
  const write = (path: string, input: unknown) => {
    const value = firebaseValue(input);
    const parts = path.split("/");
    const rootPath = parts.slice(0, 2).join("/");
    if (parts.length <= 2) { fakeRtdb.data.set(path, value); return; }
    const root = (fakeRtdb.data.get(rootPath) ?? {}) as Record<string, any>;
    let current = root;
    for (const part of parts.slice(2, -1)) {
      current[part] ??= {};
      current = current[part];
    }
    if (value === undefined || value === null) delete current[parts.at(-1)!];
    else current[parts.at(-1)!] = value;
    fakeRtdb.data.set(rootPath, root);
  };
  return {
    ref: (_db: unknown, path: string) => ({ path }),
    get: async (reference: { path: string }) => {
      const value = read(reference.path);
      return { val: () => value, exists: () => value !== null };
    },
    set: async (reference: { path: string }, value: unknown) => write(reference.path, value),
    update: async (reference: { path: string }, value: Record<string, unknown>) => {
      write(reference.path, { ...(read(reference.path) as object ?? {}), ...value });
    },
    runTransaction: async (reference: { path: string }, updater: (value: any) => any) => {
      if (fakeRtdb.returnNullOnce.delete(reference.path)) {
        expect(updater(null)).toBeUndefined();
        return { committed: false };
      }
      const next = updater(read(reference.path));
      if (next === undefined) return { committed: false };
      write(reference.path, next);
      return { committed: true };
    },
    onDisconnect: () => ({ set: async () => undefined, cancel: async () => undefined }),
    onValue: () => () => undefined,
  };
});

import { createRoom, dispatchRoomAction, getValidRoomPlayers, joinRoom, normalizeRoom, startRoom, type OnlineRoom } from "./onlineRoom";
import { start } from "../engine/game";
import { maps } from "../data/maps";
import bank from "../data/questions/gizi-v1.json";

describe("Firebase room joining", () => {
  beforeEach(() => {
    fakeRtdb.data.clear();
    fakeRtdb.playerIds = ["host-id", "player-2", "player-3", "player-4", "player-5"];
    fakeRtdb.returnNullOnce.clear();
    fakeRtdb.storage.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => fakeRtdb.storage.get(key) ?? null,
      setItem: (key: string, value: string) => fakeRtdb.storage.set(key, value),
    });
  });

  it("creates a one-player room, then admits players 2–4 only", async () => {
    const created = await createRoom({
      name: "Host",
      icon: 0,
      themeIndex: 0,
      quizEnabled: true,
      questionLevel: "all",
      forceSix: false,
    });
    const roomPath = `rooms/${created.code}`;
    const current = fakeRtdb.data.get(roomPath) as Omit<OnlineRoom, "code">;
    expect(getValidRoomPlayers(current.players)).toHaveLength(1);

    // Joining reads the latest room and writes only the new player's record.
    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    const second = await joinRoom(`  ${created.code.toLowerCase()}  `, "Pemain 2");
    expect(second.code).toBe(created.code);
    expect(getValidRoomPlayers((fakeRtdb.data.get(roomPath) as Omit<OnlineRoom, "code">).players)).toHaveLength(2);

    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    await joinRoom(created.code, "Pemain 3");
    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    await joinRoom(created.code, "Pemain 4");
    expect(getValidRoomPlayers((fakeRtdb.data.get(roomPath) as Omit<OnlineRoom, "code">).players).map((player) => player.icon))
      .toEqual([0, 1, 2, 3]);
    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    await expect(joinRoom(created.code, "Pemain 5")).rejects.toThrow("Room penuh. Maksimal 4 pemain.");
    expect(normalizeRoom("  ab c234  ")).toBe("ABC234");
  });

  it("reconnects the room-scoped player ID to a playing room and preserves its game", async () => {
    fakeRtdb.playerIds = ["returning-id", "new-session-id"];
    const created = await createRoom({ name: "Kembali", icon: 0, themeIndex: 0, quizEnabled: true, questionLevel: "all", forceSix: false });
    const path = `rooms/${created.code}`;
    const room = fakeRtdb.data.get(path) as Omit<OnlineRoom, "code">;
    room.status = "playing";
    room.players["returning-id"]!.connected = false;
    room.game = { ...start("pass", 0, [], { forceSix: false, piecesKill: false, quizEnabled: true }), phase: "quiz", question: 7, pending: { kind: "ladder", dest: 25 }, log: ["menunggu jawaban"] };
    room.positions = [4, 1];
    const priorPlayers = structuredClone(room.players);
    const priorGame = structuredClone(room.game);
    const priorPositions = [...room.positions];
    await joinRoom(created.code, "Kembali");
    const reconnected = fakeRtdb.data.get(path) as Omit<OnlineRoom, "code">;
    expect(reconnected.players["returning-id"]?.connected).toBe(true);
    expect(reconnected.players).toEqual({
      ...priorPlayers,
      "returning-id": { ...priorPlayers["returning-id"], connected: true },
    });
    expect(reconnected.game).toMatchObject({ phase: "quiz", question: 7, pending: { kind: "ladder", dest: 25 }, log: ["menunggu jawaban"] });
    expect(reconnected.game).toEqual(priorGame);
    expect(reconnected.positions).toEqual(priorPositions);
  });

  it("rejects a new player from a different device after the room starts without changing room data", async () => {
    fakeRtdb.playerIds = ["host-id", "active-id", "new-device-id"];
    const created = await createRoom({ name: "Host", icon: 0, themeIndex: 0, quizEnabled: true, questionLevel: "all", forceSix: false });
    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    await joinRoom(created.code, "Aktif");
    await startRoom(created.code, created.playerId);

    const path = `rooms/${created.code}`;
    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    const before = structuredClone(fakeRtdb.data.get(path));
    await expect(joinRoom(created.code, "Pemain Baru"))
      .rejects.toThrow("Permainan sudah dimulai. Hanya pemain yang sebelumnya ada di room ini yang bisa masuk kembali.");
    expect(fakeRtdb.data.get(path)).toEqual(before);
  });

  it("rejects new players from finished rooms", async () => {
    fakeRtdb.playerIds = ["host-id", "new-device-id"];
    const created = await createRoom({ name: "Host", icon: 0, themeIndex: 0, quizEnabled: true, questionLevel: "all", forceSix: false });
    const path = `rooms/${created.code}`;
    const room = fakeRtdb.data.get(path) as Omit<OnlineRoom, "code">;
    room.status = "finished";
    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    const before = structuredClone(room);
    await expect(joinRoom(created.code, "Pemain Baru"))
      .rejects.toThrow("Permainan di room ini sudah selesai.");
    expect(fakeRtdb.data.get(path)).toEqual(before);
  });

  it.each([
    { kind: "ladder", pos: 4, correct: true, finalPos: 25 },
    { kind: "snake", pos: 27, correct: false, finalPos: 5 },
    { kind: "mystery", pos: maps[0].mystery[0], correct: true, finalPos: maps[0].mystery[0] + 2 },
  ])("synchronizes an online $kind quiz through completion and passes the turn", async ({ kind, pos, correct, finalPos }) => {
    fakeRtdb.playerIds = ["host-id", "active-id"];
    const created = await createRoom({ name: "Host", icon: 0, themeIndex: 0, quizEnabled: true, questionLevel: "all", forceSix: false });
    fakeRtdb.storage.delete(`utg_room_pid_${created.code}`);
    const joined = await joinRoom(created.code, "Aktif");
    await startRoom(created.code, created.playerId);
    const path = `rooms/${created.code}`;
    const room = fakeRtdb.data.get(path) as OnlineRoom;
    const game = room.game!;
    game.phase = "step";
    game.turn = 1;
    game.players[1].pos = pos;
    game.target = pos;
    game.origin = pos;
    game.die = 1;
    await dispatchRoomAction(created.code, joined.playerId, { type: "advance" }, created.playerId);
    let synced = (fakeRtdb.data.get(path) as OnlineRoom).game!;
    expect(synced.phase).toBe("quiz");
    expect(synced.pending?.kind).toBe(kind);
    const right = bank.questions[synced.question].correctIndex;
    await dispatchRoomAction(created.code, joined.playerId, { type: "answer", choice: correct ? right : (right + 1) % 3 }, created.playerId);
    synced = (fakeRtdb.data.get(path) as OnlineRoom).game!;
    expect(synced.phase).toBe("feedback");
    expect(synced.pending?.kind).toBe(kind);
    await dispatchRoomAction(created.code, joined.playerId, { type: "next" }, created.playerId);
    synced = (fakeRtdb.data.get(path) as OnlineRoom).game!;
    if (synced.phase === "special") {
      await dispatchRoomAction(created.code, joined.playerId, { type: "advance" }, created.playerId);
      synced = (fakeRtdb.data.get(path) as OnlineRoom).game!;
    }
    expect(synced.phase).toBe("ready");
    expect(synced.turn).toBe(0);
    expect(synced.players[1].pos).toBe(finalPos);
    expect((fakeRtdb.data.get(path) as OnlineRoom).activeQuiz).toBeNull();
  });
});
