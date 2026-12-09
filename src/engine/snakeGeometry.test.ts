import { describe, it, expect } from "vitest";
import shapes from "../assets/snakes/shapes.json";
import { center } from "./boardGeometry";
import {
  MAX_BODY_WIDTH,
  MAX_CANVAS_WIDTH,
  MAX_HEAD_ALONG,
  snakeLayout,
  type SnakeShape,
} from "./snakeGeometry";

const shapeOf = (name: string) =>
  shapes.find((item) => item.name === name) as unknown as SnakeShape;

/** Terapkan matriks SVG `matrix(a b c d e f)` ke satu titik sprite. */
function apply(matrix: string, [x, y]: number[]) {
  const [a, b, c, d, e, f] = matrix
    .slice("matrix(".length, -1)
    .split(/[ ,]+/)
    .map(Number);
  return { x: a * x + c * y + e, y: b * x + d * y + f };
}

/** Skala memanjang = panjang hasil petakan / panjang asli (koordinat y). */
function alongScale(matrix: string, span: number) {
  const a = apply(matrix, [0, 0]);
  const b = apply(matrix, [0, span]);
  return Math.hypot(b.x - a.x, b.y - a.y) / span;
}

const longRoutes: [string, number, number][] = [
  ["rasberi", 99, 2],
  ["bluberi", 97, 37],
  ["daun", 90, 11],
  ["mangga", 98, 3],
  ["plum", 38, 19],
];

const shortRoutes: [string, number, number][] = [
  ["nila", 44, 24],
  ["koral", 42, 19],
  ["jeruk", 24, 4],
  ["lemon", 49, 28],
];

describe("snakeLayout", () => {
  it("menempelkan ekor tepat di tengah kotak tujuan pada rute panjang", () => {
    for (const [name, from, to] of longRoutes) {
      const shape = shapeOf(name);
      const layout = snakeLayout(shape, center(from), center(to), 0);
      const tail = apply(layout.body!.matrix, shape.line[shape.line.length - 1]);
      const target = center(to);
      expect(Math.hypot(tail.x - target.x, tail.y - target.y)).toBeLessThan(0.01);
    }
  });

  it("menempelkan kepala tepat di tengah kotak asal", () => {
    for (const [name, from, to] of [...longRoutes, ...shortRoutes]) {
      const shape = shapeOf(name);
      const layout = snakeLayout(shape, center(from), center(to), 0);
      const head = apply(layout.head.matrix, shape.line[0]);
      const origin = center(from);
      expect(Math.hypot(head.x - origin.x, head.y - origin.y)).toBeLessThan(0.01);
    }
  });

  it("menyambung leher tanpa celah antara potongan kepala dan badan", () => {
    for (const [name, from, to] of longRoutes) {
      const shape = shapeOf(name);
      const layout = snakeLayout(shape, center(from), center(to), 0);
      const [hx] = shape.line[0];
      const neck = [hx, shape.neck];
      const a = apply(layout.head.matrix, neck);
      const b = apply(layout.body!.matrix, neck);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.01);
      expect(layout.head.bottom).toBe(shape.neck);
      expect(layout.body!.top).toBe(shape.neck);
    }
  });

  it("membatasi lebar badan & kanvas agar ular panjang tetap ramping", () => {
    for (const [name, from, to] of longRoutes) {
      const shape = shapeOf(name);
      const layout = snakeLayout(shape, center(from), center(to), 0);
      const across = alongScale(layout.head.matrix, shape.neck);
      const width = Math.abs(
        apply(layout.head.matrix, [0, 0]).x - apply(layout.head.matrix, [shape.width, 0]).x,
      );
      expect(width).toBeLessThanOrEqual(MAX_CANVAS_WIDTH + 0.01);
      expect(width / shape.width).toBeLessThanOrEqual(MAX_BODY_WIDTH / shape.body + 0.01);
      expect(across).toBeGreaterThan(0);
    }
  });

  it("membatasi skala memanjang kepala pada rute sangat panjang", () => {
    const shape = shapeOf("rasberi");
    const layout = snakeLayout(shape, center(99), center(2), 0);
    const headScale = alongScale(layout.head.matrix, shape.neck);
    expect(headScale).toBeLessThanOrEqual(MAX_HEAD_ALONG + 0.01);
    // badan tetap direntang penuh supaya ekor sampai kotak 2
    expect(alongScale(layout.body!.matrix, shape.height - shape.neck)).toBeGreaterThan(
      MAX_HEAD_ALONG,
    );
  });

  it("rute pendek tetap memakai satu potong sprite (tanpa pemotongan)", () => {
    for (const [name, from, to] of shortRoutes) {
      const shape = shapeOf(name);
      const layout = snakeLayout(shape, center(from), center(to), 0);
      expect(layout.body).toBeNull();
      expect(layout.head.top).toBe(0);
      expect(layout.head.bottom).toBe(shape.height);
    }
  });

  it("mempertahankan panjang rute dari kotak asal ke kotak tujuan", () => {
    for (const [name, from, to] of [...longRoutes, ...shortRoutes]) {
      const shape = shapeOf(name);
      const a = center(from);
      const b = center(to);
      const layout = snakeLayout(shape, a, b, 0);
      const points = [...layout.path.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((m) => ({
        x: Number(m[1]),
        y: Number(m[2]),
      }));
      expect(points[0].x).toBeCloseTo(a.x, 0);
      expect(points[0].y).toBeCloseTo(a.y, 0);
      const last = points[points.length - 1];
      expect(last.x).toBeCloseTo(b.x, 0);
      expect(last.y).toBeCloseTo(b.y, 0);
    }
  });
});
