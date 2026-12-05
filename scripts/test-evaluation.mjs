import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  APP_RULE_NOTE,
  appendSession,
  buildPracticeStatus,
  classifyCardChoice,
  createPlayLog,
  emptyEvaluation,
  parseEvaluation,
  parseOptionalInteger,
  PRACTICE_TASKS,
  sessionMetrics,
  statusMentionsDiagnosis,
  summarizeByTask,
} from "../src/lib/evaluation.ts";
import { matchingReference } from "../src/lib/screenTraining.ts";

const splitCard = { shape: "circle", color: "초록", count: 3 };
const match = matchingReference;
const perseverative = classifyCardChoice({
  card: splitCard,
  rule: "color",
  previousRule: "shape",
  previousCorrect: true,
  chosenIndex: 0,
  timedOut: false,
  match,
});
assert.equal(perseverative.correct, false);
assert.equal(perseverative.perseverative, true);
assert.equal(perseverative.setLoss, false);

const ambiguous = classifyCardChoice({
  card: { shape: "circle", color: "빨강", count: 2 },
  rule: "color",
  previousRule: "shape",
  previousCorrect: true,
  chosenIndex: 0,
  timedOut: false,
  match,
});
assert.equal(ambiguous.correct, true);
assert.equal(ambiguous.perseverative, false);

const setLoss = classifyCardChoice({
  card: splitCard,
  rule: "color",
  previousRule: "color",
  previousCorrect: true,
  chosenIndex: 0,
  timedOut: false,
  match,
});
assert.equal(setLoss.setLoss, true);
assert.equal(setLoss.perseverative, false);

const timeout = classifyCardChoice({
  card: splitCard,
  rule: "color",
  previousRule: "color",
  previousCorrect: true,
  chosenIndex: null,
  timedOut: true,
  match,
});
assert.equal(timeout.correct, false);
assert.equal(timeout.setLoss, false);
assert.equal(timeout.perseverative, false);

const first = classifyCardChoice({
  card: splitCard,
  rule: "shape",
  previousRule: null,
  previousCorrect: false,
  chosenIndex: 1,
  timedOut: false,
  match,
});
assert.equal(first.setLoss, false);
assert.equal(first.otherError, true);

function stroopTrial(congruent, correct, rtMs) {
  return {
    kind: "stroop",
    trialIndex: 0,
    word: congruent ? "빨강" : "파랑",
    ink: "빨강",
    rule: "ink",
    congruent,
    correct,
    timedOut: false,
    rtMs,
    response: "빨강",
  };
}

const interference = sessionMetrics([
  stroopTrial(true, true, 400),
  stroopTrial(true, true, 400),
  stroopTrial(false, true, 700),
  stroopTrial(false, false, 900),
]);
assert.equal(interference.interferenceCostMs, 400);
assert.equal(interference.accuracy, 0.75);
assert.equal(sessionMetrics([stroopTrial(false, true, 700)]).interferenceCostMs, null);

function session(index, accuracy, finishedAt) {
  const trials = Array.from({ length: 10 }, (_, trialIndex) =>
    stroopTrial(trialIndex % 2 === 0, trialIndex < accuracy * 10, 500),
  );
  return {
    id: `s${index}`,
    task: "stroop",
    mode: "ink",
    difficulty: "medium",
    senior: true,
    startedAt: finishedAt,
    finishedAt,
    completed: true,
    score: accuracy * 100,
    trials,
  };
}

const collecting = buildPracticeStatus({
  ...emptyEvaluation(),
  sessions: [session(1, 0.5, "2026-10-01T00:00:00.000Z"), session(2, 0.5, "2026-10-02T00:00:00.000Z")],
});
assert.equal(collecting.kind, "collecting");
assert.equal(statusMentionsDiagnosis(collecting), false);

const baselineOnly = buildPracticeStatus({
  ...emptyEvaluation(),
  profile: { displayName: "김하루", birthYear: 1948, educationYears: null, note: "", updatedAt: "2026-10-01T00:00:00.000Z" },
  sessions: [1, 2, 3, 4].map((index) => session(index, 0.8, `2026-10-0${index}T00:00:00.000Z`)),
});
assert.equal(baselineOnly.kind, "baseline-only");
assert.equal(baselineOnly.sentences.some((line) => line.includes("변화라고 말하지 않습니다")), true);
assert.equal(statusMentionsDiagnosis(baselineOnly), false);

