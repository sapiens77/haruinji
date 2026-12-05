import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { shuffle } from "./rounds";

// 판 게임 데이터(순수 TS). 노드 테스트에서도 돌도록 React·JSX·@ 별칭을 쓰지 않는다.

export type WordSearchRound = { target: string; board: string[] };
export type ConnectRound = { tokens: string[]; order: string[]; pos: { x: number; y: number }[] };

type PictureQuiz = CognitiveQuiz & { options: string[] };

// 같은 낱말 찾기: 목표 3칸 + 방해 낱말 3개를 각 2칸씩 넣어 9칸 판을 만든다.
export function wordSearchRounds(quizzes: readonly CognitiveQuiz[], random: () => number = Math.random): WordSearchRound[] {
  const usable = quizzes.filter((q): q is PictureQuiz => q.type === "pictureSearch" && q.options !== undefined);
  return shuffle(usable, random)
    .slice(0, 5)
    .map((q) => {
      const target = String(q.answer);
      const ds = q.options.filter((o) => o !== target).slice(0, 3);
      return { target, board: shuffle([target, target, target, ds[0], ds[0], ds[1], ds[1], ds[2], ds[2]], random) };
    });
}

// 순서 잇기: 말을 3열 격자(4행은 말이 7개 넘을 때)의 서로 다른 칸에 흩어 놓는다.
// 칸 중심에서 조금씩 흔들고 12–88% 안에 가둔다. 흔들림은 칸 간격의 일부만 쓴다(x ±3%, y ±1.5%):
// 316x380px 판에서 서로 다른 열 중심은 86px 이상, 서로 다른 행 중심은 83px 이상 떨어진다(말 지름 68 + 8 이상).
export function connectRounds(quizzes: readonly CognitiveQuiz[], random: () => number = Math.random): ConnectRound[] {
  const usable = quizzes.filter((q) => q.prompt.includes(":") && String(q.answer).includes("→"));
  return shuffle(usable, random)
    .slice(0, 5)
    .map((q) => {
      const tokens = q.prompt.split(":")[1].split(",").map((s) => s.trim());
      const order = String(q.answer).split("→").map((s) => s.trim());
      const cols = 3;
      const rows = tokens.length > 6 ? 4 : 3;
      const cells = shuffle([...Array(cols * rows).keys()], random).slice(0, tokens.length);
      const clamp = (v: number) => Math.max(12, Math.min(88, v));
      const pos = cells.map((c) => ({
        x: clamp(((c % cols) + 0.5) / cols * 100 + (random() - 0.5) * 6),
        y: clamp((Math.floor(c / cols) + 0.5) / rows * 100 + (random() - 0.5) * 3),
      }));
      return { tokens, order, pos };
    });
}
