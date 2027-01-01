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
        `わたしは AI の占い師、手｜手相見です。「${topic}」の話を、手の印象から静かに受け取りますね。`,
        `生命線は「${palm.life}」、頭脳線は「${palm.head}」、感情線は「${palm.heart}」。いまの積み重ねが、やわらかく滲んでいるようです。`,
        `まずは、今日いちばん胸に残っている場面を、短い言葉で教えてくれますか。`,
      ].join("\n");
    case 2:
      return [
        `なるほど。「${topic}」の芯に、生命線の「${palm.life}」が示すペースが重なっている気がします。`,
        `急がず、でも手放さない。そのあいだで、いまいちばん疲れているのはどの部分でしょう。`,
      ].join("\n");
    case 3:
      return [
        `いまのお話を映すと、頭脳線の「${palm.head}」は、考えを一度内側で整えてから動く傾向に聞こえます。`,
        `感情線の「${palm.heart}」もあって、気持ちの波を丁寧に拾っている。分かってもらえた感覚、ありますか。それとも違う色合いでしょうか。`,
      ].join("\n");
    case 4:
      return [
        `核心はひとつだけ。手に滲むのは運命の宣告ではなく、「${topic}」での積み重ね方そのものです。`,
        `生命線「${palm.life}」×頭脳線「${palm.head}」×感情線「${palm.heart}」。守りすぎると輪郭が薄れ、開きすぎると散る。いまはどちらに寄りすぎていますか。`,
      ].join("\n");
    case 5:
    default:
      return [
        `今夜の一手は小さくてよいです。「${topic}」について、手のひらを一度開いて深呼吸し、頭脳線の「${palm.head}」らしく一言だけメモする。`,
        `感情線の「${palm.heart}」が示すやさしさを、自分にも向けてみてください。試せそうですか。それとも別の一手がいいですか。`,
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
  switch (options.specialistId) {
    case "sei": {
      const timeNote = options.entry?.birthTime
        ? `出生の時刻の気配も、静かに添えておきます。`
        : `星の配置は、急がず読むほど輪郭が出ます。`;
      return [
        `わたしは AI の占い師、静｜アストレアです。いまは「${topic}」の話を、星の光の下でゆっくり受けています。`,
        `${timeNote}多くの人が感じることですが、迷いは「遅れ」ではなく、確かめるための余白かもしれません。`,
        `今夜は、深呼吸をひとつだけ置いてみませんか。いま一番やわらかく感じる言葉は、どれでしょう。`,
      ].join("\n");
    }
    case "dou": {
      const blood = options.bloodType?.trim() || "未申告";
      const pillar = options.dayPillarLabel?.trim() || "日柱";
      return [
        `あたしは AI の占い師、動｜新宿の母よ。「${topic}」ね。ズバッと言うわ。`,
        `${pillar}と血液型（${blood}）を見る限り、気を遣いすぎて自分が後回しになってない？ 優しさは美点。でも先回りしすぎると薄くなるの。`,
        `今夜やることは一つ。返事を一呼吸置いてから返す。できる？ それとも別の一手がいい？`,
      ].join("\n");
    }
    case "michi":
      return [
        `ほほほ、AI の占い師、導｜メンターじゃよ。「${topic}」か…そうじゃな、まずは気質の傾向をゆっくり見てみよう。`,
        `整えたい気持ちと、揺れる気持ち。どちらもあって当然じゃ。無理に急ぐことはないぞ。`,
        `今夜は「短いメモを一枚書く」か「信頼できる人に一言送る」か。そうじゃな、どちらか試してみるといい。どれが心に合うかの？`,
      ].join("\n");
    case "you": {
      const card =
        typeof options.entry?.tarotCardNumber === "number"
          ? MAJOR_ARCANA.find((c) => c.number === options.entry?.tarotCardNumber)
          : null;
      const cardLine = card
        ? `これね、あなたが選んだ「${card.name}」。正位置だと${card.keywords[0] ?? "流れ"}の気配で、逆位置だと「焦りすぎ／本音の回避」も絡むんだよね〜。`
        : `いまの札感、前に進む勇気と、ちょっと恋心の読みすぎ注意が同居してる感じ。`;
      return [
        `やっほー、AI 占い師の陽だよ！「${topic}」ね、わかったー。`,
        `${cardLine}人間関係ってさ、好き嫌いより「距離の取り方」で楽になること多くて。明るさは逃げじゃなく、自分を守る選択でもあるよ。`,
        `今夜は短い連絡をひとつだけ。絵文字でも全然OK。やってみる？それとも別の一手がいい？`,
      ].join("\n");
    }
    case "tesou":
      return buildTesouFallbackArc({
        topic,
        entry: options.entry,
        turn: clampFallbackTurn(options.turn),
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
