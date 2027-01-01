export type HallFeedbackMemoInput = {
  specialistLabel: string;
  turnCount: number;
  pageUrl: string;
  note: string;
};

export const HALL_FEEDBACK_BUTTON_LABEL = "フィードバック";
export const HALL_FEEDBACK_PANEL_TITLE = "気づきメモ";
export const HALL_FEEDBACK_NOTE_PLACEHOLDER =
  "気になった見た目・口調・進み方などを書いてください";
export const HALL_FEEDBACK_COPY_LABEL = "クリップボードへコピー";
export const HALL_FEEDBACK_COPIED_LABEL = "コピーしました";

export function formatHallFeedbackMemo(input: HallFeedbackMemoInput): string {
  const specialist = input.specialistLabel.trim() || "未選択";
  const turns = Number.isFinite(input.turnCount)
    ? Math.max(0, Math.floor(input.turnCount))
    : 0;
  const url = input.pageUrl.trim() || "/hall";
  const note = input.note.trim() || "（メモなし）";

  return [
    "【館の気づきメモ】",
    `キャラ: ${specialist}`,
    `往復: ${turns}`,
    `画面: ${url}`,
    "",
    note,
  ].join("\n");
}

export function listHallFeedbackPublicCopy(): string[] {
  return [
    HALL_FEEDBACK_BUTTON_LABEL,
    HALL_FEEDBACK_PANEL_TITLE,
    HALL_FEEDBACK_NOTE_PLACEHOLDER,
    HALL_FEEDBACK_COPY_LABEL,
    HALL_FEEDBACK_COPIED_LABEL,
    formatHallFeedbackMemo({
      specialistLabel: "導｜メンター",
      turnCount: 3,
      pageUrl: "/hall?debug=1",
      note: "立ち絵の大きさをもう少し小さくしたい",
    }),
  ];
}
