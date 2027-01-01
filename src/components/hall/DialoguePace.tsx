import {
  HALL_DIALOGUE_PHASES,
  dialogueProgressRatio,
  isDialogueArcComplete,
  resolveDialoguePhase,
} from "@/lib/hall-dialogue";
import { HALL_TARGET_TURNS } from "@/lib/hall-session";

type DialoguePaceProps = {
  turnCount: number;
};

export default function DialoguePace({ turnCount }: DialoguePaceProps) {
  const phase = resolveDialoguePhase(turnCount);
  const complete = isDialogueArcComplete(turnCount);
  const ratio = dialogueProgressRatio(turnCount);
  const displayTurn = Math.min(Math.max(turnCount, 0), HALL_TARGET_TURNS);

  return (
    <section
      aria-label="対話の進行"
      className="space-y-3 border border-[#d8c4a4]/20 bg-[#1a1512]/55 px-3 py-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs tracking-[0.16em] text-[#cbb89a]">5往復の流れ</p>
        <p className="text-xs text-[#b9a78a]">
          {displayTurn} / {HALL_TARGET_TURNS}
          {turnCount > HALL_TARGET_TURNS ? " · 余韻" : ""}
        </p>
      </div>

      <div
        className="h-1 overflow-hidden rounded-full bg-[#3a2f26]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={HALL_TARGET_TURNS}
        aria-valuenow={displayTurn}
        aria-label="対話ターンの進捗"
      >
        <div
          className="hall-pace-fill h-full rounded-full bg-[linear-gradient(90deg,#c9a56d,#e8c48c)]"
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>

      <ol className="grid grid-cols-5 gap-1">
        {HALL_DIALOGUE_PHASES.map((p) => {
          const reached = turnCount >= p.turn;
          const current = !complete && phase.id === p.id && turnCount > 0
            ? true
            : !complete && turnCount === 0 && p.turn === 1;
          return (
            <li
              key={p.id}
              className={`min-w-0 rounded-sm px-1 py-1.5 text-center ${
                current
                  ? "bg-[#e8c48c]/18 text-[#f7edd8]"
                  : reached
                    ? "text-[#d7c6aa]"
                    : "text-[#7f6f5b]"
              }`}
            >
              <div className="text-[10px] leading-tight">{p.turn}</div>
              <div className="truncate text-[10px] leading-tight tracking-wide">
                {p.label}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="text-xs leading-relaxed text-[#d7c6aa]">
        {complete
          ? "5往復の流れがひと区切りです。統合アドバイスへ進めます。"
          : `${phase.label} — ${phase.hint}`}
      </p>
    </section>
  );
}
