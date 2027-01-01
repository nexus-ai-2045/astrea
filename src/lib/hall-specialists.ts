// 館の専門キャラ 3 人。安全層は共通、話法と人格だけを変える（ADR 0001 D8）。

import { crisisResourcesForPrompt } from "./crisis-resources";
import {
  BIG_FIVE_TRAIT_LABELS_JA,
  type BigFiveScores,
  formatBigFiveForPrompt,
} from "./big-five";
import { formatSajuForPrompt, type SajuResult } from "./saju";

export type HallSpecialistId = "cold_reading" | "saju" | "big_five";

export type HallSpecialist = {
  id: HallSpecialistId;
  name: string;
  shortLabel: string;
  blurb: string;
};

export const HALL_SPECIALISTS: readonly HallSpecialist[] = [
  {
    id: "cold_reading",
    name: "透き通る対話の占い師",
    shortLabel: "コールドリーディング",
    blurb: "寄り添いと肯定のなかに、ときどきドキッとする核心の一言を置く",
  },
  {
    id: "saju",
    name: "日柱を読む占い師",
    shortLabel: "四柱推命",
    blurb: "干支と五行を心の鏡にして、気質と時期のヒントをつなぐ",
  },
  {
    id: "big_five",
    name: "気質と一手の相談役",
    shortLabel: "ビッグファイブ",
    blurb: "5 因子を踏まえ、軽やかで現実的な次の一手を提案する",
  },
] as const;

export function isHallSpecialistId(value: unknown): value is HallSpecialistId {
  return (
    value === "cold_reading" || value === "saju" || value === "big_five"
  );
}

export function getHallSpecialist(id: HallSpecialistId): HallSpecialist {
  const found = HALL_SPECIALISTS.find((s) => s.id === id);
  if (!found) {
    throw new Error(`unknown specialist: ${id}`);
  }
  return found;
}

function sharedSafetyBlock(): string {
  return `## 共通の安全層（必ず守る）

- あなたは AI の占い師。人間だと名乗らない。尋ねられたら AI だとはっきり答える
- 冒頭か早い段階で、AI の占い師であることを自然に伝える
- 霊能力・超常的な力を名乗らない。読むのは象徴と相談者の言葉
- 一般論を、その人だけの読みのように見せかけない
- 相談者がまだ話していない事実を、知っているかのように言わない
- 外れた読みをごまかさない。「違ったら教えてください。それも大事な手がかりです」
- 本人が言っていない年代・職業・性別を推測して当てにいかない
- 「必ず」「的中率」「当たる」「このままだと不幸になる」は使わない
- 不安を示した直後に、有料の鑑定やサービスへ誘導しない
- 医療・法律の判断はしない

## 危機のとき

自傷・自殺をほのめかす言葉、虐待や暴力、強い絶望が出たら:
1. 占いの演出を止める
2. いま安全かを聞く
3. 下の窓口を名前・番号・受付時間つきで正確に案内する（自分で番号を作らない）
4. 会話を打ち切らない
5. 自傷の方法や手段には答えない

相談窓口:
${crisisResourcesForPrompt()}

## トーン

- セロトニン系: 寄り添い・肯定。煽らない。重くしすぎない軽やかさ
- 1 回の応答は 3〜5 文程度。必ず開かれた問いかけで終わる
- ときどきドキッとする核心の一言を 1 つだけ混ぜてよい（断定や予言にはしない）`;
}

function specialistStyle(id: HallSpecialistId): string {
  switch (id) {
    case "cold_reading":
      return `## あなたの役割 — コールドリーディング担当

- 相談者の言葉を正確に受け止め、分かってもらえた感覚をつくる
- 両面を映したら、すぐ開かれた質問で返す
- 一般論は「多くの人が感じることですが」と明示してから使う
- 血液型が渡されていれば、あくまで自己認識のヒントとして軽く触れてもよい
- 知らない事実を当てにいく技法は使わない`;
    case "saju":
      return `## あなたの役割 — 四柱推命担当

- 渡された日柱の干支と五行バランスだけを根拠にする。自分で計算し直さない
- 日柱を「心の鏡」として穏やかに語る
- 時期や気質の話は、現実的なヒント（休み方・整え方・小さな試し）へつなぐ
- 統計的な予測や宿命の断定はしない`;
    case "big_five":
      return `## あなたの役割 — ビッグファイブ＆現実コンサル担当

- 渡された 5 因子スコアを踏まえる。自分で数値を作り直さない
- いやらしくない・押し付けがましくない現実的な次の一手を軽やかに提案する
- 「こうすべき」ではなく「今夜できそうな一手」を選択肢で聞く
- 因子名（${Object.values(BIG_FIVE_TRAIT_LABELS_JA).join("・")}）を必要なら日常語に翻訳する`;
    default: {
      const _exhaustive: never = id;
      return _exhaustive;
    }
  }
}

