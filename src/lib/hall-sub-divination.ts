import type { HallEntryExtras, HallSubDivination } from "./hall-entry";
import { formatNumerologyForPrompt, lifePathNumber } from "./hall-numerology";
import type { HallSpecialistId } from "./hall-specialists";
import { MAJOR_ARCANA } from "./tarot";
import type { SajuResult } from "./saju";
import { calculateAllFortunes } from "./fortune-engine";

function hashSeed(parts: string[]): number {
  let h = 0;
  const s = parts.join("|");
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

const ICHING_LABELS = [
  "乾為天",
  "坤為地",
  "水雷屯",
  "山水蒙",
  "水天需",
  "天水訟",
  "地水師",
  "水地比",
  "風天小畜",
  "天澤履",
  "地天泰",
  "天地否",
  "天火同人",
  "火天大有",
  "地山謙",
  "雷地豫",
  "澤雷随",
  "山風蠱",
  "地澤臨",
  "風地観",
  "火雷噬嗑",
  "山火賁",
  "山地剥",
  "地雷復",
  "天雷无妄",
  "山天大畜",
  "山雷頤",
  "澤風大過",
  "坎為水",
  "離為火",
  "澤山咸",
  "雷風恒",
  "天山遯",
  "雷天大壮",
  "火地晋",
  "地火明夷",
  "風火家人",
  "火澤睽",
  "水山蹇",
  "雷水解",
  "山澤損",
  "風雷益",
  "澤天夬",
  "天風姤",
  "澤地萃",
  "地風升",
  "澤水困",
  "井",
  "火風鼎",
  "震為雷",
  "艮為山",
  "風山漸",
  "雷澤帰妹",
  "雷火豊",
  "火山旅",
  "巽為風",
  "兌為澤",
  "水風涣",
  "風水渙",
  "水澤節",
  "中孚",
  "小過",
  "既済",
  "未済",
] as const;

const RUNE_LABELS = [
  "フェイフ",
  "ウル",
  "ソーン",
  "アンスズ",
  "ライド",
  "ケナズ",
  "ギフ",
  "ウィン",
  "ハガリ",
  "ナウディズ",
  "イサ",
  "ジェラ",
  "イーヴァ",
  "ペルソ",
  "アルギズ",
  "ソウェイロ",
  "ティワズ",
  "バルカノ",
  "エワズ",
  "マンナズ",
  "ラグズ",
  "インギュズ",
  "オーザ",
  "ダーガズ",
] as const;

const ORACLE_CARDS = [
  { name: "境界線", summary: "大事な時間を守るほど関係も長続きしやすいサイン" },
  { name: "ゆるむ", summary: "肩の力を抜いたときに次の一手が見えるサイン" },
  { name: "灯り", summary: "小さな肯定が道を照らすサイン" },
  { name: "循環", summary: "受け取りと手放しのリズムを整えるサイン" },
  { name: "足もと", summary: "今いる場所から一歩を踏み出すサイン" },
] as const;

function pickTarotAuxiliary(seed: number, avoidNumbers: Set<number>): {
  cardName: string;
  orient: string;
  meaning: string;
} {
  const pool = MAJOR_ARCANA.filter((c) => !avoidNumbers.has(c.number));
  const card = pool[seed % pool.length] ?? MAJOR_ARCANA[seed % MAJOR_ARCANA.length]!;
  const reversed = (seed >> 3) % 3 === 0;
  return {
    cardName: card.name,
    orient: reversed ? "逆位置" : "正位置",
    meaning: reversed ? card.reversed : card.upright,
  };
}

export function buildHallSubDivination(options: {
  specialistId: HallSpecialistId;
  birthDate: string;
  sessionId: string;
  entry?: HallEntryExtras | null;
  saju?: SajuResult;
}): HallSubDivination {
  const seed = hashSeed([
    options.sessionId,
    options.specialistId,
    options.birthDate,
  ]);
  const avoid = new Set(
    options.entry?.tarotDraws?.map((d) => d.cardNumber) ?? [],
  );

  switch (options.specialistId) {
    case "sei": {
      const t = pickTarotAuxiliary(seed, avoid);
      return {
        kind: "tarot",
        label: "補助タロット（1枚）",
        summary: `札: ${t.cardName}（${t.orient}）`,
        detail: `${t.orient}の意味: ${t.meaning}`,
      };
    }
    case "dou": {
      const label = ICHING_LABELS[seed % ICHING_LABELS.length]!;
      const note =
        label === "山澤損"
          ? "余計な荷を減らし、大事なものだけ残す時期の卦"
          : "五行の巡りを整え、休み方・線引きを見直す時期の卦";
      return {
        kind: "iching",
        label: `易（補助卦）: ${label}`,
        summary: note,
        detail: options.saju
          ? `参考: 日柱 ${options.saju.dayPillar.label}`
          : undefined,
      };
    }
    case "michi": {
      const rune = RUNE_LABELS[seed % RUNE_LABELS.length]!;
      const runeNote =
        rune === "アンスズ"
          ? "言葉と対話の印。頭の中を外に出すと道が開ける"
          : "行動の風穴を示すルーンの印";
      return {
        kind: "rune",
        label: `ルーン（1片）: ${rune}`,
        summary: runeNote,
      };
    }
    case "you": {
      const oracle = ORACLE_CARDS[seed % ORACLE_CARDS.length]!;
      const fortune = calculateAllFortunes(options.birthDate);
      const zodiac = fortune?.zodiac.sign;
      return {
        kind: "oracle",
        label: `オラクル: ${oracle.name}`,
        summary: oracle.summary,
        detail: zodiac
          ? `星座相性の補助: あなたの太陽星座は ${zodiac}`
          : undefined,
      };
    }
    case "tesou": {
      const n = lifePathNumber(options.birthDate);
      return {
        kind: "numerology",
        label: "数秘術（誕生数）",
        summary: formatNumerologyForPrompt(options.birthDate),
        detail: n !== null ? `誕生数: ${n}` : undefined,
      };
    }
    default: {
      const _exhaustive: never = options.specialistId;
      return _exhaustive;
    }
  }
}

export function formatSubDivinationForPrompt(
  entry: HallEntryExtras | null | undefined,
  options: { turn: number; triggerTurn: number },
): string {
  const sub = entry?.subDivination;
  if (!sub) {
    if (options.turn < options.triggerTurn) {
      return `### サブ占術（2回目）\n未実施（${options.triggerTurn}往復目以降で実施予定。先出し・捏造禁止）`;
    }
    return `### サブ占術（2回目）\n未連携。サブデータが無いときは「今回はメインの角度を変えてもう一段見る」と正直に伝える。`;
  }
  return [
    "### サブ占術（2回目）",
    `種類: ${sub.label}`,
    sub.summary,
    sub.detail ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}