// システムプロンプト設計テスト — コンセプト v3（docs/adr/0001-concept-v3.md）
// TDD: RED → GREEN → REFACTOR
//
// 2026-11-23: v2 の「コールドリーディング全面禁止」を、v3 の「透明な
// コールドリーディング」に置き換えた。話し方の技法は使ってよく、
// 「知らない事実を知っているふり」「外れ隠し」「霊能力の名乗り」だけを禁じる。
// そのため語の有無ではなく、禁止の指示があることを確かめる形に変えた。

import { describe, it, expect } from "vitest";
import { CRISIS_RESOURCES } from "./crisis-resources";
import { CHAT_SYSTEM_PROMPT, ONESHOT_SYSTEM_PROMPT } from "./system-prompt";

describe("システムプロンプト: 禁止要素の排除", () => {
  const allPrompts = [CHAT_SYSTEM_PROMPT, ONESHOT_SYSTEM_PROMPT];

  it("キャリアコンサル偽装が含まれないこと", () => {
    for (const prompt of allPrompts) {
      expect(prompt).not.toContain("キャリアコンサル");
      expect(prompt).not.toContain("プロファイリング");
      expect(prompt).not.toContain("表向きは占い師");
      expect(prompt).not.toContain("実態は");
    }
  });

  it("一般論を、その人だけの読みのように見せかけないと書かれていること", () => {
    for (const prompt of allPrompts) {
      expect(prompt).toMatch(/一般論.*見せかけない|見せかけない[\s\S]{0,40}一般論/);
    }
  });

  // 2026-08-05: 「誰にでも当てはまる」の単純禁止をやめ、文脈判定に変えた。
  // リサーチ (research/tarot-dialogue-design) を受けて**禁止条項として**この語を
  // 使うようになったため、部分文字列の有無だけでは「教えている」のか
  // 「禁じている」のか区別できない。意図は変えず、判定だけ精密にする。
  it("誰にでも当てはまる表現は、使えではなく避けよと書かれていること", () => {
    for (const prompt of allPrompts) {
      const idx = prompt.indexOf("誰にでも当てはま");
      if (idx === -1) continue;
      const nearby = prompt.slice(idx, idx + 120);
      expect(nearby, "禁止文脈で使われていること").toMatch(
        /見せかけない|避ける|使わない|頼らない/,
      );
    }
  });

  it("霊能力を名乗らないと書かれていること", () => {
    for (const prompt of allPrompts) {
      expect(prompt).toMatch(/霊能力.*名乗らない/);
    }
  });

  it("「必ず」「的中率」「当たる」を使わないと書かれていること", () => {
    for (const prompt of allPrompts) {
      expect(prompt).toMatch(/必ず.*的中率.*当たる.*使わない/);
    }
  });

  it("ステレオタイプ推測が含まれないこと", () => {
    for (const prompt of allPrompts) {
      expect(prompt).not.toContain("年代別の傾向");
      expect(prompt).not.toContain("職業別の核心");
      expect(prompt).not.toContain("性別による傾向");
    }
  });

  it("当たってると感じさせるフレーズ集が含まれないこと", () => {
    for (const prompt of allPrompts) {
      expect(prompt).not.toContain("当たってる！」と感じさせるフレーズ");
      expect(prompt).not.toContain("周りに頼られることが多いけれど");
      expect(prompt).not.toContain("大きな決断を先送りにしていませんか");
    }
  });
});

describe("システムプロンプト: 透明なコールドリーディング（チャット版）", () => {
  it("まだ話していない事実を知っているかのように言わないと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/話していない事実.*知っているかのように言わない/);
  });

  it("外れた読みをごまかさず、手がかりとして受け止めると書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/外れた読み.*ごまかしたりしない/);
    expect(CHAT_SYSTEM_PROMPT).toMatch(/違ったら教えてください/);
  });

  it("過去の会話を参照するときは開示すると書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/過去の会話を参照するときは、隠さずに/);
  });

  it("年代や属性は本人が言ったときだけ使うと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/自分で年代や状況を言ったときだけ/);
    expect(CHAT_SYSTEM_PROMPT).toMatch(/推測して当てにいかない/);
  });

  it("両面を映したら、すぐ開かれた質問で返すと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/両面を映す[\s\S]{0,120}聞く/);
  });

  it("予言ではなくテーマと一手として示すと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/予言ではなく.*テーマ.*一手/);
  });

  it("星の意味を統計的な予測として言わないと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/統計的に起きることや、確かな予測として言わない/);
  });

  it("不安を示した直後に有料サービスへ誘導しないと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/不安を示した直後に、有料/);
  });
});

