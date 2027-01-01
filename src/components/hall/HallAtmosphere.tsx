"use client";

import { useEffect, useRef } from "react";

type HallAtmosphereProps = {
  active: boolean;
};

const STAR_COUNT = 14;

export default function HallAtmosphere({ active }: HallAtmosphereProps) {
  const parallaxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const onMove = (e: PointerEvent) => {
      const el = parallaxRef.current;
      if (!el) return;
      const dx = (e.clientX / window.innerWidth - 0.5) * 6;
      const dy = (e.clientY / window.innerHeight - 0.5) * 4;
      el.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [active]);

  if (!active) return null;

  return (
    <div
      className="hall-atmosphere pointer-events-none fixed inset-0 z-[2]"
      aria-hidden="true"
    >
      <div className="hall-atmosphere__vignette" />
      <div ref={parallaxRef} className="hall-atmosphere__parallax">
        {Array.from({ length: STAR_COUNT }, (_, i) => (
          <span
            key={i}
            className="hall-atmosphere__star"
            style={{
              left: `${8 + ((i * 37) % 84)}%`,
              top: `${6 + ((i * 23) % 78)}%`,
              animationDelay: `${(i % 7) * 0.4}s`,
            }}
          />
        ))}
        <span className="hall-atmosphere__lantern hall-atmosphere__lantern--a" />
        <span className="hall-atmosphere__lantern hall-atmosphere__lantern--b" />
      </div>
    </div>
  );
}