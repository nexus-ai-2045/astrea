import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const OUT = "/cursor/stores/bot/astrea-pr8-v6-screenshots";
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.ASTREA_UI_BASE ?? "http://127.0.0.1:3001";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

// 01 — 大画面ブース + クイック返信 + 自由入力
await page.goto(`${BASE}/hall?debug=1&skipTitle=1&focus=sei`, {
  waitUntil: "networkidle",
});
await page.getByText("館の入口").waitFor({ timeout: 45000 });
await page.locator('input[type="date"]').first().fill("1992-05-15");
await page
  .getByPlaceholder("例: 人間関係、お金、目標、人生の意義")
  .fill("転職と人間関係");
await page.getByRole("button", { name: "館に入る" }).click();
await page.waitForSelector(".hall-quick-chips", { timeout: 35000 });
await page.waitForSelector(".hall-booth-prop", { timeout: 15000 });
await page.screenshot({
  path: path.join(OUT, "01-booth-wide-and-choices.png"),
  fullPage: false,
});

// 02 — 手相カメラ UI + タロット（生年月日なし）
await page.goto(`${BASE}/hall?skipTitle=1&focus=tesou`, {
  waitUntil: "domcontentloaded",
});
await page.locator("#hall-tesou-capture").waitFor({ timeout: 15000 });
await page.screenshot({
  path: path.join(OUT, "02-tesou-camera-and-tarot-no-dob-part1.png"),
});

await page.goto(`${BASE}/hall?skipTitle=1&focus=you`, {
  waitUntil: "domcontentloaded",
});
await page
  .getByText("裏向きのカードを 3 枚めくる")
  .waitFor({ timeout: 15000 });
const dobCount = await page.locator('input[type="date"]').count();
if (dobCount === 0) {
  await page.screenshot({
    path: path.join(OUT, "02-tesou-camera-and-tarot-no-dob.png"),
  });
} else {
  await page.goto(`${BASE}/hall?skipTitle=1&focus=tesou`, {
    waitUntil: "domcontentloaded",
  });
  await page.screenshot({
    path: path.join(OUT, "02-tesou-camera-and-tarot-no-dob.png"),
  });
}

// 03 — 再訪リンク / 延長（鑑定完了画面）
await page.goto(`${BASE}/hall?debug=1&skipTitle=1&focus=sei`, {
  waitUntil: "networkidle",
});
await page.getByText("館の入口").waitFor({ timeout: 45000 });
await page.locator('input[type="date"]').first().fill("1990-01-01");
await page
  .getByPlaceholder("例: 人間関係、お金、目標、人生の意義")
  .fill("まとめテスト");
await page.getByRole("button", { name: "館に入る" }).click();
await page.waitForSelector("text=第一の鑑定", { timeout: 35000 });

for (let i = 0; i < 10; i += 1) {
  const complete = await page.getByText("鑑定終了").isVisible().catch(() => false);
  if (complete) break;
  await page.getByPlaceholder("いまの気持ちや相談").fill(`テスト往復 ${i + 1}`);
  await page.getByRole("button", { name: "送る" }).click();
  await page.waitForTimeout(1200);
}

await page.getByRole("button", { name: "再訪リンクを発行" }).click();
await page.waitForSelector("text=再訪リンク", { timeout: 15000 }).catch(() => {});
await page.screenshot({
  path: path.join(OUT, "03-repeater-share-and-extension.png"),
});

await browser.close();
console.log("saved to", OUT);