// 공개 훈련 화면에서 REA로 확인한 과제 구성.
// 문장과 화면은 하루인지용으로 다시 썼고, 진단 검사가 아니다.

export type StroopColorName = "빨강" | "파랑" | "초록" | "노랑" | "보라" | "주황";

export type StroopDifficulty = "easy" | "medium" | "hard" | "expert";
export type StroopMode = "ink" | "word" | "match" | "switch" | "dual";
export type StroopRule = "ink" | "word" | "match";

export type CardRule = "shape" | "count" | "color";
export type CardMode = "A" | "B" | "C" | "D" | "E";
export type CardShape = "circle" | "star" | "square" | "cross";

export interface StroopSpec {
  colors: StroopColorName[];
  seconds: number | null;
  incongruentRate: number;
  trials: number;
  dualButtons: boolean;
}

export interface StroopChoice {
  label: StroopColorName;
  paint: StroopColorName;
}

export interface StroopTrial {
  word: StroopColorName;
  ink: StroopColorName;
  rule: StroopRule;
  choices: StroopChoice[];
  prompt: string;
}

export interface TrainingCard {
  shape: CardShape;
  color: StroopColorName;
  count: 1 | 2 | 3 | 4;
}

export interface CardSpec {
  trials: number;
  seconds: number | null;
  announced: boolean;
  switchEvery: number | null;
  switchAfterStreak: number | null;
}

export const STROOP_INK: Record<StroopColorName, string> = {
  빨강: "#dc2626",
  파랑: "#2563eb",
  초록: "#15803d",
  노랑: "#a16207",
  보라: "#7c3aed",
  주황: "#ea580c",
};

export const FOUR_COLORS: StroopColorName[] = ["빨강", "파랑", "초록", "노랑"];
export const SIX_COLORS: StroopColorName[] = ["빨강", "파랑", "초록", "노랑", "보라", "주황"];

export const STROOP_MODES: Array<{
  id: StroopMode;
  title: string;
  skill: string;
  summary: string;
  detail: string;
}> = [
  {
    id: "ink",
    title: "글자 색상 맞히기",
    skill: "기초 억제력",
    summary: "단어 뜻은 무시하고, 눈에 보이는 잉크색을 고릅니다.",
    detail: "익숙한 글자 읽기를 잠시 멈추고 색만 보는 연습입니다.",
  },
  {
    id: "word",
    title: "단어 의미 맞히기",
    skill: "선택적 주의",
    summary: "칠해진 색은 무시하고, 단어가 뜻하는 색을 고릅니다.",
    detail: "화려한 색에 끌리지 않고 글의 뜻에 머무는 연습입니다.",
  },
  {
    id: "match",
    title: "일치·불일치 판단하기",
    skill: "비교 판단력",
    summary: "뜻과 잉크색이 같으면 같아요, 다르면 달라요를 고릅니다.",
    detail: "두 가지만 비교하는 빠른 판단 연습입니다.",
  },
  {
    id: "switch",
    title: "규칙 바꾸기",
    skill: "인지적 유연성",
    summary: "지시가 가끔 바뀝니다. 색을 볼지 뜻을 볼지 확인하세요.",
    detail: "바뀐 지시에 바로 맞추는 전환 연습입니다.",
  },
  {
    id: "dual",
    title: "이중 간섭 챌린지",
    skill: "최고 난이도",
    summary: "가운데 단어와, 보기 글자의 방해색을 함께 무시합니다.",
    detail: "보기 단추에 칠해진 색이 아니라, 단추에 적힌 색 이름을 읽습니다.",
  },
];

export const STROOP_DIFFICULTIES: Array<{
  id: StroopDifficulty;
  title: string;
  detail: string;
}> = [
  { id: "easy", title: "쉬움", detail: "4색 · 20초 · 불일치 50%" },
  { id: "medium", title: "보통", detail: "4색 · 10초 · 불일치 60%" },
  { id: "hard", title: "어려움", detail: "6색 · 6초 · 불일치 70%" },
  { id: "expert", title: "전문가", detail: "6색 · 4초 · 불일치 80% · 보기 방해색" },
];

