/** 手相：クライアント側リサイズ（サーバー永続保存なし） */

export type PalmClientImage = {
  dataUrl: string;
  width: number;
  height: number;
  byteEstimate: number;
};

export type PalmLineHints = {
  lifeLine: string;
  headLine: string;
  heartLine: string;
  fateLine: string;
};

const MAX_EDGE = 1280;
const JPEG_QUALITY = 0.82;

export async function resizePalmImageFile(
  file: File,
): Promise<PalmClientImage | null> {
  if (!file.type.startsWith("image/")) return null;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(w, h)
      : (() => {
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          return c;
        })();
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | null;
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  let dataUrl: string;
  if (canvas instanceof OffscreenCanvas) {
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: JPEG_QUALITY,
    });
    dataUrl = await blobToDataUrl(blob);
  } else {
    dataUrl = (canvas as HTMLCanvasElement).toDataURL(
      "image/jpeg",
      JPEG_QUALITY,
    );
  }
  const byteEstimate = Math.ceil((dataUrl.length * 3) / 4);
  return { dataUrl, width: w, height: h, byteEstimate };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** 画像なし／簡易モード用の線ヒント（プロンプト注入用・数値鑑定ではない） */
export function defaultPalmLineHintsFromFeatures(features: {
  life?: string;
  head?: string;
  heart?: string;
}): PalmLineHints {
  const life =
    features.life === "clear"
      ? "生命線は比較的くっきり。ペースを取り戻す時期"
      : features.life === "soft"
        ? "生命線はやわらかめ。無理なく積み上げる時期"
        : "生命線の印象は未選択";
  const head =
    features.head === "long"
      ? "知能線は長め。考えが深く回りやすい"
      : features.head === "curve"
        ? "知能線はゆるやかにカーブ。想像力が豊か"
        : "知能線の印象は未選択";
  const heart =
    features.heart === "up"
      ? "感情線は上向き。外へ気持ちを開きやすい"
      : features.heart === "fine"
        ? "感情線は細やか。繊細に反応しやすい"
        : "感情線の印象は未選択";
  return {
    lifeLine: life,
    headLine: head,
    heartLine: heart,
    fateLine:
      "運命線は手相の定跡として「進路の集中・分岐」を読む補助線（本画像解析では参考テキストのみ）",
  };
}

export function formatPalmLineHintsForPrompt(hints: PalmLineHints): string {
  return [
    "### 手相（セッション画像／特徴からの読み取りヒント）",
    `生命線: ${hints.lifeLine}`,
    `知能線（頭脳線）: ${hints.headLine}`,
    `感情線: ${hints.heartLine}`,
    `運命線: ${hints.fateLine}`,
    "注意: 手のひら写真はサーバーに永続保存しない。解析用の一時データのみ。",
  ].join("\n");
}