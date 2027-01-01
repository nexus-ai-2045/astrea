// 四柱推命（最小版）— 生年月日から日柱の干支と五行バランスを決定的に算出する。
// 外部パッケージは使わない。日柱は六十干支サイクルの純粋計算。

export type HeavenlyStem =
  | "甲"
  | "乙"
  | "丙"
  | "丁"
  | "戊"
  | "己"
  | "庚"
  | "辛"
  | "壬"
  | "癸";

export type EarthlyBranch =
  | "子"
  | "丑"
  | "寅"
  | "卯"
  | "辰"
  | "巳"
  | "午"
  | "未"
  | "申"
  | "酉"
  | "戌"
  | "亥";

export type FiveElement = "木" | "火" | "土" | "金" | "水";

export type DayPillar = {
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  label: string;
};

export type FiveElementBalance = Record<FiveElement, number>;

export type SajuResult = {
  birthDate: string;
  dayPillar: DayPillar;
  fiveElements: FiveElementBalance;
};

export const HEAVENLY_STEMS: readonly HeavenlyStem[] = [
  "甲",
  "乙",
  "丙",
  "丁",
  "戊",
  "己",
  "庚",
  "辛",
  "壬",
  "癸",
] as const;

export const EARTHLY_BRANCHES: readonly EarthlyBranch[] = [
  "子",
  "丑",
  "寅",
  "卯",
  "辰",
  "巳",
  "午",
  "未",
  "申",
  "酉",
  "戌",
  "亥",
] as const;

const STEM_ELEMENT: Record<HeavenlyStem, FiveElement> = {
  甲: "木",
  乙: "木",
  丙: "火",
  丁: "火",
  戊: "土",
  己: "土",
  庚: "金",
  辛: "金",
  壬: "水",
  癸: "水",
};

const BRANCH_ELEMENT: Record<EarthlyBranch, FiveElement> = {
  子: "水",
  丑: "土",
  寅: "木",
  卯: "木",
  辰: "土",
  巳: "火",
  午: "火",
  未: "土",
  申: "金",
  酉: "金",
  戌: "土",
  亥: "水",
};

// 1900-01-01 は日柱「甲戌」（六十干支 index 10）。多くの公開日柱表と一致する基準日。
const BASE_UTC = Date.UTC(1900, 0, 1);
const BASE_CYCLE_INDEX = 10;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function emptyBalance(): FiveElementBalance {
  return { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
}

function parseBirthDate(birthDate: string): { year: number; month: number; day: number } {
  const m = DATE_RE.exec(birthDate);
  if (!m) {
    throw new Error(`birthDate must be YYYY-MM-DD, got: ${birthDate}`);
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const utc = Date.UTC(year, month - 1, day);
  const dt = new Date(utc);
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    throw new Error(`invalid calendar date: ${birthDate}`);
  }
  return { year, month, day };
}

function dayOffsetFromBase(year: number, month: number, day: number): number {
  const utc = Date.UTC(year, month - 1, day);
  return Math.round((utc - BASE_UTC) / 86_400_000);
}

/** 日柱の干支を返す。同じ YYYY-MM-DD なら常に同じ結果。 */
export function dayPillarFromBirthDate(birthDate: string): DayPillar {
  const { year, month, day } = parseBirthDate(birthDate);
  const offset = dayOffsetFromBase(year, month, day);
  const cycleIndex = ((BASE_CYCLE_INDEX + offset) % 60 + 60) % 60;
  const stem = HEAVENLY_STEMS[cycleIndex % 10];
  const branch = EARTHLY_BRANCHES[cycleIndex % 12];
  return { stem, branch, label: `${stem}${branch}` };
}

/** 日柱の天干・地支から五行カウントを作る（最小版）。 */
export function fiveElementsFromDayPillar(pillar: DayPillar): FiveElementBalance {
  const balance = emptyBalance();
  balance[STEM_ELEMENT[pillar.stem]] += 1;
  balance[BRANCH_ELEMENT[pillar.branch]] += 1;
  return balance;
}

/** 生年月日（YYYY-MM-DD）から日柱と五行バランスを算出する。 */
export function calculateSaju(birthDate: string): SajuResult {
  const dayPillar = dayPillarFromBirthDate(birthDate);
  return {
    birthDate,
    dayPillar,
    fiveElements: fiveElementsFromDayPillar(dayPillar),
  };
}

export function formatSajuForPrompt(result: SajuResult): string {
  const fe = result.fiveElements;
  return [
    `生年月日: ${result.birthDate}`,
    `日柱: ${result.dayPillar.label}（天干 ${result.dayPillar.stem} / 地支 ${result.dayPillar.branch}）`,
    `五行バランス: 木${fe.木} 火${fe.火} 土${fe.土} 金${fe.金} 水${fe.水}`,
  ].join("\n");
}
