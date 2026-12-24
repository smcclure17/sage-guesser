import { motion, Reorder, useDragControls } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { DOG_NAME } from "@/lib/dog";
import { formatDate, HAND_SIZE, type Photo } from "@/lib/game";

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
      initial={{ opacity: 0, y: -80, rotate: -6 }}
      animate={{ opacity: 1, y: 0, rotate: 0, transition: { delay: index * 0.07 } }}
      whileDrag={{ scale: 1.04, zIndex: 10, boxShadow: "0 14px 30px rgb(0 0 0 / 0.5)" }}
      transition={{ layout: { type: "spring", duration: revealed ? 0.9 : 0.4, bounce: 0.15 } }}
      className={`relative flex min-h-0 min-w-0 flex-1 basis-0 select-none rounded-xl bg-card p-1.5 text-ink shadow-[0_3px_10px_rgb(0_0_0/0.35)] lg:flex-col lg:p-2 ${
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
        className={`relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg bg-table-deep [-webkit-touch-callout:none] ${
          revealed ? "cursor-zoom-in" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <Image
          src={photo.src}
          alt={DOG_NAME}
          fill
          sizes="(min-width: 1024px) 640px, 96vw"
          loading="eager"
          draggable={false}
          className="object-cover"
          style={{ objectPosition: photo.focus }}
        />
        {!revealed && (
          <span className="absolute top-1.5 left-1.5 flex size-8 items-center justify-center rounded-full bg-card text-lg font-extrabold tabular-nums">
            {position}
          </span>
        )}
      </button>

      {/* Opens up once checked, making room for the date beside (or under) the photo. */}
      <div
        className={`shrink-0 overflow-hidden transition-[width,height] delay-500 duration-500 motion-reduce:transition-none lg:w-full ${
          revealed ? "w-[54%] lg:h-32" : "w-0 lg:h-0"
        }`}
      >
        {revealed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 + index * 0.18, duration: 0.35 }}
            className="flex h-full w-[52vw] max-w-full flex-col justify-center pl-3 lg:w-full lg:pl-0 lg:text-center"
          >
            <p className="text-lg leading-tight font-bold text-balance">{formatDate(photo.date)}</p>
            {photo.caption && <p className="line-clamp-2 leading-snug">{photo.caption}</p>}
            <p className="mt-1 text-base text-ink-soft">
              {guessedIndex === index ? "✓ Right spot" : `You had it ${ORDINALS[guessedIndex]}`}
            </p>
          </motion.div>
        )}
      </div>
    </Reorder.Item>
  );
}
