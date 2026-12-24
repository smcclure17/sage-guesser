const KEY = "sage:games";

/** One finished hand. Stats are worked out from the full list, never stored. */
export type Game = {
  /** When it was submitted, as an ISO date. */
  at: string;
  score: number;
  /** Photo ids in the order the player put them. */
  guess: string[];
};

export function loadGames(): Game[] {
  try {
    const games = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(games) ? games : [];
  } catch {
    return []; // storage blocked or unreadable
  }
}

export function saveGame(game: Game) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...loadGames(), game]));
  } catch {
    // Storage blocked or full: the game still works, it just isn't recorded.
  }
}