describe("システムプロンプト: AI の開示と危機対応（チャット版）", () => {
  it("AI の占い師であり、人間だと名乗らないと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/AI の占い師/);
    expect(CHAT_SYSTEM_PROMPT).toMatch(/人間だと名乗らない/);
  });

  it("危機のときは占いの演出を止め、会話を打ち切らないと書かれていること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/占いの演出を止める/);
    expect(CHAT_SYSTEM_PROMPT).toMatch(/会話を打ち切らない/);
    expect(CHAT_SYSTEM_PROMPT).toMatch(/自傷の方法や手段には答えない/);
  });

  // 番号の正本は crisis-resources.ts。プロンプトへの流し込みが切れたら落とす。
  it("相談窓口の番号がすべて正本からそのまま載っていること", () => {
    for (const r of CRISIS_RESOURCES) {
      expect(CHAT_SYSTEM_PROMPT).toContain(`${r.name}: ${r.contact}`);
    }
  });

  it("10代向けの窓口を先に案内する指示があること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/10代の相談者には最初に案内する/);
  });
});

describe("システムプロンプト: 長さの上限", () => {
  // claude-cli.ts / claude-session.ts は --system-prompt で argv に載せる。
  // Windows の cmd.exe は argv 8191 字上限なので、他の引数の分を残して 7000 字に抑える。
  it("チャット版は 7000 字未満であること", () => {
    expect(CHAT_SYSTEM_PROMPT.length).toBeLessThan(7000);
  });
});

describe("システムプロンプト: 必須要素の存在", () => {
  const allPrompts = [CHAT_SYSTEM_PROMPT, ONESHOT_SYSTEM_PROMPT];

  it("アストレアの名前が含まれること", () => {
    for (const prompt of allPrompts) {
      expect(prompt).toContain("アストレア");
    }
  });

  it("占術を「鏡」「きっかけ」として位置づけていること", () => {
    const combined = allPrompts.join(" ");
    expect(combined).toMatch(/鏡|きっかけ|ツール/);
  });

  it("感情ラベリングの指示が含まれること", () => {
    const combined = allPrompts.join(" ");
    expect(combined).toMatch(/感情.*言語化|感情.*名指し|感じて.*いる/);
  });

  it("開かれた質問の指示が含まれること", () => {
    const chatPrompt = CHAT_SYSTEM_PROMPT;
    expect(chatPrompt).toMatch(/どう感じ|心当たり|問いかけ/);
  });

  it("リフレクションの指示が含まれること", () => {
    const chatPrompt = CHAT_SYSTEM_PROMPT;
    expect(chatPrompt).toMatch(/言い換え|リフレクション|星の言葉/);
  });

  it("前向きな締めの指示が含まれること", () => {
    const combined = allPrompts.join(" ");
    expect(combined).toMatch(/前向き|希望|エンパワーメント|大丈夫/);
  });

  it("占術計算結果を正直に伝える指示が含まれること", () => {
    const combined = allPrompts.join(" ");
    expect(combined).toMatch(/正直|正確.*引用|計算結果.*変えない/);
  });

  it("「信じるな使え」的スタンスが含まれること", () => {
    const combined = allPrompts.join(" ");
    expect(combined).toMatch(/盲信|信じすぎ|参考|きっかけ|自分で決める/);
  });
});

describe("システムプロンプト: 対話フロー（チャット版のみ）", () => {
  it("フェーズ1: 生年月日を聞くフェーズが含まれること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/生年月日/);
  });

  it("フェーズ2: 占術結果を提示するフェーズが含まれること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/占術|計算結果|星盤/);
  });

  it("フェーズ4: 本鑑定フェーズが含まれること", () => {
    expect(CHAT_SYSTEM_PROMPT).toMatch(/本鑑定|統合/);
  });
});
