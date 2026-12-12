import { Board, Stage } from "@/components/board.tsx";
import { isBlankAnswer } from "@/games/survey-says/pack.ts";
import type { Answer } from "@/games/survey-says/types.ts";

interface BoardPreviewProps {
  prompt: string;
  /** Answers in board order (rankAnswers). */
  ranked: Answer[];
  multiplier: number;
}

/** The question as the TV would show it, every tile revealed. */
export function BoardPreview({ prompt, ranked, multiplier }: BoardPreviewProps) {
  const tiles = ranked.filter((a) => !isBlankAnswer(a)).map((a, i) => ({ rank: i + 1, revealed: true, label: a.label || "(blank)", points: a.points }));
  return (
    <div className="flex flex-col gap-1.5">
      <Stage className="aspect-video w-full rounded-[var(--radius-panel)]">
        <div className="flex h-full flex-col gap-[3cqh] p-[4cqh]">
          <p className="line-clamp-2 text-center font-display text-[6cqh] leading-tight font-black">{prompt || "Your question"}</p>
          <div className="min-h-0 flex-1">
            <Board tiles={tiles} />
          </div>
        </div>
      </Stage>
      <p className="text-sm text-muted">Tiles show base counts. {multiplier > 1 ? `The round pot applies ×${multiplier}.` : ""}</p>
    </div>
  );
}
