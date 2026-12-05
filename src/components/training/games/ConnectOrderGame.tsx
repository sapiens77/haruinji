"use client";

import { useEffect, useState } from "react";
import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { GAMES, type GameMeta } from "./catalog";
import { connectRounds, type ConnectRound } from "./boardRounds";
import { CenterFeedback, GameHeader, PlayArea, ResultCard, RIGHT_MS, StageShell, type ResultItem } from "./StageKit";
import { usePlayLog } from "./usePlayLog";

const GAME = GAMES.find((g) => g.id === "attentionSwitching") as GameMeta;
const ALT_RULE = "1, 가, 2, 나 차례로 번갈아 눌러 주세요.";

// 가운데 맞춤은 바깥 칸이 맡는다. 안쪽 버튼의 흔들림(translate 애니메이션)이 맞춤을 지우면 안 되기 때문이다.
// 눌림은 transform으로 준다. 배경과 그림자는 상태마다 따로 둔다(충돌 방지).
const CELL = "absolute -translate-x-1/2 -translate-y-1/2";
const NODE =
  "grid size-[76px] place-items-center rounded-full border-[3px] border-hj-ink text-[32px] font-black transition-[transform,box-shadow] duration-75 short:size-[68px] short:text-[28px] wide:size-24 wide:text-[40px]";
const NODE_STATE = {
  idle: "bg-hj-tile text-hj-ink shadow-[0_5px_0_var(--color-hj-ink)] active:shadow-[0_1px_0_var(--color-hj-ink)] active:[transform:translateY(4px)]",
  done: "bg-[var(--g)] text-white shadow-[0_1px_0_var(--color-hj-ink)] [transform:translateY(4px)]",
  bad: "bg-hj-wrong text-white shadow-[0_5px_0_var(--color-hj-ink)] animate-hj-shake",
} as const;

type Play = {
  rounds: ConnectRound[];
  index: number;
  k: number; // 다음에 이을 말의 순서(order 기준)
  bad: number; // 방금 잘못 누른 말의 위치. 없으면 -1이다. 이때 가운데 카드가 떠 있다.
  roundMiss: number;
  miss: number;
  hint: boolean;
  results: ResultItem[];
  phase: "play" | "cleared" | "result";
};

function start(quizzes: readonly CognitiveQuiz[]): Play {
  const rounds = connectRounds(quizzes);
  return { rounds, index: 0, k: 0, bad: -1, roundMiss: 0, miss: 0, hint: false, results: [], phase: rounds.length > 0 ? "play" : "result" };
}

// 다음 판으로 간다. 마지막 판 뒤는 결과다.
function advance(q: Play): Play {
  const index = q.index + 1;
  return { ...q, index, k: 0, roundMiss: 0, phase: index < q.rounds.length ? "play" : "result" };
}

