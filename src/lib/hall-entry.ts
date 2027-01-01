import {
  DEFAULT_BIG_FIVE_QUESTIONS,
  neutralBigFiveAnswers,
  scoreBigFive,
  type BigFiveAnswers,
  type BigFiveScores,
  type BigFiveTrait,
} from "./big-five";
import { resolveBirthMetaInput } from "./hall/hall-birth-meta";
import {
  clampExtensionSets,
} from "./hall/hall-extension-sets";
import type { PalmLineHints } from "./hall/hall-palm-client";
import {
  parseRepeaterHandoffJson,
  type RepeaterHandoffRecord,
} from "./hall/hall-repeater-handoff";
import {
  parseBirthDateInput,
  parseBloodType,
  parseTopic,
  type BloodType,
} from "./hall-session";
import {
  isHallSpecialistId,
  type HallSpecialistId,
} from "./hall-specialists";
import {
  HALL_PALM_FEATURE_QUESTIONS,
  parsePalmFeatures,
  type HallPalmFeatures,
} from "./hall-palm";
import {
  parseHallTarotDraws,
  type HallTarotDraw,
} from "./hall-tarot-draw";
import { MAJOR_ARCANA, type TarotCard } from "./tarot";

export {
  HALL_PALM_FEATURE_QUESTIONS,
  formatPalmFeaturesForPrompt,
  parsePalmFeatures,
  type HallPalmFeatures,
} from "./hall-palm";

export type { HallTarotDraw } from "./hall-tarot-draw";

export type HallLightChoice = {
  id: string;
  label: string;
  trait: BigFiveTrait;
  /** 選んだときの 1..5 相当 */
  score: number;
};

export type HallLightQuestion = {
  id: string;
  prompt: string;
  choices: readonly HallLightChoice[];
};

export const HALL_LIGHT_TEMPERAMENT_QUESTIONS: readonly HallLightQuestion[] = [
  {
    id: "pace",
    prompt: "いまの自分に近いのはどれ？",
    choices: [
      { id: "a", label: "人と話すと元気が出る", trait: "extraversion", score: 5 },
      { id: "b", label: "一人の時間がほしい", trait: "extraversion", score: 2 },
      { id: "c", label: "その時々で変わる", trait: "extraversion", score: 3 },
    ],
  },
  {
    id: "order",
    prompt: "物事の進め方は？",
    choices: [
      { id: "a", label: "計画して整えたい", trait: "conscientiousness", score: 5 },
      { id: "b", label: "流れに任せたい", trait: "conscientiousness", score: 2 },
      { id: "c", label: "だいたい半分ずつ", trait: "conscientiousness", score: 3 },
    ],
  },
  {
    id: "feel",
    prompt: "心配ごとの残りやすさは？",
    choices: [
      { id: "a", label: "わりとすぐ手放せる", trait: "neuroticism", score: 2 },
      { id: "b", label: "心に残りやすい", trait: "neuroticism", score: 5 },
      { id: "c", label: "日による", trait: "neuroticism", score: 3 },
    ],
  },
] as const;

export const HALL_ENTRY_TAROT_OPTIONS: readonly TarotCard[] = [
  MAJOR_ARCANA[0],
  MAJOR_ARCANA[1],
  MAJOR_ARCANA[6],
  MAJOR_ARCANA[17],
  MAJOR_ARCANA[19],
];

export type HallSubDivinationKind =
  | "tarot"
  | "oracle"
  | "iching"
  | "rune"
  | "numerology"
  | "name"
  | "zodiac_compat";

export type HallSubDivination = {
  kind: HallSubDivinationKind;
  label: string;
  summary: string;
  detail?: string;
};

export type HallEntryExtras = {
  birthTime: string | null;
  /** 出生時刻が未確定のとき true（正午などへの仮置き禁止） */
  birthTimeUnknown: boolean;
  birthPlace: string | null;
  /** 後方互換: 3 枚の先頭（今の空気） */
  tarotCardNumber: number | null;
  tarotCardName: string | null;
  /** めくった札の正逆。未選択・非タロットは null */
  tarotIsReversed: boolean | null;
  /** 卓上スリーカード（you は長さ 3） */
  tarotDraws: HallTarotDraw[] | null;
  lightChoices: Record<string, string>;
  palmFeatures: HallPalmFeatures;
  /** 7 往復目以降の 2 回目占術（サブ） */
  subDivination: HallSubDivination | null;
  /** 手相：セッション内の線読みヒント（画像本体は永続化しない） */
  palmLineHints: PalmLineHints | null;
  palmImageProvided: boolean;
  palmInputMode: "photo" | "fallback_features" | null;
  /** 有料延長フック：追加購入済みセット数 0〜5 */
  extensionSets: number;
  /** 再訪トーク用（プロンプト正本・即応相槌とは別枠） */
  resumeContext: HallResumeContext | null;
  /** v3 常連トーク枠（非 PII） */
  repeaterHandoff: RepeaterHandoffRecord | null;
  visitorNickname: string | null;
};