export const STROOP_QUESTION_COUNTS = [10, 15, 20, 30] as const;
export const CARD_PRACTICE_TRIALS = 3;

export const REFERENCE_CARDS: TrainingCard[] = [
  { shape: "circle", color: "빨강", count: 1 },
  { shape: "star", color: "초록", count: 2 },
  { shape: "square", color: "파랑", count: 3 },
  { shape: "cross", color: "노랑", count: 4 },
];

export const SHAPE_LABEL: Record<CardShape, string> = {
  circle: "원",
  star: "별",
  square: "네모",
  cross: "십자",
};

export const CARD_MODES: Array<{
  id: CardMode;
  title: string;
  level: string;
  summary: string;
}> = [
  {
    id: "A",
    title: "모양 맞히기",
    level: "1단계 쉬움",
    summary: "색과 개수는 무시하고 같은 모양을 찾습니다. 10문제, 시간제한 없음.",
  },
  {
    id: "B",
    title: "개수 맞히기",
    level: "2단계 보통",
    summary: "도형 개수가 같은 기준 카드를 고릅니다. 15문제, 문제당 20초.",
  },
  {
    id: "C",
    title: "색상 맞히기",
    level: "2단계 보통",
    summary: "빨강·초록·파랑·노랑 중 같은 색을 찾습니다. 15문제, 문제당 20초.",
  },
  {
    id: "D",
    title: "규칙 바꾸기",
    level: "3단계 어려움",
    summary: "3문제마다 분류 규칙이 바뀝니다. 20문제, 문제당 10초.",
  },
  {
    id: "E",
    title: "숨겨진 규칙 찾기",
    level: "4단계 전문가",
    summary: "규칙은 알려주지 않습니다. 6번 연속으로 맞히면 규칙이 조용히 바뀝니다. 20문제.",
  },
];

export const CARD_RULE_ORDER: CardRule[] = ["shape", "count", "color"];

export function stroopIncongruentRate(difficulty: StroopDifficulty): number {
  if (difficulty === "medium") return 0.6;
  if (difficulty === "hard") return 0.7;
  if (difficulty === "expert") return 0.8;
  return 0.5;
}

export function stroopSwitchRate(difficulty: StroopDifficulty): number {
  if (difficulty === "medium") return 0.45;
  if (difficulty === "hard") return 0.65;
  if (difficulty === "expert") return 0.8;
  return 0.3;
}

export function stroopSpec(difficulty: StroopDifficulty, senior: boolean, mode: StroopMode): StroopSpec {
  const hard = difficulty === "hard" || difficulty === "expert";
  const secondsByDifficulty: Record<StroopDifficulty, number> = {
    easy: 20,
    medium: 10,
    hard: 6,
    expert: 4,
  };
  return {
    colors: hard ? SIX_COLORS : FOUR_COLORS,
    seconds: senior ? 20 : secondsByDifficulty[difficulty],
    incongruentRate: stroopIncongruentRate(difficulty),
    trials: 15,
    dualButtons: mode === "dual" || difficulty === "expert",
  };
}

export function cardSpec(mode: CardMode): CardSpec {
  switch (mode) {
    case "A":
      return { trials: 10, seconds: null, announced: true, switchEvery: null, switchAfterStreak: null };
    case "B":
    case "C":
      return { trials: 15, seconds: 20, announced: true, switchEvery: null, switchAfterStreak: null };
    case "D":
      return { trials: 20, seconds: 10, announced: true, switchEvery: 3, switchAfterStreak: null };
    case "E":
      return { trials: 20, seconds: null, announced: false, switchEvery: null, switchAfterStreak: 6 };
  }
}

