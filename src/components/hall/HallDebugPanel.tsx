"use client";

import type { BigFiveScores } from "@/lib/big-five";
import { BIG_FIVE_TRAIT_LABELS_JA, BIG_FIVE_TRAITS } from "@/lib/big-five";
import type { HallLlmRoute } from "@/lib/hall-llm";
import type { HallPublicSession } from "@/lib/hall-session";
import { HALL_SPECIALISTS, type HallSpecialistId } from "@/lib/hall-specialists";
import type { AvatarMode } from "./AvatarStage";

export type HallDebugSnapshot = {
  llmRoute: HallLlmRoute | null;
  latencyMs: number | null;
  usedPrompt: { systemPrompt: string; userPrompt: string } | null;
};

type HallDebugPanelProps = {
  enabled: boolean;
  session: HallPublicSession | null;
  activeSpecialist: HallSpecialistId;
  avatarMode: AvatarMode;
  overrideSystemPrompt: string;
  debugSnapshot: HallDebugSnapshot;
  onSpecialistChange: (id: HallSpecialistId) => void;
  onAvatarModeChange: (mode: AvatarMode) => void;
  onOverrideSystemPromptChange: (value: string) => void;
  onApplyPreset: (preset: {
    birthDate: string;
    bloodType: string;
    topic: string;
  }) => void;
  onBigFiveSliderChange: (trait: keyof BigFiveScores, value: number) => void;
};

const PRESETS = [
  {
    label: "人間関係 / A型",
    birthDate: "1992-08-14",
    bloodType: "A",
    topic: "人間関係が少し重い",
  },
  {
    label: "お金と目標 / O型",
    birthDate: "1988-03-03",
    bloodType: "O",
    topic: "仕事とお金の次の一手",
  },
] as const;

export default function HallDebugPanel({
  enabled,
  session,
  activeSpecialist,
  avatarMode,
  overrideSystemPrompt,
  debugSnapshot,
  onSpecialistChange,
  onAvatarModeChange,
  onOverrideSystemPromptChange,
  onApplyPreset,
  onBigFiveSliderChange,
}: HallDebugPanelProps) {
  if (!enabled) return null;

  return (
    <aside className="mt-6 space-y-4 border border-dashed border-[#8a7355] bg-[#1a1512]/90 p-4 text-xs text-[#e8dcc8]">
      <h2 className="text-sm font-medium tracking-wide text-[#f3e6d0]">
        簡易デバッグパネル（?debug=1・非 production）
      </h2>

      <div className="flex flex-wrap gap-2">
        {HALL_SPECIALISTS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`border px-2 py-1 ${
              activeSpecialist === s.id
                ? "border-[#e8c48c] bg-[#e8c48c]/15"
                : "border-[#6f5b45]"
            }`}
            onClick={() => onSpecialistChange(s.id)}
          >
            {s.shortLabel}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="border border-[#6f5b45] px-2 py-1"
            onClick={() => onApplyPreset(p)}
          >
            プリセット: {p.label}
          </button>
        ))}
      </div>

      {session ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {BIG_FIVE_TRAITS.map((trait) => (
            <label key={trait} className="block space-y-1">
              <span>
                {BIG_FIVE_TRAIT_LABELS_JA[trait]}: {session.bigFive[trait]}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={session.bigFive[trait]}
                className="w-full"
                onChange={(e) =>
                  onBigFiveSliderChange(trait, Number(e.target.value))
                }
              />
            </label>
          ))}
        </div>
      ) : null}

      <div className="flex gap-2">
        <button
          type="button"
          className={`border px-2 py-1 ${avatarMode === "standing" ? "border-[#e8c48c]" : "border-[#6f5b45]"}`}
          onClick={() => onAvatarModeChange("standing")}
        >
          立ち絵
        </button>
        <button
          type="button"
          className={`border px-2 py-1 ${avatarMode === "live2d" ? "border-[#e8c48c]" : "border-[#6f5b45]"}`}
          onClick={() => onAvatarModeChange("live2d")}
        >
          Live2D
        </button>
      </div>

      <div className="space-y-1">
        <p>
          LLM 経路: {debugSnapshot.llmRoute ?? "—"} / 応答時間:{" "}
          {debugSnapshot.latencyMs != null ? `${debugSnapshot.latencyMs} ms` : "—"}
        </p>
        <label className="block space-y-1">
          <span>キャラ別プロンプト一時上書き</span>
          <textarea
            value={overrideSystemPrompt}
            onChange={(e) => onOverrideSystemPromptChange(e.target.value)}
            rows={4}
            className="w-full border border-[#6f5b45] bg-[#120e0c] p-2 font-mono text-[11px]"
            placeholder="空なら通常の専門キャラ system prompt"
          />
        </label>
      </div>

      {debugSnapshot.usedPrompt ? (
        <details>
          <summary>実際に送信したシステムプロンプト</summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap border border-[#6f5b45] bg-[#120e0c] p-2">
            {debugSnapshot.usedPrompt.systemPrompt}
          </pre>
        </details>
      ) : null}

      {session ? (
        <>
          <details>
            <summary>セッション生 JSON</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap border border-[#6f5b45] bg-[#120e0c] p-2">
              {JSON.stringify(session, null, 2)}
            </pre>
          </details>
          <details>
            <summary>四柱推命 / ビッグファイブ / 各見立て</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap border border-[#6f5b45] bg-[#120e0c] p-2">
              {JSON.stringify(
                {
                  saju: session.saju,
                  bigFive: session.bigFive,
                  summaries: session.summaries,
                },
                null,
                2,
              )}
            </pre>
          </details>
        </>
      ) : null}
    </aside>
  );
}
