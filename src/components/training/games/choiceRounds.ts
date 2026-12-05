// 객관식 3종(오늘 달력·숫자 맞히기·낱말 짝)의 문항 만들기. 순수 함수라서 노드 테스트가 직접 부른다.
// React를 가져오지 않는다. 타입은 import type으로만 가져온다(노드 strip-types 규칙).
import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import type { ChoiceRound } from "./rounds";
import { shuffle } from "./rounds";

// 낡은 문항: 날짜·요일. 오늘 달력은 기기 시계로 대신한다.
export const STALE_ORIENTATION = ["ori_e1", "ori_e2", "ori_e3", "ori_m1", "ori_m2"];

const WD = ["일", "월", "화", "수", "목", "금", "토"];

export type OrientationVisual = { fill?: "month" | "day" | "wd" | "ap"; fillValue?: string; last?: boolean };

// 달력 네 칸(월·일·요일·오전오후)과 마지막 은행 문항 한 개.
export function orientationRounds(
  quizzes: CognitiveQuiz[],
  now = new Date(),
  random = Math.random,
): ChoiceRound<OrientationVisual>[] {
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const wd = now.getDay();
  const dim = new Date(now.getFullYear(), m, 0).getDate();
  const ap = now.getHours() < 12 ? "오전" : "오후";
  const months = [m, (m % 12) + 1, ((m + 10) % 12) + 1, ((m + 5) % 12) + 1]; // 이번 달, 다음 달, 지난달, 반년 뒤
  const days = [d, ...[d - 1, d + 1, d - 7, d + 7, d - 14, d + 14].filter((v) => v >= 1 && v <= dim)].slice(0, 4);
  const wds = [wd, (wd + 6) % 7, (wd + 1) % 7, (wd + 3) % 7];

  const r1: ChoiceRound<OrientationVisual> = {
    key: "month",
    prompt: "지금은 몇 월인가요?",
    options: shuffle(months, random).map((v) => ({ value: `${v}`, label: `${v}월` })),
    answer: `${m}`,
    label: `${m}월`,
    visual: { fill: "month", fillValue: `${m}` },
  };
  const r2: ChoiceRound<OrientationVisual> = {
    key: "day",
    prompt: "오늘은 며칠인가요?",
    options: shuffle(days, random).map((v) => ({ value: `${v}`, label: `${v}일` })),
    answer: `${d}`,
    label: `${d}일`,
    visual: { fill: "day", fillValue: `${d}` },
  };
  const r3: ChoiceRound<OrientationVisual> = {
    key: "wd",
    prompt: "오늘은 무슨 요일인가요?",
    options: shuffle(wds, random).map((v) => ({ value: WD[v], label: `${WD[v]}요일` })),
    answer: WD[wd],
    label: `${WD[wd]}요일`,
    visual: { fill: "wd", fillValue: WD[wd] },
  };
  const r4: ChoiceRound<OrientationVisual> = {
    key: "ap",
    prompt: "지금은 오전인가요, 오후인가요?",
    options: [
      { value: "오전", label: "오전" },
      { value: "오후", label: "오후" },
    ],
    answer: ap,
    label: ap,
    visual: { fill: "ap", fillValue: ap },
  };

  // shortcut: 문제은행이 비면 b가 undefined가 된다. easy 문항은 항상 있으니 빈 목록 처리는 생략.
  const b = shuffle(quizzes.filter((q) => !STALE_ORIENTATION.includes(q.id)), random)[0];
  const last: ChoiceRound<OrientationVisual> = b.options
    ? {
        key: b.id,
        prompt: b.prompt,
        options: shuffle(b.options, random).map((v) => ({ value: `${v}`, label: `${v}` })),
        answer: `${b.answer}`,
        label: `${b.answer}`,
        visual: { last: true },
      }
    : { key: b.id, prompt: b.prompt, options: null, answer: null, label: "말로 답함", visual: { last: true } }; // 말하기 문항: 채점 안 함

  return [r1, r2, r3, r4, last];
}

// 보기가 있는 문항만 고른다. 타입 가드로 options를 string[]로 좁힌다.
type WithOptions = CognitiveQuiz & { options: string[] };
const withOptions = (qs: CognitiveQuiz[]) => qs.filter((q): q is WithOptions => Array.isArray(q.options));

type NumberVisual = { seq: string[] | null; badge: string | null };

// 숫자 문항: 빈칸 수열이나 짝수·큰 수 질문. 보기는 섞는다.
export function numberRounds(quizzes: CognitiveQuiz[], random = Math.random): ChoiceRound<NumberVisual>[] {
  return shuffle(withOptions(quizzes), random)
    .slice(0, 5)
    .map((q): ChoiceRound<NumberVisual> => {
      const [line1, line2] = q.prompt.split("\n");
      const gt = q.prompt.match(/(\d+)보다 큰/);
      return {
        key: q.id,
        prompt: line1,
        options: shuffle(q.options, random).map((o) => ({ value: `${o}`, label: `${o}` })),
        answer: `${q.answer}`,
        label: `${q.answer}`,
        visual: {
          seq: line2 ? line2.split(", ") : null,
          badge: q.type === "even-number" ? "짝수" : gt ? `${gt[1]}보다 큰 수` : null,
        },
      };
    });
}

type WordPairVisual =
  | { kind: "syn"; word: string }
  | { kind: "chain"; chain: string[] }
  | { kind: "cat"; words: string[] }
  | { kind: "text" };

// 낱말 짝: 모양(유의어·사슬·범주·글)을 나눠 그린다. 은행에서는 정답이 항상 첫 보기이므로 보기를 섞는다.
export function wordPairRounds(quizzes: CognitiveQuiz[], random = Math.random): ChoiceRound<WordPairVisual>[] {
  return shuffle(withOptions(quizzes), random)
    .slice(0, 5)
    .map((q): ChoiceRound<WordPairVisual> => {
      const base = {
        key: q.id,
        answer: `${q.answer}`,
        label: `${q.answer}`,
        options: shuffle(q.options, random).map((o) => ({ value: o, label: o })),
      };
      const syn = q.prompt.match(/'([^']+)'와/);
      if (syn) return { ...base, prompt: q.prompt, visual: { kind: "syn", word: syn[1] } };
      if (q.prompt.includes("→")) {
        const chain = q.prompt.slice(q.prompt.lastIndexOf("는? ") + 3).split(" → ");
        return { ...base, prompt: "사슬의 빈칸에 알맞은 낱말은?", visual: { kind: "chain", chain } };
      }
      const cat = q.prompt.match(/^(.+?)[은는] 어떤 범주/); // 받침 있는 낱말은 '은'이 붙는다
      if (cat) return { ...base, prompt: "이 낱말들을 묶는 이름은?", visual: { kind: "cat", words: cat[1].split(", ") } };
      return { ...base, prompt: q.prompt, visual: { kind: "text" } };
    });
}
