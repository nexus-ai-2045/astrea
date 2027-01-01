import type { HallConsultationPhaseId } from "@/lib/hall/sessionPhases";

export type HallQuickChoice = {
  id: string;
  label: string;
  /** 送信テキスト（チップを押したときに入力欄へ入る／即送信） */
  message: string;
};

const ESCAPE: HallQuickChoice = {
  id: "free-topic",
  label: "別のことを話す",
  message: "少し話題を変えたいです。いま気になっている別のことを聞いてもらえますか？",
};

export function hallQuickChoicesForPhase(
  phaseId: HallConsultationPhaseId,
): HallQuickChoice[] {
  switch (phaseId) {
    case "theme":
      return [
        {
          id: "rel",
          label: "人間関係",
          message: "人間関係のことで相談したいです。",
        },
        {
          id: "work",
          label: "仕事・進路",
          message: "仕事や進路のことが気になっています。",
        },
        {
          id: "money",
          label: "お金・生活",
          message: "お金や生活の不安について聞きたいです。",
        },
        ESCAPE,
      ];
    case "first-reading":
      return [
        {
          id: "deeper",
          label: "もう少し深く",
          message: "さっきの話を、もう少し深く聞いてほしいです。",
        },
        {
          id: "feel",
          label: "気持ちの整理",
          message: "いまの気持ちを整理したいです。",
        },
        {
          id: "action",
          label: "今夜の一手",
          message: "今夜できそうな小さな一手を教えてください。",
        },
        ESCAPE,
      ];
    case "second-reading":
      return [
        {
          id: "follow",
          label: "その続きを",
          message: "その話の続きを、もう少し聞かせてください。",
        },
        {
          id: "doubt",
          label: "迷いどころ",
          message: "いちばん迷っているところをもう一度見てほしいです。",
        },
        ESCAPE,
      ];
    case "summary":
      return [ESCAPE];
    default: {
      const _exhaustive: never = phaseId;
      return _exhaustive;
    }
  }
}