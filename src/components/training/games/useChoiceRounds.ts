import { useEffect, useState } from "react";
import type { PracticeTask } from "../../../lib/evaluation";
import type { ChoiceRound } from "./rounds";
import { RIGHT_MS } from "./StageKit";
import { usePlayLog } from "./usePlayLog";

type Phase = "play" | "feedback" | "result";
type Pos<V> = {
  rounds: ChoiceRound<V>[];
  index: number;
  phase: Phase;
  picked: string | null;
  results: (boolean | null)[];
};

function start<V>(rounds: ChoiceRound<V>[]): Pos<V> {
  return { rounds, index: 0, phase: rounds.length > 0 ? "play" : "result", picked: null, results: [] };
}

// 다음 문항으로 간다. 마지막 문항 뒤는 결과 단계다.
function advance<V>(p: Pos<V>): Pos<V> {
  const index = p.index + 1;
  return { ...p, index, phase: index < p.rounds.length ? "play" : "result", picked: null };
}

export function useChoiceRounds<V>(task: PracticeTask, build: () => ChoiceRound<V>[]) {
  const [p, setP] = useState(() => start(build()));
  const log = usePlayLog(task);
  const round: ChoiceRound<V> | undefined = p.rounds[p.index];
  const hits = p.results.filter((x) => x === true).length;

  // 문항이 뜰 때마다 시계를 켜고, 결과 단계에 닿으면 한 판을 저장한다.
  useEffect(() => {
    if (p.phase === "play") log.begin();
  }, [p.phase, p.index, log]);
  useEffect(() => {
    if (p.phase === "result") log.save(true, hits);
  }, [p.phase, hits, log]);

  // 정답이면 1.5초 뒤 자동으로 넘긴다. 정리 함수가 언마운트와 다음 전환에서 타이머를 지운다.
  useEffect(() => {
    if (p.phase !== "feedback" || p.picked !== round?.answer) return;
    const id = setTimeout(() => setP((q) => (q.phase === "feedback" ? advance(q) : q)), RIGHT_MS);
    return () => clearTimeout(id);
  }, [p.phase, p.picked, round]);

  return {
    rounds: p.rounds,
    index: p.index,
    round,
    phase: p.phase,
    picked: p.picked,
    results: p.results,
    pick(value: string) {
      if (p.phase !== "play" || !round) return;
      log.mark(round.label, value === round.answer);
      setP((q) =>
        q.phase !== "play"
          ? q
          : { ...q, phase: "feedback", picked: value, results: [...q.results, value === q.rounds[q.index].answer] },
      );
    },
    say() {
      if (p.phase !== "play" || !round) return;
      log.mark(round.label, null);
      setP((q) => (q.phase !== "play" ? q : advance({ ...q, results: [...q.results, null] })));
    },
    next() {
      setP((q) => (q.phase === "feedback" ? advance(q) : q));
    },
    restart() {
      log.reset();
      const rounds = build();
      setP(start(rounds));
    },
    // 게임 중 그만: 응답이 하나라도 있으면 끝내지 않은 판으로 남긴다(finish가 0개면 저장하지 않음).
    quit() {
      log.save(false, hits);
    },
  };
}
