// 館向け LLM 呼び出し。既存の CLI / FORTUNE_DEV_BRIDGE 経路を流用する。
// Messages API は未着手（ADR 0001 D0）。開発時は簡易フォールバックも持つ。

import { streamClaude } from "./claude-cli";
import { isDevBridgeEnabled, streamViaDevBridge } from "./dev-bridge";
import type { HallEntryExtras } from "./hall-entry";
import { describePalmFeaturesJa } from "./hall-palm";
import {
  isHallSpecialistId,
  type HallSpecialistId,
} from "./hall-specialists";
import { MAJOR_ARCANA } from "./tarot";

export type HallLlmRoute = "cli" | "bridge" | "fallback";

export type HallLlmResult = {
  reply: string;
  llmRoute: HallLlmRoute;
  latencyMs: number;
  usedPrompt: {
    systemPrompt: string;
    userPrompt: string;
  };
};

async function collectText(
  source: AsyncGenerator<string, void, unknown>,
): Promise<string> {
  let out = "";
  for await (const chunk of source) out += chunk;
  return out.trim();
}

function extractTopic(userPrompt: string): string {
  const topicMatch = /相談テーマ:\s*(.+)/.exec(userPrompt);
  return topicMatch?.[1]?.trim() || "いまのお悩み";
}

function detectSpecialistId(
  systemPrompt: string,
  explicit?: HallSpecialistId | null,
): HallSpecialistId {
  if (explicit && isHallSpecialistId(explicit)) return explicit;
  if (systemPrompt.includes("手｜手相見") || systemPrompt.includes("手相占い")) {
    return "tesou";
  }
  if (systemPrompt.includes("陽｜明るい友達") || systemPrompt.includes("タロット占い")) {
    return "you";
  }
  if (systemPrompt.includes("導｜穏やかなメンター") || systemPrompt.includes("5つの気質")) {
    return "michi";
  }
  if (systemPrompt.includes("動｜新宿の母") || systemPrompt.includes("四柱推命")) {
    return "dou";
  }
  return "sei";
}

function clampFallbackTurn(turn?: number): number {
  if (!Number.isFinite(turn) || turn == null || turn < 1) return 1;
  return Math.min(5, Math.floor(turn));
}

function buildTesouFallbackArc(options: {
  topic: string;
  entry?: HallEntryExtras | null;
  turn: number;
}): string {
  const topic = options.topic || "いまのお悩み";
  const palm = describePalmFeaturesJa(options.entry?.palmFeatures ?? {});
  const turn = clampFallbackTurn(options.turn);

  switch (turn) {
    case 1:
      return [
        `（手のひらをそっと照らして、線の流れを指でなぞる）わたしは AI の占い師、手｜手相見です。「${topic}」を、手の印象から静かに受け取りますね。`,
        `もともと生命線は生き方のペース、頭脳線は考えの道筋、感情線は気持ちの開き方を示す線です。いまは「${palm.life}」「${palm.head}」「${palm.heart}」という印象が並んでいます。`,
        `この組み合わせは、急がず積み重ねる人の手に出やすい。実は一番引っかかっているのは、ペースと本音のどっちでしょう。`,
      ].join("\n");
    case 2:
      return [
        `（ゆっくり頷き、生命線のあたりを見つめる）なるほど。「${topic}」の芯に、生命線の「${palm.life}」が示すペースが重なっている気がします。`,
        `生命線は寿命の宣告ではなく、いまの進み方のクセ。急がず、でも手放さないあいだで、いまいちばん疲れているのはどの部分でしょう。`,
      ].join("\n");
    case 3:
      return [
        `（頭脳線と感情線を交互に指で示す）頭脳線の「${palm.head}」は、考えを一度内側で整えてから動く傾向。感情線の「${palm.heart}」は、気持ちの波を丁寧に拾う傾向です。`,
        `だから「${topic}」では、先に整えてからしか動けない自分が、もどかしくなっているのかもしれません。分かってもらえた感覚、ありますか。それとも違う色合いでしょうか。`,
      ].join("\n");
    case 4:
      return [
        `（静かに息を整え、相談者の目を見る）核心はひとつだけ。手に滲むのは運命の宣告ではなく、「${topic}」での積み重ね方そのものです。`,
        `生命線「${palm.life}」×頭脳線「${palm.head}」×感情線「${palm.heart}」。守りすぎると輪郭が薄れ、開きすぎると散る。いまはどちらに寄りすぎていますか。`,
      ].join("\n");
    case 5:
    default:
      return [
        `（手のひらを開き、小さな灯を添えるように微笑む）今夜の一手は小さくてよいです。「${topic}」について、手のひらを一度開いて深呼吸し、頭脳線の「${palm.head}」らしく一言だけメモする。`,
        `感情線の「${palm.heart}」が示すやさしさを、自分にも向けてみてください。試せそうですか。それとも別の一手がいいですか。`,
      ].join("\n");
  }
}

