// ビッグファイブ（最小版）— TIPI 風 10 問（1〜5）から 5 因子（0〜100）を算出する。

export type BigFiveTrait =
  | "openness"
  | "conscientiousness"
  | "extraversion"
  | "agreeableness"
  | "neuroticism";

export type BigFiveScores = Record<BigFiveTrait, number>;

export type BigFiveQuestion = {
  id: string;
  trait: BigFiveTrait;
  text: string;
  /** true なら (6 - answer) で逆転採点 */
  reverse: boolean;
};

export const BIG_FIVE_TRAITS: readonly BigFiveTrait[] = [
  "openness",
  "conscientiousness",
  "extraversion",
  "agreeableness",
  "neuroticism",
] as const;

export const BIG_FIVE_TRAIT_LABELS_JA: Record<BigFiveTrait, string> = {
  openness: "開放性",
  conscientiousness: "誠実性",
  extraversion: "外向性",
  agreeableness: "協調性",
  neuroticism: "神経症傾向",
};

/** 既定の 10 問。各因子につき正向 1・逆転 1。 */
export const DEFAULT_BIG_FIVE_QUESTIONS: readonly BigFiveQuestion[] = [
  {
    id: "e1",
    trait: "extraversion",
    text: "初対面の人とも、わりとすぐに打ち解けやすい",
    reverse: false,
  },
  {
    id: "e2",
    trait: "extraversion",
    text: "人ごみやにぎやかな場はどちらかというと疲れる",
    reverse: true,
  },
  {
    id: "a1",
    trait: "agreeableness",
    text: "相手の気持ちを先に想像してから動くほうだ",
    reverse: false,
  },
  {
    id: "a2",
    trait: "agreeableness",
    text: "自分の意見を通すために、対立もいとわない",
    reverse: true,
  },
  {
    id: "c1",
    trait: "conscientiousness",
    text: "やるべきことは、期限より早めに整えるほうだ",
    reverse: false,
  },
  {
    id: "c2",
    trait: "conscientiousness",
    text: "細かい計画より、その場の流れで進めたくなる",
    reverse: true,
  },
  {
    id: "n1",
    trait: "neuroticism",
    text: "ちょっとした出来事でも、気持ちが揺れやすい",
    reverse: false,
  },
  {
    id: "n2",
    trait: "neuroticism",
    text: "不安が来ても、わりと早く落ち着きを取り戻せる",
    reverse: true,
  },
  {
    id: "o1",
    trait: "openness",
    text: "新しい発想や見慣れない体験に惹かれやすい",
    reverse: false,
  },
  {
    id: "o2",
    trait: "openness",
    text: "慣れ親しんだやり方を変えるのはあまり好きではない",
    reverse: true,
  },
] as const;

export type BigFiveAnswers = Record<string, number>;

function clampAnswer(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error("answer must be a finite number");
  }
  const n = Math.round(value);
  if (n < 1 || n > 5) {
    throw new Error(`answer must be 1..5, got: ${value}`);
  }
  return n;
}

function itemScore(answer: number, reverse: boolean): number {
  const n = clampAnswer(answer);
  return reverse ? 6 - n : n;
}

/** 1〜5 の素点平均を 0〜100 に線形変換する。 */
export function rawAverageToPercent(average: number): number {
  const pct = ((average - 1) / 4) * 100;
  return Math.round(Math.min(100, Math.max(0, pct)));
}

/**
 * 10 問の回答から 5 因子スコアを算出する。
 * answers のキーは質問 id。欠けている質問がある場合は例外。
 */
export function scoreBigFive(
  answers: BigFiveAnswers,
  questions: readonly BigFiveQuestion[] = DEFAULT_BIG_FIVE_QUESTIONS,
): BigFiveScores {
  const buckets: Record<BigFiveTrait, number[]> = {
    openness: [],
    conscientiousness: [],
    extraversion: [],
    agreeableness: [],
    neuroticism: [],
  };

  for (const q of questions) {
    if (!(q.id in answers)) {
      throw new Error(`missing answer for question: ${q.id}`);
    }
    buckets[q.trait].push(itemScore(answers[q.id], q.reverse));
  }

  const scores = {} as BigFiveScores;
  for (const trait of BIG_FIVE_TRAITS) {
    const values = buckets[trait];
    if (values.length === 0) {
      throw new Error(`no questions for trait: ${trait}`);
    }
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    scores[trait] = rawAverageToPercent(avg);
  }
  return scores;
}

/** 中庸プリセット（全問 3）。デバッグと入口の省略用。 */
export function neutralBigFiveAnswers(
  questions: readonly BigFiveQuestion[] = DEFAULT_BIG_FIVE_QUESTIONS,
): BigFiveAnswers {
  const answers: BigFiveAnswers = {};
  for (const q of questions) answers[q.id] = 3;
  return answers;
}

export function formatBigFiveForPrompt(scores: BigFiveScores): string {
  return BIG_FIVE_TRAITS.map(
    (t) => `${BIG_FIVE_TRAIT_LABELS_JA[t]}: ${scores[t]}`,
  ).join("\n");
}
