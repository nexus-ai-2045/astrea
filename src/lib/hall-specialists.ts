// 館の専門キャラ（静・動・導・陽・手）。
// 正本: astrea-prompt-juicer-review-2027-01-01.md（安全層込み・往復役割・* 書き分け）
// 陽の札枚数はゲーム／タロット 10 点正本に合わせ 3 枚（今の空気／引っかかり／抜ける鍵）。

import { crisisResourcesForPrompt } from "./crisis-resources";
import { type BigFiveScores, formatBigFiveForPrompt } from "./big-five";
import { sharedDialogueProtocolV3, hallTurnDirectiveV3 } from "./hall/prompt-dialogue-v3";
import { sharedSafetyCore } from "./hall/prompt-shared";
import { specialistStyle } from "./hall/prompt-specialist-styles";

export { hallGreetingLine } from "./hall/prompt-specialist-styles";
import { formatNumerologyForPrompt } from "./hall-numerology";
import { formatSubDivinationForPrompt } from "./hall-sub-divination";
import { HALL_SESSION_MODES } from "./hall/sessionPhases";
import { calculateAllFortunes } from "./fortune-engine";
import type { HallEntryExtras } from "./hall-entry";
import { formatBirthMetaForPrompt } from "./hall/hall-birth-meta";
import { hallEffectiveTargetTurns } from "./hall/hall-extension-sets";
import { formatPalmLineHintsForPrompt } from "./hall/hall-palm-client";
import {
  formatRepeaterTalkBlockForPrompt,
  type RepeaterHandoffRecord,
} from "./hall/hall-repeater-handoff";
import { formatPalmFeaturesForPrompt } from "./hall-palm";
import { HALL_TARGET_TURNS } from "./hall-session";
import {
  formatHallTarotDrawsForPrompt,
  type HallTarotDraw,
} from "./hall-tarot-draw";
import { formatSajuForPrompt, type SajuResult } from "./saju";
import { MAJOR_ARCANA } from "./tarot";

export const HALL_CORE_SPECIALIST_IDS = [
  "sei",
  "dou",
  "michi",
  "you",
] as const;

export const HALL_SPECIALIST_IDS = [
  ...HALL_CORE_SPECIALIST_IDS,
  "tesou",
] as const;

export type HallSpecialistId = (typeof HALL_SPECIALIST_IDS)[number];
export type HallCoreSpecialistId = (typeof HALL_CORE_SPECIALIST_IDS)[number];

export type HallSpecialist = {
  id: HallSpecialistId;
  name: string;
  shortLabel: string;
  craft: string;
  blurb: string;
  teaser: string;
};

export const HALL_SPECIALISTS: readonly HallSpecialist[] = [
  {
    id: "sei",
    name: "静｜アストレア",
    shortLabel: "静｜アストレア",
    craft: "西洋占星術・タロット",
    blurb: "星の象徴で、静かに寄り添いながら今の気持ちをほどく看板役",
    teaser: "西洋占星術（星読み）ならどう見る？",
  },
  {
    id: "dou",
    name: "動｜新宿の母",
    shortLabel: "動｜新宿の母",
    craft: "四柱推命・易／姓名判断",
    blurb: "命式と血液型のヒントで、愛情あるきつい一言をくれる母・姐御",
    teaser: "四柱推命・血液型占いならどう見る？",
  },
  {
    id: "michi",
    name: "導｜穏やかなメンター",
    shortLabel: "導｜メンター",
    craft: "数秘術・ルーン",
    blurb:
      "温厚な老魔法使い。数秘とルーンでほほほと包み込み、無理なく一歩を示す賢者",
    teaser: "数秘術・ルーンならどう見る？",
  },
  {
    id: "you",
    name: "陽｜明るい友達",
    shortLabel: "陽｜明るい友達",
    craft: "タロット・オラクル",
    blurb:
      "明るいギャル口調なのにタロットガチ勢。恋愛経験も豊富で、絡みの助言が鋭い",
    teaser: "タロット占いならどう見る？",
  },
  {
    id: "tesou",
    name: "手｜手相見",
    shortLabel: "手｜手相見",
    craft: "手相・数秘術",
    blurb:
      "今の生き方や積み重ねが手に滲む。穏やかで観察眼の鋭い手相見",
    teaser: "手相占いならどう見る？",
  },
] as const;

export const HALL_CORE_SPECIALISTS: readonly HallSpecialist[] =
  HALL_SPECIALISTS.filter((s) =>
    (HALL_CORE_SPECIALIST_IDS as readonly string[]).includes(s.id),
  );

export function isHallSpecialistId(value: unknown): value is HallSpecialistId {
  return (
    typeof value === "string" &&
    (HALL_SPECIALIST_IDS as readonly string[]).includes(value)
  );
}

