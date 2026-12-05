import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { shuffle } from "./rounds";

export type RecallSet = { words: string[]; board: string[] };
export type StoryRound = { prompt: string; hint: string | null };

// 단어 기억: 단어 다섯 개가 든 문항 하나. 방해 단어 3개는 같은 난이도 다른 문항의 단어에서 실행 중에 뽑는다.
export function immediateRecallSet(quizzes: CognitiveQuiz[], random: () => number = Math.random): RecallSet | null {
  const usable = quizzes.filter((q) => !q.options && q.prompt.includes(" · "));
  const item = shuffle(usable, random)[0];
  if (!item) return null;
  const words = item.prompt.split(" · ").map((s) => s.trim());
  const pool = [...new Set(usable.flatMap((q) => q.prompt.split(" · ").map((s) => s.trim())))].filter(
    (w) => !words.includes(w),
  );
  return { words, board: shuffle([...words, ...shuffle(pool, random).slice(0, 3)], random) };
}

// 나중에 떠올리기: 보기 10개(정답 5 + 방해 5)는 은행 문항에 이미 들어 있다. 정답은 쉼표로 나눈다.
export function delayedRecallSet(quizzes: CognitiveQuiz[], random: () => number = Math.random): RecallSet | null {
  const item = shuffle(quizzes.filter((q) => q.type === "wordList" && q.options), random)[0];
  if (!item?.options) return null;
  const words = String(item.answer).split(",").map((s) => s.trim());
  return { words, board: shuffle(item.options.map(String), random) };
}

// 이야기 카드: 말하기 게임이라 "적어"(필기 지시)가 든 문항은 뺀다. 예시 답은 화면의 힌트로만 쓴다.
export function storyRounds(quizzes: CognitiveQuiz[], random: () => number = Math.random): StoryRound[] {
  return shuffle(
    quizzes.filter((q) => !q.prompt.includes("적어")),
    random,
  )
    .slice(0, 5)
    .map((q) => {
      const m = typeof q.answer === "string" ? q.answer.match(/예시\s*[:：]\s*([^(]+)/) : null;
      return { prompt: q.prompt, hint: m ? m[1].trim() : null };
    });
}
