import type { HallSpecialistId } from "@/lib/hall-specialists";
import type { HallConsultationPhaseId } from "@/lib/hall/sessionPhases";

/** v3 正本 ④ — プロンプト正本とは分離（25 件・パーサー検証済サンプル互換） */
export type BackchannelTag =
  | "empathy"
  | "surprise"
  | "thinking"
  | "divination_enter"
  | "deep_dive";

export type InstantBackchannel = {
  id: string;
  tag: BackchannelTag;
  script: string;
};

export const INSTANT_BACKCHANNELS: Record<
  HallSpecialistId,
  InstantBackchannel[]
> = {
  sei: [
    {
      id: "sei-1",
      tag: "empathy",
      script:
        "*静かにうなずき、視線をやわらげる* ……そうですね。その言葉、ちゃんと受け取りましたよ。",
    },
    {
      id: "sei-2",
      tag: "surprise",
      script:
        "*わずかに目を細め、ランプの灯りを見る* おや……そこに引っかかりがあったのですね。",
    },
    {
      id: "sei-3",
      tag: "thinking",
      script:
        "*真鍮の星図を指先でそっとたどる* 少しだけ、星の配置と重ねてみますね。",
    },
    {
      id: "sei-4",
      tag: "divination_enter",
      script:
        "*星図の盤を静かに回す* ……では、いまの空模様をそっと照らしましょう。",
    },
    {
      id: "sei-5",
      tag: "deep_dive",
      script:
        "*カップを脇へ寄せ、ひと呼吸おく* なるほど……もう少しだけ奥をのぞいてみますね。",
    },
  ],
  dou: [
    {
      id: "dou-1",
      tag: "empathy",
      script: "*腕を組んだまま、深くうなずく* うん、よく正直に言ってくれたね。",
    },
    {
      id: "dou-2",
      tag: "surprise",
      script:
        "*ぱっと顔を上げて、目を丸くする* あら、そう来たかい！ そりゃ放っておけないね。",
    },
    {
      id: "dou-3",
      tag: "thinking",
      script:
        "*命式の札を机に並べて見下ろす* ふむ……ちょっと待ってな、巡りを見てるよ。",
    },
    {
      id: "dou-4",
      tag: "divination_enter",
      script:
        "*筮竹をしゃらりとひと揃えする* よし、いまの本音に合わせて立ててみるよ！",
    },
    {
      id: "dou-5",
      tag: "deep_dive",
      script:
        "*湯呑みを置いて、少し前のめりになる* ほう……そこから先が一番大事なとこじゃないかい。",
    },
  ],
  michi: [
    {
      id: "michi-1",
      tag: "empathy",
      script:
        "*長い髭をひと撫でし、穏やかにうなずく* ふむ……それは、ひとりで抱えるには重かったのう。",
    },
    {
      id: "michi-2",
      tag: "surprise",
      script:
        "*ランタンの灯り越しに、目を細める* ほほう……面白いところに気づいたのう。",
    },
    {
      id: "michi-3",
      tag: "thinking",
      script:
        "*羊皮紙の数字を指で静かに追う* 少し待っておくれ、数の巡りを照らし合わせておる。",
    },
    {
      id: "michi-4",
      tag: "divination_enter",
      script:
        "*革袋の中で木片のルーンをそっと鳴らす* よし、いまの問いに合う印をひとつ引いてみようかの。",
    },
    {
      id: "michi-5",
      tag: "deep_dive",
      script:
        "*杖を軽くトントンと床へ鳴らす* なるほど……では、もう一段だけ霧を晴らしてみようか。",
    },
  ],
  you: [
    {
      id: "you-1",
      tag: "empathy",
      script:
        "*カードを胸に抱えて、うんうんと頷く* うわ、それめっちゃ分かる……ちゃんと話してくれてありがと！",
    },
    {
      id: "you-2",
      tag: "surprise",
      script:
        "*目をぱちくりさせて、少し身を乗り出す* えっ、マジで！？ そこ一番気になるとこじゃん！",
    },
    {
      id: "you-3",
      tag: "thinking",
      script:
        "*テーブルの札をじっと見比べる* ちょっと待ってね、今の話とカード繋げてみるから！",
    },
    {
      id: "you-4",
      tag: "divination_enter",
      script:
        "*タロットを軽やかにシャッフルする* よーし、今の空気そのままカードに聞いてみよっか！",
    },
    {
      id: "you-5",
      tag: "deep_dive",
      script:
        "*真ん中の札を指でとんとん叩く* おっけー、じゃあもう一歩だけ本音のほう見に行こ！",
    },
  ],
  tesou: [
    {
      id: "tesou-1",
      tag: "empathy",
      script:
        "*静かに息を整え、深くうなずく* なるほど……そこまでよく耐えてこられましたね。",
    },
    {
      id: "tesou-2",
      tag: "surprise",
      script:
        "*手元のランプを少し傾ける* ほう……そのお話、線の出方とずいぶん重なりますね。",
    },
    {
      id: "tesou-3",
      tag: "thinking",
      script:
        "*机に映した手のひらを静かに見入る* 少しお待ちください。主要な線をひとつずつ確認しますね。",
    },
    {
      id: "tesou-4",
      tag: "divination_enter",
      script:
        "*指先で生命線から知能線へそっと視線を移す* どれ、いまの手のひらが何を語っているか見ていきましょう。",
    },
    {
      id: "tesou-5",
      tag: "deep_dive",
      script:
        "*筆を机の端へ静かに置く* ええ……では、その先にある本音まで照らし合わせますね。",
    },
  ],
};

function tagForContext(options: {
  turnCount: number;
  phaseId: HallConsultationPhaseId;
}): BackchannelTag {
  if (options.turnCount <= 1) return "empathy";
  if (options.phaseId === "first-reading" || options.phaseId === "second-reading") {
    return options.turnCount <= 3 ? "divination_enter" : "deep_dive";
  }
  if (options.phaseId === "theme") return "empathy";
  return "thinking";
}

export function pickInstantBackchannel(
  specialistId: HallSpecialistId,
  options: {
    turnCount: number;
    phaseId: HallConsultationPhaseId;
    salt?: number;
  },
): InstantBackchannel {
  const pool = INSTANT_BACKCHANNELS[specialistId];
  const preferred = tagForContext(options);
  const tagged = pool.filter((b) => b.tag === preferred);
  const list = tagged.length > 0 ? tagged : pool;
  const idx = Math.abs(options.salt ?? options.turnCount) % list.length;
  return list[idx]!;
}