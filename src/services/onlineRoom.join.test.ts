import { beforeEach, describe, expect, it, vi } from "vitest";

const fakeRtdb = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  playerIds: [] as string[],
  returnNullOnce: new Set<string>(),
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
  const write = (path: string, value: unknown) => {
    const parts = path.split("/");
    const rootPath = parts.slice(0, 2).join("/");
    if (parts.length <= 2) { fakeRtdb.data.set(path, value); return; }
    const root = (fakeRtdb.data.get(rootPath) ?? {}) as Record<string, any>;
    let current = root;
    for (const part of parts.slice(2, -1)) {
      current[part] ??= {};
      current = current[part];
    }
    current[parts.at(-1)!] = value;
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

import { createRoom, getValidRoomPlayers, joinRoom, normalizeRoom, type OnlineRoom } from "./onlineRoom";

describe("Firebase room joining", () => {
  beforeEach(() => {
    fakeRtdb.data.clear();
    fakeRtdb.playerIds = ["host-id", "player-2", "player-3", "player-4", "player-5"];
    fakeRtdb.returnNullOnce.clear();
  });

  it("creates a one-player room, retries a null first transaction snapshot, then admits players 2–4 only", async () => {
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

    // Simulates Firebase calling the optimistic transaction updater before its
    // server room data reaches the local cache.
    fakeRtdb.returnNullOnce.add(roomPath);
    const second = await joinRoom(`  ${created.code.toLowerCase()}  `, "Pemain 2");
    expect(second.code).toBe(created.code);
    expect(getValidRoomPlayers((fakeRtdb.data.get(roomPath) as Omit<OnlineRoom, "code">).players)).toHaveLength(2);

    await joinRoom(created.code, "Pemain 3");
    await joinRoom(created.code, "Pemain 4");
    expect(getValidRoomPlayers((fakeRtdb.data.get(roomPath) as Omit<OnlineRoom, "code">).players).map((player) => player.icon))
      .toEqual([0, 1, 2, 3]);
    await expect(joinRoom(created.code, "Pemain 5")).rejects.toThrow("Room penuh. Maksimal 4 pemain.");
    expect(normalizeRoom("  ab c234  ")).toBe("ABC234");
  });
});