export function getHallSpecialist(id: HallSpecialistId): HallSpecialist {
  const found = HALL_SPECIALISTS.find((s) => s.id === id);
  if (!found) {
    throw new Error(`unknown specialist: ${id}`);
  }
  return found;
}

export function otherHallSpecialists(
  id: HallSpecialistId,
): readonly HallSpecialist[] {
  return HALL_SPECIALISTS.filter((s) => s.id !== id);
}

function formatZodiacForPrompt(birthDate: string): string {
  const fortune = calculateAllFortunes(birthDate);
  if (!fortune) return "太陽星座: 未計算";
  const z = fortune.zodiac;
  return [
    `太陽星座: ${z.sign}（${z.signEnglish}）`,
    `エレメント: ${z.element} / ${z.quality}`,
    `守護星: ${z.ruler}`,
    `性質: ${z.description}`,
    `強み: ${z.strengths}`,
    `弱み: ${z.weaknesses}`,
  ].join("\n");
}

function resolveYouTarotDraws(entry?: HallEntryExtras | null): HallTarotDraw[] {
  if (entry?.tarotDraws && entry.tarotDraws.length === 3) {
    return entry.tarotDraws;
  }
  if (
    typeof entry?.tarotCardNumber === "number" &&
    typeof entry.tarotIsReversed === "boolean"
  ) {
    const card = MAJOR_ARCANA.find((c) => c.number === entry.tarotCardNumber);
    if (card) {
      return [
        {
          slot: "air",
          cardNumber: card.number,
          cardName: card.name,
          isReversed: entry.tarotIsReversed,
        },
      ];
    }
  }
  return [];
}

function craftContextBlock(ctx: HallPromptContext): string {
  switch (ctx.specialistId) {
    case "sei": {
      return [
        "### 西洋占星術（太陽星座）",
        formatZodiacForPrompt(ctx.birthDate),
        formatBirthMetaForPrompt({
          birthTime: ctx.entry?.birthTime ?? null,
          birthTimeUnknown: ctx.entry?.birthTimeUnknown ?? !ctx.entry?.birthTime,
          birthPlace: ctx.entry?.birthPlace ?? null,
        }),
        "口調: 静かでゆったり。余韻を残す短文。急かさない。",
      ].join("\n");
    }
    case "dou": {
      const blood =
        ctx.bloodType && ctx.bloodType.trim()
          ? `血液型（本人申告）: ${ctx.bloodType.trim()}`
          : "血液型: 未申告";
      return [
        "### 四柱推命（最小版）",
        formatSajuForPrompt(ctx.saju),
        formatBirthMetaForPrompt({
          birthTime: ctx.entry?.birthTime ?? null,
          birthTimeUnknown: ctx.entry?.birthTimeUnknown ?? !ctx.entry?.birthTime,
          birthPlace: ctx.entry?.birthPlace ?? null,
        }),
        "",
        "### 血液型",
        blood,
        "口調: 歯切れよく、愛情ある姐御。テンポは速め。余計な前置きを削る。",
      ].join("\n");
    }
    case "michi":
      return [
        "### 数秘術（誕生数）",
        formatNumerologyForPrompt(ctx.birthDate),
        "",
        "### 性格分析（移行期・5つの気質）",
        formatBigFiveForPrompt(ctx.bigFive),
        "口調: 温厚な老魔法使い。ほほほ系。包み込み、急がせない。",
        "注意: スコアの数字は相談者に言わない。因子名は日常語に翻訳する。",
      ].join("\n");
    case "you": {
      const draws = resolveYouTarotDraws(ctx.entry);
      if (draws.length === 3) {
        const detailLines = draws.map((d) => {
          const card = MAJOR_ARCANA.find((c) => c.number === d.cardNumber);
          const orient = d.isReversed ? "逆位置" : "正位置";
          const meaning = card
            ? d.isReversed
              ? card.reversed
              : card.upright
            : "";
          const keywords = card ? card.keywords.join("・") : "";
          return [
            `枠「${d.slot === "air" ? "今の空気" : d.slot === "hook" ? "引っかかり" : "抜ける鍵"}」: ${d.cardName}（${orient}）`,
            keywords ? `キーワード: ${keywords}` : "",
            meaning ? `${orient}の意味: ${meaning}` : "",
          ]
            .filter(Boolean)
            .join("\n");
        });
        return [
          "### タロット占い（卓上スリーカード）",
          "相談者がめくった札（3 枚・実装と一致）:",
          formatHallTarotDrawsForPrompt(draws),
          "",
          ...detailLines,
          "",
          `相談テーマの手がかり: ${ctx.topic}`,
          "口調: 明るいギャル語×本格タロット知識。答えを先に言い、3 枚の枠名で語る。無い札は作らない。",
        ].join("\n");
      }
      if (draws.length === 1) {
        const d = draws[0]!;
        const card = MAJOR_ARCANA.find((c) => c.number === d.cardNumber);
        const orient = d.isReversed ? "逆位置" : "正位置";
        const meaning = card
          ? d.isReversed
            ? card.reversed
            : card.upright
          : "";
        return [
          "### タロット占い",
          `相談者がめくった札: ${d.cardName}（${orient}）`,
          card ? `キーワード: ${card.keywords.join("・")}` : "",
          meaning ? `${orient}の意味: ${meaning}` : "",
          "注意: 本来は 3 枚引きだが、今回は 1 枚のみ渡された。無い枠の札を作らない。",
          `相談テーマの手がかり: ${ctx.topic}`,
        ]
          .filter(Boolean)
          .join("\n");
      }
      return [
        "### タロット占い",
        "選ばれた札情報なし。札の名前・絵柄・正逆を一切言わない。相談者の言葉から問いの合意と気持ちの整理を進める。",
        `相談テーマの手がかり: ${ctx.topic}`,
      ].join("\n");
    }
    case "tesou":
      return [
        "### 手相占い（相談者の印象選択）",
        formatPalmFeaturesForPrompt(ctx.entry?.palmFeatures ?? {}),
        ctx.entry?.palmLineHints
          ? formatPalmLineHintsForPrompt(ctx.entry.palmLineHints)
          : "",
        "口調: 穏やかで観察が鋭い。生命線・知能線・感情線・運命線を日常語で語り、今の生き方の積み重ねへつなぐ。",
        ctx.entry?.palmInputMode === "photo"
          ? `palmInputMode: photo（生命線・知能線・感情線・運命線は渡されたヒントのみ）`
          : ctx.entry?.palmInputMode === "fallback_features"
            ? "palmInputMode: fallback_features（撮影不可時の簡易特徴のみ）"
            : "",
        ctx.entry?.palmImageProvided
          ? "注意: 手のひら画像はセッション解析のみ（永続保存なし）。"
          : "注意: 印象は相談者本人の選択またはタップ特徴。「手を見たら」とは言わない。",
      ]
        .filter(Boolean)
        .join("\n");
    default: {
      const _exhaustive: never = ctx.specialistId;
      return _exhaustive;
    }
  }
}