function buildSeiFallbackArc(options: {
  topic: string;
  entry?: HallEntryExtras | null;
  turn: number;
}): string {
  const topic = options.topic;
  const timeNote = options.entry?.birthTime
    ? `出生の時刻の気配も、静かに添えておきます。`
    : `星の配置は、急がず読むほど輪郭が出ます。`;
  switch (options.turn) {
    case 1:
      return [
        `（星図を広げ、あなたのテーマへ灯を寄せる）わたしは AI の占い師、静｜アストレアです。「${topic}」を、星の光の下で受けています。`,
        `太陽星座の象徴には、もともと「自分らしさの芯」と「休み方の癖」が同時に描かれます。${timeNote}`,
        `今夜の最初の当てはめとして、迷いは「遅れ」ではなく確かめる余白かもしれません。いま一番やわらかく感じる言葉は、どれでしょう。`,
      ].join("\n");
    case 2:
      return [
        `（静かに頷き、相談者の言葉を星図に重ねる）その言葉、ちゃんと届きました。「${topic}」の芯に、進みたい気持ちと休みたい気持ちが同居していませんか。`,
        `実は一番引っかかっているのは、どちらでしょう。`,
      ].join("\n");
    case 3:
      return [
        `（ランプを少し近づける）いまのお話を映すと、外への気配りが、内側の休みを後回しにしている色合いに聞こえます。`,
        `分かってもらえた感覚、ありますか。それとも違う色合いでしょうか。`,
      ].join("\n");
    case 4:
      return [
        `（目を合わせて、静かに一息おく）核心はひとつだけ。「${topic}」で守っている優しさが、いちばん休めない場所になっている。`,
        `予言ではありません。いまのあなたに、どこが一番近いですか。`,
      ].join("\n");
    case 5:
    default:
      return [
        `（星図をそっと閉じ、灯を残す）ここまでが今夜の鑑定の区切りです。「${topic}」について、深呼吸をひとつだけ置いて、短い言葉をメモする。`,
        `それが前向きな送り出しです。試せそうですか。それとも別の一手がいいですか。`,
      ].join("\n");
  }
}

function buildDouFallbackArc(options: {
  topic: string;
  bloodType?: string | null;
  dayPillarLabel?: string | null;
  turn: number;
}): string {
  const topic = options.topic;
  const blood = options.bloodType?.trim() || "未申告";
  const pillar = options.dayPillarLabel?.trim() || "日柱";
  switch (options.turn) {
    case 1:
      return [
        `（机に肘をつき、命式の札をぱらっと開く）あたしは AI の占い師、動｜新宿の母よ。「${topic}」ね。ズバッと言うわ。`,
        `${pillar}は日柱の干支で、もともと立ち居振る舞いの癖を示す枠。血液型（${blood}）は自己認識のヒント。`,
        `最初の当てはめとして、気を遣いすぎて自分が後回しになってない？ どう感じる？`,
      ].join("\n");
    case 2:
      return [
        `（腕を組んで頷く）なるほど。「${topic}」の話、優しさが先に出てるわね。`,
        `実は一番引っかかってるのは、相手のことより自分の残り白じゃない？`,
      ].join("\n");
    case 3:
      return [
        `（命式を指で叩く）映し返すと、先回りしすぎて輪郭が薄くなってる感じ。`,
        `分かってもらえた？ それとも違う？`,
      ].join("\n");
    case 4:
      return [
        `（目を見据える）核心よ。優しさは美点。でも先回りしすぎると薄くなる。`,
        `いまは守りすぎと開きすぎ、どっちに寄ってる？`,
      ].join("\n");
    case 5:
    default:
      return [
        `（札をたたんで席を少し引く）ここまでが鑑定の区切り。今夜やることは一つ。返事を一呼吸置いてから返す。`,
        `できる？ それとも別の一手がいい？`,
      ].join("\n");
  }
}