export function ConnectOrderGame({ quizzes, onExit }: { quizzes: CognitiveQuiz[]; onExit: () => void }) {
  const [st, setSt] = useState(() => start(quizzes));
  const log = usePlayLog("attentionSwitching");
  const score = st.results.filter((x) => x.ok).length;

  // 다 이은 판은 1.5초 뒤 넘어간다. 정리 함수가 언마운트와 다음 전환에서 타이머를 지운다.
  useEffect(() => {
    if (st.phase !== "cleared") return;
    const id = setTimeout(() => setSt((q) => (q.phase === "cleared" ? advance(q) : q)), RIGHT_MS);
    return () => clearTimeout(id);
  }, [st.phase]);

  // 판이 뜨면 시계를 켠다. 틀림 카드가 떠 있는 동안은 멈춘다. 판이 끝나면 칩 하나를 시행으로 남긴다.
  useEffect(() => {
    if (st.phase === "play") log.begin();
  }, [st.phase, st.index, log]);
  useEffect(() => {
    if (st.bad >= 0) log.hold();
    else log.resume();
  }, [st.bad, log]);
  useEffect(() => {
    const last = st.results.at(-1);
    if (st.phase === "cleared" && last) log.mark(last.label, last.ok);
  }, [st.phase, st.results, log]);
  useEffect(() => {
    if (st.phase === "result") log.save(true, score);
  }, [st.phase, score, log]);

  function tap(i: number) {
    setSt((q) => {
      if (q.phase !== "play" || q.bad >= 0) return q;
      const r = q.rounds[q.index];
      if (r.tokens[i] !== r.order[q.k]) return { ...q, bad: i, miss: q.miss + 1, roundMiss: q.roundMiss + 1, hint: true };
      const k = q.k + 1;
      if (k < r.order.length) return { ...q, k, bad: -1, hint: false };
      const ok = q.roundMiss === 0;
      return { ...q, k, bad: -1, hint: false, phase: "cleared", results: [...q.results, { ok, label: ok ? "실수 없음" : `잘못 ${q.roundMiss}번` }] };
    });
  }

  const resume = () => setSt((q) => ({ ...q, bad: -1 }));

  if (st.phase === "result") {
    return (
      <ResultCard
        game={GAME}
        score={st.results.filter((x) => x.ok).length}
        total={st.rounds.length}
        chips={st.results}
        extra={`잘못 누른 수 ${st.miss}개`}
        onAgain={() => {
          log.reset();
          setSt(start(quizzes));
        }}
        onOther={onExit}
      />
    );
  }

  const round = st.rounds[st.index];
  const done = round.order.slice(0, st.k).map((t) => round.tokens.indexOf(t));
  const pts = done.map((i) => `${round.pos[i].x},${round.pos[i].y}`).join(" ");
  const path = round.order.slice(0, st.k).join(" → ") + (st.k < round.order.length ? `${st.k ? " → " : ""}?` : "");
  const rule = st.rounds.some((r) => /[가-힣]/.test(r.order.join(""))) ? ALT_RULE : GAME.rule;

  return (
    <StageShell game={GAME}>
      <GameHeader
        game={GAME}
        done={st.index}
        total={st.rounds.length}
        rule={rule}
        onQuit={() => {
          log.save(false, score);
          onExit();
        }}
      />
      <PlayArea
        layout="full"
        scene={
          <div className="relative w-full flex-1 min-h-0">
            <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <polyline
                points={pts}
                fill="none"
                stroke={GAME.gd}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {round.tokens.map((t, i) => {
              const isDone = done.includes(i);
              const state = isDone ? "done" : st.bad === i ? "bad" : "idle";
              return (
                <div key={i} className={CELL} style={{ left: `${round.pos[i].x}%`, top: `${round.pos[i].y}%` }}>
                  <button
                    type="button"
                    disabled={isDone}
                    onClick={() => tap(i)}
                    className={`${NODE} ${NODE_STATE[state]}`}
                  >
                    {t}
                  </button>
                </div>
              );
            })}
          </div>
        }
        feedback={
          st.phase === "cleared" ? (
            <CenterFeedback ok title="다 이었어요!" />
          ) : st.bad >= 0 ? (
            <CenterFeedback
              ok={false}
              title="아쉬워요"
              slabs={[
                { kind: "pick", label: "누른 것", value: round.tokens[st.bad] },
                { kind: "answer", label: "다음 차례", value: round.order[st.k] },
              ]}
              nextLabel="계속"
              onNext={resume}
            />
          ) : undefined
        }
        answers={
          <div className="flex min-h-16 items-center gap-2 overflow-hidden rounded-[18px] border-[3px] border-hj-ink bg-hj-tile px-3.5 py-2 text-[24px] font-black">
            <span className="shrink-0 text-[18px] font-extrabold text-hj-muted">이은 순서</span>
            <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap">{path}</span>
            {st.hint && (
              <span className="shrink-0 rounded-xl bg-hj-wrong-soft px-3 py-1 text-[19px] text-hj-wrong-deep">다음은 {round.order[st.k]}</span>
            )}
          </div>
        }
      />
    </StageShell>
  );
}
