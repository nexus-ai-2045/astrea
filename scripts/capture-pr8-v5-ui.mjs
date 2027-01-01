import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const OUT = "/cursor/stores/bot/astrea-pr8-v5-ui-screenshots";
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.ASTREA_UI_BASE ?? "http://127.0.0.1:3000";
const useDebug = process.env.ASTREA_UI_DEBUG === "1";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// 01 — クリーンタイトル
await page.goto(`${BASE}/hall`, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".hall-title-screen h1", { timeout: 45000 });
await page.waitForFunction(() => {
  const bg = document.querySelector(".hall-title-screen__bg");
  return bg instanceof HTMLImageElement && bg.naturalWidth > 0;
});
await page.screenshot({ path: path.join(OUT, "01-title-clean.png") });

// 02 — スリム入力・章ラベル（dev + debug で最短入室。API 無し時は入口画面のみ）
const hallEntryUrl = useDebug
  ? `${BASE}/hall?debug=1&skipTitle=1&focus=sei`
  : `${BASE}/hall?skipTitle=1&focus=sei`;
await page.goto(hallEntryUrl, { waitUntil: "domcontentloaded" });
await page.getByLabel("生年月日").fill("1992-05-15");
await page.getByLabel("相談テーマ").fill("転職を考えている");
await page.getByRole("button", { name: "館に入る" }).click();
const inSession = await page
  .waitForSelector("text=第一の鑑定", { timeout: useDebug ? 25000 : 8000 })
  .then(() => true)
  .catch(() => false);
if (!inSession) {
  await page.goto(`${BASE}/hall?skipTitle=1&focus=sei`, {
    waitUntil: "domcontentloaded",
  });
  await page.getByLabel("相談テーマ").fill("転職を考えている");
}
if (inSession) {
  await page.getByPlaceholder("いまの気持ちや相談").fill("テスト送信");
  await page.getByRole("button", { name: "送る" }).click();
  await page.waitForSelector("text=直前を取り消す", { timeout: 25000 }).catch(() => {});
}
await page.evaluate(() => {
  for (const el of document.querySelectorAll("div, aside, section")) {
    const t = el.textContent || "";
    if (t.includes("デバッグ") && t.length > 200) el.style.display = "none";
  }
});
await page.screenshot({
  path: path.join(OUT, "02-hall-slim-input-and-phases.png"),
});

// 03 — 小道具＋表情（セッション入室後。未入室時は静ブース卓上のみ）
await page.goto(hallEntryUrl, { waitUntil: "domcontentloaded" });
await page.getByLabel("生年月日").fill("1992-05-15");
await page.getByLabel("相談テーマ").fill("鑑定の深掘り");
await page.getByRole("button", { name: "館に入る" }).click();
await page
  .waitForSelector(".hall-booth-prop", { timeout: useDebug ? 25000 : 12000 })
  .catch(async () => {
    await page.goto(`${BASE}/hall?skipTitle=1&focus=sei`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector(".hall-booth-prop", { timeout: 15000 });
  });
const prop = await page.locator(".hall-booth-prop img").first();
await prop.waitFor({ state: "visible" });
await page.waitForTimeout(800);
await page.screenshot({
  path: path.join(OUT, "03-booth-prop-and-expression.png"),
});

await browser.close();
console.log("saved to", OUT);