"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  resizePalmImageFile,
  type PalmClientImage,
  type PalmLineHints,
} from "@/lib/hall/hall-palm-client";

type Props = {
  disabled?: boolean;
  onHints: (hints: PalmLineHints | null, image: PalmClientImage | null) => void;
};

export function HallTesouCapture({ disabled, onHints }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const applyFile = async (file: File | null) => {
    setError(null);
    if (!file) {
      setPreview(null);
      onHints(null, null);
      return;
    }
    const image = await resizePalmImageFile(file);
    if (!image) {
      setError("画像を読み込めませんでした");
      return;
    }
    setPreview(image.dataUrl);
    onHints(null, image);
  };

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("この環境ではカメラプレビューが使えません");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      setCameraOn(true);
    } catch {
      setError("カメラの利用を許可してください");
    }
  };

  const captureFromCamera = async () => {
    const video = videoRef.current;
    if (!video) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    const byteEstimate = Math.ceil((dataUrl.length * 3) / 4);
    setPreview(dataUrl);
    stopCamera();
    onHints(null, { dataUrl, width: w, height: h, byteEstimate });
  };

  return (
    <div
      className="hall-tesou-capture space-y-3 rounded border border-[#6f5b45]/60 bg-black/20 p-3"
      id="hall-tesou-capture"
    >
      <p className="text-xs text-[#d7c6aa]">
        手のひら写真（任意）— セッション解析のみ。サーバーへ永続保存しません。
      </p>
      <label className="block text-sm">
        <span className="sr-only">写真アップロード</span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          disabled={disabled}
          onChange={(e) => void applyFile(e.target.files?.[0] ?? null)}
          className="block w-full text-xs text-[#cbb89a]"
          data-testid="hall-tesou-file"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {!cameraOn ? (
          <button
            type="button"
            disabled={disabled}
            className="hall-btn border border-[#6f5b45] px-3 py-1 text-xs text-[#cbb89a]"
            onClick={() => void startCamera()}
            data-testid="hall-tesou-camera-start"
          >
            カメラで撮る
          </button>
        ) : (
          <>
            <button
              type="button"
              className="hall-btn border border-[#e8c48c] px-3 py-1 text-xs text-[#f7edd8]"
              onClick={() => void captureFromCamera()}
              data-testid="hall-tesou-camera-capture"
            >
              この瞬間を撮影
            </button>
            <button
              type="button"
              className="hall-btn border border-[#6f5b45] px-3 py-1 text-xs text-[#cbb89a]"
              onClick={stopCamera}
            >
              カメラを止める
            </button>
          </>
        )}
      </div>
      {cameraOn ? (
        <video
          ref={videoRef}
          playsInline
          muted
          className="max-h-40 w-full rounded border border-[#6f5b45]/50 object-cover"
          data-testid="hall-tesou-camera-preview"
        />
      ) : null}
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="手のひらプレビュー"
          className="max-h-40 rounded border border-[#6f5b45]/70 object-contain"
          data-testid="hall-tesou-preview"
        />
      ) : null}
      {error ? <p className="text-xs text-[#e7b0a0]">{error}</p> : null}
    </div>
  );
}