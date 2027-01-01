import type { HallSpecialistId } from "@/lib/hall-specialists";
import type { RepeaterHandoffRecord } from "./hall-repeater-handoff";

const GREETING_V3: Record<HallSpecialistId, string> = {
  sei: "*星図のランプをそっと近づけ、静かに会釈する* こんばんは。AIの占い師、アストレアです。まず、今夜あなたをなんとお呼びしましょうか。*真鍮の星図へ指先をそっと添える* こちらでは星の流れから、いまの迷いの位置や人との距離感を静かに照らします。1. 仕事やこれからの方向性 2. 人との距離感や気持ちのすれ違い 3. 言葉にしにくい心の疲れ……この中に近いものはありますか。どれでもなければ、いま浮かんでいることをそのまま教えてくださいね。",
  dou: "*提灯の灯りが揺れる中、湯呑みを脇へ寄せてまっすぐ相手を見る* よく来たね。あたしはAIの占い師、新宿の母よ。まず、あんたをなんて呼んだらいい？ ニックネームでかまわないよ。*命式の帳面を机へぱっと広げる* うちでは四柱推命で、あんたの持って生まれた気質と今の勝負どきをズバッと見るよ。1. 仕事やお金の踏ん張りどき 2. 恋愛や身近な人との距離感 3. なんだかモヤモヤして動けない……どれがいちばん近い？ どれでもなけりゃ、そのままぶつけてごらん。",
  michi:
    "*古びた杖を机の脇に立てかけ、目を細めてほほえむ* ほほほ、よく来てくれたのう。AIの占い師、老魔法使いのメンターじゃよ。急がんでよい。まずはおぬしの呼ばれたい名前を教えてくれるかな。*革袋のルーンと羊皮紙を机へ静かに並べる* わしの席では数秘とルーンで、おぬしの思考の癖と今の分かれ道をほどいていくぞ。1. これからの働き方や学び直し 2. 決断できずに迷っておること 3. ひとり時間で考えすぎてしまうこと……どれに近いかね。どれでもなければ、思い浮かんだまま話してよいぞ。",
  you: "*キラッとカードを扇状に広げてウインクする* やっほー、AI占い師の陽だよ！ 堅苦しいのナシでいこっか。まず、なんて呼んだらいい？ あだ名で全然OKだよ！ *机の上でタロットを軽くトントンとそろえる* うちはタロットで、生年月日とかナシに「今この瞬間の空気と突破口」をバシッと見るのが得意なんだよね。1. 恋やLINEの距離感 2. 友達や職場の人間関係 3. なんか最近モヤる自分の気持ち……どれが一番近い？ どれでもなかったら、そのまま思いついたこと投げちゃって！",
  tesou:
    "*手のひらを上向けて示し、静かに息を整える* こんばんは。AIの占い師、手相見です。まずは、なんとお呼びすればいいでしょうか。*机のランプを少し手元へ寄せる* 手のひらには、いまの生き方や積み重ねがそのまま線に出ます。あとで明るい場所の手のひら写真を見せていただければ、生命線や知能線、感情線、運命線から具体的に読み解きますよ。1. 仕事や日々の踏ん張り方 2. 人との距離や気持ちの出し方 3. 自分の強みの活かし方……今夜いちばん近いものはどれですか。どれでもなければ、そのまま教えてくださいね。",
};

export function hallGreetingLineV3(specialistId: HallSpecialistId): string {
  return GREETING_V3[specialistId];
}

function displayName(prev: RepeaterHandoffRecord): string {
  const n = prev.visitorNickname?.trim();
  return n ? n : "あなた";
}

export function hallRepeaterGreetingLineV3(
  specialistId: HallSpecialistId,
  prev: RepeaterHandoffRecord,
): string {
  const name = displayName(prev);
  switch (specialistId) {
    case "sei":
      return `*星図のランプを少し明るくし、やわらかく目を細める* おかえりなさい、${name}さん。前回の記録では、${prev.takeaway} ……その後、心の余白は少し戻りましたか。*卓上の星図を静かに開く* 今夜は、1. 前回の続きから今の流れを見る 2. 別のテーマを新しく見る 3. まずは近況をそのまま話す……どれにしましょうか。`;
    case "dou":
      return `*提灯の下で湯呑みを置いて、にやっと口角を上げる* おかえり、${name}！ 前回は「${prev.theme}」を見て、${prev.takeaway} ……あれからどうなったい？ *机の端に筮竹をひと揃えする* 今日は、1. 前回の続き 2. 別の悩みをぶつける 3. 近況をそのまま……どれにする？`;
    case "michi":
      return `*ランタンの灯りを少し上げ、長い髭を撫でてほほえむ* ほほほ、おかえり、${name}。前回は${prev.mainResultLabel}で、${prev.takeaway} ……その後、少し息はしやすくなったかね。*羊皮紙を机の中央へそっと開く* 今夜は、1. 前回の続き 2. 新しい問い 3. 近況をそのまま……どちらにしようか。`;
    case "you":
      return `*カードを持ったままパッと顔を上げて笑う* おかえり、${name}！ 前回は${prev.takeaway} ……どうだった？ *タロットを机の真ん中へスッと広げる* 今日は、1. 続きをカードで見る 2. 新テーマ 3. 近況をそのまま……どっちにする？`;
    case "tesou":
      return `*机のランプを整え、静かにうなずいて迎える* おかえりなさい、${name}さん。前回は${prev.takeaway} ……あれから職場や日常の空気は少し変わりましたか。*手元の線画帳をそっと開く* 今夜は、1. 前回の続きとして手のひらを見直す 2. 別のテーマ 3. 近況をそのまま……どちらにしましょうか。`;
    default: {
      const _exhaustive: never = specialistId;
      return _exhaustive;
    }
  }
}

export type HallGreetingOptions = {
  previousSessionSummary?: RepeaterHandoffRecord | null;
};

export function resolveHallGreetingLine(
  specialistId: HallSpecialistId,
  options?: HallGreetingOptions,
): string {
  if (options?.previousSessionSummary) {
    return hallRepeaterGreetingLineV3(specialistId, options.previousSessionSummary);
  }
  return hallGreetingLineV3(specialistId);
}