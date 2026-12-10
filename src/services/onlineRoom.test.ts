import { describe, expect, it } from "vitest";
import {
  addPlayerToRoom,
  getValidRoomPlayers,
  type OnlinePlayer,
  type OnlineRoom,
} from "./onlineRoom";

function makeRoom(players: Record<string, OnlinePlayer | null>): OnlineRoom {
  return {
    code: "ABC234",
    hostId: "host",
    status: "waiting",
    config: { themeIndex: 0, quizEnabled: true, questionLevel: "all", forceSix: false },
    players,
  };
}

function person(playerId: string, seat: number, icon: number): OnlinePlayer {
  return { playerId, name: playerId, seat, icon, host: seat === 0, connected: true, joinedAt: seat };
}

describe("room player admission", () => {
  it("admits players two through four and reports full only for player five", () => {
    let room = makeRoom({ host: person("host", 0, 0) });

    for (let seat = 1; seat <= 3; seat++) {
      const result = addPlayerToRoom(room, `p${seat + 1}`, `Pemain ${seat + 1}`, seat);
      expect(result.reason).toBeUndefined();
      expect(result.room).not.toBeNull();
      room = result.room!;
      expect(getValidRoomPlayers(room.players)).toHaveLength(seat + 1);
      expect(room.players[`p${seat + 1}`]?.icon).toBe(seat);
    }

    const fifth = addPlayerToRoom(room, "p5", "Pemain 5", 5);
    expect(fifth.room).toBeNull();
    expect(fifth.reason).toBe("full");
  });

  it("ignores null slots and non-player properties when counting players and colors", () => {
    const room = makeRoom({
      host: person("host", 0, 0),
      empty: null,
      metadata: { note: "not a player" } as unknown as OnlinePlayer,
    });

    expect(getValidRoomPlayers(room.players)).toHaveLength(1);
    const joined = addPlayerToRoom(room, "p2", "Pemain 2", 2);
    expect(joined.room?.players.p2?.icon).toBe(1);
    expect(getValidRoomPlayers(joined.room?.players)).toHaveLength(2);
  });

  it("reconnects an existing player after a game has started", () => {
    const room = makeRoom({ host: { ...person("host", 0, 0), connected: false } });
    room.status = "playing";

    const rejoined = addPlayerToRoom(room, "host", "Host", 10);
    expect(rejoined.reason).toBeUndefined();
    expect(rejoined.room?.players.host?.connected).toBe(true);
    expect(getValidRoomPlayers(rejoined.room?.players)).toHaveLength(1);
  });
});
