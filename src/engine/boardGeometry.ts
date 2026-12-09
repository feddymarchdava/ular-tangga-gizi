export function center(cell: number) {
  const row = Math.floor((cell - 1) / 10),
    col = (cell - 1) % 10;
  return { x: (row % 2 ? 9 - col : col) * 100 + 50, y: (9 - row) * 100 + 50 };
}
