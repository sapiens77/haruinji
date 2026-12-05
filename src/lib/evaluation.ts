// 화면 훈련의 연습 기록. 진단 검사도, 논문의 절단점도 아니다.
// schema 1은 시행 원자료를 남긴다. 이후 지표는 이 원자료에서 다시 계산한다.

import type { CardRule, TrainingCard } from "./screenTraining";

export const EVALUATION_SCHEMA_VERSION = 1;
export const MAX_STORED_SESSIONS = 120;
export const BASELINE_SESSIONS = 3;
export const COMPARE_AFTER_SESSIONS = 6;
export const APP_ACCURACY_BAND = 0.05;
export const APP_INTERFERENCE_MS = 100;

export const APP_RULE_NOTE =
  "앞 3회와 최근 3회를 비교하는 기준(맞힌 비율 5%포인트, 스트룹 간섭 100ms, 카드 고집 비율 5%포인트)은 화면을 나누려고 앱이 정한 것입니다. 논문의 진단 절단점이 아닙니다.";

export function parseOptionalInteger(value: string): { ok: true; value: number | null } | { ok: false } {
  const trimmed = value.trim();
  if (trimmed === "") return { ok: true, value: null };
  if (!/^\d+$/.test(trimmed)) return { ok: false };
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? { ok: true, value: parsed } : { ok: false };
}

export const EVALUATION_SOURCES = [
  {
    id: "angel-2019",
    title: "Benefit of Practice of the Stroop Test in Young and Older Adults: Pattern of Gain and Impact of Educational Level",
    year: 2019,
    url: "https://www.tandfonline.com/doi/full/10.1080/0361073X.2019.1693013",
    usedFor:
      "같은 스트룹 과제를 반복한 횟수와 교육 연수를 남기는 이유입니다. 이 논문은 10회 연습 집단이 사전·사후만 본 집단보다 나아졌고, 교육 수준이 높은 노인의 이득이 더 컸다고 보고합니다. 그 설계를 이 앱의 진단 기준으로 바꾸지 않습니다.",
  },
  {
    id: "gajewski-2020",
    title: "Stroop task performance across the lifespan: High cognitive reserve in older age is associated with enhanced proactive and reactive interference control",
    year: 2020,
    url: "https://pubmed.ncbi.nlm.nih.gov/31805383/",
    usedFor:
      "일치 시행과 불일치 시행의 반응시간 차이, 정확도, 한 사람 안에서의 반응시간 흔들림을 남기는 이유입니다. 나이와 교육은 맥락으로만 저장합니다. 논문의 집단 구분을 이 앱의 상태 이름으로 쓰지 않습니다.",
  },
  {
    id: "paggetti-2024",
    title: "The efficacy of cognitive stimulation, cognitive training, and cognitive rehabilitation for people living with dementia",
    year: 2024,
    url: "https://link.springer.com/article/10.1007/s11357-024-01400-z",
    usedFor:
      "인지 자극과 인지 훈련은 이미 치매가 있는 사람을 돕는 개입이라는 문헌입니다. 하루인지 점수로 치매 여부를 가리키는 근거가 아닙니다.",
  },
] as const;

export type LearnerProfile = {
  displayName: string;
  birthYear: number | null;
  educationYears: number | null;
  note: string;
  updatedAt: string;
};

export type StroopTrialLog = {
  kind: "stroop";
  trialIndex: number;
  word: string;
  ink: string;
  rule: string;
  congruent: boolean;
  correct: boolean;
  timedOut: boolean;
  rtMs: number;
  response: string | null;
};

export type CardTrialLog = {
  kind: "card-sort";
  trialIndex: number;
  rule: CardRule;
  previousRule: CardRule | null;
  card: TrainingCard;
  chosenIndex: number | null;
  correctIndex: number;
  correct: boolean;
  timedOut: boolean;
  rtMs: number;
  perseverative: boolean;
  setLoss: boolean;
  otherError: boolean;
};

