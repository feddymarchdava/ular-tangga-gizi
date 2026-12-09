import { describe, it, expect } from "vitest";
import { reduce, start, type Game, type Action } from "./game";
import { center } from "./boardGeometry";
import { maps } from "../data/maps";
import bank from "../data/questions/gizi-v1.json";
const initial = () =>
  start("solo", 0, [
    { name: "Rani", pos: 1, correct: 0, total: 0, bot: false, icon: 0 },
  ]);
function run(g: Game, a: Action, t = 1000, r = 0) {
  return reduce(g, a, t, () => r);
}
/**
 * Jalankan satu lemparan sampai bidak berhenti: berhenti di kuis (pangkal
 * tangga/kepala ular), menang, atau giliran selesai di kotak biasa.
 */
function land(pos: number, roll: number, map = 0, rules?: Game["rules"]) {
  let g = start(
    "solo",
    map,
    [{ name: "Rani", pos: 1, correct: 0, total: 0, bot: false, icon: 0 }],
    rules,
  );
  g.players[0].pos = pos;
  g = run(g, { type: "roll" }, 1000, (roll - 0.5) / 6);
  for (let i = 0; i < 12 && !["quiz", "victory", "ready"].includes(g.phase); i++)
    g = run(g, { type: "advance" });
  return g;
}
describe("Papan dan giliran", () => {
  it("memakai 100 soal dan menyaring jenjang yang dipilih", () => {
    expect(bank.questions).toHaveLength(100);
    for (const level of ["SD", "SD-SMP", "SMP-SMA"] as const) {
      const game = initial();
      game.rules.questionLevel = level;
      game.players[0].pos = 3; // lempar 1 → pangkal tangga petak 4 membuka kuis
      let turn = run(game, { type: "roll" }, 1000, 0);
      for (let i = 0; i < 10 && turn.phase !== "quiz"; i++) {
        turn = run(turn, { type: "advance" }, 1000, 0);
      }
      expect(turn.phase).toBe("quiz");
      expect(bank.questions[turn.question].ageGroup).toBe(level);
      expect(turn.bag).toHaveLength(
        bank.questions.filter((question) => question.ageGroup === level)
          .length - 1,
      );
      expect(
        turn.bag.every((index) => bank.questions[index].ageGroup === level),
      ).toBe(true);
    }
  });
  it("memetakan 100 petak zig-zag unik", () => {
    expect(
      new Set(
        Array.from({ length: 100 }, (_, i) => JSON.stringify(center(i + 1))),
      ).size,
    ).toBe(100);
    expect([1, 10, 11, 100].map(center)).toEqual([
      { x: 50, y: 950 },
      { x: 950, y: 950 },
      { x: 950, y: 850 },
      { x: 50, y: 50 },
    ]);
  });
  it("menghasilkan keenam angka dadu dan mengunci lemparan", () => {
    for (let i = 1; i <= 6; i++) {
      const g = run(initial(), { type: "roll" }, 0, (i - 0.5) / 6);
      expect(g.die).toBe(i);
      expect(run(g, { type: "roll" })).toBe(g);
    }
  });
  it("memeriksa setiap ular dan tangga di empat peta", () => {
    expect(
      maps.slice(0, 4).map((m) => [
        Object.keys(m.ladders).length,
        Object.keys(m.snakes).length,
      ]),
    ).toEqual([
      [7, 8],
      [6, 6],
      [0, 9],
      [10, 0],
    ]);
    expect(maps).toHaveLength(28);
    maps.forEach((m, i) =>
      Object.entries({ ...m.snakes, ...m.ladders }).forEach(([s, e]) => {
        const landed = land(+s - 1, 1, i);
        expect(landed.phase).toBe("quiz");
        expect(landed.pending).toEqual({
          kind: m.ladders[+s] ? "ladder" : "snake",
          dest: e,
        });
        expect(landed.players[0].pos).toBe(+s);

        const answered = run(landed, {
          type: "answer",
          choice: bank.questions[landed.question].correctIndex,
        });
        expect(answered.players[0].pos).toBe(+s);
        const resolved = run(answered, { type: "next" });
        if (m.ladders[+s]) {
          expect(resolved.phase).toBe("special");
          expect(resolved.players[0].pos).toBe(e);
          expect(run(resolved, { type: "advance" }).phase).toBe("ready");
        } else {
          // Jawaban benar di kepala ular membuat pemain selamat dan tetap di petak itu.
          expect(resolved.phase).toBe("ready");
          expect(resolved.players[0].pos).toBe(+s);
        }
      }),
    );
  });
  it("tidak membuka kuis saat bidak berhenti di kotak biasa", () => {
    const g = land(1, 1);
    expect(g.phase).toBe("ready");
    expect(g.pending).toBeNull();
    expect(g.players[0].pos).toBe(2);
  });
  it("langsung menang saat mencapai atau melewati 100", () => {
    for (const roll of [1, 6]) expect(land(99, roll).phase).toBe("victory");
  });
  it("mencatat satu jawaban benar per lemparan", () => {
    const g = land(3, 1); // petak 4 = pangkal tangga
    expect(g.phase).toBe("quiz");
    const after = run(g, {
      type: "answer",
      choice: bank.questions[g.question].correctIndex,
    });
    expect(after.players[0]).toMatchObject({ pos: 4, total: 1, correct: 1 });
    expect(run(after, { type: "answer", choice: 1 })).toBe(after);
    const ladder = run(after, { type: "next" });
    expect(ladder.phase).toBe("special");
    expect(ladder.players[0].pos).toBe(25);
    expect(run(ladder, { type: "advance" }).phase).toBe("ready");
  });
  it("jawaban salah membatalkan naik tangga tanpa mundur", () => {
    const g = land(3, 1);
    const after = run(g, {
      type: "answer",
      choice: (bank.questions[g.question].correctIndex + 1) % 3,
    });
    expect(after.result).toBe("wrong");
    expect(after.players[0].pos).toBe(4);
    expect(after.players[0]).toMatchObject({ total: 1, correct: 0 });
    const next = run(after, { type: "next" });
    expect(next.phase).toBe("ready");
    expect(next.players[0].pos).toBe(4);
  });
  it("ular hanya menelan saat jawaban salah, jawaban benar membuat selamat", () => {
    const g = land(26, 1); // petak 27 = kepala ular
    expect(g.phase).toBe("quiz");
    expect(g.pending).toEqual({ kind: "snake", dest: 5 });
    const saved = run(g, {
      type: "answer",
      choice: bank.questions[g.question].correctIndex,
    });
    const stay = run(saved, { type: "next" });
    expect(stay.phase).toBe("ready");
    expect(stay.players[0].pos).toBe(27);

    const bitten = land(26, 1);
    const wrong = run(bitten, {
      type: "answer",
      choice: (bank.questions[bitten.question].correctIndex + 1) % 3,
    });
    const slide = run(wrong, { type: "next" });
    expect(slide.phase).toBe("special");
    expect(slide.players[0].pos).toBe(5);
    expect(run(slide, { type: "advance" }).phase).toBe("ready");
  });
  it("mode kuis nonaktif membuat tangga dan ular berjalan otomatis", () => {
    const off = { forceSix: false, piecesKill: false, quizEnabled: false };
    const ladder = land(3, 1, 0, off);
    expect(ladder.phase).toBe("ready");
    expect(ladder.players[0].pos).toBe(25);
    const snake = land(26, 1, 0, off);
    expect(snake.phase).toBe("ready");
    expect(snake.players[0].pos).toBe(5);
  });
  it("mode tanpa kuis langsung mengganti giliran tanpa dialog kuis", () => {
    let g = start(
      "pass",
      0,
      [
        { name: "Ayu", pos: 1, correct: 0, total: 0, bot: false, icon: 0 },
        { name: "Budi", pos: 1, correct: 0, total: 0, bot: false, icon: 1 },
      ],
      { forceSix: false, piecesKill: false, quizEnabled: false },
    );
    g = run(g, { type: "roll" }, 1000, (2 - 0.5) / 6);
    for (let i = 0; i < 10 && g.phase !== "ready"; i++)
      g = run(g, { type: "advance" });
    expect(g.phase).toBe("ready");
    expect(g.turn).toBe(1);
    expect(g.players[0].pos).toBe(3);
  });
  it("menolak jawaban tepat di tenggat atau setelah tab kembali", () => {
    const g = land(3, 1); // petak 4 = pangkal tangga → kuis terbuka
    for (const late of [0, 100000])
      expect(
        run(
          g,
          { type: "answer", choice: bank.questions[0].correctIndex },
          g.deadline + late,
        ).result,
      ).toBe("timeout");
  });
  it("menyimpan sisa waktu selama jeda", () => {
    const g = land(3, 1);
    const paused = run(g, { type: "pause" }, g.deadline - 3210);
    expect(run(paused, { type: "answer", choice: -1 }, 999999)).toBe(paused);
    const active = run(paused, { type: "resume" }, 100000);
    expect(active.deadline).toBe(103210);
    expect(run(active, { type: "answer", choice: -1 }, 103209)).toBe(active);
  });
  it("aturan Wajib Dadu 6 menahan bidak sampai mendapat angka 6", () => {
    let g = start(
      "pass",
      0,
      [
        { name: "Ayu", pos: 1, correct: 0, total: 0, bot: false, icon: 0 },
        { name: "Budi", pos: 1, correct: 0, total: 0, bot: false, icon: 1 },
      ],
      { forceSix: true, piecesKill: false, quizEnabled: true },
    );
    expect(g.players[0].pos).toBe(0);
    g = run(g, { type: "roll" }, 1000, (3 - 0.5) / 6);
    expect(g.die).toBe(3);
    expect(g.target).toBe(0);
    g = run(g, { type: "advance" });
    expect(g.phase).toBe("ready");
    expect(g.turn).toBe(1);
    expect(g.players[0].pos).toBe(0);
    expect(g.players[0].started).toBe(false);

    // Budi rolls 6 and enters board at tile 1 through 6
    g = run(g, { type: "roll" }, 1100, (6 - 0.5) / 6);
    expect(g.die).toBe(6);
    expect(g.target).toBe(6);
    expect(g.players[1].started).toBe(true);
    for (let i = 0; i < 10 && g.phase !== "ready"; i++)
      g = run(g, { type: "advance" });
    // Petak 6 adalah kotak biasa (bukan tangga/ular) → giliran selesai tanpa kuis.
    expect(g.phase).toBe("ready");
    expect(g.turn).toBe(0);
    expect(g.players[1].pos).toBe(6);
  });
  it("aturan Makan Bidak mengembalikan bidak lawan ke awal", () => {
    let g = start(
      "pass",
      2,
      [
        { name: "Ayu", pos: 1, correct: 0, total: 0, bot: false, icon: 0 },
        { name: "Budi", pos: 1, correct: 0, total: 0, bot: false, icon: 1 },
      ],
      { forceSix: true, piecesKill: true, quizEnabled: true },
    );
    g.players[0].pos = 2;
    g.players[0].started = true;
    g.players[1].pos = 5;
    g.players[1].started = true;

    g = run(g, { type: "roll" }, 1000, (3 - 0.5) / 6);
    for (let i = 0; i < 10 && !["capture", "quiz"].includes(g.phase); i++)
      g = run(g, { type: "advance" });
    expect(g.phase).toBe("capture");
    expect(g.captured).toEqual(["Budi"]);
    expect(g.players[0].pos).toBe(5);
    expect(g.players[1].pos).toBe(0);
    expect(g.players[1].started).toBe(false);

    g = run(g, { type: "advance" }, 1500, 0);
    // Tidak ada ular/tangga di petak 5 → giliran berpindah tanpa kuis.
    expect(g.phase).toBe("ready");
    expect(g.turn).toBe(1);
  });
});
