import {
  DEFAULT_BIG_FIVE_QUESTIONS,
  neutralBigFiveAnswers,
  scoreBigFive,
  type BigFiveAnswers,
  type BigFiveScores,
  type BigFiveTrait,
} from "./big-five";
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
};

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
    tarotCardNumber: null,
    tarotCardName: null,
    tarotIsReversed: null,
    tarotDraws: null,
    lightChoices: {},
    palmFeatures: {},
    subDivination: null,
  };

  switch (specialistId) {
    case "sei": {
      const birthDate = parseBirthDateInput(payload.birthDate);
      if (!birthDate) {
        return { ok: false, error: "birthDate must be YYYY-MM-DD" };
      }
      const birthTime = parseBirthTimeInput(payload.birthTime);
      if (birthTime === undefined) {
        return { ok: false, error: "birthTime must be HH:MM when provided" };
      }
      return {
        ok: true,
        value: {
          specialistId,
          birthDate,
          bloodType: "unknown",
          topic,
          bigFiveAnswers: neutralBigFiveAnswers(),
          extras: { ...emptyExtras, birthTime },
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
      return {
        ok: true,
        value: {
          specialistId,
          birthDate,
          bloodType,
          topic,
          bigFiveAnswers: neutralBigFiveAnswers(),
          extras: emptyExtras,
        },
      };
    }
    case "michi": {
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
          birthDate: "2000-01-01",
          bloodType: "unknown",
          topic,
          bigFiveAnswers: answers,
          extras: { ...emptyExtras, lightChoices },
        },
      };
    }
    case "you": {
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
      const palmFeatures = parsePalmFeatures(payload.palmFeatures);
      if (!palmFeatures) {
        return {
          ok: false,
          error: `palmFeatures must answer all ${HALL_PALM_FEATURE_QUESTIONS.length} palm impression questions`,
        };
      }
      return {
        ok: true,
        value: {
          specialistId,
          birthDate: "2000-01-01",
          bloodType: "unknown",
          topic,
          bigFiveAnswers: neutralBigFiveAnswers(),
          extras: { ...emptyExtras, palmFeatures },
        },
      };
    }
    default: {
      const _exhaustive: never = specialistId;
      return _exhaustive;
    }
  }
}

export function parseEntryJson(raw: string | null | undefined): HallEntryExtras {
  const fallback: HallEntryExtras = {
    birthTime: null,
    tarotCardNumber: null,
    tarotCardName: null,
    tarotIsReversed: null,
    tarotDraws: null,
    lightChoices: {},
    palmFeatures: {},
    subDivination: null,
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

    return {
      birthTime,
      tarotCardNumber,
      tarotCardName,
      tarotIsReversed,
      tarotDraws,
      lightChoices,
      palmFeatures,
      subDivination,
    };
  } catch {
    return fallback;
  }
}

export function scoresFromAnswers(answers: BigFiveAnswers): BigFiveScores {
  return scoreBigFive(answers);
}