const gain = buildPracticeStatus({
  ...emptyEvaluation(),
  profile: { displayName: "김하루", birthYear: null, educationYears: 12, note: "", updatedAt: "2026-10-01T00:00:00.000Z" },
  sessions: [0.4, 0.4, 0.4, 0.8, 0.8, 0.8].map((accuracy, index) =>
    session(index, accuracy, `2026-10-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`),
  ),
});
assert.equal(gain.kind, "practice-gain");
assert.equal(gain.recent.accuracy, 0.8);
assert.equal(gain.baseline.accuracy, 0.4);
assert.equal(statusMentionsDiagnosis(gain), false);
assert.equal(gain.appRuleNote, APP_RULE_NOTE);

const kept = appendSession(emptyEvaluation(), session(1, 0.5, "2026-10-01T00:00:00.000Z"));
assert.equal(kept.sessions.length, 1);
const parsed = parseEvaluation(JSON.stringify({ version: 1, profile: null, sessions: kept.sessions }));
assert.equal(parsed.sessions.length, 1);
assert.equal(parseEvaluation("{\"version\":2}").sessions.length, 0);
assert.equal(parseEvaluation("not-json").profile, null);
assert.deepEqual(parseOptionalInteger(""), { ok: true, value: null });
assert.deepEqual(parseOptionalInteger(" 1948 "), { ok: true, value: 1948 });
assert.deepEqual(parseOptionalInteger("1948년"), { ok: false });
assert.deepEqual(parseOptionalInteger("12.5"), { ok: false });

// --- 화면 놀이 10종 기록 (9.2 단언 1~8) ---
function itemTrial(correct, rtMs) {
  return { kind: "item", trialIndex: 0, label: "문항", correct, timedOut: false, rtMs };
}

function itemSession(task, index, accuracy) {
  const finishedAt = `2026-10-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`;
  const trials = Array.from({ length: 10 }, (_, trialIndex) =>
    itemTrial(accuracy === null ? null : trialIndex < accuracy * 10, 1000),
  );
  return {
    id: `${task}-${index}`,
    task,
    mode: "",
    difficulty: null,
    senior: false,
    startedAt: finishedAt,
    finishedAt,
    completed: true,
    score: 0,
    trials,
  };
}

// 1. 옛 v1 파일(스트룹 세션 + 카드 세션)은 세션 수와 정답률이 그대로다.
const oldCardTrial = {
  kind: "card-sort",
  trialIndex: 0,
  rule: "color",
  previousRule: "shape",
  card: splitCard,
  chosenIndex: 0,
  correctIndex: 0,
  correct: true,
  timedOut: false,
  rtMs: 800,
  perseverative: false,
  setLoss: false,
  otherError: false,
};
const oldCardSession = {
  id: "c1",
  task: "card-sort",
  mode: "color",
  difficulty: "medium",
  senior: true,
  startedAt: "2026-10-01T00:00:00.000Z",
  finishedAt: "2026-10-01T00:00:00.000Z",
  completed: true,
  score: 100,
  trials: [oldCardTrial],
};
const oldFile = parseEvaluation(
  JSON.stringify({ version: 1, profile: null, sessions: [session(1, 0.5, "2026-10-01T00:00:00.000Z"), oldCardSession] }),
);
assert.equal(oldFile.sessions.length, 2);
assert.equal(sessionMetrics(oldFile.sessions[0].trials).accuracy, 0.5);
assert.equal(sessionMetrics(oldFile.sessions[1].trials).accuracy, 1);

