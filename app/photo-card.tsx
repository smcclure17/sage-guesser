import { motion, Reorder, useDragControls, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { DOG_NAME } from "@/lib/dog";
import { formatDate, HAND_SIZE, type Photo } from "@/lib/game";

// The reveal runs in sequence: cards slide into order, photos shrink, dates appear.
const SLIDE = 0.6;
const SHRINK = 0.4;
const EASE = [0.65, 0, 0.35, 1] as const;

export const CARD_SIZES = "(min-width: 1024px) 640px, 96vw";

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th"];

type Props = {
  photo: Photo;
  index: number;
  wide: boolean;
  /** Where the player put this card; null until the hand is checked. */
  guessedIndex: number | null;
  onMove: (from: number, to: number) => void;
  onZoom: (photo: Photo) => void;
};

export function PhotoCard({ photo, index, wide, guessedIndex, onMove, onZoom }: Props) {
  const controls = useDragControls();
  const dragged = useRef(false);
  const reducedMotion = useReducedMotion();
  const revealed = guessedIndex !== null;
  const position = index + 1;

  return (
    <Reorder.Item
      as="li"
      value={photo}
      drag={revealed ? false : wide ? "x" : "y"}
      // Started by hand because the card's surface is a button.
      dragListener={false}
      dragControls={controls}
      onPointerDown={(e) => {
        dragged.current = false;
        if (!revealed) controls.start(e);
      }}
      // A slightly shaky tap should still enlarge the photo.
      onDrag={(_, { offset }) => {
        if (Math.hypot(offset.x, offset.y) > 8) dragged.current = true;
      }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05, duration: 0.25 } }}
      whileDrag={{ scale: 1.03, zIndex: 10, boxShadow: "0 8px 24px rgb(0 0 0 / 0.3)" }}
      transition={{ layout: revealed ? { duration: SLIDE, ease: EASE } : { type: "spring", duration: 0.4, bounce: 0 } }}
      className={`relative flex min-h-0 min-w-0 flex-1 basis-0 select-none rounded-md bg-white lg:flex-col ${
        revealed ? "" : "touch-none"
      }`}
    >
      <button
        type="button"
        aria-label={`Photo ${position} of ${HAND_SIZE}. Enlarge${revealed ? "" : ", or use the arrow keys to move"}`}
        onClick={(e) => {
          // detail is 0 when "clicked" from the keyboard
          if (!dragged.current || e.detail === 0) onZoom(photo);
        }}
        onKeyDown={(e) => {
          const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
          if (!step || revealed) return;
          e.preventDefault();
          const to = index + step;
          if (to >= 0 && to < HAND_SIZE) onMove(index, to);
        }}
        className={`relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-md bg-rule [-webkit-touch-callout:none] ${
          revealed ? "cursor-zoom-in" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <Image
          src={photo.src}
          alt={DOG_NAME}
          fill
          sizes={CARD_SIZES}
          loading="eager"
          draggable={false}
          className="object-cover"
          style={{ objectPosition: photo.focus }}
        />
      </button>

      {/* Makes room for the date beside (or under) the photo. Not a CSS transition:
          those are dropped when React moves a card's DOM node to its new place. */}
      <motion.div
        initial={false}
        animate={wide ? { width: "100%", height: revealed ? 96 : 0 } : { width: revealed ? "54%" : "0%", height: "auto" }}
        transition={reducedMotion ? { duration: 0 } : { delay: SLIDE, duration: SHRINK, ease: EASE }}
        className="shrink-0 overflow-hidden"
      >
        {revealed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: SLIDE + SHRINK + index * 0.1, duration: 0.3 }}
            className="flex h-full w-[52vw] max-w-full flex-col justify-center pl-4 lg:w-full lg:justify-start lg:pt-3 lg:pl-0"
          >
            <p className="leading-tight font-semibold">{formatDate(photo.date)}</p>
            {photo.caption && <p className="line-clamp-2 text-sm leading-snug">{photo.caption}</p>}
            <p className="mt-1 text-sm text-quiet">
              {guessedIndex === index ? "✓ Correct" : `You said ${ORDINALS[guessedIndex]}`}
            </p>
          </motion.div>
        )}
      </motion.div>
    </Reorder.Item>
  );
}