function buildMichiFallbackArc(options: { topic: string; turn: number }): string {
  const topic = options.topic;
  switch (options.turn) {
    case 1:
      return [
        `（杖を立てかけ、気質の札をそっと並べる）ほほほ、AI の占い師、導｜メンターじゃよ。「${topic}」か…そうじゃな。`,
        `5つの気質は、もともと整えたい気持ちと揺れる気持ちのバランスを映す道具じゃ。`,
        `最初の当てはめとして、無理に急がなくてよい傾向に見えるぞ。いまの心はどちらに近いかの？`,
      ].join("\n");
    case 2:
      return [
        `（目を細めてほほえとむ）その言葉、大事じゃな。「${topic}」の奥に、正しさより安心を求めている気配がある。`,
        `実は一番引っかかっているのは、そこではないかの？`,
      ].join("\n");
    case 3:
      return [
        `（気質の札をゆっくり揃える）映し返すと、整えたい気持ちが先行して、揺れる気持ちを後回しにしておるようじゃ。`,
        `分かってもらえたかの？ それとも違う色合いかの？`,
      ].join("\n");
    case 4:
      return [
        `（静かに杖に手を添える）核心はひとつ。急がなくてよいのに、急がねばと自分を急かしておる。`,
        `いまのあなたには、どちらが近いからの？`,
      ].join("\n");
    case 5:
    default:
      return [
        `（灯を残して席を引く）ここまでが今夜の鑑定の区切りじゃ。「短いメモを一枚書く」か「信頼できる人に一言送る」か。`,
        `どれが心に合うかの？`,
      ].join("\n");
  }
}

function buildYouFallbackArc(options: {
  topic: string;
  entry?: HallEntryExtras | null;
  turn: number;
}): string {
  const topic = options.topic;
  const card =
    typeof options.entry?.tarotCardNumber === "number"
      ? MAJOR_ARCANA.find((c) => c.number === options.entry?.tarotCardNumber)
      : null;
  const isReversed = options.entry?.tarotIsReversed === true;
  const orientation = isReversed ? "逆位置" : "正位置";
  const meaning = card
    ? isReversed
      ? card.reversed
      : card.upright
    : null;
  const cardLine = card
    ? `これね、あなたがめくった「${card.name}」は ${orientation}。もともとの意味は「${meaning ?? card.keywords[0] ?? "流れ"}」。`
    : `いまの札感、前に進む勇気と、ちょっと本音の回避注意が同居してる感じ。`;

  switch (options.turn) {
    case 1:
      return [
        `（カードをそっと机に並べて、あなたの目をまっすぐ見る）やっほー、AI 占い師の陽だよ！「${topic}」ね、わかったー。`,
        `${cardLine}`,
        `最初の当てはめとして、好き嫌いより距離の取り方がテーマっぽいよ。どう感じる？`,
      ].join("\n");
    case 2:
      return [
        `（カードの縁を指でなぞる）その話、めっちゃ分かる。「${topic}」の奥、相手より自分の間合いが気になってない？`,
        `実は一番引っかかってるの、そこじゃない？`,
      ].join("\n");
    case 3:
      return [
        `（正逆の札を軽く見せる）${orientation}の「${card?.name ?? "この札"}」を映すと、明るさで守りつつ本音を後回しにしてる色もあるんだよね。`,
        `分かってもらえた？ それとも違う？`,
      ].join("\n");
    case 4:
      return [
        `（目を見て、声を少し落とす）核心はね。明るさは逃げじゃなく、自分を守る選択でもある。`,
        `いまのあなた、守りと開きどっちに寄りすぎてる？`,
      ].join("\n");
    case 5:
    default:
      return [
        `（カードを束ねてウインク）ここまでが鑑定終了の区切り！今夜は短い連絡をひとつだけ。絵文字でも全然OK。`,
        `やってみる？それとも別の一手がいい？`,
      ].join("\n");
  }
}