export type HallResumeContext = {
  summary: string;
  trendNotes: string;
  previousSessionId?: string;
};

function parseRepeaterHandoffField(
  value: unknown,
): RepeaterHandoffRecord | null {
  if (typeof value === "string") return parseRepeaterHandoffJson(value);
  if (typeof value === "object" && value !== null) {
    return parseRepeaterHandoffJson(JSON.stringify(value));
  }
  return null;
}

function parsePalmLineHintsPayload(value: unknown): PalmLineHints | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const o = value as Record<string, unknown>;
  const lifeLine = o.lifeLine;
  const headLine = o.headLine;
  const heartLine = o.heartLine;
  const fateLine = o.fateLine;
  if (
    typeof lifeLine === "string" &&
    typeof headLine === "string" &&
    typeof heartLine === "string" &&
    typeof fateLine === "string"
  ) {
    return { lifeLine, headLine, heartLine, fateLine };
  }
  return null;
}

export type ParsedHallEntry = {
  specialistId: HallSpecialistId;
  birthDate: string;
  bloodType: BloodType;
  topic: string;
  bigFiveAnswers: BigFiveAnswers;
  extras: HallEntryExtras;
};

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseBirthTimeInput(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const v = value.trim();
  if (!TIME_RE.test(v)) return undefined;
  return v;
}

export function scoreLightTemperament(
  choices: Record<string, string>,
): BigFiveAnswers | null {
  const answers = neutralBigFiveAnswers();
  for (const q of HALL_LIGHT_TEMPERAMENT_QUESTIONS) {
    const chosenId = choices[q.id];
    if (typeof chosenId !== "string") return null;
    const choice = q.choices.find((c) => c.id === chosenId);
    if (!choice) return null;
    const traitQuestions = DEFAULT_BIG_FIVE_QUESTIONS.filter(
      (dq) => dq.trait === choice.trait,
    );
    for (const dq of traitQuestions) {
      answers[dq.id] = dq.reverse ? 6 - choice.score : choice.score;
    }
  }
  try {
    scoreBigFive(answers);
  } catch {
    return null;
  }
  return answers;
}

export function resolveTarotEntryCard(number: unknown): TarotCard | null {
  if (typeof number !== "number" || !Number.isInteger(number)) return null;
  return HALL_ENTRY_TAROT_OPTIONS.find((c) => c.number === number) ?? null;
}

