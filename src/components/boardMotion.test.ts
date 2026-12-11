import { describe, it, expect } from "vitest";
import { delayFor, dockExitDuration } from "./Board";
import { start, type Game } from "../engine/game";

const player = { name: "Rani", pos: 1, correct: 0, total: 0, bot: false, icon: 0 };

/** Game tepat setelah bidak keluar dari dok: origin 0 → petak 1, fase "step". */
function leavingDockGame(): Game {
  const g = start("solo", 0, [player], {
    forceSix: true,
    piecesKill: false,
    quizEnabled: false,
  });
  return {
    ...g,
    phase: "step",
    origin: 0,
    target: 6,
    die: 6,
    players: [{ ...g.players[0], pos: 1, started: true }],
  };
}

describe("Animasi bidak keluar dari dok", () => {
  it("memakai durasi geser sekitar 1100ms untuk semua kecepatan", () => {
    for (const speed of ["slow", "medium", "fast"] as const) {
      expect(dockExitDuration(false, speed)).toBe(1100);
    }
  });

  it("memendekkan durasi saat pengguna memilih kurangi gerakan", () => {
    expect(dockExitDuration(true, "medium")).toBe(140);
    expect(dockExitDuration(true, "slow")).toBe(140);
  });

  it("delayFor fase step dari dok sama dengan durasi animasi", () => {
    const g = leavingDockGame();
    for (const speed of ["slow", "medium", "fast"] as const) {
      expect(delayFor(g, false, speed)).toBe(dockExitDuration(false, speed));
    }
    expect(delayFor(g, true, "medium")).toBe(140);
  });

  it("langkah biasa tetap memakai delay pendek, bukan durasi keluar dok", () => {
    const g = leavingDockGame();
    const walking = {
      ...g,
      origin: 1,
      players: [{ ...g.players[0], pos: 2 }],
    };
    expect(delayFor(walking, false, "medium")).toBe(220);
    expect(delayFor(walking, true, "medium")).toBe(80);
  });
});

describe("Durasi kocokan dadu", () => {
  it("memakai tempo 1000ms untuk semua pilihan kecepatan", () => {
    const g = { ...start("solo", 0, [player]), phase: "roll" } as Game;
    for (const speed of ["slow", "medium", "fast"] as const) {
      expect(delayFor(g, false, speed)).toBe(1000);
    }
  });

  it("memendekkan fase lemparan saat pengguna memilih kurangi gerakan", () => {
    const g = { ...start("solo", 0, [player]), phase: "roll" } as Game;
    expect(delayFor(g, true, "medium")).toBe(110);
  });
});
