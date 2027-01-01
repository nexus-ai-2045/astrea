"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import AvatarStage, { type AvatarMode } from "@/components/hall/AvatarStage";
import DialoguePace from "@/components/hall/DialoguePace";
import HallDebugPanel, {
  type HallDebugSnapshot,
} from "@/components/hall/HallDebugPanel";
import HallFeedbackButton from "@/components/hall/HallFeedbackButton";
import SpecialistSelect from "@/components/hall/SpecialistSelect";
import {
  DEFAULT_HALL_APPEARANCE,
  hallBrightnessClassName,
  hallShellClassName,
  type HallAppearance,
} from "@/lib/hall-appearance";
import { jumpHallSessionToTurn } from "@/lib/hall-debug";
import {
  HALL_ENTRY_TAROT_OPTIONS,
  HALL_LIGHT_TEMPERAMENT_QUESTIONS,
  HALL_PALM_FEATURE_QUESTIONS,
} from "@/lib/hall-entry";
import { isDialogueArcComplete } from "@/lib/hall-dialogue";
import {
  DEFAULT_HALL_BG_SOURCE,
  DEFAULT_HALL_ROSTER_MODE,
  hallShellBgClassName,
  isSpecialistVisibleInRoster,
  listHallSpecialistsForRoster,
  type HallBgSource,
  type HallRosterMode,
} from "@/lib/hall-prototype";
import { HALL_TARGET_TURNS, type HallPublicSession } from "@/lib/hall-session";
import {
  hallGreetingLine,
  isHallSpecialistId,
  type HallSpecialistId,
} from "@/lib/hall-specialists";
import type { HallPalmFeatures } from "@/lib/hall-palm";

type EntryForm = {
  birthDate: string;
  birthTime: string;
  bloodType: string;
  topic: string;
  lightChoices: Record<string, string>;
  tarotCardNumber: number | null;
  palmFeatures: HallPalmFeatures;
};

const INITIAL_FORM: EntryForm = {
  birthDate: "",
  birthTime: "",
  bloodType: "",
  topic: "",
  lightChoices: {},
  tarotCardNumber: null,
  palmFeatures: {},
};

