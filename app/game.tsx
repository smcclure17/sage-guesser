"use client";

import { MotionConfig, preloadFeatures, Reorder } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DOG_NAME, TITLE } from "@/lib/dog";
import { deal, HAND_SIZE, inOrder, scoreHand, type Photo } from "@/lib/game";
import { preload } from "@/lib/preload";
import { loadGames, saveGame, type Game as SavedGame } from "@/lib/history";
import { Drawing, drawingImage } from "./drawing";
import { CARD_SIZES, PhotoCard } from "./photo-card";
import { MOOD_SCALE, MOODS, Results } from "./results";

/** How many recently dealt photos to steer away from (two hands). */
const REMEMBER = HAND_SIZE * 2;

const ZOOM_SIZES = "96vw";

const button = "h-12 rounded-full bg-ink text-base font-semibold text-white transition-colors hover:bg-black/80";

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

export function Game({ deck }: { deck: Photo[] }) {
  const [hand, setHand] = useState<Photo[] | null>(null);
  const [guess, setGuess] = useState<Photo[] | null>(null); // set once checked
  const [round, setRound] = useState(0);
  const [recent, setRecent] = useState<Photo[]>([]);
  const [tooFew, setTooFew] = useState(false);
  const [zoomed, setZoomed] = useState<Photo | null>(null);
  const [games, setGames] = useState<SavedGame[] | null>(null); // set while results are open
  const wide = useIsWide();

  // While the opening screen is up, load the whole deck and the drag code, which
  // Motion otherwise fetches only once the first cards are on screen.
  useEffect(() => {
    preloadFeatures().catch(() => {}); // it's asked for again when the cards render
    for (const photo of deck) preload({ src: photo.src, fill: true, sizes: CARD_SIZES });
    for (const name of Object.values(MOODS)) preload(drawingImage(name, MOOD_SCALE));
  }, [deck]);

  function dealHand() {
    const next = deal(deck, recent);
    if (!next) return setTooFew(true);
    // Enlarged photos can be bigger files, so load just this hand's.
    for (const { src, width, height } of next) preload({ src, width, height, sizes: ZOOM_SIZES });
    setHand(next);
    setGuess(null);
    setGames(null);
    setRound((n) => n + 1);
    setRecent((r) => [...next, ...r].slice(0, REMEMBER));
  }

  function check() {
    if (!hand) return;
    saveGame({ at: new Date().toISOString(), score: scoreHand(hand), guess: hand.map((p) => p.id) });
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

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto flex h-dvh min-h-[480px] max-w-6xl flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <h1 className="py-2 text-center font-display text-2xl leading-none font-bold tracking-tight sm:py-4 sm:text-4xl">
          {TITLE}
        </h1>

        <div className="flex justify-between border-t border-rule pt-2 text-sm font-semibold sm:pt-4">
          <span>Youngest</span>
          <span className="hidden lg:inline">Oldest</span>
        </div>

        <Reorder.Group
          key={`${round}-${wide}`}
          as="ol"
          axis={wide ? "x" : "y"}
          values={hand}
          onReorder={setHand}
          className="my-1.5 flex min-h-0 flex-1 flex-col gap-1.5 lg:my-3 lg:max-h-[540px] lg:flex-row lg:gap-3"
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

        <span className="text-sm font-semibold lg:hidden">Oldest</span>

        <button
          key={guess ? "results" : "submit"}
          type="button"
          className={`${button} mt-2 self-center px-8 lg:mt-4`}
          onClick={guess ? () => setGames(loadGames()) : check}
        >
          {guess ? "Fetch (hah) results" : "Submit"}
        </button>
      </main>
      {zoomed && <Zoom photo={zoomed} onClose={() => setZoomed(null)} />}
      {guess && games && (
        <Results score={scoreHand(guess)} games={games} onPlayAgain={dealHand} onClose={() => setGames(null)} />
      )}
    </MotionConfig>
  );
}

function Welcome({ onDeal, tooFew }: { onDeal: () => void; tooFew: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-sage px-6 text-center">
      <Drawing name="logo" scale={0.37} />
      <h1 className="mt-5 font-display text-5xl leading-none font-bold tracking-tight sm:text-6xl">{TITLE}</h1>
      <p className="mt-3 text-xl text-balance">Line up the photos of sage from youngest to oldest :)</p>
      {tooFew ? (
        <p role="alert" className="mt-8">
          Not enough dated photos.
        </p>
      ) : (
        <button type="button" className={`${button} mt-8 min-w-40 px-8`} onClick={onDeal}>
          Play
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
      className="m-auto max-h-none max-w-none bg-transparent text-center backdrop:bg-black/90"
    >
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        sizes={ZOOM_SIZES}
        loading="eager"
        alt={`${DOG_NAME}, enlarged`}
        className="h-auto max-h-[82dvh] w-auto max-w-[94vw]"
      />
      <button type="button" className="mt-2 h-12 px-6 font-semibold text-white">
        Close
      </button>
    </dialog>
  );
}