// 2. item 세션 왕복은 같고, 손상된 세션은 걸러진다.
const itemSample = itemSession("orientation", 1, 0.5);
const itemRoundTrip = parseEvaluation(JSON.stringify(appendSession(emptyEvaluation(), itemSample)));
assert.deepEqual(itemRoundTrip.sessions, [itemSample]);
const nullSample = itemSession("selfExpression", 2, null);
const nullRoundTrip = parseEvaluation(JSON.stringify(appendSession(emptyEvaluation(), nullSample)));
assert.deepEqual(nullRoundTrip.sessions, [nullSample]);
const broken = [
  { ...itemSample, id: "bad-rt", trials: [{ ...itemTrial(true, 1), rtMs: "1" }] },
  { ...itemSample, id: "bad-correct", trials: [{ ...itemTrial(true, 1), correct: "yes" }] },
  { ...itemSample, id: "bad-task", task: "unknown" },
  { ...itemSample, id: "bad-completed", completed: undefined },
];
const dirty = parseEvaluation(JSON.stringify({ version: 1, profile: null, sessions: [itemSample, ...broken] }));
assert.deepEqual(
  dirty.sessions.map((sessionItem) => sessionItem.id),
  [itemSample.id],
);

// 3. 정답률 분모는 채점한 시행만 센다. 전부 채점 없음이면 null.
assert.equal(sessionMetrics([itemTrial(true, 1000), itemTrial(null, 900), itemTrial(false, 800)]).accuracy, 0.5);
assert.equal(sessionMetrics([itemTrial(null, 900)]).accuracy, null);

// 4. 8종 상태: 단계별 상태, 채점 없는 놀이는 unscored, 8종 문장에 시간 초과 없음.
const orientCollecting = buildPracticeStatus({
  ...emptyEvaluation(),
  sessions: [itemSession("orientation", 0, 0.5), itemSession("orientation", 1, 0.5)],
});
assert.equal(orientCollecting.kind, "collecting");
assert.equal(orientCollecting.cellLabel, "오늘 달력");
assert.equal(orientCollecting.task, "orientation");
const orientBaseline = buildPracticeStatus({
  ...emptyEvaluation(),
  sessions: [0, 1, 2, 3].map((index) => itemSession("orientation", index, 0.8)),
});
assert.equal(orientBaseline.kind, "baseline-only");
const orientGain = buildPracticeStatus({
  ...emptyEvaluation(),
  sessions: [0.4, 0.4, 0.4, 0.8, 0.8, 0.8].map((accuracy, index) => itemSession("orientation", index, accuracy)),
});
assert.equal(orientGain.kind, "practice-gain");
assert.equal(orientGain.recent.accuracy, 0.8);
assert.equal(orientGain.baseline.accuracy, 0.4);
const unscored = buildPracticeStatus({
  ...emptyEvaluation(),
  sessions: [0, 1].map((index) => itemSession("selfExpression", index, null)),
});
assert.equal(unscored.kind, "unscored");
assert.equal(unscored.current.accuracy, null);
for (const status of [orientCollecting, orientBaseline, orientGain, unscored]) {
  assert.equal(statusMentionsDiagnosis(status), false);
  assert.equal(status.sentences.join("\n").includes("시간 초과"), false);
}

// 5. 보관 상한은 과제별로 센다. 스트룹 121 + 달력 3이면 스트룹 120(가장 오래된 것 빠짐) + 달력 3.
let capped = emptyEvaluation();
for (let index = 1; index <= 121; index += 1) {
  capped = appendSession(capped, session(index, 0.5, "2026-10-01T00:00:00.000Z"));
}
for (let index = 1; index <= 3; index += 1) {
  capped = appendSession(capped, itemSession("orientation", index, 0.5));
}
assert.equal(capped.sessions.filter((item) => item.task === "stroop").length, 120);
assert.equal(capped.sessions.filter((item) => item.task === "orientation").length, 3);
assert.equal(capped.sessions.find((item) => item.task === "stroop").id, "s2");

