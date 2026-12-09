import { test, expect } from "@playwright/test";

// Urutan layer papan (bawah → atas): background kotak → angka kotak → tangga & ular → bidak.
// Angka kotak harus berada di bawah tangga & ular, baik di preview pemilihan papan maupun papan utama.
const orderOf = (svg: SVGElement) => {
  const nodes = Array.from(svg.querySelectorAll("*"));
  const idx = (el: Element) => nodes.indexOf(el);
  const numbers = svg.querySelector(".tile-numbers");
  const snakeImgs = Array.from(svg.querySelectorAll("image"));
  const snakePaths = Array.from(svg.querySelectorAll('path[id^="snake-"]'));
  return {
    numbersIdx: numbers ? idx(numbers) : -1,
    snakeMax: Math.max(-1, ...snakeImgs.map(idx), ...snakePaths.map(idx)),
    snakeCount: snakeImgs.length,
  };
};

test("angka kotak berada di bawah ular & tangga", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();

  const preview = page.locator(".board-picker-preview");
  await expect(preview).toBeVisible();

  for (const board of ["Papan 1", "Papan 7"]) {
    await page.getByRole("button", { name: board, exact: true }).click();
    const order = await preview.locator("svg").evaluate(orderOf);
    expect(order.numbersIdx).toBeGreaterThan(0);
    expect(order.snakeCount).toBeGreaterThan(0);
    expect(order.numbersIdx).toBeLessThan(order.snakeMax);
  }

  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();

  const board = page.locator("svg.board");
  await expect(board).toBeVisible();
  const order = await board.evaluate(orderOf);
  expect(order.numbersIdx).toBeGreaterThan(0);
  expect(order.numbersIdx).toBeLessThan(order.snakeMax);
});