// 화면 놀이 8종은 결과 칩 하나를 시행 하나로 남긴다. 스트룹·카드는 기존 자세한 지표를 그대로 쓴다.
export type ItemTrialLog = {
  kind: "item";
  trialIndex: number;
  label: string; // 결과 칩 이름. 말한 내용은 넣지 않는다.
  correct: boolean | null; // null = 채점하지 않는 시행(말하기)
  timedOut: false; // 8종에는 시간 제한이 없다. 기존 지표 코드가 이 필드를 읽는다.
  rtMs: number; // 0 이상 정수
};

export type TrialLog = StroopTrialLog | CardTrialLog | ItemTrialLog;

// 순서와 이름은 catalog.ts GAMES와 같다(테스트로 묶음).
export const PRACTICE_TASKS = [
  { task: "stroop", name: "한글 스트룹", timeBasis: "글자가 뜬 뒤 답을 누를 때까지(멈춘 시간 뺌)" },
  { task: "card-sort", name: "카드 분류", timeBasis: "카드가 뜬 뒤 고를 때까지(멈춘 시간 뺌)" },
  { task: "orientation", name: "오늘 달력", timeBasis: "문제가 뜬 뒤 답을 누를 때까지" },
  { task: "selectiveAttention", name: "같은 낱말 찾기", timeBasis: "판이 뜬 뒤 다 찾을 때까지(틀림 안내 시간 뺌)" },
  { task: "memoryEncoding", name: "단어 기억", timeBasis: "고르기 화면이나 앞 단어 뒤부터 다음 단어를 고를 때까지" },
  { task: "numberConcepts", name: "숫자 맞히기", timeBasis: "문제가 뜬 뒤 답을 누를 때까지" },
  { task: "semanticAssociation", name: "낱말 짝", timeBasis: "문제가 뜬 뒤 답을 누를 때까지" },
  { task: "attentionSwitching", name: "순서 잇기", timeBasis: "판이 뜬 뒤 끝까지 이을 때까지(틀림 안내 시간 뺌)" },
  { task: "delayedRecall", name: "나중에 떠올리기", timeBasis: "고르기 화면이나 앞 단어 뒤부터 다음 단어를 고를 때까지" },
  { task: "selfExpression", name: "이야기 카드", timeBasis: "카드가 뜬 뒤 '다 말했어요'나 '넘기기'를 누를 때까지" },
] as const;

export type PracticeTask = (typeof PRACTICE_TASKS)[number]["task"];

export type PracticeSession = {
  id: string;
  task: PracticeTask;
  mode: string;
  difficulty: string | null;
  senior: boolean;
  startedAt: string;
  finishedAt: string;
  completed: boolean;
  score: number;
  trials: TrialLog[];
};

export type EvaluationFile = {
  version: typeof EVALUATION_SCHEMA_VERSION;
  profile: LearnerProfile | null;
  sessions: PracticeSession[];
};

export type SessionMetrics = {
  trials: number;
  accuracy: number | null;
  meanRtMs: number | null;
  rtSdMs: number | null;
  interferenceCostMs: number | null;
  perseverativeRate: number | null;
  setLossRate: number | null;
  timeoutCount: number;
};

export type PracticeStatusKind =
  | "no-sessions"
  | "collecting"
  | "baseline-only"
  | "practice-gain"
  | "recent-harder"
  | "stable"
  | "mixed"
  | "unscored";

export type PracticeStatus = {
  kind: PracticeStatusKind;
  task: PracticeTask | null;
  label: string;
  completedInCell: number;
  cellLabel: string | null;
  current: SessionMetrics | null;
  baseline: SessionMetrics | null;
  recent: SessionMetrics | null;
  sentences: string[];
  appRuleNote: string;
};

export function emptyEvaluation(): EvaluationFile {
  return { version: EVALUATION_SCHEMA_VERSION, profile: null, sessions: [] };
}

export function practiceSessionId(now: number = Date.now(), random: () => number = Math.random): string {
  return `sess-${now}-${Math.floor(random() * 1_000_000)}`;
}

