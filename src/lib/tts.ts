// 差し替え可能な TTS 抽象。MVP は Web Speech API。
// 将来 Gemini TTS / Irodori-TTS / ElevenLabs へ同じインターフェースで差し替える。

import { parseHallScript } from "./hall-script-parser";

/** ト書き・装飾を除き、セリフだけを自然な読み上げ文にする */
export function extractSpokenDialogue(text: string): string {
  const segments = parseHallScript(text ?? "");
  const spoken = segments
    .filter((s) => s.kind === "dialogue")
    .map((s) => s.text)
    .join(" ")
    .replace(/[「」『』【】\[\]<>]/g, " ")
    .replace(/[*_~`#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return spoken;
}

export type TtsSpeakOptions = {
  lang?: string;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: Error) => void;
};

export type TtsProvider = {
  readonly id: string;
  readonly label: string;
  isSupported(): boolean;
  speak(text: string, options?: TtsSpeakOptions): Promise<void>;
  stop(): void;
  isSpeaking(): boolean;
};

type SpeechSynthesisLike = {
  speaking: boolean;
  cancel: () => void;
  speak: (utterance: SpeechSynthesisUtterance) => void;
  getVoices?: () => SpeechSynthesisVoice[];
};

function getSpeechSynthesis(): SpeechSynthesisLike | null {
  if (typeof window === "undefined") return null;
  const synth = window.speechSynthesis;
  return synth ?? null;
}

/**
 * ブラウザ標準の speechSynthesis を使う MVP 実装。
 * サーバ側では isSupported() === false。
 */
export class WebSpeechTtsProvider implements TtsProvider {
  readonly id = "web-speech";
  readonly label = "Web Speech API";

  isSupported(): boolean {
    return getSpeechSynthesis() != null && typeof SpeechSynthesisUtterance !== "undefined";
  }

  speak(text: string, options: TtsSpeakOptions = {}): Promise<void> {
    const spoken = extractSpokenDialogue(text);
    if (!spoken) {
      options.onEnd?.();
      return Promise.resolve();
    }

    const synth = getSpeechSynthesis();
    if (!synth) {
      const err = new Error("Web Speech API is not available");
      options.onError?.(err);
      return Promise.reject(err);
    }

    synth.cancel();

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(spoken);
      utterance.lang = options.lang ?? "ja-JP";
      utterance.rate = options.rate ?? 1;
      utterance.pitch = options.pitch ?? 1;
      utterance.onstart = () => options.onStart?.();
      utterance.onend = () => {
        options.onEnd?.();
        resolve();
      };
      utterance.onerror = () => {
        const err = new Error("speechSynthesis utterance error");
        options.onError?.(err);
        reject(err);
      };
      synth.speak(utterance);
    });
  }

  stop(): void {
    getSpeechSynthesis()?.cancel();
  }

  isSpeaking(): boolean {
    return getSpeechSynthesis()?.speaking ?? false;
  }
}

let defaultProvider: TtsProvider | null = null;

/** 既定プロバイダ（差し替え可能） */
export function getDefaultTtsProvider(): TtsProvider {
  if (!defaultProvider) {
    defaultProvider = new WebSpeechTtsProvider();
  }
  return defaultProvider;
}

export function setDefaultTtsProvider(provider: TtsProvider): void {
  defaultProvider = provider;
}
