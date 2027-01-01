// 危機のときに案内する相談窓口。正本はこのファイルだけ。
//
// system prompt にはここから流し込む。番号をモデルに覚えさせると、
// 書き間違いや古い番号が出たときに検知できないため。
//
// 出典: 厚生労働省「まもろうよ こころ」と同省の電話相談一覧
//   https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/seikatsuhogo/jisatsu/soudan_tel.html
//   https://www.mhlw.go.jp/mamorouyokokoro/soudan/sns/
// 確認日: 2026-11-23（調査レポート経由。公開前に一次資料で再確認すること）

export type CrisisResource = {
  name: string;
  contact: string;
  hours: string;
  /** 主に誰向けか。案内の順番を決めるのに使う */
  audience: "all" | "youth";
};

export const CRISIS_RESOURCES: readonly CrisisResource[] = [
  {
    name: "チャイルドライン",
    contact: "0120-99-7777",
    hours: "18歳までの子ども向け",
    audience: "youth",
  },
  {
    name: "よりそいホットライン",
    contact: "0120-279-338",
    hours: "24時間",
    audience: "all",
  },
  {
    name: "こころの健康相談統一ダイヤル",
    contact: "0570-064-556",
    hours: "受付時間は地域ごとに異なる",
    audience: "all",
  },
  {
    name: "いのちの電話",
    contact: "0120-783-556",
    hours: "毎日16時〜21時ほか",
    audience: "all",
  },
];

/** system prompt に載せる箇条書き */
export function crisisResourcesForPrompt(): string {
  return CRISIS_RESOURCES.map(
    (r) =>
      `- ${r.name}: ${r.contact}（${r.hours}）${r.audience === "youth" ? " ※10代の相談者には最初に案内する" : ""}`,
  ).join("\n");
}
