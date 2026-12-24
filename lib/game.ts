export const HAND_SIZE = 5;
export const MAX_SCORE = (HAND_SIZE * (HAND_SIZE - 1)) / 2;

/** Result names, best first, each with the lowest score that earns it. */
export const RESULTS = [
  { name: "Pawfect", from: MAX_SCORE },
  { name: "Great", from: 8 },
  { name: "Not bad", from: 5 },
  { name: "That was ruff", from: 0 },
] as const;

export type ResultName = (typeof RESULTS)[number]["name"];

export function resultFor(score: number): ResultName {
  return (RESULTS.find((r) => score >= r.from) ?? RESULTS[RESULTS.length - 1]).name;
}

/** Two photos closer together than this never share a hand. */
const MIN_GAP_DAYS = 14;
/** Prefer hands that cover at least this much time. */
const GOOD_SPAN_DAYS = 365;
const ATTEMPTS = 60;
const DAY = 86_400_000;

export type Photo = {
  id: string;
  src: string;
  width: number;
  height: number;
  /** "2023", "2023-05", "2023-05-14" or "2023-05-14T13:28:15" */
  date: string;
  caption: string;
  /** CSS object-position that keeps the dog in frame when cropped. */
  focus: string;
};

const DATE = /^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:T.*)?)?)?$/;

function parts(date: string) {
  const m = DATE.exec(date);
  if (!m) throw new Error(`Unrecognised photo date: "${date}"`);
  return { year: +m[1], month: m[2] ? +m[2] : null, day: m[3] ? +m[3] : null };
}

/** First and last day a date could mean: "2023-05" is anywhere in May. */
function range(date: string): [start: number, end: number] {
  const { year, month, day } = parts(date);
  if (month === null) return [Date.UTC(year, 0, 1), Date.UTC(year, 11, 31)];
  if (day === null) return [Date.UTC(year, month - 1, 1), Date.UTC(year, month, 0)];
  const t = Date.UTC(year, month - 1, day);
  return [t, t];
}

/** Whole days certain to separate two dates; negative if they might overlap. */
function gapDays(a: string, b: string) {
  const [aStart, aEnd] = range(a);
  const [bStart, bEnd] = range(b);
  return Math.max(bStart - aEnd, aStart - bEnd) / DAY;
}

export function formatDate(date: string) {
  const { year, month, day } = parts(date);
  if (month === null) return String(year);
  return new Date(Date.UTC(year, month - 1, day ?? 1)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: day === null ? undefined : "numeric",
  });
}

export function inOrder(photos: Photo[]) {
  return [...photos].sort((a, b) => range(a.date)[0] - range(b.date)[0]);
}

/** One point for every pair of photos in the right relative order. */
export function scoreHand(photos: Photo[]) {
  let score = 0;
  for (let i = 0; i < photos.length; i++) {
    for (let j = i + 1; j < photos.length; j++) {
      if (range(photos[i].date)[0] < range(photos[j].date)[0]) score++;
    }
  }
  return score;
}

function shuffle<T>(items: T[]) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickSpaced(deck: Photo[]) {
  const hand: Photo[] = [];
  for (const photo of shuffle(deck)) {
    if (hand.every((held) => gapDays(held.date, photo.date) >= MIN_GAP_DAYS)) hand.push(photo);
    if (hand.length === HAND_SIZE) return hand;
  }
  return null;
}

/**
 * Deals a shuffled hand, avoiding occasions in `recent` where the deck allows.
 * Returns null if the deck can't fill a hand.
 */
export function deal(deck: Photo[], recent: Photo[] = []): Photo[] | null {
  // Compare by day, so another shot from the same moment also counts as a repeat.
  const recentDays = new Set(recent.map((p) => p.date.slice(0, 10)));
  let best: Photo[] | null = null;
  let bestCost = Infinity;
  for (let i = 0; i < ATTEMPTS; i++) {
    const hand = pickSpaced(deck);
    if (!hand) continue;
    const sorted = inOrder(hand);
    const span = gapDays(sorted[0].date, sorted[HAND_SIZE - 1].date);
    const repeats = hand.filter((p) => recentDays.has(p.date.slice(0, 10))).length;
    const cost = repeats + (span < GOOD_SPAN_DAYS ? 2 : 0);
    if (cost < bestCost) [best, bestCost] = [hand, cost];
  }
  if (!best) return null;
  // Never hand over a solved puzzle.
  while (scoreHand(best) === MAX_SCORE) best = shuffle(best);
  return best;
}
