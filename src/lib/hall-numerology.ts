/** 生年月日からライフパス（誕生数）を算出する（1〜9、マスター 11/22/33） */

const MASTER = new Set([11, 22, 33]);

function sumDigits(n: number): number {
  return String(Math.abs(n))
    .split("")
    .reduce((acc, d) => acc + Number(d), 0);
}

function reduceLifePath(total: number): number {
  if (MASTER.has(total)) return total;
  let n = total;
  while (n > 9) {
    n = sumDigits(n);
    if (MASTER.has(n)) return n;
  }
  return n;
}

export function lifePathNumber(birthDate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) {
    return null;
  }
  const total = sumDigits(y) + sumDigits(mo) + sumDigits(d);
  return reduceLifePath(total);
}

const LIFE_PATH_MEANING: Record<number, string> = {
  1: "自分の輪郭を立て、道を切り開く気質",
  2: "調和と対話で関係を紡ぐ気質",
  3: "表現と楽しさで人をつなぐ気質",
  4: "日々の積み上げで信頼を築く気質",
  5: "変化と自由で広げる気質",
  6: "守りと責任で支える気質",
  7: "深く考え、納得を求める探求の気質",
  8: "現実の成果とバランスを整える気質",
  9: "いったん手放して次へ渡す気質",
  11: "直感とインスピレーションで灯す気質（マスター数）",
  22: "大きな構想を地に足のついた形へ落とす気質（マスター数）",
  33: "寄り添いと癒しで周りを支える気質（マスター数）",
};

export function formatNumerologyForPrompt(birthDate: string): string {
  const n = lifePathNumber(birthDate);
  if (n === null) return "誕生数: 未算出（生年月日が不正）";
  const meaning = LIFE_PATH_MEANING[n] ?? "独自のリズムを持つ気質";
  return `誕生数（ライフパス）: ${n}\nこの数が示す傾向: ${meaning}`;
}