export interface BoardMap {
  name: string;
  detail: string;
  ladders: Record<number, number>;
  snakes: Record<number, number>;
}
const classicMaps: BoardMap[] = [
  {
    name: "Klasik",
    detail: "Seimbang",
    ladders: { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 },
    snakes: { 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 78 },
  },
  {
    name: "Jalur Baru",
    detail: "Rute alternatif",
    ladders: { 9: 47, 21: 41, 33: 49, 52: 72, 75: 95, 64: 83 },
    snakes: { 24: 4, 65: 35, 83: 57, 89: 53, 96: 76, 98: 79 },
  },
  {
    name: "Khusus Ular",
    detail: "Tantangan",
    ladders: {},
    snakes: {
      17: 6,
      38: 25,
      47: 28,
      52: 34,
      58: 42,
      75: 53,
      81: 61,
      92: 72,
      94: 85,
    },
  },
  {
    name: "Khusus Tangga",
    detail: "Santai",
    ladders: {
      4: 17,
      8: 29,
      22: 38,
      34: 54,
      36: 56,
      42: 63,
      51: 68,
      65: 84,
      73: 94,
      79: 98,
    },
    snakes: {},
  },
];
export const maps = [...classicMaps];
export const boardStyles = classicMaps.map(({ name, detail }) => ({ name, detail }));

// Each pair of route sets describes one board, independently of its tile theme.
const placements: Pick<BoardMap, "snakes" | "ladders">[] = [
  { snakes: { 99: 43, 84: 59, 75: 34, 48: 12, 38: 19 }, ladders: { 3: 39, 9: 31, 24: 58, 46: 86, 72: 93 } },
  { snakes: { 97: 64, 91: 30, 82: 41, 56: 36, 35: 14 }, ladders: { 2: 21, 6: 53, 28: 49, 44: 78, 69: 89 } },
  { snakes: { 98: 83, 94: 87, 77: 63, 73: 68, 45: 36, 42: 19, 90: 11 }, ladders: { 4: 17, 8: 13, 23: 38, 47: 54, 65: 76, 81: 99, 20: 80 } },
  { snakes: { 99: 59, 95: 47, 88: 69, 70: 32, 43: 21, 29: 10 }, ladders: { 2: 23, 7: 14, 31: 86, 39: 62, 48: 53, 72: 92 } },
  { snakes: { 97: 57, 93: 68, 82: 60, 74: 52, 66: 46, 38: 17, 27: 5 }, ladders: { 3: 18, 9: 28, 24: 44, 41: 61, 51: 73, 65: 85, 79: 98 } },
  { snakes: { 99: 2, 97: 37, 95: 55, 93: 73, 54: 7, 36: 5 }, ladders: { 3: 98, 4: 24, 6: 46, 8: 68, 9: 92, 45: 96 } },
];

function reverseRoutes(routes: Record<number, number>) {
  return Object.fromEntries(Object.entries(routes).map(([from, to]) => [to, Number(from)]));
}

for (const [i, { snakes, ladders }] of placements.entries()) {
  const variants = [
    { snakes, ladders },
    { snakes: reverseRoutes(ladders), ladders: reverseRoutes(snakes) },
    { snakes, ladders: {} },
    { snakes: {}, ladders },
  ];
  variants.forEach((routes, style) => maps.push({
    ...boardStyles[style], ...routes, name: `Papan ${i + 2} · ${boardStyles[style].name}`,
  }));
}

export const boardNumbers = Array.from({ length: placements.length + 1 }, (_, i) => i + 1);
