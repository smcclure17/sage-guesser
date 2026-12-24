import assert from "node:assert/strict";
import test from "node:test";
import { loadGames, saveGame } from "./history.ts";

const game = (score: number) => ({ at: "2026-12-23T20:00:00.000Z", score, guess: ["a", "b"] });
const setStorage = (value: unknown) =>
  Object.defineProperty(globalThis, "localStorage", { value, configurable: true });

test("appends games and survives bad data", () => {
  const data = new Map<string, string>();
  setStorage({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
  assert.deepEqual(loadGames(), []);
  saveGame(game(7));
  saveGame(game(10));
  assert.deepEqual(loadGames(), [game(7), game(10)]);
  data.set([...data.keys()][0], "{oops");
  assert.deepEqual(loadGames(), []);
});

test("blocked storage never breaks the game", () => {
  const blocked = () => {
    throw new Error("blocked");
  };
  setStorage({ getItem: blocked, setItem: blocked });
  assert.deepEqual(loadGames(), []);
  assert.doesNotThrow(() => saveGame(game(5)));
});
