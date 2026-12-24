import { useEffect, useRef } from "react";
import { MAX_SCORE, resultFor, RESULTS, type ResultName } from "@/lib/game";
import type { Game } from "@/lib/history";
import { Drawing, type DrawingName } from "./drawing";

export const MOOD_SCALE = 0.25;
export const MOODS: Record<ResultName, DrawingName> = {
  Pawfect: "logo",
  Great: "logo",
  "Not bad": "meh",
  "That was ruff": "sad",
};

type Props = {
  /** The hand just played. */
  score: number;
  /** Every saved game, including this one. */
  games: Game[];
  onPlayAgain: () => void;
  onClose: () => void;
};

/** This hand's score, and how many games have ended in each result. */
export function Results({ score, games, onPlayAgain, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  const results = games.map((g) => resultFor(g.score));
  const result = resultFor(score);
  const counts = RESULTS.map(
    ({ name }) => results.filter((r) => r === name).length,
  );
  const most = Math.max(1, ...counts);

  return (
    <dialog
      ref={ref}
      aria-labelledby="result"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close(); // the backdrop
      }}
      className="m-auto w-[min(26rem,calc(100vw-1.5rem))] rounded-lg bg-white text-ink transition-opacity duration-300 backdrop:bg-black/50 backdrop:transition-opacity backdrop:duration-300 starting:opacity-0 starting:backdrop:opacity-0"
    >
      <div className="relative px-6 pt-8 pb-6">
        <div className="flex justify-center">
          <Drawing name={MOODS[result]} scale={MOOD_SCALE} />
        </div>
        <div id="result" className="mt-4 text-center">
          <h2 className="font-display text-4xl leading-none font-bold tracking-tight">
            {result}
          </h2>
          <p className="mt-2 text-xl tabular-nums">
            {score}/{MAX_SCORE}
          </p>
        </div>

        <p className="mt-6 border-t border-rule pt-5 text-sm font-semibold">
          {games.length} played
        </p>

        <table className="mt-3 w-full tabular-nums">
          <thead className="sr-only">
            <tr>
              <th>Result</th>
              <th>Games</th>
            </tr>
          </thead>
          <tbody>
            {RESULTS.map(({ name }, i) => {
              const current = name === result;
              return (
                <tr
                  key={name}
                  aria-current={current || undefined}
                  className={current ? "font-bold" : ""}
                >
                  <th
                    scope="row"
                    className={`w-30 text-left whitespace-nowrap ${current ? "font-bold" : "font-normal"}`}
                  >
                    {name}
                  </th>
                  <td className="h-9 border-l border-rule py-1 pr-9">
                    <div
                      className={`relative h-full rounded-r ${current ? "bg-ink" : "bg-[#c8c8c8]"}`}
                      style={{ width: `${(counts[i] / most) * 100}%` }}
                    >
                      <span
                        className={
                          counts[i]
                            ? "absolute left-full pl-2 leading-7"
                            : "sr-only"
                        }
                      >
                        {counts[i]}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 h-12 w-full rounded-full bg-ink font-semibold text-white transition-colors hover:bg-black/80"
        >
          Play again
        </button>
        {/* Last, so opening the dialog focuses "Play again". */}
        <button
          type="button"
          aria-label="Close"
          onClick={() => ref.current?.close()}
          className="absolute top-1 right-1 flex size-12 items-center justify-center"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M2 2l12 12M14 2 2 14" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
