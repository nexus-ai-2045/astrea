// 手相ブース（tesou）の入口 3 タップ特徴。専門用語の羅列を避け、印象語だけで扱う。

export type HallPalmFeatureQuestionId = "life" | "head" | "heart";

export type HallPalmFeatureChoice = {
  id: string;
  label: string;
};

export type HallPalmFeatureQuestion = {
  id: HallPalmFeatureQuestionId;
  prompt: string;
  choices: readonly HallPalmFeatureChoice[];
};

export const HALL_PALM_FEATURE_QUESTIONS: readonly HallPalmFeatureQuestion[] = [
  {
    id: "life",
    prompt: "生命線の印象は？",
    choices: [
      { id: "clear", label: "くっきり" },
      { id: "soft", label: "やわらかめ" },
      { id: "branch", label: "枝分かれ" },
    ],
  },
  {
    id: "head",
    prompt: "頭脳線の向きは？",
    choices: [
      { id: "straight", label: "まっすぐ" },
      { id: "curve", label: "ゆるくカーブ" },
      { id: "long", label: "長め" },
    ],
  },
  {
    id: "heart",
    prompt: "感情線の印象は？",
    choices: [
      { id: "up", label: "上向き" },
      { id: "flat", label: "まっすぐ" },
      { id: "fine", label: "細やか" },
    ],
  },
] as const;

export type HallPalmFeatures = Partial<
  Record<HallPalmFeatureQuestionId, string>
>;

export function parsePalmFeatures(
  raw: unknown,
): HallPalmFeatures | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const features: HallPalmFeatures = {};
  for (const q of HALL_PALM_FEATURE_QUESTIONS) {
    const chosen = obj[q.id];
    if (typeof chosen !== "string") return null;
    if (!q.choices.some((c) => c.id === chosen)) return null;
    features[q.id] = chosen;
  }
  return features;
}

export function palmFeatureLabel(
  questionId: HallPalmFeatureQuestionId,
  choiceId: string | undefined,
): string {
  const q = HALL_PALM_FEATURE_QUESTIONS.find((item) => item.id === questionId);
  if (!q || !choiceId) return "未選択";
  return q.choices.find((c) => c.id === choiceId)?.label ?? "未選択";
}

export function formatPalmFeaturesForPrompt(features: HallPalmFeatures): string {
  return HALL_PALM_FEATURE_QUESTIONS.map((q) => {
    const label = palmFeatureLabel(q.id, features[q.id]);
    return `${q.prompt.replace(/？$/, "")}: ${label}`;
  }).join("\n");
}

export function describePalmFeaturesJa(features: HallPalmFeatures): {
  life: string;
  head: string;
  heart: string;
} {
  return {
    life: palmFeatureLabel("life", features.life),
    head: palmFeatureLabel("head", features.head),
    heart: palmFeatureLabel("heart", features.heart),
  };
}
