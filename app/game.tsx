"use client";

import { MotionConfig, Reorder } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DOG_NAME } from "@/lib/dog";
import { deal, HAND_SIZE, inOrder, MAX_SCORE, scoreHand, type Photo } from "@/lib/game";
import { PhotoCard } from "./photo-card";

/** How many recently dealt photos to steer away from (two hands). */
const REMEMBER = HAND_SIZE * 2;

const button =
  "min-h-14 rounded-full bg-bandana px-8 text-xl font-bold text-ink shadow-[0_4px_0_#b34a10] transition active:translate-y-1 active:shadow-none";

function useIsWide() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(min-width: 1024px)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}

function verdict(score: number) {
  if (score === MAX_SCORE) return "Perfect hand!";
  if (score >= 8) return "So close!";
  if (score >= 5) return "Not bad at all.";
  return `${DOG_NAME} forgives you.`;
}

export function Game({ deck }: { deck: Photo[] }) {
  const [hand, setHand] = useState<Photo[] | null>(null);
  const [guess, setGuess] = useState<Photo[] | null>(null); // set once checked
  const [round, setRound] = useState(0);
  const [recent, setRecent] = useState<Photo[]>([]);
  const [tooFew, setTooFew] = useState(false);
  const [zoomed, setZoomed] = useState<Photo | null>(null);
  const wide = useIsWide();

  function dealHand() {
    const next = deal(deck, recent);
    if (!next) return setTooFew(true);
    setHand(next);
    setGuess(null);
    setRound((n) => n + 1);
    setRecent((r) => [...next, ...r].slice(0, REMEMBER));
  }

  function check() {
    if (!hand) return;
    setGuess(hand);
    setHand(inOrder(hand));
  }

  function move(from: number, to: number) {
    setHand((h) => {
      if (!h) return h;
      const next = [...h];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  if (!hand) return <Welcome onDeal={dealHand} tooFew={tooFew} />;

  const score = guess && scoreHand(guess);

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto flex h-dvh min-h-[480px] max-w-6xl flex-col px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-8 lg:py-6">
        <h1 className="sr-only text-center font-extrabold tracking-tight sm:not-sr-only sm:text-3xl lg:text-4xl">{DOG_NAME}, in Order</h1>

        <p className="text-center text-lg text-chalk/90 sm:mt-1 lg:text-lg">
          Drag into order, oldest {wide ? "on the left" : "at the top"}
        </p>

        <Reorder.Group
          key={`${round}-${wide}`}
          as="ol"
          axis={wide ? "x" : "y"}
          values={hand}
          onReorder={setHand}
          className="my-2 flex min-h-0 flex-1 flex-col gap-2 lg:my-6 lg:max-h-[500px] lg:flex-row lg:gap-4"
        >
          {hand.map((photo, i) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              index={i}
              wide={wide}
              guessedIndex={guess ? guess.indexOf(photo) : null}
              onMove={move}
              onZoom={setZoomed}
            />
          ))}
        </Reorder.Group>

        <div className="flex min-h-16 items-center justify-center gap-5 lg:gap-8">
          <div role="status" className={score === null ? "sr-only" : "leading-tight"}>
            {score !== null && (
              <>
                <p className="text-xl font-bold lg:text-2xl">{verdict(score)}</p>
                <p className="text-base text-chalk/80 lg:text-lg">
                  {score} of {MAX_SCORE} points
                </p>
              </>
            )}
          </div>
          {guess ? (
            <button key="deal" type="button" className={button} onClick={dealHand}>
              Deal again
            </button>
          ) : (
            <button key="check" type="button" className={button} onClick={check}>
              Check order
            </button>
          )}
        </div>
      </main>
      {zoomed && <Zoom photo={zoomed} onClose={() => setZoomed(null)} />}
    </MotionConfig>
  );
}

function Welcome({ onDeal, tooFew }: { onDeal: () => void; tooFew: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-6 py-10 text-center">
      <div aria-hidden className="relative h-52 w-72">
        {[-24, -12, 0, 12, 24].map((angle) => (
          <div
            key={angle}
            className="absolute bottom-0 left-1/2 -ml-16 h-44 w-32 rounded-xl bg-card p-2 shadow-lg"
            style={{ transform: `rotate(${angle}deg)`, transformOrigin: "50% 130%" }}
          >
            <div className="rug h-full rounded-md" />
          </div>
        ))}
      </div>
      <div>
        <h1 className="text-5xl font-extrabold tracking-tight text-balance md:text-7xl">{DOG_NAME}, in Order</h1>
        <p className="mx-auto mt-4 max-w-sm text-xl text-pretty text-chalk/85">
          You get five photos. Drag them into order, oldest to newest. Tap a photo for a closer look.
        </p>
      </div>
      {tooFew ? (
        <p role="alert" className="max-w-sm text-lg">
          There aren’t enough dated photos to deal a hand. Add more in data/photos.json.
        </p>
      ) : (
        <button type="button" className={button} onClick={onDeal}>
          Deal the cards
        </button>
      )}
    </main>
  );
}

function Zoom({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog
      ref={ref}
      aria-label="Enlarged photo"
      onClose={onClose}
      onClick={() => ref.current?.close()}
      className="m-auto max-h-none max-w-none bg-transparent text-center"
    >
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        sizes="96vw"
        loading="eager"
        alt={`${DOG_NAME}, enlarged`}
        className="h-auto max-h-[82dvh] w-auto max-w-[94vw] rounded-lg"
      />
      <button type="button" className="mt-3 min-h-12 rounded-full bg-card px-8 text-lg font-bold text-ink">
        Close
      </button>
    </dialog>
  );
}
