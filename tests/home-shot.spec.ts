import { test, expect } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1920, height: 980 },
  { name: "mobile", width: 390, height: 844 },
];

for (const viewport of viewports) {
  test(`home cards fit their content (${viewport.name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const cards = page.locator(".gh-mode-inner");
    await expect(cards).toHaveCount(3);
    const overflows = await cards.evaluateAll((nodes) =>
      nodes.map((node) => ({
        scroll: node.scrollHeight,
        client: node.clientHeight,
        text: node.textContent,
      })),
    );
    for (const card of overflows) {
      expect(card.scroll, JSON.stringify(card)).toBeLessThanOrEqual(card.client);
    }
    await page.screenshot({
      path: `test-results/home-${viewport.name}.png`,
      fullPage: false,
    });
  });
}