function HallPageInner() {
  const searchParams = useSearchParams();
  const debugEnabled =
    searchParams.get("debug") === "1" &&
    process.env.NODE_ENV !== "production";
  const focusParam = searchParams.get("focus");

  const [form, setForm] = useState<EntryForm>(INITIAL_FORM);
  const [session, setSession] = useState<HallPublicSession | null>(null);
  const [activeSpecialist, setActiveSpecialist] =
    useState<HallSpecialistId>("sei");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarMode, setAvatarMode] = useState<AvatarMode>("standing");
  const [appearance, setAppearance] = useState<HallAppearance>(
    DEFAULT_HALL_APPEARANCE,
  );
  const [bgSource, setBgSource] = useState<HallBgSource>(DEFAULT_HALL_BG_SOURCE);
  const [rosterMode, setRosterMode] = useState<HallRosterMode>(
    DEFAULT_HALL_ROSTER_MODE,
  );
  const [palmPreviewUrl, setPalmPreviewUrl] = useState<string | null>(null);
  const [overrideSystemPrompt, setOverrideSystemPrompt] = useState("");
  const [debugSnapshot, setDebugSnapshot] = useState<HallDebugSnapshot>({
    llmRoute: null,
    latencyMs: null,
    usedPrompt: null,
  });

  const visibleSpecialists = useMemo(
    () => listHallSpecialistsForRoster(rosterMode),
    [rosterMode],
  );

  useEffect(() => {
    if (isHallSpecialistId(focusParam)) {
      if (isSpecialistVisibleInRoster(focusParam, rosterMode)) {
        setActiveSpecialist(focusParam);
      }
    }
  }, [focusParam, rosterMode]);

  useEffect(() => {
    if (!isSpecialistVisibleInRoster(activeSpecialist, rosterMode)) {
      setActiveSpecialist(visibleSpecialists[0]?.id ?? "sei");
    }
  }, [activeSpecialist, rosterMode, visibleSpecialists]);

  useEffect(() => {
    return () => {
      if (palmPreviewUrl) URL.revokeObjectURL(palmPreviewUrl);
    };
  }, [palmPreviewUrl]);

  const specialist = useMemo(
    () =>
      visibleSpecialists.find((s) => s.id === activeSpecialist) ??
      visibleSpecialists[0]!,
    [activeSpecialist, visibleSpecialists],
  );

  const turnCount = session?.turnCountBySpecialist[activeSpecialist] ?? 0;
  const arcComplete = isDialogueArcComplete(turnCount);
  const bgScene = session ? "booth" : "entry";
  const shellClass = hallShellClassName(
    appearance,
    hallShellBgClassName(bgSource, bgScene, appearance.bgTone),
  );

  const buildEntryPayload = useCallback(
    (
      specialistId: HallSpecialistId,
      nextForm: EntryForm,
    ): Record<string, unknown> => {
      const base = {
        activeSpecialist: specialistId,
        topic: nextForm.topic,
      };
      switch (specialistId) {
        case "sei":
          return {
            ...base,
            birthDate: nextForm.birthDate,
            birthTime: nextForm.birthTime || undefined,
          };
        case "dou":
          return {
            ...base,
            birthDate: nextForm.birthDate,
            bloodType: nextForm.bloodType,
          };
        case "michi":
          return {
            ...base,
            lightChoices: nextForm.lightChoices,
          };
        case "you":
          return {
            ...base,
            tarotCardNumber: nextForm.tarotCardNumber,
          };
        case "tesou":
          return {
            ...base,
            palmFeatures: nextForm.palmFeatures,
          };
        default: {
          const _exhaustive: never = specialistId;
          return _exhaustive;
        }
      }
    },
    [],
  );

  const createSession = useCallback(
    async (payload: Record<string, unknown>) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/hall/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "session create failed");
        setSession(data.session);
        setActiveSpecialist(data.session.activeSpecialist);
      } catch (e) {
        setError(e instanceof Error ? e.message : "session create failed");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const onSubmitEntry = async (e: FormEvent) => {
    e.preventDefault();
    await createSession(buildEntryPayload(activeSpecialist, form));
  };

  const sendChat = async () => {
    if (!session || !input.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/hall/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          message: input.trim(),
          specialistId: activeSpecialist,
          overrideSystemPrompt: overrideSystemPrompt.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "chat failed");
      setSession(data.session);
      setInput("");
      setDebugSnapshot({
        llmRoute: data.llmRoute,
        latencyMs: data.latencyMs,
        usedPrompt: data.usedPrompt,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "chat failed");
    } finally {
      setBusy(false);
    }
  };

  const onPalmFileChange = (file: File | null) => {
    if (palmPreviewUrl) URL.revokeObjectURL(palmPreviewUrl);
    if (!file) {
      setPalmPreviewUrl(null);
      return;
    }
    setPalmPreviewUrl(URL.createObjectURL(file));
  };

  const visibleMessages =
    session?.messages.filter(
      (m) => !m.specialistId || m.specialistId === activeSpecialist,
    ) ?? [];

  const rosterCopy =
    rosterMode === "five"
      ? "星読み・命式・気質・タロット・手相。5 人の AI 占い師が、静かな部屋で話を聴きます。選んだ 1 人と、じっくり 5 往復。"
      : "星読み・命式・気質・タロット。4 人の AI 占い師が、静かな部屋で話を聴きます。選んだ 1 人と、じっくり 5 往復。";

  return (
    <main className={shellClass}>
      <div
        className={`${hallBrightnessClassName(appearance)} mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6`}
      >
        <header className="hall-soft-rise space-y-2">
          <p className="text-xs tracking-[0.2em] text-[#cbb89a]">ASTREA HALL</p>
          <h1 className="text-3xl font-medium tracking-wide text-[#f7edd8] sm:text-4xl">
            占いの館
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#d7c6aa]">
            {rosterCopy}
          </p>
          <Link href="/" className="inline-block text-xs text-[#b9a78a] underline">
            既存のアストレア鑑定へ
          </Link>
        </header>

        {!session ? (
          <form
            onSubmit={onSubmitEntry}
            className="hall-soft-rise hall-panel-veil space-y-5 border border-[#d8c4a4]/25 p-5"
          >
            <h2 className="text-lg text-[#f3e6d0]">館の入口</h2>

            <fieldset className="space-y-3">
              <legend className="text-sm text-[#f3e6d0]">
                今日の占い師を選ぶ
              </legend>
              <SpecialistSelect
                value={activeSpecialist}
                onChange={setActiveSpecialist}
                specialists={visibleSpecialists}
              />
            </fieldset>

            <p className="text-xs text-[#e8c48c]">
              {specialist.shortLabel} の入り口 — {specialist.craft}
            </p>

            {activeSpecialist === "sei" || activeSpecialist === "dou" ? (
              <label className="block space-y-1 text-sm">
                <span>生年月日</span>
                <input
                  required
                  type="date"
                  value={form.birthDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, birthDate: e.target.value }))
                  }
                  className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                />
              </label>
            ) : null}

            {activeSpecialist === "sei" ? (
              <label className="block space-y-1 text-sm">
                <span>出生時刻（任意）</span>
                <input
                  type="time"
                  value={form.birthTime}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, birthTime: e.target.value }))
                  }
                  className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                />
              </label>
            ) : null}

            {activeSpecialist === "dou" ? (
              <label className="block space-y-1 text-sm">
                <span>血液型</span>
                <select
                  required
                  value={form.bloodType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, bloodType: e.target.value }))
                  }
                  className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                >
                  <option value="" disabled>
                    選んでください
                  </option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="O">O</option>
                  <option value="AB">AB</option>
                </select>
              </label>
            ) : null}

            {activeSpecialist === "michi" ? (
              <fieldset className="space-y-3">
                <legend className="text-sm text-[#f3e6d0]">
                  かんたん気質チェック（3問）
                </legend>
                {HALL_LIGHT_TEMPERAMENT_QUESTIONS.map((q) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-xs text-[#d7c6aa]">{q.prompt}</p>
                    <div className="flex flex-wrap gap-2">
                      {q.choices.map((c) => {
                        const selected = form.lightChoices[q.id] === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                lightChoices: {
                                  ...f.lightChoices,
                                  [q.id]: c.id,
                                },
                              }))
                            }
                            className={`border px-3 py-1.5 text-xs ${
                              selected
                                ? "border-[#e8c48c] bg-[#e8c48c]/15 text-[#f7edd8]"
                                : "border-[#6f5b45] text-[#cbb89a]"
                            }`}
                          >
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </fieldset>
            ) : null}

            {activeSpecialist === "you" ? (
              <fieldset className="space-y-3">
                <legend className="text-sm text-[#f3e6d0]">
                  直感でカードを 1 枚選ぶ
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {HALL_ENTRY_TAROT_OPTIONS.map((card) => {
                    const selected = form.tarotCardNumber === card.number;
                    return (
                      <button
                        key={card.number}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            tarotCardNumber: card.number,
                          }))
                        }
                        className={`border px-2 py-3 text-left ${
                          selected
                            ? "border-[#e8c48c] bg-[#e8c48c]/15"
                            : "border-[#6f5b45]/80"
                        }`}
                      >
                        <div className="text-sm text-[#f3e6d0]">{card.name}</div>
                        <div className="mt-1 text-[11px] text-[#b9a78a]">
                          {card.keywords.slice(0, 2).join("・")}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            {activeSpecialist === "tesou" ? (
              <fieldset className="space-y-3">
                <legend className="text-sm text-[#f3e6d0]">
                  手の印象を 3 つ選ぶ
                </legend>
                {HALL_PALM_FEATURE_QUESTIONS.map((q) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-xs text-[#d7c6aa]">{q.prompt}</p>
                    <div className="flex flex-wrap gap-2">
                      {q.choices.map((c) => {
                        const selected = form.palmFeatures[q.id] === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                palmFeatures: {
                                  ...f.palmFeatures,
                                  [q.id]: c.id,
                                },
                              }))
                            }
                            className={`border px-3 py-1.5 text-xs ${
                              selected
                                ? "border-[#e8c48c] bg-[#e8c48c]/15 text-[#f7edd8]"
                                : "border-[#6f5b45] text-[#cbb89a]"
                            }`}
                          >
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <label className="block space-y-2 text-sm">
                  <span>手のひら写真（任意・この端末だけのプレビュー）</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      onPalmFileChange(e.target.files?.[0] ?? null)
                    }
                    className="block w-full text-xs text-[#cbb89a]"
                  />
                  <p className="text-[11px] leading-relaxed text-[#b9a78a]">
                    写真は外部へ送らず、サーバにも保存しません。相談内容の個人情報は 0 件です。
                  </p>
                  {palmPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={palmPreviewUrl}
                      alt="手のひらプレビュー（端末内のみ）"
                      className="mt-2 max-h-40 rounded border border-[#6f5b45]/70 object-contain"
                    />
                  ) : null}
                </label>
              </fieldset>
            ) : null}

            <label className="block space-y-1 text-sm">
              <span>相談テーマ</span>
              <input
                required
                value={form.topic}
                onChange={(e) =>
                  setForm((f) => ({ ...f, topic: e.target.value }))
                }
                placeholder="例: 人間関係、お金、目標、人生の意義"
                className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="bg-[#e8c48c] px-4 py-2 text-sm text-[#1b1410] disabled:opacity-60"
            >
              {busy ? "準備しています…" : "館に入る"}
            </button>
          </form>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <div className="space-y-4">
              <AvatarStage
                mode={avatarMode}
                name={specialist.name}
                specialistId={activeSpecialist}
                portraitSize={appearance.portraitSize}
                portraitVisible={appearance.portraitVisible}
                onModeChange={debugEnabled ? setAvatarMode : undefined}
              />
              <div className="hall-panel-veil space-y-1 border border-[#d8c4a4]/20 px-3 py-3">
                <p className="text-sm font-medium text-[#f3e6d0]">
                  {specialist.shortLabel}
                </p>
                <p className="text-xs text-[#e8c48c]">{specialist.craft}</p>
                <p className="text-xs leading-relaxed text-[#b9a78a]">
                  この部屋では、選んだ 1 人とじっくり話します。
                </p>
              </div>
              <DialoguePace turnCount={turnCount} />
              {arcComplete ? (
                <Link
                  href={`/hall/summary?id=${session.id}${debugEnabled ? "&debug=1" : ""}`}
                  className="hall-soft-rise block border border-[#e8c48c] bg-[#e8c48c]/15 px-3 py-3 text-center text-sm text-[#f7edd8]"
                >
                  5往復が区切りです。今日のまとめへ
                </Link>
              ) : (
                <Link
                  href={`/hall/summary?id=${session.id}${debugEnabled ? "&debug=1" : ""}`}
                  className="inline-block border border-[#e8c48c]/40 px-3 py-2 text-sm text-[#f3e6d0]"
                >
                  今日のまとめを見る
                </Link>
              )}
              {turnCount > HALL_TARGET_TURNS ? (
                <p className="text-xs leading-relaxed text-[#b9a78a]">
                  目安の 5 往復を超えています。続きも話せますが、まとめへ進むと今日の話が束ねられます。
                </p>
              ) : null}
            </div>

            <section className="hall-panel-veil flex min-h-[420px] flex-col border border-[#d8c4a4]/25">
              <div className="border-b border-[#d8c4a4]/20 px-4 py-3">
                <h2 className="text-base text-[#f3e6d0]">{specialist.name}</h2>
                <p className="text-xs text-[#e8c48c]">{specialist.craft}</p>
                <p className="text-xs text-[#b9a78a]">テーマ: {session.topic}</p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {visibleMessages.length === 0 ? (
                  <p className="text-sm text-[#b9a78a]">
                    {hallGreetingLine(activeSpecialist)}
                  </p>
                ) : (
                  visibleMessages.map((m, i) => (
                    <div
                      key={`${m.role}-${i}`}
                      className={`max-w-[90%] whitespace-pre-wrap text-sm leading-relaxed ${
                        m.role === "user"
                          ? "ml-auto bg-[#e8c48c]/15 px-3 py-2"
                          : "mr-auto text-[#efe4d2]"
                      }`}
                    >
                      {m.content}
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2 border-t border-[#d8c4a4]/20 p-3">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={2}
                  placeholder="いまの気持ちや相談を書く"
                  className="flex-1 border border-[#6f5b45] bg-[#120e0c] px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={busy || !input.trim()}
                  onClick={sendChat}
                  className="bg-[#e8c48c] px-4 text-sm text-[#1b1410] disabled:opacity-60"
                >
                  送る
                </button>
              </div>
            </section>
          </div>
        )}

        {error ? <p className="text-sm text-[#e7b0a0]">{error}</p> : null}

        <HallDebugPanel
          enabled={debugEnabled}
          session={session}
          activeSpecialist={activeSpecialist}
          specialists={visibleSpecialists}
          avatarMode={avatarMode}
          appearance={appearance}
          bgSource={bgSource}
          rosterMode={rosterMode}
          currentTurn={turnCount}
          overrideSystemPrompt={overrideSystemPrompt}
          debugSnapshot={debugSnapshot}
          onSpecialistChange={setActiveSpecialist}
          onAvatarModeChange={setAvatarMode}
          onAppearanceChange={setAppearance}
          onBgSourceChange={setBgSource}
          onRosterModeChange={setRosterMode}
          onJumpTurn={(turns) => {
            setSession((prev) =>
              prev
                ? jumpHallSessionToTurn(prev, activeSpecialist, turns)
                : prev,
            );
          }}
          onOverrideSystemPromptChange={setOverrideSystemPrompt}
          onApplyPreset={(preset) => {
            const nextForm: EntryForm = {
              ...INITIAL_FORM,
              birthDate: preset.birthDate,
              bloodType: preset.bloodType,
              topic: preset.topic,
              lightChoices: {
                pace: "c",
                order: "c",
                feel: "c",
              },
              tarotCardNumber: HALL_ENTRY_TAROT_OPTIONS[0]?.number ?? 0,
              palmFeatures: {
                life: "clear",
                head: "curve",
                heart: "up",
              },
            };
            setForm(nextForm);
            void createSession(buildEntryPayload(activeSpecialist, nextForm));
          }}
          onBigFiveSliderChange={(trait, value) => {
            setSession((prev) =>
              prev
                ? { ...prev, bigFive: { ...prev.bigFive, [trait]: value } }
                : prev,
            );
          }}
        />
      </div>
      <HallFeedbackButton
        specialistLabel={specialist.shortLabel}
        turnCount={turnCount}
        pagePath="/hall"
      />
    </main>
  );
}

export default function HallPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#1b1612] p-8 text-[#f2e8d8]">
          館を準備しています…
        </main>
      }
    >
      <HallPageInner />
    </Suspense>
  );
}
