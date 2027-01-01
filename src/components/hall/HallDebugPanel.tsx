"use client";

import type { BigFiveScores } from "@/lib/big-five";
import { BIG_FIVE_TRAIT_LABELS_JA, BIG_FIVE_TRAITS } from "@/lib/big-five";
import {
  HALL_BG_TONE_OPTIONS,
  HALL_BRIGHTNESS_OPTIONS,
  HALL_PORTRAIT_SIZE_OPTIONS,
  type HallAppearance,
} from "@/lib/hall-appearance";
import { HALL_TARGET_TURNS } from "@/lib/hall-session";
import type { HallLlmRoute } from "@/lib/hall-llm";
import {
  HALL_BG_SOURCE_OPTIONS,
  HALL_ROSTER_MODE_OPTIONS,
  type HallBgSource,
  type HallRosterMode,
} from "@/lib/hall-prototype";
import type { HallMotionSettings } from "@/lib/hall-motion";
import type { HallPublicSession } from "@/lib/hall-session";
import {
  type HallSpecialist,
  type HallSpecialistId,
} from "@/lib/hall-specialists";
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
  specialists: readonly HallSpecialist[];
  avatarMode: AvatarMode;
  appearance: HallAppearance;
  bgSource: HallBgSource;
  rosterMode: HallRosterMode;
  currentTurn: number;
  overrideSystemPrompt: string;
  debugSnapshot: HallDebugSnapshot;
  motionSettings: HallMotionSettings;
  ttsEnabled: boolean;
  isSpeaking: boolean;
  onSpecialistChange: (id: HallSpecialistId) => void;
  onAvatarModeChange: (mode: AvatarMode) => void;
  onAppearanceChange: (next: HallAppearance) => void;
  onBgSourceChange: (next: HallBgSource) => void;
  onRosterModeChange: (next: HallRosterMode) => void;
  onMotionSettingsChange: (next: HallMotionSettings) => void;
  onTtsEnabledChange: (next: boolean) => void;
  onJumpTurn: (turns: number) => void;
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

function toggleClass(active: boolean): string {
  return active
    ? "border-[#e8c48c] bg-[#e8c48c]/15"
    : "border-[#6f5b45]";
}

export default function HallDebugPanel({
  enabled,
  session,
  activeSpecialist,
  specialists,
  avatarMode,
  appearance,
  bgSource,
  rosterMode,
  currentTurn,
  overrideSystemPrompt,
  debugSnapshot,
  motionSettings,
  ttsEnabled,
  isSpeaking,
  onSpecialistChange,
  onAvatarModeChange,
  onAppearanceChange,
  onBgSourceChange,
  onRosterModeChange,
  onMotionSettingsChange,
  onTtsEnabledChange,
  onJumpTurn,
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

      <div className="space-y-3 border border-[#6f5b45]/70 bg-[#120e0c]/55 p-3">
        <p className="text-sm text-[#f3e6d0]">プロトタイプ比較スイッチ</p>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">背景比較</p>
          <div className="flex flex-wrap gap-2">
            {HALL_BG_SOURCE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`border px-2 py-1 ${toggleClass(bgSource === opt.id)}`}
                onClick={() => onBgSourceChange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">人数構成比較</p>
          <div className="flex flex-wrap gap-2">
            {HALL_ROSTER_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`border px-2 py-1 ${toggleClass(rosterMode === opt.id)}`}
                onClick={() => onRosterModeChange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[#cbb89a]">キャラ即時切替</p>
        <div className="flex flex-wrap gap-2">
          {specialists.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`border px-2 py-1 ${toggleClass(activeSpecialist === s.id)}`}
              onClick={() => onSpecialistChange(s.id)}
            >
              {s.shortLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[#cbb89a]">
          ターン数ジャンプ（いま {currentTurn} / {HALL_TARGET_TURNS}）
        </p>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: HALL_TARGET_TURNS }, (_, i) => i + 1).map(
            (n) => (
              <button
                key={n}
                type="button"
                disabled={!session}
                className={`border px-2 py-1 disabled:opacity-40 ${toggleClass(currentTurn === n)}`}
                onClick={() => onJumpTurn(n)}
              >
                {n}往復
              </button>
            ),
          )}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[#cbb89a]">入力プリセット</p>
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
      </div>

      <div className="space-y-3 border border-[#6f5b45]/70 bg-[#120e0c]/55 p-3">
        <p className="text-sm text-[#f3e6d0]">見た目スイッチ</p>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">明るさ</p>
          <div className="flex flex-wrap gap-2">
            {HALL_BRIGHTNESS_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`border px-2 py-1 ${toggleClass(appearance.brightness === opt.id)}`}
                onClick={() =>
                  onAppearanceChange({ ...appearance, brightness: opt.id })
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">背景トーン</p>
          <div className="flex flex-wrap gap-2">
            {HALL_BG_TONE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`border px-2 py-1 ${toggleClass(appearance.bgTone === opt.id)}`}
                onClick={() =>
                  onAppearanceChange({ ...appearance, bgTone: opt.id })
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">立ち絵サイズ</p>
          <div className="flex flex-wrap gap-2">
            {HALL_PORTRAIT_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`border px-2 py-1 ${toggleClass(appearance.portraitSize === opt.id)}`}
                onClick={() =>
                  onAppearanceChange({ ...appearance, portraitSize: opt.id })
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">立ち絵表示</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`border px-2 py-1 ${toggleClass(appearance.portraitVisible)}`}
              onClick={() =>
                onAppearanceChange({ ...appearance, portraitVisible: true })
              }
            >
              オン
            </button>
            <button
              type="button"
              className={`border px-2 py-1 ${toggleClass(!appearance.portraitVisible)}`}
              onClick={() =>
                onAppearanceChange({ ...appearance, portraitVisible: false })
              }
            >
              オフ
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">疑似 Live2D モーション</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`border px-2 py-1 ${toggleClass(motionSettings.enabled)}`}
              onClick={() => onMotionSettingsChange({ enabled: true })}
            >
              オン
            </button>
            <button
              type="button"
              className={`border px-2 py-1 ${toggleClass(!motionSettings.enabled)}`}
              onClick={() => onMotionSettingsChange({ enabled: false })}
            >
              オフ
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[#cbb89a]">TTS（セリフ読み上げ）</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`border px-2 py-1 ${toggleClass(ttsEnabled)}`}
              onClick={() => onTtsEnabledChange(true)}
            >
              オン
            </button>
            <button
              type="button"
              className={`border px-2 py-1 ${toggleClass(!ttsEnabled)}`}
              onClick={() => onTtsEnabledChange(false)}
            >
              オフ
            </button>
          </div>
          <p className="text-[11px] text-[#b9a78a]">
            状態: {isSpeaking ? "読み上げ中" : "停止"} / プロバイダ: Web Speech
            API（差し替え可能）
          </p>
        </div>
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
          className={`border px-2 py-1 ${toggleClass(avatarMode === "standing")}`}
          onClick={() => onAvatarModeChange("standing")}
        >
          立ち絵
        </button>
        <button
          type="button"
          className={`border px-2 py-1 ${toggleClass(avatarMode === "live2d")}`}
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