export function parseHallEntryPayload(
  payload: Record<string, unknown>,
): { ok: true; value: ParsedHallEntry } | { ok: false; error: string } {
  if (!isHallSpecialistId(payload.activeSpecialist)) {
    return {
      ok: false,
      error: "activeSpecialist must be sei|dou|michi|you|tesou",
    };
  }
  const specialistId = payload.activeSpecialist;
  const topic = parseTopic(payload.topic);
  if (!topic) {
    return { ok: false, error: "topic must be a non-empty string (<=200)" };
  }

  const emptyExtras: HallEntryExtras = {
    birthTime: null,
    birthTimeUnknown: false,
    birthPlace: null,
    tarotCardNumber: null,
    tarotCardName: null,
    tarotIsReversed: null,
    tarotDraws: null,
    lightChoices: {},
    palmFeatures: {},
    subDivination: null,
    palmLineHints: null,
    palmImageProvided: false,
    palmInputMode: null,
    extensionSets: 0,
    resumeContext: null,
    repeaterHandoff: null,
    visitorNickname: null,
  };

  switch (specialistId) {
    case "sei": {
      const birthDate = parseBirthDateInput(payload.birthDate);
      if (!birthDate) {
        return { ok: false, error: "birthDate must be YYYY-MM-DD" };
      }
      const meta = resolveBirthMetaInput(payload);
      if (!meta.ok) return meta;
      return {
        ok: true,
        value: {
          specialistId,
          birthDate,
          bloodType: "unknown",
          topic,
          bigFiveAnswers: neutralBigFiveAnswers(),
          extras: {
            ...emptyExtras,
            birthTime: meta.value.birthTime,
            birthTimeUnknown: meta.value.birthTimeUnknown,
            birthPlace: meta.value.birthPlace,
          },
        },
      };
    }
    case "dou": {
      const birthDate = parseBirthDateInput(payload.birthDate);
      if (!birthDate) {
        return { ok: false, error: "birthDate must be YYYY-MM-DD" };
      }
      const bloodType = parseBloodType(payload.bloodType);
      if (bloodType === null || bloodType === "unknown") {
        return { ok: false, error: "bloodType must be A|B|O|AB" };
      }
      const meta = resolveBirthMetaInput(payload);
      if (!meta.ok) return meta;
      return {
        ok: true,
        value: {
          specialistId,
          birthDate,
          bloodType,
          topic,
          bigFiveAnswers: neutralBigFiveAnswers(),
          extras: {
            ...emptyExtras,
            birthTime: meta.value.birthTime,
            birthTimeUnknown: meta.value.birthTimeUnknown,
            birthPlace: meta.value.birthPlace,
          },
        },
      };
    }
    case "michi": {
      const birthDate = parseBirthDateInput(payload.birthDate);
      if (!birthDate) {
        return { ok: false, error: "birthDate must be YYYY-MM-DD for numerology" };
      }
      const rawChoices =
        typeof payload.lightChoices === "object" &&
        payload.lightChoices !== null &&
        !Array.isArray(payload.lightChoices)
          ? (payload.lightChoices as Record<string, unknown>)
          : null;
      if (!rawChoices) {
        return { ok: false, error: "lightChoices is required for michi" };
      }
      const lightChoices: Record<string, string> = {};
      for (const [k, v] of Object.entries(rawChoices)) {
        if (typeof v === "string") lightChoices[k] = v;
      }
      const answers = scoreLightTemperament(lightChoices);
      if (!answers) {
        return { ok: false, error: "lightChoices must answer all temperament questions" };
      }
      return {
        ok: true,
        value: {
          specialistId,
          birthDate,
          bloodType: "unknown",
          topic,
          bigFiveAnswers: answers,
          extras: { ...emptyExtras, lightChoices },
        },
      };
    }
    case "you": {
      if (payload.birthDate !== undefined && payload.birthDate !== null && payload.birthDate !== "") {
        return {
          ok: false,
          error: "birthDate must not be sent for tarot specialist you",
        };
      }
      const draws = parseHallTarotDraws(payload.tarotDraws);
      if (draws) {
        const first = draws[0]!;
        return {
          ok: true,
          value: {
            specialistId,
            birthDate: "2000-01-01",
            bloodType: "unknown",
            topic,
            bigFiveAnswers: neutralBigFiveAnswers(),
            extras: {
              ...emptyExtras,
              tarotCardNumber: first.cardNumber,
              tarotCardName: first.cardName,
              tarotIsReversed: first.isReversed,
              tarotDraws: draws,
            },
          },
        };
      }
      // 実装とプロンプトを 100% 一致させるため、3 枚以外は受け付けない
      return {
        ok: false,
        error:
          "tarotDraws must be 3 cards (air/hook/key) from the entry deck",
      };
    }
    case "tesou": {
      const palmFeatures = parsePalmFeatures(payload.palmFeatures) ?? {};
      const hints = parsePalmLineHintsPayload(payload.palmLineHints);
      const palmImageProvided = payload.palmImageProvided === true;
      const hasFeatures = Object.keys(palmFeatures).length > 0;
      const palmInputMode: HallEntryExtras["palmInputMode"] = palmImageProvided
        ? "photo"
        : hints
          ? "photo"
          : hasFeatures
            ? "fallback_features"
            : null;
      if (!hasFeatures && !palmImageProvided && !hints) {
        return {
          ok: false,
          error:
            "tesou requires palmFeatures, palm capture, or palmLineHints",
        };
      }
      return {
        ok: true,
        value: {
          specialistId,
          birthDate: parseBirthDateInput(payload.birthDate) ?? "2000-01-01",
          bloodType: "unknown",
          topic,
          bigFiveAnswers: neutralBigFiveAnswers(),
          extras: {
            ...emptyExtras,
            palmFeatures,
            palmLineHints: hints,
            palmImageProvided,
            palmInputMode,
          },
        },
      };
    }
    default: {
      const _exhaustive: never = specialistId;
      return _exhaustive;
    }
  }
}

export function defaultHallEntryExtras(): HallEntryExtras {
  return parseEntryJson(null);
}