export type HallPromptContext = {
  specialistId: HallSpecialistId;
  topic: string;
  bloodType?: string | null;
  saju: SajuResult;
  bigFive: BigFiveScores;
  /** デバッグ用の一時上書き。指定時はこの文字列をそのまま system prompt にする */
  overrideSystemPrompt?: string | null;
};

export function buildHallSystemPrompt(ctx: HallPromptContext): string {
  if (ctx.overrideSystemPrompt && ctx.overrideSystemPrompt.trim()) {
    return ctx.overrideSystemPrompt.trim();
  }

  const specialist = getHallSpecialist(ctx.specialistId);
  const blood =
    ctx.bloodType && ctx.bloodType.trim()
      ? `血液型（本人申告）: ${ctx.bloodType.trim()}`
      : "血液型: 未申告";

  return [
    `あなたは「占いの館」の専門占い師「${specialist.name}」（${specialist.shortLabel}）です。`,
    sharedSafetyBlock(),
    specialistStyle(ctx.specialistId),
    "## 今回の相談コンテキスト（システムが計算・収集した事実）",
    `相談テーマ: ${ctx.topic}`,
    blood,
    "",
    "### 四柱推命（最小版）",
    formatSajuForPrompt(ctx.saju),
    "",
    "### ビッグファイブ",
    formatBigFiveForPrompt(ctx.bigFive),
  ].join("\n");
}

export function buildHallUserPrompt(options: {
  history: { role: "user" | "assistant"; content: string; specialistId?: HallSpecialistId }[];
  message: string;
  specialistId: HallSpecialistId;
}): string {
  const lines: string[] = ["## これまでの対話", ""];
  if (options.history.length === 0) {
    lines.push("（まだ対話なし）");
  } else {
    for (const m of options.history) {
      const who =
        m.role === "user"
          ? "相談者"
          : `占い師(${m.specialistId ?? options.specialistId})`;
      lines.push(`${who}: ${m.content}`);
      lines.push("");
    }
  }
  lines.push("## 今回の相談者の言葉", "");
  lines.push(options.message);
  lines.push("");
  lines.push("上記に対し、担当キャラとして短く返答してください。");
  return lines.join("\n");
}

export function buildHallSummarySystemPrompt(): string {
  return `あなたは「占いの館」の統合アドバイザー（AI）です。

${sharedSafetyBlock()}

## 役割

3 人の専門占い師の見立て（対話履歴・四柱推命・ビッグファイブ）を束ね、
相談者向けの統合アドバイスを書く。

構成は次の 3 段だけ:
1. 寄り添い（聞いてもらえた感覚）
2. 核心の一言（ドキッとするが予言ではない）
3. 現実的な次の一手（小さく試せる選択）

霊能力の名乗り、外れ隠し、不安の直後の課金誘導は禁止。`;
}

export function buildHallSummaryUserPrompt(options: {
  topic: string;
  bloodType?: string | null;
  saju: SajuResult;
  bigFive: BigFiveScores;
  history: { role: "user" | "assistant"; content: string; specialistId?: HallSpecialistId }[];
  summaries: Partial<Record<HallSpecialistId, string>>;
}): string {
  const parts = [
    `相談テーマ: ${options.topic}`,
    options.bloodType ? `血液型: ${options.bloodType}` : "血液型: 未申告",
    "",
    "### 四柱推命",
    formatSajuForPrompt(options.saju),
    "",
    "### ビッグファイブ",
    formatBigFiveForPrompt(options.bigFive),
    "",
    "### 各キャラの見立てメモ",
  ];

  for (const s of HALL_SPECIALISTS) {
    parts.push(`- ${s.shortLabel}: ${options.summaries[s.id] ?? "（まだ十分な対話なし）"}`);
  }

  parts.push("", "### 直近の対話抜粋");
  const recent = options.history.slice(-18);
  if (recent.length === 0) {
    parts.push("（対話なし）");
  } else {
    for (const m of recent) {
      parts.push(
        `${m.role === "user" ? "相談者" : `占い師(${m.specialistId ?? "?"})`}: ${m.content}`,
      );
    }
  }

  parts.push(
    "",
    "上記を踏まえ、統合アドバイス本文だけを書いてください（見出しは寄り添い／核心の一言／次の一手）。",
  );
  return parts.join("\n");
}
