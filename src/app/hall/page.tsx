"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import AvatarStage, { type AvatarMode } from "@/components/hall/AvatarStage";
import DialoguePace from "@/components/hall/DialoguePace";
import HallDebugPanel, {
  type HallDebugSnapshot,
} from "@/components/hall/HallDebugPanel";
import SpecialistSelect from "@/components/hall/SpecialistSelect";
import {
  DEFAULT_BIG_FIVE_QUESTIONS,
  BIG_FIVE_TRAIT_LABELS_JA,
  neutralBigFiveAnswers,
  type BigFiveAnswers,
} from "@/lib/big-five";
import { isDialogueArcComplete } from "@/lib/hall-dialogue";
import { HALL_TARGET_TURNS, type HallPublicSession } from "@/lib/hall-session";
import {
  HALL_SPECIALISTS,
  type HallSpecialistId,
} from "@/lib/hall-specialists";

type EntryForm = {
  birthDate: string;
  bloodType: string;
  topic: string;
  bigFiveAnswers: BigFiveAnswers;
};

const INITIAL_FORM: EntryForm = {
  birthDate: "",
  bloodType: "",
  topic: "",
  bigFiveAnswers: neutralBigFiveAnswers(),
};

function HallPageInner() {
  const searchParams = useSearchParams();
  const debugEnabled =
    searchParams.get("debug") === "1" &&
    process.env.NODE_ENV !== "production";

  const [form, setForm] = useState<EntryForm>(INITIAL_FORM);
  const [session, setSession] = useState<HallPublicSession | null>(null);
  const [activeSpecialist, setActiveSpecialist] =
    useState<HallSpecialistId>("sei");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarMode, setAvatarMode] = useState<AvatarMode>("standing");
  const [overrideSystemPrompt, setOverrideSystemPrompt] = useState("");
  const [debugSnapshot, setDebugSnapshot] = useState<HallDebugSnapshot>({
    llmRoute: null,
    latencyMs: null,
    usedPrompt: null,
  });

  const specialist = useMemo(
    () => HALL_SPECIALISTS.find((s) => s.id === activeSpecialist)!,
    [activeSpecialist],
  );

  const turnCount = session?.turnCountBySpecialist[activeSpecialist] ?? 0;
  const arcComplete = isDialogueArcComplete(turnCount);

  const createSession = useCallback(
    async (payload: {
      birthDate: string;
      bloodType: string;
      topic: string;
      bigFiveAnswers: BigFiveAnswers | "preset-neutral";
      activeSpecialist?: HallSpecialistId;
    }) => {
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
    await createSession({
      birthDate: form.birthDate,
      bloodType: form.bloodType || "unknown",
      topic: form.topic,
      bigFiveAnswers: form.bigFiveAnswers,
      activeSpecialist,
    });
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

  const visibleMessages =
    session?.messages.filter(
      (m) => !m.specialistId || m.specialistId === activeSpecialist,
    ) ?? [];

  return (
    <main className="min-h-screen bg-[linear-gradient(165deg,#1b1612_0%,#2a211a_42%,#14100e_100%)] text-[#f2e8d8]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="hall-soft-rise space-y-2">
          <p className="text-xs tracking-[0.2em] text-[#cbb89a]">ASTREA HALL</p>
          <h1 className="text-3xl font-medium tracking-wide text-[#f7edd8] sm:text-4xl">
            占いの館
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#d7c6aa]">
            静・動・導・陽の 4
            人。寄り添い、肯定し、ときどき核心の一言を。AI
            の占い師が、静かな部屋で話を聞きます。
          </p>
          <Link href="/" className="inline-block text-xs text-[#b9a78a] underline">
            既存のアストレア鑑定へ
          </Link>
        </header>

        {!session ? (
          <form
            onSubmit={onSubmitEntry}
            className="hall-soft-rise space-y-5 border border-[#d8c4a4]/25 bg-[#1f1915]/70 p-5"
          >
            <h2 className="text-lg text-[#f3e6d0]">館の入口</h2>

            <fieldset className="space-y-3">
              <legend className="text-sm text-[#f3e6d0]">担当キャラを選ぶ</legend>
              <SpecialistSelect
                value={activeSpecialist}
                onChange={setActiveSpecialist}
                layout="grid"
              />
            </fieldset>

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
            <label className="block space-y-1 text-sm">
              <span>血液型（任意）</span>
              <select
                value={form.bloodType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, bloodType: e.target.value }))
                }
                className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
              >
                <option value="">未申告</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="O">O</option>
                <option value="AB">AB</option>
              </select>
            </label>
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

            <fieldset className="space-y-3">
              <legend className="text-sm text-[#f3e6d0]">
                ビッグファイブ（10問・1〜5）
              </legend>
              <button
                type="button"
                className="border border-[#6f5b45] px-3 py-1 text-xs"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    bigFiveAnswers: neutralBigFiveAnswers(),
                  }))
                }
              >
                中庸プリセット（すべて3）
              </button>
              {DEFAULT_BIG_FIVE_QUESTIONS.map((q) => (
                <label key={q.id} className="block space-y-1 text-xs">
                  <span>
                    {q.text}（{BIG_FIVE_TRAIT_LABELS_JA[q.trait]}
                    {q.reverse ? "・逆転" : ""}）
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={form.bigFiveAnswers[q.id]}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        bigFiveAnswers: {
                          ...f.bigFiveAnswers,
                          [q.id]: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full"
                  />
                </label>
              ))}
            </fieldset>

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
                onModeChange={debugEnabled ? setAvatarMode : undefined}
              />
              <SpecialistSelect
                value={activeSpecialist}
                onChange={setActiveSpecialist}
                layout="rail"
              />
              <DialoguePace turnCount={turnCount} />
              {arcComplete ? (
                <Link
                  href={`/hall/summary?id=${session.id}${debugEnabled ? "&debug=1" : ""}`}
                  className="hall-soft-rise block border border-[#e8c48c] bg-[#e8c48c]/15 px-3 py-3 text-center text-sm text-[#f7edd8]"
                >
                  5往復が区切りです。統合アドバイスへ
                </Link>
              ) : (
                <Link
                  href={`/hall/summary?id=${session.id}${debugEnabled ? "&debug=1" : ""}`}
                  className="inline-block border border-[#e8c48c]/40 px-3 py-2 text-sm text-[#f3e6d0]"
                >
                  統合アドバイスを見る
                </Link>
              )}
              {turnCount > HALL_TARGET_TURNS ? (
                <p className="text-xs leading-relaxed text-[#b9a78a]">
                  目安の 5 往復を超えています。続きも話せますが、まとめへ進むと見立てが束ねられます。
                </p>
              ) : null}
            </div>

            <section className="flex min-h-[420px] flex-col border border-[#d8c4a4]/25 bg-[#1f1915]/70">
              <div className="border-b border-[#d8c4a4]/20 px-4 py-3">
                <h2 className="text-base text-[#f3e6d0]">{specialist.name}</h2>
                <p className="text-xs text-[#b9a78a]">
                  テーマ: {session.topic} ／ 日柱 {session.saju.dayPillar.label}
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {visibleMessages.length === 0 ? (
                  <p className="text-sm text-[#b9a78a]">
                    わたしは AI の占い師です。今日の気持ちを、短い言葉でもどうぞ。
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
          avatarMode={avatarMode}
          overrideSystemPrompt={overrideSystemPrompt}
          debugSnapshot={debugSnapshot}
          onSpecialistChange={setActiveSpecialist}
          onAvatarModeChange={setAvatarMode}
          onOverrideSystemPromptChange={setOverrideSystemPrompt}
          onApplyPreset={(preset) => {
            setForm({
              birthDate: preset.birthDate,
              bloodType: preset.bloodType,
              topic: preset.topic,
              bigFiveAnswers: neutralBigFiveAnswers(),
            });
            void createSession({
              birthDate: preset.birthDate,
              bloodType: preset.bloodType,
              topic: preset.topic,
              bigFiveAnswers: "preset-neutral",
              activeSpecialist,
            });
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