// 6. 놀이별 요약: 10줄, 끝까지·중단, 마지막은 끝낸 판만.
const emptySummary = summarizeByTask(emptyEvaluation());
assert.deepEqual(
  emptySummary.map((line) => line.task),
  PRACTICE_TASKS.map((entry) => entry.task),
);
assert.equal(
  emptySummary.every((line) => line.completed === 0 && line.quit === 0 && line.last === null && line.lastFinishedAt === null),
  true,
);
const summaryFile = {
  ...emptyEvaluation(),
  sessions: [
    session(1, 0.5, "2026-10-01T00:00:00.000Z"),
    session(2, 0.8, "2026-10-02T00:00:00.000Z"),
    { ...session(3, 0.2, "2026-10-03T00:00:00.000Z"), completed: false },
    itemSession("orientation", 1, 0.5),
  ],
};
const summary = summarizeByTask(summaryFile);
assert.equal(summary.length, 10);
assert.equal(summary[0].task, "stroop");
assert.equal(summary[0].name, "한글 스트룹");
assert.equal(summary[0].completed, 2);
assert.equal(summary[0].quit, 1);
assert.equal(summary[0].last.accuracy, 0.8);
assert.equal(summary[0].lastFinishedAt, "2026-10-02T00:00:00.000Z");
assert.equal(summary[1].completed, 0);
assert.equal(summary[2].task, "orientation");
assert.equal(summary[2].completed, 1);
assert.equal(summary[2].last.accuracy, 0.5);

// 7. createPlayLog(가짜 시계): 멈춘 시간을 뺀다, 한 번만 끝낸다, 시행 0개면 null, reset 뒤 재사용.
let clock = 0;
const play = createPlayLog("orientation", () => clock);
clock = 1000;
play.begin();
clock = 1500;
play.hold();
clock = 2500;
play.resume();
clock = 3000;
play.mark("정답", true);
const finished = play.finish(true, 1);
assert.equal(finished.trials.length, 1);
assert.equal(finished.trials[0].rtMs, 1000);
assert.equal(finished.task, "orientation");
assert.equal(finished.mode, "");
assert.equal(finished.difficulty, null);
assert.equal(finished.senior, false);
assert.equal(play.finish(true, 1), null);
const idle = createPlayLog("numberConcepts", () => clock);
idle.begin();
assert.equal(idle.finish(false, 0), null);
play.reset();
clock = 4000;
play.begin();
clock = 4200;
play.mark("오답", false);
const again = play.finish(false, 0);
assert.equal(again.trials.length, 1);
assert.equal(again.trials[0].rtMs, 200);
assert.equal(again.completed, false);

// 8. 놀이 이름과 순서가 게임 카탈로그와 같다 (cards = card-sort).
const catalogSource = readFileSync(new URL("../src/components/training/games/catalog.ts", import.meta.url), "utf8");
const catalogGames = [...catalogSource.matchAll(/\{ id: "([^"]+)", name: "([^"]+)"/g)].map(([, id, name]) => ({
  task: id === "cards" ? "card-sort" : id,
  name,
}));
assert.deepEqual(
  PRACTICE_TASKS.map(({ task, name }) => ({ task, name })),
  catalogGames,
);

// 9. 읽기 경로 보강(U4): 칩 이름 40자 초과 세션은 버리고 40자는 남긴다, score가 유한한 숫자가 아니면 버리고 옛 숫자 score는 남긴다, 프로필 note는 200자로 자르고 숫자면 빈 문자열.
const labelFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: null,
    sessions: [
      { ...itemSession("orientation", 1, 0.5), id: "label-41", trials: [{ ...itemTrial(true, 1000), label: "가".repeat(41) }] },
      { ...itemSession("orientation", 2, 0.5), id: "label-40", trials: [{ ...itemTrial(true, 1000), label: "가".repeat(40) }] },
    ],
  }),
);
assert.deepEqual(
  labelFile.sessions.map((item) => item.id),
  ["label-40"],
);
assert.equal(labelFile.sessions[0].trials[0].label.length, 40);

const scoreFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: null,
    sessions: [
      { ...itemSession("orientation", 1, 0.5), id: "score-string", score: "1" },
      { ...itemSession("orientation", 2, 0.5), id: "score-missing", score: undefined },
      { ...itemSession("orientation", 3, 0.5), id: "score-number", score: 1 },
    ],
  }),
);
assert.deepEqual(
  scoreFile.sessions.map((item) => item.id),
  ["score-number"],
);
assert.equal(scoreFile.sessions[0].score, 1);

const longNoteFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: { displayName: "김하루", birthYear: null, educationYears: null, note: "가".repeat(300), updatedAt: "2026-10-01T00:00:00.000Z" },
    sessions: [],
  }),
);
assert.equal(longNoteFile.profile.note, "가".repeat(200));
assert.equal(longNoteFile.profile.displayName, "김하루");
const shortNoteFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: { displayName: "김하루", birthYear: null, educationYears: null, note: "짧은 메모", updatedAt: "2026-10-01T00:00:00.000Z" },
    sessions: [],
  }),
);
assert.equal(shortNoteFile.profile.note, "짧은 메모");
const numberNoteFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: { displayName: "김하루", birthYear: null, educationYears: null, note: 12, updatedAt: "2026-10-01T00:00:00.000Z" },
    sessions: [],
  }),
);
assert.equal(numberNoteFile.profile.note, "");

// 10. 보안 LOW 보강(U5): 쓰기 경로는 칩 이름을 40자로 자른다. 41자로 불러도 저장된 기록은 다시 읽힌다.
const longLabelClock = { now: 0 };
const longLabelPlay = createPlayLog("orientation", () => longLabelClock.now);
longLabelPlay.begin();
longLabelClock.now = 500;
longLabelPlay.mark("가".repeat(41), true);
const longLabelSession = longLabelPlay.finish(true, 1);
assert.equal(longLabelSession.trials[0].label.length, 40);
const longLabelRoundTrip = parseEvaluation(JSON.stringify(appendSession(emptyEvaluation(), longLabelSession)));
assert.equal(longLabelRoundTrip.sessions.length, 1);

// 11. 읽기 경로(U5): stroop·card-sort 시행도 rtMs와 correct를 검사한다. 어긋나면 세션을 버린다.
const typedFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: null,
    sessions: [
      { ...session(1, 0.5, "2026-10-01T00:00:00.000Z"), id: "stroop-rt-string", trials: [{ ...stroopTrial(true, true, 400), rtMs: "400" }] },
      { ...session(2, 0.5, "2026-10-02T00:00:00.000Z"), id: "stroop-correct-string", trials: [{ ...stroopTrial(true, true, 400), correct: "yes" }] },
      { ...oldCardSession, id: "card-rt-string", trials: [{ ...oldCardTrial, rtMs: "800" }] },
      { ...session(3, 0.5, "2026-10-03T00:00:00.000Z"), id: "stroop-ok" },
    ],
  }),
);
assert.deepEqual(
  typedFile.sessions.map((item) => item.id),
  ["stroop-ok"],
);

// 12. 읽기 경로(U5): 프로필은 다섯 필드만 복사한다. 알 수 없는 키는 저장되지 않는다.
const profileFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: { displayName: "김하루", birthYear: 1948, educationYears: 12, note: "메모", updatedAt: "2026-10-01T00:00:00.000Z", evil: 1 },
    sessions: [],
  }),
);
assert.deepEqual(profileFile.profile, {
  displayName: "김하루",
  birthYear: 1948,
  educationYears: 12,
  note: "메모",
  updatedAt: "2026-10-01T00:00:00.000Z",
});

// 13. 읽기 경로(U6): mode는 40자 이하, difficulty는 null 또는 40자 이하 문자열, senior는 boolean이다. 어긋나면 세션을 버린다.
const shapeFile = parseEvaluation(
  JSON.stringify({
    version: 1,
    profile: null,
    sessions: [
      { ...session(1, 0.5, "2026-10-01T00:00:00.000Z"), id: "mode-41", mode: "가".repeat(41) },
      { ...session(2, 0.5, "2026-10-02T00:00:00.000Z"), id: "mode-40", mode: "가".repeat(40) },
      { ...session(3, 0.5, "2026-10-03T00:00:00.000Z"), id: "difficulty-41", difficulty: "가".repeat(41) },
      { ...session(4, 0.5, "2026-10-04T00:00:00.000Z"), id: "difficulty-number", difficulty: 1 },
      { ...session(5, 0.5, "2026-10-05T00:00:00.000Z"), id: "difficulty-null", difficulty: null },
      { ...session(6, 0.5, "2026-10-06T00:00:00.000Z"), id: "senior-string", senior: "yes" },
    ],
  }),
);
assert.deepEqual(
  shapeFile.sessions.map((item) => item.id),
  ["mode-40", "difficulty-null"],
);

console.log("evaluation ok");