export function fixedRule(mode: CardMode): CardRule | null {
  if (mode === "A") return "shape";
  if (mode === "B") return "count";
  if (mode === "C") return "color";
  return null;
}

export function ruleAt(mode: CardMode, trialIndex: number, streakBefore: number, current: CardRule): CardRule {
  if (mode === "D") return CARD_RULE_ORDER[Math.floor(trialIndex / 3) % CARD_RULE_ORDER.length];
  if (mode === "E" && streakBefore >= 6) {
    return CARD_RULE_ORDER[(CARD_RULE_ORDER.indexOf(current) + 1) % CARD_RULE_ORDER.length];
  }
  if (mode === "A" || mode === "B" || mode === "C") return fixedRule(mode) as CardRule;
  return current;
}

export function rulePrompt(rule: CardRule, hidden: boolean): string {
  if (hidden) return "맞는 기준 카드를 골라 주세요. 맞으면 그 규칙을 유지하고, 틀리면 다른 규칙을 떠올려 보세요.";
  if (rule === "shape") return "같은 모양의 카드를 골라 주세요.";
  if (rule === "count") return "그림의 개수가 같은 카드를 찾아 주세요.";
  return "같은 색깔의 카드를 골라 주세요.";
}

export function stroopPoints(correct: boolean, streakBefore: number): { points: number; streak: number } {
  if (!correct) return { points: 0, streak: 0 };
  const streak = streakBefore + 1;
  let points = 10;
  if (streak === 3) points += 5;
  if (streak === 5) points += 10;
  return { points, streak };
}

export function cardPoints(correct: boolean, streakBefore: number): { points: number; streak: number } {
  if (!correct) return { points: 0, streak: 0 };
  const streak = streakBefore + 1;
  return { points: streak % 5 === 0 ? 20 : 10, streak };
}

export function suggestStroopDifficulty(
  current: StroopDifficulty,
  recent: Array<{ correct: boolean; rtMs: number }>,
  unlimitedTime: boolean,
): StroopDifficulty {
  if (recent.length < 10) return current;
  const last = recent.slice(-10);
  const correct = last.filter((item) => item.correct);
  const accuracy = correct.length / 10;
  const averageRt = correct.reduce((sum, item) => sum + item.rtMs, 0) / (correct.length || 1);
  if (accuracy >= 0.9 && (unlimitedTime || averageRt <= 3000)) {
    if (current === "easy") return "medium";
    if (current === "medium") return "hard";
    if (current === "hard") return "expert";
    return current;
  }
  if (accuracy < 0.6) {
    if (current === "expert") return "hard";
    if (current === "hard") return "medium";
    if (current === "medium") return "easy";
  }
  return current;
}

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] as T;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function otherColor(colors: readonly StroopColorName[], blocked: StroopColorName, random: () => number): StroopColorName {
  const pool = colors.filter((color) => color !== blocked);
  return pool.length > 0 ? pick(pool, random) : blocked;
}

export type StroopDrawState = {
  previousWord: StroopColorName | null;
  previousAnswer: string;
  liveRule: StroopRule;
};

export function freshStroopDrawState(): StroopDrawState {
  return { previousWord: null, previousAnswer: "", liveRule: "ink" };
}

function stroopPrompt(rule: StroopRule): string {
  if (rule === "ink") return "글자의 실제 색상을 골라 주세요.";
  if (rule === "word") return "단어의 뜻을 골라 주세요.";
  return "단어 뜻과 글자색이 같은지 골라 주세요.";
}

