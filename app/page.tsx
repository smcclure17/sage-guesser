import { Game } from "./game";
import photos from "@/data/photos.json";
import type { Photo } from "@/lib/game";

// Undated photos sit out until a date is added in data/photos.json.
const deck: Photo[] = photos.flatMap(({ id, src, width, height, date, caption, focus }) =>
  date ? [{ id, src, width, height, date, caption, focus }] : [],
);

export default function Home() {
  return <Game deck={deck} />;
}