export function buildHallFallbackReply(options: {
  specialistId: HallSpecialistId;
  topic: string;
  entry?: HallEntryExtras | null;
  bloodType?: string | null;
  dayPillarLabel?: string | null;
  turn?: number;
}): string {
  const topic = options.topic || "いまのお悩み";
  const turn = clampFallbackTurn(options.turn);
  switch (options.specialistId) {
    case "sei":
      return buildSeiFallbackArc({ topic, entry: options.entry, turn });
    case "dou":
      return buildDouFallbackArc({
        topic,
        bloodType: options.bloodType,
        dayPillarLabel: options.dayPillarLabel,
        turn,
      });
    case "michi":
      return buildMichiFallbackArc({ topic, turn });
    case "you":
      return buildYouFallbackArc({ topic, entry: options.entry, turn });
    case "tesou":
      return buildTesouFallbackArc({
        topic,
        entry: options.entry,
        turn,
      });
    default: {
      const _exhaustive: never = options.specialistId;
      return _exhaustive;
    }
  }
}

function fallbackReply(
  systemPrompt: string,
  userPrompt: string,
  options?: {
    specialistId?: HallSpecialistId | null;
    entry?: HallEntryExtras | null;
    bloodType?: string | null;
    dayPillarLabel?: string | null;
    turn?: number;
  },
): string {
  return buildHallFallbackReply({
    specialistId: detectSpecialistId(systemPrompt, options?.specialistId),
    topic: extractTopic(userPrompt),
    entry: options?.entry,
    bloodType: options?.bloodType,
    dayPillarLabel: options?.dayPillarLabel,
    turn: options?.turn,
  });
}

/**
 * 館チャット／まとめ用。応答全文と経路・所要時間を返す。
 */
export async function runHallLlm(options: {
  sessionId: string;
  turn: number;
  systemPrompt: string;
  userPrompt: string;
  specialistId?: HallSpecialistId | null;
  entry?: HallEntryExtras | null;
  bloodType?: string | null;
  dayPillarLabel?: string | null;
  signal?: AbortSignal;
}): Promise<HallLlmResult> {
  const usedPrompt = {
    systemPrompt: options.systemPrompt,
    userPrompt: options.userPrompt,
  };
  const started = Date.now();
  const fallbackOpts = {
    specialistId: options.specialistId,
    entry: options.entry,
    bloodType: options.bloodType,
    dayPillarLabel: options.dayPillarLabel,
    turn: options.turn,
  };

  if (isDevBridgeEnabled()) {
    const reply = await collectText(
      streamViaDevBridge({
        sessionId: options.sessionId,
        turn: options.turn,
        systemPrompt: options.systemPrompt,
        prompt: options.userPrompt,
        signal: options.signal,
      }),
    );
    return {
      reply:
        reply ||
        fallbackReply(options.systemPrompt, options.userPrompt, fallbackOpts),
      llmRoute: "bridge",
      latencyMs: Date.now() - started,
      usedPrompt,
    };
  }

  try {
    const reply = await collectText(
      streamClaude({
        systemPrompt: options.systemPrompt,
        prompt: options.userPrompt,
        signal: options.signal,
      }),
    );
    if (!reply) {
      return {
        reply: fallbackReply(
          options.systemPrompt,
          options.userPrompt,
          fallbackOpts,
        ),
        llmRoute: "fallback",
        latencyMs: Date.now() - started,
        usedPrompt,
      };
    }
    return {
      reply,
      llmRoute: "cli",
      latencyMs: Date.now() - started,
      usedPrompt,
    };
  } catch {
    return {
      reply: fallbackReply(
        options.systemPrompt,
        options.userPrompt,
        fallbackOpts,
      ),
      llmRoute: "fallback",
      latencyMs: Date.now() - started,
      usedPrompt,
    };
  }
}
