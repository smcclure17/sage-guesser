import assert from "node:assert/strict";
import test from "node:test";
import { deal, formatDate, inOrder, resultFor, scoreHand, type Photo } from "./game.ts";

const photo = (date: string): Photo => ({ id: date, src: "", width: 1, height: 1, caption: "", focus: "50% 50%", date });
const five = ["2020-06", "2021-07-11T17:40:46", "2022", "2023-05-14", "2024-01-02"].map(photo);

test("scores each correctly ordered pair", () => {
  assert.equal(scoreHand(five), 10);
  assert.equal(scoreHand([five[1], five[0], ...five.slice(2)]), 9);
  assert.equal(scoreHand([...five].reverse()), 0);
  assert.deepEqual(inOrder([...five].reverse()), five);
});

test("names each result", () => {
  const names = [10, 9, 8, 7, 5, 4, 0].map(resultFor);
  assert.deepEqual(names, ["Pawfect", "Great", "Great", "Not bad", "Not bad", "That was ruff", "That was ruff"]);
});

test("formats full and partial dates without timezone drift", () => {
  assert.equal(formatDate("2023-01-01T00:10:00"), "January 1, 2023");
  assert.equal(formatDate("2020-06"), "June 2020");
  assert.equal(formatDate("2020"), "2020");
});

test("never deals photos too close to order, or an already solved hand", () => {
  // 2020-06-28 could be before or after a vague "2020-06"; the last two are a burst.
  const deck = [...five, ...["2020-06-28", "2024-01-02T09:00:00", "2024-01-05"].map(photo)];
  for (let i = 0; i < 300; i++) {
    const hand = deal(deck)!;
    assert.equal(hand.length, 5);
    assert.ok(scoreHand(hand) < 10);
    const dates = hand.map((p) => p.date);
    assert.ok(!(dates.includes("2020-06") && dates.includes("2020-06-28")));
    assert.equal(dates.filter((d) => d.startsWith("2024-01")).length, 1);
  }
});

test("avoids recent photos when the deck allows", () => {
  const deck = Array.from({ length: 10 }, (_, i) => photo(`${2010 + i}-03-01`));
  let repeats = 0;
  for (let i = 0; i < 100; i++) {
    const first = deal(deck)!;
    repeats += deal(deck, first)!.filter((p) => first.includes(p)).length;
  }
  assert.ok(repeats < 100, `${repeats} repeats in 500 cards`); // chance alone gives ~250
});

test("returns null when a hand can't be filled", () => {
  assert.equal(deal(five.slice(1)), null);
});
