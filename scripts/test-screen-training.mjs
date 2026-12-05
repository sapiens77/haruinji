import assert from "node:assert/strict";
import {
  cardPoints,
  createSortCard,
  createStroopRound,
  createStroopTrial,
  matchingReference,
  ruleAt,
  stroopAnswer,
  stroopIncongruentRate,
  stroopPoints,
  stroopSpec,
  stroopSwitchRate,
  suggestStroopDifficulty,
} from "../src/lib/screenTraining.ts";

const hard = stroopSpec("hard", false, "ink");
assert.equal(hard.colors.length, 6);
assert.equal(hard.seconds, 6);
assert.equal(hard.incongruentRate, 0.7);
assert.equal(hard.trials, 15);
assert.equal(hard.dualButtons, false);

const seniorExpert = stroopSpec("expert", true, "word");
assert.equal(seniorExpert.seconds, 20);
assert.equal(seniorExpert.dualButtons, true);

assert.deepEqual(stroopPoints(true, 2), { points: 15, streak: 3 });
assert.deepEqual(stroopPoints(true, 4), { points: 20, streak: 5 });
assert.deepEqual(stroopPoints(false, 4), { points: 0, streak: 0 });

let incongruent = 0;
for (let i = 0; i < 100; i += 1) {
  const trial = createStroopTrial({
    colors: hard.colors,
    mode: "ink",
    trialIndex: i,
    incongruentRate: 1,
    dualButtons: true,
    random: () => 0.1,
  });
  if (trial.word !== trial.ink) incongruent += 1;
  assert.equal(stroopAnswer(trial), trial.ink);
  assert.ok(trial.choices.every((choice) => choice.paint !== choice.label));
}
assert.equal(incongruent, 100);

const match = createStroopTrial({
  colors: ["빨강", "파랑", "초록", "노랑"],
  mode: "match",
  trialIndex: 0,
  incongruentRate: 0,
  dualButtons: false,
  random: () => 0,
});
assert.equal(match.word, match.ink);
assert.equal(stroopAnswer(match), "같아요");

for (let i = 0; i < 40; i += 1) {
  const card = createSortCard(() => ((i * 17 + 3) % 100) / 100);
  const hits = ["shape", "count", "color"].map((rule) => matchingReference(card, rule));
  assert.equal(new Set(hits).size, 3);
  assert.ok(hits.every((hit) => hit >= 0 && hit <= 3));
}

assert.equal(ruleAt("D", 0, 0, "shape"), "shape");
assert.equal(ruleAt("D", 3, 0, "shape"), "count");
assert.equal(ruleAt("D", 6, 0, "shape"), "color");
assert.equal(ruleAt("E", 4, 6, "shape"), "count");
assert.equal(ruleAt("E", 4, 5, "shape"), "shape");

assert.equal(stroopIncongruentRate("easy"), 0.5);
assert.equal(stroopIncongruentRate("medium"), 0.6);
assert.equal(stroopIncongruentRate("expert"), 0.8);
assert.equal(stroopSwitchRate("easy"), 0.3);
assert.equal(stroopSwitchRate("hard"), 0.65);
assert.deepEqual(cardPoints(true, 4), { points: 20, streak: 5 });
assert.deepEqual(cardPoints(true, 3), { points: 10, streak: 4 });
assert.deepEqual(cardPoints(false, 4), { points: 0, streak: 0 });

const shared = { previousWord: null, previousAnswer: "", liveRule: "ink" };
const switched = [];
for (let i = 0; i < 8; i += 1) {
  switched.push(createStroopTrial({
    colors: hard.colors,
    mode: "switch",
    trialIndex: i,
    incongruentRate: 0,
    dualButtons: false,
    difficulty: "expert",
    state: shared,
    random: () => 0.1,
  }));
}
assert.equal(switched[0].rule, "word");
assert.ok(switched.some((trial) => trial.rule !== switched[0].rule));
assert.ok(switched.slice(1).every((trial, index) => trial.word !== switched[index].word));

const round = createStroopRound({
  colors: hard.colors,
  mode: "ink",
  difficulty: "hard",
  trials: 10,
  dualButtons: false,
  random: () => 0.2,
});
assert.equal(round.length, 10);
assert.equal(suggestStroopDifficulty("easy", Array.from({ length: 10 }, () => ({ correct: true, rtMs: 1000 })), false), "medium");
assert.equal(suggestStroopDifficulty("medium", Array.from({ length: 10 }, () => ({ correct: false, rtMs: 1000 })), false), "easy");
assert.equal(suggestStroopDifficulty("easy", Array.from({ length: 9 }, () => ({ correct: true, rtMs: 1000 })), false), "easy");

let previous = null;
let draw = 0;
for (let i = 0; i < 12; i += 1) {
  const card = createSortCard(() => {
    draw += 1;
    return ((draw * 17) % 97) / 97;
  }, previous);
  if (previous) {
    assert.ok(card.shape !== previous.shape || card.color !== previous.color || card.count !== previous.count);
  }
  previous = card;
}

console.log("screen training rules ok");
