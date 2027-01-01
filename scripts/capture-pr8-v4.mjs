import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const OUT = "/cursor/stores/bot/astrea-pr8-v4-screenshots";
fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:3000";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// 01 — タイトル画面
await page.goto(`${BASE}/hall`, { waitUntil: "networkidle" });
await page.waitForSelector("text=夜の占いの館");
await page.screenshot({ path: path.join(OUT, "01-title-screen.png") });

// 02 — カーテン転換（タイトル → 廊下）
await page.getByRole("button", { name: "館に入る" }).click();
await page.waitForTimeout(320);
await page.screenshot({ path: path.join(OUT, "02-curtain-transition.png") });
await page.waitForSelector("text=館の入口", { timeout: 8000 });

// 03 — 実カード 22 枚デッキ＋逆位置（陽・タロット入口）
await page.goto(`${BASE}/hall?skipTitle=1&focus=you`, {
  waitUntil: "networkidle",
});
await page.getByLabel("相談テーマ").fill("方向性を占ってほしい");
await page.waitForFunction(() => {
  const img = document.querySelector(".tarot-card__back-image");
  return img && img.complete && img.naturalWidth > 0;
});
for (let flip = 0; flip < 3; flip += 1) {
  await page.locator("button.tarot-card:not(:disabled)").first().click({
    force: true,
  });
  await page.waitForTimeout(700);
}
await page.waitForSelector("text=3 枚そろいました");
const artOk = await page.waitForFunction(() => {
  const arts = document.querySelectorAll("img.tarot-card__art");
  return arts.length >= 1 && [...arts].some((img) => img.naturalWidth > 0);
});
if (!artOk) {
  throw new Error("tarot deck art did not load");
}
const reverseOk = await page.evaluate(() => {
  return [...document.querySelectorAll("img.tarot-card__art")].some((img) =>
    img.classList.contains("rotate-180"),
  );
});
if (!reverseOk) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await page.goto(`${BASE}/hall?skipTitle=1&focus=you`, {
      waitUntil: "networkidle",
    });
    await page.getByLabel("相談テーマ").fill("方向性を占ってほしい");
    for (let i = 0; i < 3; i += 1) {
      await page.locator("button.tarot-card:not(:disabled)").first().click({
        force: true,
      });
      await page.waitForTimeout(700);
    }
    const ok = await page.evaluate(() =>
      [...document.querySelectorAll("img.tarot-card__art")].some((img) =>
        img.classList.contains("rotate-180"),
      ),
    );
    if (ok) break;
  }
}
await page.screenshot({ path: path.join(OUT, "03-tarot-22-real-deck.png") });

await browser.close();
console.log("saved to", OUT);