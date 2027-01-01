"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import SummaryShareCard from "@/components/hall/SummaryShareCard";
import { BIG_FIVE_TRAIT_LABELS_JA, BIG_FIVE_TRAITS } from "@/lib/big-five";
import type { HallPublicSession } from "@/lib/hall-session";
import { HALL_SPECIALISTS, isHallSpecialistId } from "@/lib/hall-specialists";

function HallSummaryInner() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const debugEnabled =
    searchParams.get("debug") === "1" &&
    process.env.NODE_ENV !== "production";

  const [session, setSession] = useState<HallPublicSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [llmRoute, setLlmRoute] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/hall/session?id=${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "session not found");
        if (!cancelled) setSession(data.session);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "load failed");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const generate = async () => {
    if (!id || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/hall/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "summary failed");
      setSession(data.session);
      setLatencyMs(data.latencyMs ?? null);
      setLlmRoute(data.llmRoute ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "summary failed");
    } finally {
      setBusy(false);
    }
  };

  const shareSpecialistId = useMemo(() => {
    if (!session) return "sei" as const;
    return isHallSpecialistId(session.activeSpecialist)
      ? session.activeSpecialist
      : "sei";
  }, [session]);

  return (
    <main className="min-h-screen bg-[linear-gradient(165deg,#1b1612_0%,#2a211a_42%,#14100e_100%)] text-[#f2e8d8]">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="hall-soft-rise space-y-2">
          <p className="text-xs tracking-[0.2em] text-[#cbb89a]">HALL SUMMARY</p>
          <h1 className="text-3xl font-medium text-[#f7edd8]">統合アドバイス</h1>
          <p className="text-sm text-[#d7c6aa]">
            静・動・導・陽の見立てを束ね、寄り添い・核心の一言・現実的な次の一手へ。
          </p>
          <Link
            href={`/hall${debugEnabled ? "?debug=1" : ""}`}
            className="inline-block text-xs text-[#b9a78a] underline"
          >
            館へ戻る
          </Link>
        </header>

        {!id ? (
          <p className="text-sm text-[#e7b0a0]">
            `id` クエリが必要です。`/hall` から開いてください。
          </p>
        ) : null}

        {session ? (
          <>
            <SummaryShareCard
              input={{
                topic: session.topic,
                specialistId: shareSpecialistId,
                integratedAdvice: session.integratedAdvice,
                summaries: session.summaries,
              }}
            />

            <section className="space-y-2 border border-[#d8c4a4]/25 bg-[#1f1915]/70 p-4 text-sm">
              <p>テーマ: {session.topic}</p>
              <p>
                日柱: {session.saju.dayPillar.label} ／ 血液型:{" "}
                {session.bloodType ?? "未申告"}
              </p>
              <p>
                ビッグファイブ:{" "}
                {BIG_FIVE_TRAITS.map(
                  (t) =>
                    `${BIG_FIVE_TRAIT_LABELS_JA[t]} ${session.bigFive[t]}`,
                ).join(" / ")}
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg text-[#f3e6d0]">4キャラの見立て</h2>
              {HALL_SPECIALISTS.map((s) => (
                <article
                  key={s.id}
                  className="border border-[#d8c4a4]/20 bg-[#1f1915]/60 p-4"
                >
                  <h3 className="text-sm text-[#e8c48c]">{s.shortLabel}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#efe4d2]">
                    {session.summaries[s.id] || "まだ十分な対話がありません。"}
                  </p>
                </article>
              ))}
            </section>

            <section className="space-y-3 border border-[#e8c48c]/30 bg-[#1f1915]/80 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg text-[#f3e6d0]">束ねた統合アドバイス</h2>
                <button
                  type="button"
                  onClick={generate}
                  disabled={busy}
                  className="bg-[#e8c48c] px-3 py-1.5 text-sm text-[#1b1410] disabled:opacity-60"
                >
                  {busy
                    ? "まとめています…"
                    : session.integratedAdvice
                      ? "再生成"
                      : "生成する"}
                </button>
              </div>
              {session.integratedAdvice ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#f2e8d8]">
                  {session.integratedAdvice}
                </p>
              ) : (
                <p className="text-sm text-[#b9a78a]">
                  まだ生成されていません。上のボタンから作成できます。
                </p>
              )}
              {debugEnabled ? (
                <p className="text-xs text-[#b9a78a]">
                  debug: route={llmRoute ?? "—"} / {latencyMs != null ? `${latencyMs} ms` : "—"}
                </p>
              ) : null}
            </section>
          </>
        ) : (
          <p className="text-sm text-[#b9a78a]">読み込み中…</p>
        )}

        {error ? <p className="text-sm text-[#e7b0a0]">{error}</p> : null}
      </div>
    </main>
  );
}

export default function HallSummaryPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#1b1612] p-8 text-[#f2e8d8]">
          まとめを準備しています…
        </main>
      }
    >
      <HallSummaryInner />
    </Suspense>
  );
}
