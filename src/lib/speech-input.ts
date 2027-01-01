// ブラウザ標準の音声入力（SpeechRecognition）。未対応なら静かに無効化する。

export type SpeechInputResult = {
  transcript: string;
  isFinal: boolean;
};

export type SpeechInputSession = {
  start: () => void;
  stop: () => void;
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** 対応ブラウザなら true。未対応では UI を出さない */
export function isSpeechInputSupported(): boolean {
  return getSpeechRecognitionConstructor() != null;
}

/**
 * 音声入力セッションを作る。未対応なら null（呼び出し側は非表示にする）。
 * エラー時も throw せず onError で静かに通知する。
 */
export function createSpeechInputSession(options: {
  lang?: string;
  onResult: (result: SpeechInputResult) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}): SpeechInputSession | null {
  const Ctor = getSpeechRecognitionConstructor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = options.lang ?? "ja-JP";
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let transcript = "";
    let isFinal = false;
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const item = event.results[i];
      if (!item) continue;
      transcript += item[0]?.transcript ?? "";
      if (item.isFinal) isFinal = true;
    }
    options.onResult({ transcript: transcript.trim(), isFinal });
  };

  recognition.onerror = (event) => {
    // 未許可・無音などは UI を壊さず静かに終わる
    options.onError?.(event.error ?? "speech-input-error");
  };

  recognition.onend = () => {
    options.onEnd?.();
  };

  return {
    start: () => {
      try {
        recognition.start();
      } catch {
        options.onError?.("speech-input-start-failed");
      }
    },
    stop: () => {
      try {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      } catch {
        try {
          recognition.stop();
        } catch {
          // no-op
        }
      }
    },
  };
}
