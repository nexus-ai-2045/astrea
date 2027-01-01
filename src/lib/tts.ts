// 差し替え可能な TTS 抽象。
// 優先: POST /api/hall/tts（LOCAL_TTS_URL / Gemini）→ 未設定時のみ Web Speech。

import { extractDialogueForTts } from "./hall-spoken-text";

/** ト書き・装飾を除き、セリフだけを自然な読み上げ文にする */
export function extractSpokenDialogue(text: string): string {
  return extractDialogueForTts(text ?? "");
}

export type TtsSpeakOptions = {
  lang?: string;
  rate?: number;
  pitch?: number;
  specialistId?: string;
  sessionId?: string;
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

export class WebSpeechTtsProvider implements TtsProvider {
  readonly id = "web-speech";
  readonly label = "Web Speech API";

  isSupported(): boolean {
    return (
      getSpeechSynthesis() != null &&
      typeof SpeechSynthesisUtterance !== "undefined"
    );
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

type HallTtsApiResponse = {
  spokenText?: string;
  provider?: string;
  fallback?: string;
  audioBase64?: string;
  mimeType?: string;
};

/**
 * `/api/hall/tts` を優先し、fallback / 失敗時のみ Web Speech へ静かに落ちる。
 */
export class HallApiTtsProvider implements TtsProvider {
  readonly id = "hall-api";
  readonly label = "Hall TTS API";

  private readonly webSpeech = new WebSpeechTtsProvider();
  private readonly prefetchCache = new Map<string, Promise<HallTtsApiResponse>>();
  private audioEl: HTMLAudioElement | null = null;
  private speaking = false;

  private cacheKey(spoken: string, options: TtsSpeakOptions): string {
    return `${options.specialistId ?? ""}:${options.sessionId ?? ""}:${spoken}`;
  }

  /** 即応相槌など、送信前に音声を温める */
  prefetch(text: string, options: TtsSpeakOptions = {}): void {
    const spoken = extractSpokenDialogue(text);
    if (!spoken) return;
    const key = this.cacheKey(spoken, options);
    if (this.prefetchCache.has(key)) return;
    this.prefetchCache.set(
      key,
      fetch("/api/hall/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          specialistId: options.specialistId,
          sessionId: options.sessionId,
        }),
      })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("tts"))))
        .then((data) => data as HallTtsApiResponse)
        .catch(() => {
          this.prefetchCache.delete(key);
          return {};
        }),
    );
  }

  isSupported(): boolean {
    return typeof window !== "undefined";
  }

  async speak(text: string, options: TtsSpeakOptions = {}): Promise<void> {
    const spoken = extractSpokenDialogue(text);
    if (!spoken) {
      options.onEnd?.();
      return;
    }

    this.stop();

    const spokenForKey = extractSpokenDialogue(text);
    const cacheKey = spokenForKey
      ? this.cacheKey(spokenForKey, options)
      : null;

    try {
      const data =
        cacheKey != null && this.prefetchCache.has(cacheKey)
          ? await this.prefetchCache.get(cacheKey)
          : await fetch("/api/hall/tts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text,
                specialistId: options.specialistId,
                sessionId: options.sessionId,
              }),
            })
              .then((res) =>
                res.ok ? (res.json() as Promise<HallTtsApiResponse>) : null,
              )
              .catch(() => null);

      if (cacheKey != null) {
        this.prefetchCache.delete(cacheKey);
      }

      if (data?.audioBase64 && data.mimeType) {
        await this.playBase64Audio(data.audioBase64, data.mimeType, options);
        return;
      }
      // fallback: web-speech または音声なしレスポンス
    } catch {
      // ネットワーク失敗時も Web Speech へ
    }

    if (this.webSpeech.isSupported()) {
      await this.webSpeech.speak(spoken, options);
      return;
    }

    options.onEnd?.();
  }

  private playBase64Audio(
    audioBase64: string,
    mimeType: string,
    options: TtsSpeakOptions,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const el = new Audio(`data:${mimeType};base64,${audioBase64}`);
        this.audioEl = el;
        this.speaking = true;
        options.onStart?.();
        el.onended = () => {
          this.speaking = false;
          this.audioEl = null;
          options.onEnd?.();
          resolve();
        };
        el.onerror = () => {
          this.speaking = false;
          this.audioEl = null;
          const err = new Error("hall tts audio playback error");
          options.onError?.(err);
          reject(err);
        };
        void el.play().catch((err: unknown) => {
          this.speaking = false;
          this.audioEl = null;
          const error =
            err instanceof Error ? err : new Error("hall tts play failed");
          options.onError?.(error);
          reject(error);
        });
      } catch (err) {
        this.speaking = false;
        const error =
          err instanceof Error ? err : new Error("hall tts audio setup failed");
        options.onError?.(error);
        reject(error);
      }
    });
  }

  stop(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = "";
      this.audioEl = null;
    }
    this.speaking = false;
    this.webSpeech.stop();
  }

  isSpeaking(): boolean {
    return this.speaking || this.webSpeech.isSpeaking();
  }
}

let defaultProvider: TtsProvider | null = null;

/** 既定プロバイダ（差し替え可能）: API 優先 */
export function getDefaultTtsProvider(): TtsProvider {
  if (!defaultProvider) {
    defaultProvider = new HallApiTtsProvider();
  }
  return defaultProvider;
}

export function setDefaultTtsProvider(provider: TtsProvider): void {
  defaultProvider = provider;
}

export function prefetchHallTts(
  provider: TtsProvider,
  text: string,
  options?: TtsSpeakOptions,
): void {
  if (provider instanceof HallApiTtsProvider) {
    provider.prefetch(text, options);
  }
}
