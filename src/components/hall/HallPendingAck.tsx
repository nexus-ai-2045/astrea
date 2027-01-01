"use client";

import HallAdvMessage from "@/components/hall/HallAdvMessage";

type Props = {
  text: string;
  craftFlash?: boolean;
};

export function HallPendingAck({ text, craftFlash = true }: Props) {
  return (
    <div
      className={craftFlash ? "hall-pending-ack hall-pending-ack--flash" : "hall-pending-ack"}
      role="status"
      aria-live="polite"
    >
      <HallAdvMessage role="assistant" content={text} />
    </div>
  );
}