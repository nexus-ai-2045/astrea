"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import HallFeedbackButton from "@/components/hall/HallFeedbackButton";
import NextVisitCards from "@/components/hall/NextVisitCards";
import SummaryShareCard from "@/components/hall/SummaryShareCard";
import { BIG_FIVE_TRAITS } from "@/lib/big-five";
import type { HallPublicSession } from "@/lib/hall-session";
import {
  getHallSpecialist,
  isHallSpecialistId,
} from "@/lib/hall-specialists";
import { describePalmFeaturesJa } from "@/lib/hall-palm";
import { HALL_TRAIT_LABELS_SOFT } from "@/lib/hall-ui-copy";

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

  const specialist = getHallSpecialist(shareSpecialistId);
  const hallHref = `/hall${debugEnabled ? "?debug=1" : ""}`;
  const turnCount = session?.turnCountBySpecialist[shareSpecialistId] ?? 0;

  return (
    <main className="hall-shell hall-shell--bg-v3-booth min-h-screen text-[#f2e8d8]">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="hall-soft-rise space-y-2">
          <p className="text-xs tracking-[0.2em] text-[#cbb89a]">HALL SUMMARY</p>
          <h1 className="text-3xl font-medium text-[#f7edd8]">今日のまとめ</h1>
          <p className="text-sm text-[#d7c6aa]">
            {specialist.shortLabel}（{specialist.craft}
            ）との対話から、寄り添い・核心の一言・今夜の一手へ。
          </p>
          <Link href={hallHref} className="inline-block text-xs text-[#b9a78a] underline">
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
                summary: session.summaries[shareSpecialistId] ?? null,
              }}
            />

            <section className="hall-panel-veil space-y-2 border border-[#d8c4a4]/25 p-4 text-sm">
              <p>テーマ: {session.topic}</p>
              <p>
                担当: {specialist.shortLabel} ／ 占い: {specialist.craft}
              </p>
              {shareSpecialistId === "dou" ? (
                <p>
                  命式の手がかり: {session.saju.dayPillar.label} ／ 血液型:{" "}
                  {session.bloodType ?? "未申告"}
                </p>
              ) : null}
              {shareSpecialistId === "michi" ? (
                <p>
                  5つの気質:{" "}
                  {BIG_FIVE_TRAITS.map(
                    (t) =>
                      `${HALL_TRAIT_LABELS_SOFT[t]} ${session.bigFive[t]}`,
                  ).join(" / ")}
                </p>
              ) : null}
              {shareSpecialistId === "tesou" ? (
                <p>
                  {(() => {
                    const palm = describePalmFeaturesJa(
                      session.entry.palmFeatures ?? {},
                    );
                    return `手の印象: 生命線 ${palm.life} ／ 頭脳線 ${palm.head} ／ 感情線 ${palm.heart}`;
                  })()}
                </p>
              ) : null}
            </section>

            <section className="hall-panel-veil space-y-3 border border-[#e8c48c]/30 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg text-[#f3e6d0]">
                  {specialist.shortLabel}のまとめ
                </h2>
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

            <NextVisitCards currentId={shareSpecialistId} hallHref={hallHref} />
          </>
        ) : (
          <p className="text-sm text-[#b9a78a]">読み込み中…</p>
        )}

        {error ? <p className="text-sm text-[#e7b0a0]">{error}</p> : null}
      </div>
      <HallFeedbackButton
        specialistLabel={specialist.shortLabel}
        turnCount={turnCount}
        pagePath={id ? `/hall/summary?id=${id}` : "/hall/summary"}
      />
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