export function parseEntryJson(raw: string | null | undefined): HallEntryExtras {
  const fallback: HallEntryExtras = {
    birthTime: null,
    birthTimeUnknown: false,
    birthPlace: null,
    tarotCardNumber: null,
    tarotCardName: null,
    tarotIsReversed: null,
    tarotDraws: null,
    lightChoices: {},
    palmFeatures: {},
    subDivination: null,
    palmLineHints: null,
    palmImageProvided: false,
    palmInputMode: null,
    extensionSets: 0,
    resumeContext: null,
    repeaterHandoff: null,
    visitorNickname: null,
  };
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const birthTime =
      typeof parsed.birthTime === "string" ? parsed.birthTime : null;
    const tarotDraws = parseHallTarotDraws(parsed.tarotDraws);
    const tarotCardNumber =
      tarotDraws?.[0]?.cardNumber ??
      (typeof parsed.tarotCardNumber === "number"
        ? parsed.tarotCardNumber
        : null);
    const tarotCardName =
      tarotDraws?.[0]?.cardName ??
      (typeof parsed.tarotCardName === "string" ? parsed.tarotCardName : null);
    const tarotIsReversed =
      tarotDraws?.[0]?.isReversed ??
      (typeof parsed.tarotIsReversed === "boolean"
        ? parsed.tarotIsReversed
        : null);
    const lightChoices: Record<string, string> = {};
    if (
      typeof parsed.lightChoices === "object" &&
      parsed.lightChoices !== null &&
      !Array.isArray(parsed.lightChoices)
    ) {
      for (const [k, v] of Object.entries(parsed.lightChoices)) {
        if (typeof v === "string") lightChoices[k] = v;
      }
    }
    const palmParsed = parsePalmFeatures(parsed.palmFeatures);
    const palmFeatures: HallPalmFeatures = palmParsed ?? {};
    if (!palmParsed && typeof parsed.palmFeatures === "object" && parsed.palmFeatures) {
      for (const [k, v] of Object.entries(
        parsed.palmFeatures as Record<string, unknown>,
      )) {
        if (typeof v === "string") {
          (palmFeatures as Record<string, string>)[k] = v;
        }
      }
    }
    let subDivination: HallSubDivination | null = null;
    const rawSub = parsed.subDivination;
    if (
      typeof rawSub === "object" &&
      rawSub !== null &&
      !Array.isArray(rawSub)
    ) {
      const o = rawSub as Record<string, unknown>;
      const kind = o.kind;
      const label = o.label;
      const summary = o.summary;
      const validKinds: HallSubDivinationKind[] = [
        "tarot",
        "oracle",
        "iching",
        "rune",
        "numerology",
        "name",
        "zodiac_compat",
      ];
      if (
        typeof kind === "string" &&
        (validKinds as string[]).includes(kind) &&
        typeof label === "string" &&
        typeof summary === "string"
      ) {
        subDivination = {
          kind: kind as HallSubDivinationKind,
          label,
          summary,
          detail: typeof o.detail === "string" ? o.detail : undefined,
        };
      }
    }

    const birthTimeUnknown =
      parsed.birthTimeUnknown === true
        ? true
        : parsed.birthTimeUnknown === false
          ? false
          : birthTime === null;
    const birthPlace =
      typeof parsed.birthPlace === "string" ? parsed.birthPlace : null;
    const palmLineHints = parsePalmLineHintsPayload(parsed.palmLineHints);
    const palmImageProvided = parsed.palmImageProvided === true;
    const palmInputMode =
      parsed.palmInputMode === "photo" ||
      parsed.palmInputMode === "fallback_features"
        ? parsed.palmInputMode
        : palmImageProvided
          ? "photo"
          : Object.keys(palmFeatures).length > 0
            ? "fallback_features"
            : null;
    const extensionSets = clampExtensionSets(parsed.extensionSets);
    const visitorNickname =
      typeof parsed.visitorNickname === "string"
        ? parsed.visitorNickname.slice(0, 40)
        : null;
    const repeaterHandoff = parseRepeaterHandoffField(parsed.repeaterHandoff);

    let resumeContext: HallResumeContext | null = null;
    const rawResume = parsed.resumeContext;
    if (
      typeof rawResume === "object" &&
      rawResume !== null &&
      !Array.isArray(rawResume)
    ) {
      const r = rawResume as Record<string, unknown>;
      if (typeof r.summary === "string" && typeof r.trendNotes === "string") {
        resumeContext = {
          summary: r.summary,
          trendNotes: r.trendNotes,
          previousSessionId:
            typeof r.previousSessionId === "string"
              ? r.previousSessionId
              : undefined,
        };
      }
    }

    return {
      birthTime,
      birthTimeUnknown,
      birthPlace,
      tarotCardNumber,
      tarotCardName,
      tarotIsReversed,
      tarotDraws,
      lightChoices,
      palmFeatures,
      subDivination,
      palmLineHints,
      palmImageProvided,
      palmInputMode,
      extensionSets,
      resumeContext,
      repeaterHandoff,
      visitorNickname,
    };
  } catch {
    return fallback;
  }
}

export function scoresFromAnswers(answers: BigFiveAnswers): BigFiveScores {
  return scoreBigFive(answers);
}
