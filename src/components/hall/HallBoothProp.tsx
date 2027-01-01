"use client";

import Image from "next/image";
import { hallBoothPropSrc } from "@/lib/hall/hall-booth-props";
import type { HallSpecialistId } from "@/lib/hall-specialists";

type HallBoothPropProps = {
  specialistId: HallSpecialistId;
  visible?: boolean;
};

export default function HallBoothProp({
  specialistId,
  visible = true,
}: HallBoothPropProps) {
  const src = hallBoothPropSrc(specialistId);
  if (!src || !visible) return null;

  return (
    <div
      className="hall-booth-prop pointer-events-none absolute inset-x-0 bottom-[8%] z-[4] flex justify-center"
      aria-hidden="true"
    >
      <div className="relative h-[22%] min-h-[72px] w-[min(72%,280px)] max-h-[140px]">
        <Image
          src={src}
          alt=""
          fill
          sizes="280px"
          className="hall-booth-prop__image object-contain object-bottom"
        />
      </div>
    </div>
  );
}