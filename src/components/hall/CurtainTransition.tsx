"use client";

import { useEffect, useState } from "react";

type CurtainTransitionProps = {
  active: boolean;
  instant?: boolean;
  onComplete?: () => void;
};

export default function CurtainTransition({
  active,
  instant = false,
  onComplete,
}: CurtainTransitionProps) {
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">("idle");

  useEffect(() => {
    if (!active) {
      setPhase("idle");
      return;
    }
    if (instant) {
      onComplete?.();
      return;
    }
    setPhase("cover");
    const revealTimer = window.setTimeout(() => setPhase("reveal"), 520);
    const doneTimer = window.setTimeout(() => {
      setPhase("idle");
      onComplete?.();
    }, 1050);
    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(doneTimer);
    };
  }, [active, instant, onComplete]);

  if (!active && phase === "idle") return null;
  if (instant && active) return null;

  const open = phase === "reveal" || phase === "idle";

  return (
    <div
      className="hall-curtain-layer pointer-events-none fixed inset-0 z-[55]"
      aria-hidden="true"
    >
      <div
        className={`hall-curtain hall-curtain--left ${open ? "hall-curtain--open" : ""}`}
      />
      <div
        className={`hall-curtain hall-curtain--right ${open ? "hall-curtain--open" : ""}`}
      />
      <div className="hall-curtain-glow" />
    </div>
  );
}