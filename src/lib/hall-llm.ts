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

function extractTopic(...prompts: string[]): string {
  for (const prompt of prompts) {
    const topicMatch = /相談テーマ:\s*(.+)/.exec(prompt);
    const topic = topicMatch?.[1]?.trim();
    if (topic) return topic;
  }
  return "いまのお悩み";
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
  const t = Math.floor(turn);
  if (t >= 9) return 5;
  if (t >= 7) return 4;
  if (t >= 4) return 3;
  if (t >= 2) return 2;
  return 1;
}

function buildTesouFallbackArc(options: {
  topic: string;
  entry?: HallEntryExtras | null;
  turn: number;
}): string {
  const topic = options.topic || "いまのお悩み";
  const palm = describePalmFeaturesJa(options.entry?.palmFeatures ?? {});

  switch (options.turn) {
    case 1:
      return `*手のひらを上向けて示す* 今日は「${topic}」、これを一緒に見ていく感じで合ってる？ 結論から言うとね、急いで答えを出すより、自分のペースを取り戻すことが先だと読めます。あなたが選んだ生命線は「${palm.life}」、頭脳線は「${palm.head}」、感情線は「${palm.heart}」。生命線はもともと生き方のペースを表すと言われます。どこが一番引っかかった？`;
    case 2:
      return `*線の流れを指でゆっくりなぞる* 「${topic}」って言葉の奥に、生命線の「${palm.life}」が示すペースが重なっていそう。それは相手に言われたこと？ それとも、そう感じたこと？`;
    case 3:
      return `*静かに息を整える* 頭脳線の「${palm.head}」と感情線の「${palm.heart}」を重ねると、先に整えてからしか動けない自分がもどかしくなっているのかもね。心当たりある？`;
    case 4:
      return `*手のひらを上向けて示す* 守りすぎると輪郭が薄れ、開きすぎると散る。今日から動くなら、どっちがしっくりくる？ 1. 一言だけメモする 2. 深呼吸をひとつ置いてから返す`;
    case 5:
    default:
      return `*静かに息を整える* 最初の「${topic}」に戻るね。手に滲むのは宣告ではなく積み重ね方。今日ひとつだけ持ち帰るなら、何にする？ 1. 一言メモ 2. 自分へのやさしい一呼吸。今日のところは、これで大丈夫？ 話してくれてありがとう。`;
  }
}

function buildSeiFallbackArc(options: {
  topic: string;
  entry?: HallEntryExtras | null;
  turn: number;
}): string {
  const topic = options.topic;
  const timeNote = options.entry?.birthTime
    ? "出生時刻の申告も、静かに添えておきます。"
    : "星は急がず読むほど輪郭が出ます。";
  switch (options.turn) {
    case 1:
      return `*星図のランプをそっと近づける* 今日は「${topic}」、これを一緒に見ていく感じで合ってる？ 先に答えをお伝えすると、いまは決めることより、自分が何を大事にしたいかを確かめる時期と読めます。太陽星座はもともと自分らしさの芯と休み方の癖を同時に描きます。${timeNote} この答え、近い？`;
    case 2:
      return `*静かに目を伏せて、ひと呼吸おく* 「${topic}」の芯に、進みたい気持ちと休みたい気持ちが同居していそう。それは相手に言われたこと？ それとも、そう感じたこと？`;
    case 3:
      return `*星図のランプをそっと近づける* 外への気配りが、内側の休みを後回しにしているのかもね。心当たりある？`;
    case 4:
      return `*静かに目を伏せて、ひと呼吸おく* 守っている優しさが、いちばん休めない場所になっている。今日から動くなら、どっちがしっくりくる？ 1. 深呼吸をひとつ置く 2. 短い言葉をメモする`;
    case 5:
    default:
      return `*星図をそっと閉じる* 最初の「${topic}」に戻るね。確かめる余白がある、がわたしの結論。今日ひとつだけ持ち帰るなら、何にする？ 1. 深呼吸ひとつ 2. 短いメモ。今日のところは、これで大丈夫？ 話してくれてありがとう。`;
  }
}

function buildDouFallbackArc(options: {
  topic: string;
  bloodType?: string | null;
  dayPillarLabel?: string | null;
  turn: number;
}): string {
  const topic = options.topic;
  const blood = options.bloodType?.trim();
  const pillar = options.dayPillarLabel?.trim() || "日柱";
  const bloodLine = blood
    ? `血液型はあくまで自己認識のヒントだけど、${blood}型の気配も添えるわ。`
    : "";
  switch (options.turn) {
    case 1:
      return `*机に肘をついて、じっと見る* 今日は「${topic}」、これで合ってる？ 先に言うわよ。答えは、いったん自分の分を先に取りなさい、よ。日柱の${pillar}は、もともと立ち居振る舞いの癖を示す枠。${bloodLine} この答え、近い？`;
    case 2:
      return `*腕を組んで、ふっと笑う* あんた、「${topic}」って言ったわよね。優しさが先に出てる。それは相手に言われたこと？ それとも、そう感じたこと？`;
    case 3:
      return `*命式の札を指でとんと叩く* 先回りしすぎて輪郭が薄くなってる感じがする。心当たりある？`;
    case 4:
      return `*机に肘をついて、じっと見る* 優しさは美点。でも先回りしすぎると薄くなる。今日から動くなら、どっちがしっくりくる？ 1. 返事を一呼吸置いてから返す 2. 自分の希望を一行書く`;
    case 5:
    default:
      return `*腕を組んで、ふっと笑う* 最初の「${topic}」に戻るわ。自分の分を先に取る、があたしの結論。今日ひとつだけ持ち帰るなら、何にする？ 1. 一呼吸置いて返す 2. 希望を一行書く。今日のところは、これで大丈夫？ 話してくれてありがとね。あんたの味方よ。`;
  }
}

