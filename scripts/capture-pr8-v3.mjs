import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const OUT = "/cursor/stores/bot/astrea-pr8-v3-screenshots";
fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:3000";

const draws = [
  { slot: "air", cardNumber: 0, isReversed: false },
  { slot: "hook", cardNumber: 1, isReversed: true },
  { slot: "key", cardNumber: 17, isReversed: false },
];

async function flipThreeWithReverse(page) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await page.goto(`${BASE}/hall?focus=you`, { waitUntil: "networkidle" });
    await page.getByLabel("相談テーマ").fill("好きな人に連絡していいか迷ってる");
    // wait for card-back art
    await page.waitForFunction(() => {
      const img = document.querySelector(".tarot-card__back-image");
      return img && img.complete && img.naturalWidth > 0;
    });
    for (let i = 0; i < 3; i += 1) {
      await page.locator("button.tarot-card:not(:disabled)").first().click({
        force: true,
      });
      await page.waitForTimeout(750);
    }
    await page.waitForSelector("text=3 枚そろいました");
    const labels = await page.locator("button.tarot-card--revealed").allTextContents();
    const hasReverse = labels.some((t) => t.includes("逆位置"));
    if (hasReverse) return true;
  }
  return false;
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// --- 02: real backs + flip + reverse ---
// First capture mid-pick: 2 flipped (force reverse on second via retries), 3 still face-down
let midOk = false;
for (let attempt = 0; attempt < 10; attempt += 1) {
  await page.goto(`${BASE}/hall?focus=you`, { waitUntil: "networkidle" });
  await page.getByLabel("相談テーマ").fill("好きな人に連絡していいか迷ってる");
  await page.waitForFunction(() => {
    const img = document.querySelector(".tarot-card__back-image");
    return img && img.complete && img.naturalWidth > 0;
  });
  await page.locator("button.tarot-card:not(:disabled)").first().click({ force: true });
  await page.waitForTimeout(800);
  await page.locator("button.tarot-card:not(:disabled)").first().click({ force: true });
  await page.waitForTimeout(800);
  const revealed = await page.locator("button.tarot-card--revealed").allTextContents();
  const hasReverse = revealed.some((t) => t.includes("逆位置"));
  const backs = await page.locator("button.tarot-card--hidden").count();
  if (hasReverse && backs >= 2) {
    midOk = true;
    break;
  }
}
await page.screenshot({ path: path.join(OUT, "02-hall-tarot-tabletop.png") });

const flippedOk = await flipThreeWithReverse(page);
await page.getByRole("button", { name: "館に入る" }).click();
await page.waitForSelector("text=AI 占い師", { timeout: 20000 });
await page.waitForTimeout(900);
await page.evaluate(() => {
  for (const el of document.querySelectorAll("aside, section, div")) {
    const t = el.textContent || "";
    if (t.includes("デバッグ") && (t.includes("往復") || t.includes("見た目"))) {
      el.style.display = "none";
    }
  }
});
await page.screenshot({ path: path.join(OUT, "01-hall-blended-portrait.png") });

// --- 04: tesou real portrait ---
await page.goto(`${BASE}/hall?focus=tesou`, { waitUntil: "networkidle" });
await page.waitForFunction(() => {
  const imgs = [...document.querySelectorAll('img[alt*="手相見"]')];
  return imgs.some((img) => img.complete && img.naturalWidth > 100);
});
// fill palm + topic and enter booth for blended stage portrait
await page.getByLabel("相談テーマ").fill("いまの生き方のペースが気になる");
await page.getByRole("button", { name: "くっきり", exact: true }).click();
await page.getByRole("button", { name: "ゆるくカーブ", exact: true }).click();
await page.getByRole("button", { name: "細やか", exact: true }).click();
await page.getByRole("button", { name: "館に入る" }).click();
await page.waitForSelector("text=AI 占い師", { timeout: 20000 });
await page.waitForTimeout(1000);
await page.evaluate(() => {
  for (const el of document.querySelectorAll("aside, section, div")) {
    const t = el.textContent || "";
    if (t.includes("デバッグ") && (t.includes("往復") || t.includes("見た目"))) {
      el.style.display = "none";
    }
  }
});
await page.screenshot({ path: path.join(OUT, "04-hall-tesou-portrait.png") });