export function createStroopTrial(input: {
  colors: readonly StroopColorName[];
  mode: StroopMode;
  trialIndex: number;
  incongruentRate: number;
  dualButtons: boolean;
  difficulty?: StroopDifficulty;
  state?: StroopDrawState;
  random?: () => number;
}): StroopTrial {
  const random = input.random ?? Math.random;
  const colors = input.colors;
  const state = input.state ?? freshStroopDrawState();
  const difficulty = input.difficulty ?? "easy";
  let word: StroopColorName = colors[0];
  let ink: StroopColorName = colors[0];
  let rule: StroopRule = "ink";
  let answer = "";
  let attempts = 0;
  do {
    attempts += 1;
    const incongruent = random() < input.incongruentRate;
    word = state.previousWord === null ? pick(colors, random) : otherColor(colors, state.previousWord, random);
    ink = incongruent ? otherColor(colors, word, random) : word;
    if (input.mode === "word") rule = "word";
    else if (input.mode === "match") rule = "match";
    else if (input.mode === "ink") rule = "ink";
    else if (input.mode === "switch") {
      if (input.trialIndex === 0) state.liveRule = random() > 0.5 ? "ink" : "word";
      else if (random() < stroopSwitchRate(difficulty)) state.liveRule = state.liveRule === "ink" ? "word" : "ink";
      rule = state.liveRule;
    } else if (input.mode === "dual" && difficulty === "expert" && random() < 0.4) {
      state.liveRule = state.liveRule === "ink" ? "word" : "ink";
      rule = state.liveRule;
    } else {
      rule = "ink";
    }
    answer = rule === "match" ? (word === ink ? "같아요" : "달라요") : rule === "word" ? word : ink;
  } while (rule !== "match" && answer === state.previousAnswer && random() < 0.6 && attempts < 10);
  state.previousWord = word;
  state.previousAnswer = answer;
  const labels = rule === "match" ? [] : shuffle(colors, random);
  const choices: StroopChoice[] = labels.map((label) => ({
    label,
    paint: input.dualButtons ? otherColor(colors, label, random) : label,
  }));
  return { word, ink, rule, choices, prompt: stroopPrompt(rule) };
}

export function createStroopRound(input: {
  colors: readonly StroopColorName[];
  mode: StroopMode;
  difficulty: StroopDifficulty;
  trials: number;
  dualButtons: boolean;
  random?: () => number;
}): StroopTrial[] {
  const state = freshStroopDrawState();
  return Array.from({ length: input.trials }, (_, trialIndex) => createStroopTrial({
    colors: input.colors,
    mode: input.mode,
    trialIndex,
    incongruentRate: stroopIncongruentRate(input.difficulty),
    dualButtons: input.dualButtons,
    difficulty: input.difficulty,
    state,
    random: input.random,
  }));
}

export function stroopAnswer(trial: StroopTrial): StroopColorName | "같아요" | "달라요" {
  if (trial.rule === "match") return trial.word === trial.ink ? "같아요" : "달라요";
  return trial.rule === "ink" ? trial.ink : trial.word;
}

export function sameSortCard(left: TrainingCard, right: TrainingCard): boolean {
  return left.shape === right.shape && left.color === right.color && left.count === right.count;
}

export function createSortCard(random: () => number = Math.random, previous: TrainingCard | null = null): TrainingCard {
  let card = drawSortCard(random);
  for (let attempt = 0; attempt < 8 && previous && sameSortCard(card, previous); attempt += 1) {
    card = drawSortCard(random);
  }
  return card;
}

function drawSortCard(random: () => number): TrainingCard {
  const indexes = shuffle([0, 1, 2, 3], random);
  const shapeRef = REFERENCE_CARDS[indexes[0]];
  const colorRef = REFERENCE_CARDS[indexes[1]];
  const countRef = REFERENCE_CARDS[indexes[2]];
  return {
    shape: shapeRef.shape,
    color: colorRef.color,
    count: countRef.count,
  };
}

export function matchingReference(card: TrainingCard, rule: CardRule): number {
  return REFERENCE_CARDS.findIndex((reference) => {
    if (rule === "shape") return reference.shape === card.shape;
    if (rule === "count") return reference.count === card.count;
    return reference.color === card.color;
  });
}
