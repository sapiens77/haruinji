// Fisher–Yates 섞기. 원본은 바꾸지 않는다. random을 넘기면 결과를 재현할 수 있다.
export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// options가 null이면 말하기 문항이다(채점하지 않고 ok: null로 기록한다).
export type ChoiceRound<V = undefined> = {
  key: string;
  prompt: string;
  options: { value: string; label: string }[] | null;
  answer: string | null;
  label: string;
  visual: V;
};