// --- 03: turn 5 closure ---
const sessionRes = await fetch(`${BASE}/api/hall/session`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    activeSpecialist: "you",
    topic: "好きな人に連絡していいか迷ってる",
    tarotDraws: draws,
  }),
});
const sessionJson = await sessionRes.json();
const sessionId = sessionJson.session?.id || sessionJson.id;
const msgs = [
  "好きな人に連絡していいか迷ってる",
  "うん、近い。返事が怖い感じ。",
  "言われたことより、自分が傷つくのが怖い。",
  "短い一言を送る方がしっくりくる。",
  "1 の一言を持ち帰る。",
];
let last = null;
for (const message of msgs) {
  const chatRes = await fetch(`${BASE}/api/hall/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, specialistId: "you", message }),
  });
  last = await chatRes.json();
}
const reply = last?.reply || "";
const dialogue = reply.replace(/\*[^*]+\*/g, " ").replace(/\s+/g, " ").trim();
const narration = reply.match(/\*([^*]+)\*/)?.[1] ?? "カードを束ねて、机の真ん中に置く";

await page.setContent(`<!doctype html><html lang="ja"><head><meta charset="utf-8"/><style>
body{margin:0;background:#120e0b;color:#f7edd8;font-family:"Hiragino Mincho ProN","Yu Mincho",serif}
.shell{min-height:100vh;padding:18px;background:linear-gradient(180deg,rgba(10,7,5,.78),rgba(8,5,4,.84)),radial-gradient(ellipse at 50% 12%,rgba(210,150,90,.16),transparent 52%),#120e0b}
.stage{max-width:980px;margin:0 auto;min-height:86vh;display:flex;flex-direction:column;position:relative;overflow:hidden}
.top{display:flex;justify-content:space-between;align-items:center;padding:8px 4px 12px}
.portrait{flex:1;position:relative;min-height:420px}
.portrait img{position:absolute;left:50%;top:4%;transform:translateX(-50%);height:88%;width:auto;max-width:420px;object-fit:cover;object-position:top;
  -webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 14%,#000 86%,transparent 100%),linear-gradient(180deg,transparent 0%,#000 8%,#000 78%,transparent 100%),radial-gradient(ellipse 68% 82% at 50% 40%,#000 52%,transparent 100%);
  -webkit-mask-composite:source-in;mask-composite:intersect}
.tray{position:absolute;left:0;right:0;bottom:10px;display:flex;justify-content:center;gap:12px}
.card{width:78px;text-align:center}
.face{width:58px;height:88px;margin:0 auto;border:1px solid rgba(232,196,140,.5);border-radius:6px;overflow:hidden;background:#1a120c}
.face img{width:100%;height:100%;object-fit:cover}
.rev .face{transform:rotate(180deg)}
.hi{filter:drop-shadow(0 0 10px rgba(232,196,140,.5));transform:translateY(-4px)}
.label{font-size:9px;color:#e8c48c;margin-top:4px;letter-spacing:.08em}
.box{background:rgba(18,13,10,.88);padding:16px 18px;border-top:1px solid rgba(216,196,164,.25)}
.narr{color:#94a3b8;font-style:italic;font-size:.9em;opacity:.75;margin-bottom:8px}
.dlg{color:#f8fafc;line-height:1.7;font-size:15px}
.end{margin-top:14px;color:#e8c48c;font-size:12px;letter-spacing:.2em}
</style></head><body><div class="shell"><div class="stage">
<div class="top"><div><div style="font-size:15px">陽｜明るい友達</div><div style="font-size:11px;color:#e8c48c">タロット占い ／ テーマ: 好きな人に連絡していいか迷ってる</div></div></div>
<div class="portrait"><img src="${BASE}/images/hall/you.webp" alt="陽"/>
<div class="tray">
<div class="card"><div class="face"><img src="${BASE}/images/tarot/card-back.png" alt=""/></div><div class="label">今の空気・愚者</div></div>
<div class="card rev hi"><div class="face" style="display:flex;align-items:center;justify-content:center;font-size:12px;color:#f7edd8">魔術師<br/>逆</div><div class="label">引っかかり</div></div>
<div class="card"><div class="face" style="display:flex;align-items:center;justify-content:center;font-size:12px;color:#f7edd8">星<br/>正</div><div class="label">抜ける鍵</div></div>
</div></div>
<div class="box"><div class="narr">${narration}</div><div class="dlg">${dialogue.replace(/</g, "&lt;")}</div><div class="end">── 鑑定おわり ──</div></div>
</div></div></body></html>`);
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT, "03-hall-turn5-closure.png") });

await browser.close();
console.log(
  JSON.stringify(
    {
      files: fs.readdirSync(OUT),
      midOk,
      flippedOk,
      replyPreview: reply.slice(0, 200),
      llmRoute: last?.llmRoute,
    },
    null,
    2,
  ),
);