function buildMichiFallbackArc(options: { topic: string; turn: number }): string {
  const topic = options.topic;
  switch (options.turn) {
    case 1:
      return `*杖を立てかけ、目を細めてほほえとむ* 今日は「${topic}」、これを見ていく感じで合っておるかの？ 先にわしの見立てを言うとな、答えを急ぐより、安心して考えられる場所を先に作るのがよさそうじゃ。気質は未来を決めるものではなく、いまの傾向を映す鏡じゃ。この答え、近いかの？`;
    case 2:
      return `*気質の札をゆっくり揃える* 「${topic}」の奥に、正しさより安心を求めている気配がある。それは相手に言われたことかの？ それとも、そう感じたことかの？`;
    case 3:
      return `*杖を立てかけ、目を細めてほほえとむ* 整えたい気持ちが先行して、揺れる気持ちを後回しにしておるのかもな。心当たりあるかの？`;
    case 4:
      return `*気質の札をゆっくり揃える* 急がなくてよいのに、急がねばと自分を急かしておる。今夜できそうな一手はどっちじゃ？ 1. 短いメモを一枚書く 2. 信頼できる人に一言送る`;
    case 5:
    default:
      return `*灯を残して席を引く* 最初の「${topic}」に戻るぞ。安心できる場所を先に作る、がわしの結論じゃ。今日ひとつだけ持ち帰るなら、何にする？ 1. 短いメモ 2. 一言送る。今日のところは、これで大丈夫かの？ 話してくれてありがとう。`;
  }
}

function buildYouFallbackArc(options: {
  topic: string;
  entry?: HallEntryExtras | null;
  turn: number;
}): string {
  const topic = options.topic;
  const draws =
    options.entry?.tarotDraws && options.entry.tarotDraws.length === 3
      ? options.entry.tarotDraws
      : null;
  const air = draws?.[0];
  const hook = draws?.[1];
  const key = draws?.[2];
  const airCard = air
    ? MAJOR_ARCANA.find((c) => c.number === air.cardNumber)
    : typeof options.entry?.tarotCardNumber === "number"
      ? MAJOR_ARCANA.find((c) => c.number === options.entry?.tarotCardNumber)
      : null;
  const airOrient =
    air?.isReversed === true || options.entry?.tarotIsReversed === true
      ? "逆位置"
      : "正位置";

  switch (options.turn) {
    case 1:
      return airCard
        ? `*めくった札をこっちに向けて見せる* 今日は「${topic}」、これを一緒に見ていく感じで合ってる？ 結論から言うとね、焦って答えを出すより、自分がどうしたいかを一回確かめるタイミングだと思う。今の空気は「${airCard.name}」の${airOrient}。${hook ? `引っかかりは「${hook.cardName}」、` : ""}${key ? `抜ける鍵は「${key.cardName}」。` : ""}どこが一番引っかかった？`
        : `*カードを胸の前でそろえる* 今日は「${topic}」、これを一緒に見ていく感じで合ってる？ 結論から言うとね、いまは札のデータがないから、お話の内容から一緒に見ていくね。焦らず自分の気持ちを確かめるタイミングっぽい。この答え、近い？`;
    case 2:
      return `*カードの縁を指でとんとん叩く* 「${topic}」って言ってたよね。${airCard ? `今の空気の「${airCard.name}」は${airOrient}で、` : ""}${hook ? `引っかかりの「${hook.cardName}」、` : ""}${key ? `抜ける鍵の「${key.cardName}」も` : ""}悩みへの当てはめとして距離の取り方がテーマっぽい。どれが一番刺さった？`;
    case 3:
      return `*ちょっと声を落として、まっすぐ見る* ${hook ? `引っかかりの「${hook.cardName}」を軸にすると、` : ""}明るさで守りつつ本音を後回しにしてる色もあるかも。心当たりある？`;
    case 4:
      return `*めくった札をこっちに向けて見せる* ${key ? `抜ける鍵の「${key.cardName}」は、` : ""}迷いを強みの裏返しに読めるよ。今日から動くなら、どっちがしっくりくる？ 1. 短い一言を送る 2. 送る前に一行メモする`;
    case 5:
    default:
      return `*カードを束ねて、机の真ん中に置く* 最初の「${topic}」に戻るね。${airCard ? `${airCard.name}の${airOrient}を含む 3 枚は、` : ""}希望が見えにくくなってるだけでなくなってはいない、がうちの結論。今日ひとつだけ持ち帰るなら、何にする？ 1. 返事を待たない一言を送る 2. 送る前に一行メモする。今日のところは、これで大丈夫？ 話してくれてありがとね。`;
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
    topic: extractTopic(systemPrompt, userPrompt),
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