export function classifyCardChoice(input: {
  card: TrainingCard;
  rule: CardRule;
  previousRule: CardRule | null;
  previousCorrect: boolean;
  chosenIndex: number | null;
  timedOut: boolean;
  match: (card: TrainingCard, rule: CardRule) => number;
}): Pick<CardTrialLog, "correctIndex" | "correct" | "perseverative" | "setLoss" | "otherError"> {
  const correctIndex = input.match(input.card, input.rule);
  const correct = !input.timedOut && input.chosenIndex === correctIndex;
  if (input.timedOut || input.chosenIndex === null || correct) {
    return { correctIndex, correct, perseverative: false, setLoss: false, otherError: false };
  }
  const ruleChanged = input.previousRule !== null && input.previousRule !== input.rule;
  const previousIndex = input.previousRule === null ? null : input.match(input.card, input.previousRule);
  const perseverative = ruleChanged && previousIndex === input.chosenIndex && previousIndex !== correctIndex;
  const matchesOtherRule = (["shape", "count", "color"] as CardRule[])
    .filter((rule) => rule !== input.rule)
    .some((rule) => input.match(input.card, rule) === input.chosenIndex);
  const setLoss = !ruleChanged && input.previousCorrect && matchesOtherRule;
  return {
    correctIndex,
    correct: false,
    perseverative,
    setLoss,
    otherError: !perseverative && !setLoss,
  };
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sampleSd(values: number[]): number | null {
  if (values.length < 2) return null;
  const avg = mean(values);
  if (avg === null) return null;
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function sessionMetrics(trials: TrialLog[]): SessionMetrics {
  const responded = trials.filter((trial) => !trial.timedOut);
  const graded = trials.filter((trial) => trial.correct !== null);
  const stroop = trials.filter((trial): trial is StroopTrialLog => trial.kind === "stroop");
  const cards = trials.filter((trial): trial is CardTrialLog => trial.kind === "card-sort");
  const congruent = stroop.filter((trial) => !trial.timedOut && trial.congruent);
  const incongruent = stroop.filter((trial) => !trial.timedOut && !trial.congruent);
  const congruentMean = mean(congruent.map((trial) => trial.rtMs));
  const incongruentMean = mean(incongruent.map((trial) => trial.rtMs));
  const switchOpportunities = cards.filter((trial, index) => index > 0 && trial.previousRule !== null && trial.previousRule !== trial.rule);
  const maintainOpportunities = cards.filter((trial, index) => {
    if (index === 0) return false;
    const previous = cards[index - 1];
    return previous.correct && trial.previousRule === trial.rule;
  });
  const perseverativeCount = switchOpportunities.filter((trial) => trial.perseverative).length;
  const setLossCount = maintainOpportunities.filter((trial) => trial.setLoss).length;
  return {
    trials: trials.length,
    accuracy: graded.length === 0 ? null : graded.filter((trial) => trial.correct).length / graded.length,
    meanRtMs: mean(responded.map((trial) => trial.rtMs)),
    rtSdMs: sampleSd(responded.map((trial) => trial.rtMs)),
    interferenceCostMs: congruentMean === null || incongruentMean === null ? null : incongruentMean - congruentMean,
    perseverativeRate: switchOpportunities.length === 0 ? null : perseverativeCount / switchOpportunities.length,
    setLossRate: maintainOpportunities.length === 0 ? null : setLossCount / maintainOpportunities.length,
    timeoutCount: trials.filter((trial) => trial.timedOut).length,
  };
}

function pooled(sessions: PracticeSession[]): SessionMetrics {
  return sessionMetrics(sessions.flatMap((session) => session.trials));
}

function sameCell(session: PracticeSession, cell: PracticeSession): boolean {
  return session.task === cell.task && session.mode === cell.mode && session.difficulty === cell.difficulty && session.senior === cell.senior;
}

function cellLabel(session: PracticeSession): string {
  const task = practiceTaskName(session.task);
  const mode = session.mode ? ` · ${session.mode}` : "";
  const difficulty = session.difficulty ? ` · ${session.difficulty}` : "";
  const senior = session.senior ? " · 시니어" : "";
  return `${task}${mode}${difficulty}${senior}`;
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function percentText(value: number | null): string {
  return value === null ? "채점 없음" : percent(value);
}

export function practiceTaskName(task: PracticeTask): string {
  return PRACTICE_TASKS.find((entry) => entry.task === task)?.name ?? task;
}

function ms(value: number): string {
  return `${Math.round(value)}ms`;
}

const LABELS: Record<PracticeStatusKind, string> = {
  "no-sessions": "아직 완료한 연습이 없습니다",
  collecting: "내 기준선을 모으는 중",
  "baseline-only": "내 기준선만 있습니다",
  "practice-gain": "최근 기록이 앞 기록보다 나음",
  "recent-harder": "최근 기록이 앞 기록보다 어려워 보임",
  stable: "최근 기록이 앞 기록과 비슷함",
  mixed: "지표가 서로 다른 방향",
  unscored: "채점하지 않는 놀이라 앞뒤를 비교하지 않습니다",
};

export function buildPracticeStatus(file: EvaluationFile): PracticeStatus {
  const completed = file.sessions.filter((session) => session.completed && session.trials.length > 0);
  const base = {
    appRuleNote: APP_RULE_NOTE,
    current: null,
    baseline: null,
    recent: null,
    cellLabel: null,
    completedInCell: 0,
  };
  if (completed.length === 0) {
    return {
      ...base,
      task: null,
      kind: "no-sessions",
      label: LABELS["no-sessions"],
      sentences: [
        "화면 놀이를 끝까지 마치면 이 기록이 쌓입니다.",
        "이 화면은 연습 기록입니다. 치매나 인지장애를 진단하지 않습니다.",
      ],
    };
  }
  const last = [...completed].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt)).at(-1)!;
  const cell = completed.filter((session) => sameCell(session, last)).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const current = sessionMetrics(last.trials);
  const graded = current.accuracy === null ? "채점하지 않는 놀이입니다" : `맞힌 비율 ${percent(current.accuracy)}`;
  const timeout = last.task === "stroop" || last.task === "card-sort" ? `, 시간 초과 ${current.timeoutCount}번` : "";
  const sentences = [
    `방금 본 기록은 ${cellLabel(last)}입니다. ${graded}${timeout}.`,
    "이 화면은 연습 기록입니다. 치매나 인지장애를 진단하지 않습니다.",
  ];
  if (current.interferenceCostMs !== null) {
    sentences.push(`이번 스트룹의 간섭 비용(불일치 반응시간 − 일치 반응시간)은 ${ms(current.interferenceCostMs)}입니다.`);
  }
  if (current.perseverativeRate !== null) {
    sentences.push(`규칙이 바뀐 문제 중 이전 규칙 카드를 고른 비율은 ${percent(current.perseverativeRate)}입니다. 이 태그는 검사 매뉴얼 점수가 아니라 앱 표시입니다.`);
  }
  if (file.profile?.educationYears === null || !file.profile) {
    sentences.push("교육 연수가 비어 있습니다. 연습 이득을 나중에 볼 때 빠지는 맥락입니다. 상태 이름에는 쓰지 않습니다.");
  }
  if (file.profile?.birthYear) {
    sentences.push(`출생 연도 ${file.profile.birthYear}는 맥락으로만 보여 줍니다. 나이로 상태를 나누지 않습니다.`);
  }
  if (current.accuracy === null) {
    return {
      ...base,
      task: last.task,
      kind: "unscored",
      label: LABELS.unscored,
      completedInCell: cell.length,
      cellLabel: cellLabel(last),
      current,
      sentences,
    };
  }
  if (cell.length < BASELINE_SESSIONS) {
    sentences.push(`같은 방식 ${cell.length}회입니다. 내 앞 3회가 모여야 기준선이라고 부릅니다.`);
    return {
      ...base,
      task: last.task,
      kind: "collecting",
      label: LABELS.collecting,
      completedInCell: cell.length,
      cellLabel: cellLabel(last),
      current,
      sentences,
    };
  }
  if (cell.length < COMPARE_AFTER_SESSIONS) {
    sentences.push(`같은 방식 ${cell.length}회입니다. 6회가 쌓이면 앞 3회와 최근 3회를 겹치지 않게 비교합니다. 지금은 변화라고 말하지 않습니다.`);
    return {
      ...base,
      task: last.task,
      kind: "baseline-only",
      label: LABELS["baseline-only"],
      completedInCell: cell.length,
      cellLabel: cellLabel(last),
      current,
      baseline: pooled(cell.slice(0, BASELINE_SESSIONS)),
      sentences,
    };
  }
  const baseline = pooled(cell.slice(0, BASELINE_SESSIONS));
  const recent = pooled(cell.slice(-BASELINE_SESSIONS));
  const signals: Array<"gain" | "harder"> = [];
  if (baseline.accuracy !== null && recent.accuracy !== null) {
    const accuracyDelta = recent.accuracy - baseline.accuracy;
    if (accuracyDelta >= APP_ACCURACY_BAND) signals.push("gain");
    if (accuracyDelta <= -APP_ACCURACY_BAND) signals.push("harder");
  }
  if (baseline.interferenceCostMs !== null && recent.interferenceCostMs !== null) {
    const delta = recent.interferenceCostMs - baseline.interferenceCostMs;
    if (delta <= -APP_INTERFERENCE_MS) signals.push("gain");
    if (delta >= APP_INTERFERENCE_MS) signals.push("harder");
  }
  if (baseline.perseverativeRate !== null && recent.perseverativeRate !== null) {
    const delta = recent.perseverativeRate - baseline.perseverativeRate;
    if (delta <= -APP_ACCURACY_BAND) signals.push("gain");
    if (delta >= APP_ACCURACY_BAND) signals.push("harder");
  }
  const gain = signals.includes("gain");
  const harder = signals.includes("harder");
  let kind: PracticeStatusKind = "stable";
  if (gain && harder) kind = "mixed";
  else if (gain) kind = "practice-gain";
  else if (harder) kind = "recent-harder";
  sentences.push(
    `같은 방식 ${cell.length}회 중 앞 3회 맞힌 비율 ${percentText(baseline.accuracy)}, 최근 3회 ${percentText(recent.accuracy)}. ${LABELS[kind]}.`,
  );
  return {
    ...base,
    task: last.task,
    kind,
    label: LABELS[kind],
    completedInCell: cell.length,
    cellLabel: cellLabel(last),
    current,
    baseline,
    recent,
    sentences,
  };
}

export function appendSession(file: EvaluationFile, session: PracticeSession): EvaluationFile {
  // 보관 상한은 과제별이다. 파일은 추가된 순서대로 쌓이므로 같은 과제의 앞에서부터 뺀다.
  let overflow = file.sessions.filter((item) => item.task === session.task).length + 1 - MAX_STORED_SESSIONS;
  const sessions = [...file.sessions, session].filter((item) => {
    if (item.task !== session.task || overflow <= 0) return true;
    overflow -= 1;
    return false;
  });
  return { ...file, sessions };
}

function isTrial(value: unknown): value is TrialLog {
  if (!value || typeof value !== "object") return false;
  const trial = value as { kind?: unknown; label?: unknown; correct?: unknown; rtMs?: unknown };
  const timeOk = typeof trial.rtMs === "number" && Number.isFinite(trial.rtMs) && trial.rtMs >= 0;
  const correctOk = typeof trial.correct === "boolean" || trial.correct === null;
  if (trial.kind === "stroop" || trial.kind === "card-sort") return timeOk && correctOk;
  return (
    trial.kind === "item" &&
    typeof trial.label === "string" &&
    trial.label.length <= 40 &&
    correctOk &&
    timeOk
  );
}

function isSession(value: unknown): value is PracticeSession {
  if (!value || typeof value !== "object") return false;
  const session = value as PracticeSession;
  return (
    PRACTICE_TASKS.some((entry) => entry.task === session.task) &&
    typeof session.completed === "boolean" &&
    typeof session.id === "string" &&
    typeof session.mode === "string" &&
    session.mode.length <= 40 &&
    (session.difficulty === null || (typeof session.difficulty === "string" && session.difficulty.length <= 40)) &&
    typeof session.senior === "boolean" &&
    typeof session.finishedAt === "string" &&
    typeof session.score === "number" &&
    Number.isFinite(session.score) &&
    Array.isArray(session.trials) &&
    session.trials.every(isTrial)
  );
}

export function parseEvaluation(raw: string): EvaluationFile {
  try {
    const parsed = JSON.parse(raw) as Partial<EvaluationFile>;
    if (parsed.version !== EVALUATION_SCHEMA_VERSION) return emptyEvaluation();
    const profile =
      parsed.profile && typeof parsed.profile.displayName === "string"
        ? {
            displayName: parsed.profile.displayName,
            birthYear: parsed.profile.birthYear,
            educationYears: parsed.profile.educationYears,
            note: typeof parsed.profile.note === "string" ? parsed.profile.note.slice(0, 200) : "",
            updatedAt: parsed.profile.updatedAt,
          }
        : null;
    const sessions = Array.isArray(parsed.sessions) ? parsed.sessions.filter(isSession) : [];
    return { version: EVALUATION_SCHEMA_VERSION, profile, sessions };
  } catch {
    return emptyEvaluation();
  }
}

export function statusMentionsDiagnosis(status: PracticeStatus): boolean {
  const text = `${status.label}\n${status.sentences.join("\n")}\n${status.appRuleNote}`;
  return /경도인지장애|MCI|치매입니다|치매로|정상입니다|환자|진단됨|진단합니다/.test(text);
}

export type TaskSummary = {
  task: PracticeTask;
  name: string;
  timeBasis: string;
  completed: number;
  quit: number;
  last: SessionMetrics | null;
  lastFinishedAt: string | null;
};

// 놀이 10종을 PRACTICE_TASKS 순서대로. last는 가장 최근에 끝낸 판의 지표다.
export function summarizeByTask(file: EvaluationFile): TaskSummary[] {
  return PRACTICE_TASKS.map((entry) => {
    const mine = file.sessions.filter((session) => session.task === entry.task);
    const finished = mine
      .filter((session) => session.completed)
      .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
    const lastSession = finished.at(-1) ?? null;
    return {
      task: entry.task,
      name: entry.name,
      timeBasis: entry.timeBasis,
      completed: finished.length,
      quit: mine.filter((session) => !session.completed).length,
      last: lastSession === null ? null : sessionMetrics(lastSession.trials),
      lastFinishedAt: lastSession?.finishedAt ?? null,
    };
  });
}

// 화면 놀이 한 판의 시행을 모은다. now는 시계(테스트에서 가짜 시계를 넣는다). React·localStorage 없음.
export function createPlayLog(task: PracticeTask, now: () => number = Date.now) {
  let startedAt: number | null = null;
  let turnStart: number | null = null;
  let heldSince: number | null = null;
  let heldMs = 0;
  let trials: ItemTrialLog[] = [];
  let finished = false;
  return {
    begin() {
      const at = now();
      startedAt ??= at;
      turnStart = at;
      heldSince = null;
      heldMs = 0;
    },
    hold() {
      heldSince ??= now();
    },
    resume() {
      if (heldSince === null) return;
      heldMs += now() - heldSince;
      heldSince = null;
    },
    mark(label: string, correct: boolean | null) {
      const at = now();
      if (heldSince !== null) {
        heldMs += at - heldSince;
        heldSince = null;
      }
      const start = turnStart ?? at;
      startedAt ??= start;
      trials = [
        ...trials,
        {
          kind: "item",
          trialIndex: trials.length,
          label: label.slice(0, 40), // 읽기 경로(isTrial)가 40자 넘는 이름의 세션을 버리므로 저장 전에 자른다.
          correct,
          timedOut: false,
          rtMs: Math.max(0, Math.round(at - start - heldMs)),
        },
      ];
    },
    finish(completed: boolean, score: number): PracticeSession | null {
      if (finished || trials.length === 0 || startedAt === null) return null;
      finished = true;
      return {
        id: practiceSessionId(),
        task,
        mode: "",
        difficulty: null,
        senior: false,
        startedAt: new Date(startedAt).toISOString(),
        finishedAt: new Date(now()).toISOString(),
        completed,
        score,
        trials: [...trials],
      };
    },
    reset() {
      startedAt = null;
      turnStart = null;
      heldSince = null;
      heldMs = 0;
      trials = [];
      finished = false;
    },
  };
}