export type HallPromptContext = {
  specialistId: HallSpecialistId;
  topic: string;
  birthDate: string;
  bloodType?: string | null;
  saju: SajuResult;
  bigFive: BigFiveScores;
  entry?: HallEntryExtras | null;
  /** いまのユーザー往復（サブ占術の未実施表示用） */
  turn?: number;
  /** デバッグ用の一時上書き。指定時はこの文字列をそのまま system prompt にする */
  overrideSystemPrompt?: string | null;
};

function craftContextWithSub(ctx: HallPromptContext): string {
  const trigger =
    HALL_SESSION_MODES.standard.secondDivinationAfterUserTurn ?? 7;
  return [
    craftContextBlock(ctx),
    "",
    formatSubDivinationForPrompt(ctx.entry, {
      turn: ctx.turn ?? 1,
      triggerTurn: trigger,
    }),
  ].join("\n");
}

export function buildHallSystemPrompt(ctx: HallPromptContext): string {
  if (ctx.overrideSystemPrompt && ctx.overrideSystemPrompt.trim()) {
    return ctx.overrideSystemPrompt.trim();
  }

  const specialist = getHallSpecialist(ctx.specialistId);
  const targetTurns = hallEffectiveTargetTurns(ctx.entry?.extensionSets ?? 0);
  const repeaterHandoff: RepeaterHandoffRecord | null =
    ctx.entry?.repeaterHandoff ?? null;
  const resumeBlock = repeaterHandoff
    ? formatRepeaterTalkBlockForPrompt(repeaterHandoff)
    : "";

  return [
    sharedSafetyCore(),
    "",
    sharedDialogueProtocolV3(targetTurns),
    "",
    specialistStyle(ctx.specialistId),
    "",
    "## 今回の相談コンテキスト（システムが計算・収集した事実）",
    `担当: ${specialist.name}（${specialist.shortLabel}）／占術: ${specialist.craft}`,
    `相談テーマ: ${ctx.topic}`,
    resumeBlock ? "" : null,
    resumeBlock || null,
    "",
    craftContextWithSub(ctx),
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildHallUserPrompt(options: {
  history: {
    role: "user" | "assistant";
    content: string;
    specialistId?: HallSpecialistId;
  }[];
  message: string;
  specialistId: HallSpecialistId;
  /** いまの往復番号（担当キャラあての user 数 + 1）。必ず注入する */
  turn: number;
  targetTurns?: number;
}): string {
  const target = options.targetTurns ?? HALL_TARGET_TURNS;
  const turn = Math.max(1, Math.floor(options.turn));
  const filtered = options.history.filter(
    (m) =>
      m.role === "user" ||
      !m.specialistId ||
      m.specialistId === options.specialistId,
  );

  const lines: string[] = [
    `## いまの往復: ${turn} / ${target}`,
    "",
    hallTurnDirectiveV3(turn, target),
    "",
    "## これまでの対話（担当キャラのみ）",
    "",
  ];
  if (filtered.length === 0) {
    lines.push("（まだ対話なし）");
  } else {
    for (const m of filtered) {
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
  lines.push(
    "上記に対し、担当キャラとして、答え先出し→占術の根拠（定跡）→当てはめ→明確な助言の骨格で返答してください。毎ターン *所作* を1〜2か所。",
  );
  return lines.join("\n");
}

export function buildHallSummarySystemPrompt(
  specialistId: HallSpecialistId,
): string {
  const specialist = getHallSpecialist(specialistId);
  const voice =
    specialistId === "michi"
      ? "まとめ本文も、ほほほ系の年配魔法使い口調で書く。"
      : specialistId === "you"
        ? "まとめ本文も、明るいギャル口調のまま、タロット知識と恋愛・人間関係の的確さを残して書く。"
        : specialistId === "dou"
          ? "まとめ本文も、歯切れよい姐御口調で書く。"
          : specialistId === "tesou"
            ? "まとめ本文も、穏やかな手相見の口調で、手の印象と今の生き方の積み重ねを重ねて書く。"
            : "まとめ本文も、静かで余韻のある口調で書く。";
  return `あなたは「占いの館」の担当占い師「${specialist.name}」（占術: ${specialist.craft}）として、相談者へ手渡す『鑑定書まとめ』を書きます。

${sharedSafetyCore()}

## 鑑定書まとめの絶対ルール
- 会話の要約・オウム返しを禁止する。「あなたは〇〇と言っていましたね」となぞるだけにしない。
- 必ず「占術の定跡（本来の傾向）→ あなたへの当てはめ → 個別処方箋」の3段で構成する。
- 鑑定書は読み物カードなので、\`*所作*\` のト書き記号は使わない。
- 担当キャラの口調・一人称をそのまま保つ（${voice}）。他の占い師の見立ては混ぜない。
- システムから渡された占術データ（メイン・サブ）と、相談者が実際に話して認めた事実だけを使う。渡されていない占術結果は書かない。
- 内部ビッグファイブの数値や診断名、生年月日の生値、個人を特定できる情報は絶対に書かない。
- 全体で 260〜420 字程度。スマホ1画面で読めて、保存して見返したくなる密度にする。

## 出力フォーマット（見出し3つを固定）
【占いの定跡】
今回出た占術（メイン＋あればサブ）の本来の傾向を日常語で2〜3文。

【あなたへの当てはめ】
相談テーマと相談者の言葉への結び付けを2〜3文。

【個別処方箋】
今日・明日から試せる具体的な一手を1つ、2文以内。キャラらしい短い見送りで締める。`;
}

export function buildHallSummaryUserPrompt(options: {
  specialistId: HallSpecialistId;
  topic: string;
  birthDate: string;
  bloodType?: string | null;
  saju: SajuResult;
  bigFive: BigFiveScores;
  entry?: HallEntryExtras | null;
  history: {
    role: "user" | "assistant";
    content: string;
    specialistId?: HallSpecialistId;
  }[];
  summaries: Partial<Record<HallSpecialistId, string>>;
}): string {
  const specialist = getHallSpecialist(options.specialistId);
  const parts = [
    `担当: ${specialist.shortLabel}`,
    `占術: ${specialist.craft}`,
    `相談テーマ: ${options.topic}`,
    "",
    craftContextWithSub({
      specialistId: options.specialistId,
      topic: options.topic,
      birthDate: options.birthDate,
      bloodType: options.bloodType,
      saju: options.saju,
      bigFive: options.bigFive,
      entry: options.entry,
      turn: HALL_TARGET_TURNS,
    }),
    "",
    "### 担当の見立てメモ",
    options.summaries[options.specialistId] ?? "（まだ十分な対話なし）",
    "",
    "### 直近の対話抜粋（担当のみ）",
  ];

  const recent = options.history
    .filter(
      (m) =>
        m.role === "user" ||
        !m.specialistId ||
        m.specialistId === options.specialistId,
    )
    .slice(-18);
  if (recent.length === 0) {
    parts.push("（対話なし）");
  } else {
    for (const m of recent) {
      parts.push(
        `${m.role === "user" ? "相談者" : `占い師(${m.specialistId ?? options.specialistId})`}: ${m.content}`,
      );
    }
  }

  parts.push(
    "",
    "上記を踏まえ、会話のオウム返しをせず、必ず【占いの定跡】【あなたへの当てはめ】【個別処方箋】の3段で、担当キャラの鑑定書まとめ本文だけを書いてください。",
  );
  return parts.join("\n");
}
