"use client";

import { useEffect, useState } from "react";
import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { GAMES, type GameMeta } from "./catalog";
import { wordSearchRounds, type WordSearchRound } from "./boardRounds";
import { AnswerTile, CenterFeedback, GameHeader, PlayArea, ResultCard, RIGHT_MS, StageShell, type ResultItem } from "./StageKit";
import { usePlayLog } from "./usePlayLog";

const GAME = GAMES.find((g) => g.id === "selectiveAttention") as GameMeta;

type Play = {
  rounds: WordSearchRound[];
  index: number;
  found: number[];
  bad: number[];
  miss: number;
  wrong: number; // 방금 잘못 누른 칸. 없으면 -1이다. 이때 가운데 카드가 떠 있다.
  results: ResultItem[];
  phase: "play" | "cleared" | "result";
};

function start(quizzes: readonly CognitiveQuiz[]): Play {
  const rounds = wordSearchRounds(quizzes);
  return { rounds, index: 0, found: [], bad: [], miss: 0, wrong: -1, results: [], phase: rounds.length > 0 ? "play" : "result" };
}

// 다음 판으로 간다. 마지막 판 뒤는 결과다.
function advance(q: Play): Play {
  const index = q.index + 1;
  return { ...q, index, found: [], bad: [], phase: index < q.rounds.length ? "play" : "result" };
}

export function WordSearchGame({ quizzes, onExit }: { quizzes: CognitiveQuiz[]; onExit: () => void }) {
  const [st, setSt] = useState(() => start(quizzes));
  const log = usePlayLog("selectiveAttention");
  const score = st.results.filter((x) => x.ok).length;

  // 다 찾은 판은 1.5초 뒤 넘어간다. 정리 함수가 언마운트와 다음 전환에서 타이머를 지운다.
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
    if (st.wrong >= 0) log.hold();
    else log.resume();
  }, [st.wrong, log]);
  useEffect(() => {
    const last = st.results.at(-1);
    if (st.phase === "cleared" && last) log.mark(last.label, last.ok);
  }, [st.phase, st.results, log]);
  useEffect(() => {
    if (st.phase === "result") log.save(true, score);
  }, [st.phase, score, log]);

  function tap(i: number) {
    setSt((q) => {
      if (q.phase !== "play" || q.wrong >= 0 || q.found.includes(i) || q.bad.includes(i)) return q;
      const r = q.rounds[q.index];
      if (r.board[i] !== r.target) return { ...q, bad: [...q.bad, i], miss: q.miss + 1, wrong: i };
      const found = [...q.found, i];
      if (found.length < 3) return { ...q, found };
      return { ...q, found, phase: "cleared", results: [...q.results, { ok: q.bad.length === 0, label: r.target }] };
    });
  }

  const resume = () => setSt((q) => ({ ...q, wrong: -1 }));

  if (st.phase === "result") {
    return (
      <ResultCard
        game={GAME}
        score={st.results.filter((x) => x.ok).length}
        total={st.rounds.length}
        chips={st.results}
        extra={`잘못 누른 칸 ${st.miss}개`}
        onAgain={() => {
          log.reset();
          setSt(start(quizzes));
        }}
        onOther={onExit}
      />
    );
  }

  const round = st.rounds[st.index];
  const cleared = st.phase === "cleared";

  return (
    <StageShell game={GAME}>
      <GameHeader
        game={GAME}
        done={st.index}
        total={st.rounds.length}
        rule={GAME.rule}
        onQuit={() => {
          log.save(false, score);
          onExit();
        }}
      />
      <PlayArea
        layout="board"
        answerClass="grid-cols-3"
        scene={
          <>
            <div className="flex items-center gap-3.5 rounded-[20px] border-[3px] border-hj-ink bg-[var(--g)] px-5 py-2 text-white shadow-[0_5px_0_var(--color-hj-ink)] wide:flex-col wide:gap-1 wide:px-10 wide:py-[18px]">
              <span className="text-[18px] font-extrabold">찾을 낱말</span>
              <b className="text-[40px] font-black wide:text-[80px] wide:leading-[1.1]">{round.target}</b>
            </div>
            <p className="text-[20px] font-extrabold text-hj-muted wide:text-[26px]">
              찾은 칸 <b className="text-hj-ink tabular-nums">{st.found.length} / 3</b>
            </p>
          </>
        }
        feedback={
          cleared ? (
            <CenterFeedback ok title="다 찾았어요!" hint={st.bad.length ? `잘못 누른 칸 ${st.bad.length}개` : undefined} />
          ) : st.wrong >= 0 ? (
            <CenterFeedback
              ok={false}
              title="아쉬워요"
              slabs={[
                { kind: "pick", label: "누른 칸", value: round.board[st.wrong] },
                { kind: "answer", label: "찾을 낱말", value: round.target },
              ]}
              nextLabel="계속"
              onNext={resume}
            />
          ) : undefined
        }
        answers={round.board.map((word, i) => {
          const state = st.found.includes(i) ? "right" : st.bad.includes(i) ? "wrong" : cleared ? "off" : "idle";
          return (
            <AnswerTile key={i} board state={state} onClick={() => tap(i)}>
              {word}
            </AnswerTile>
          );
        })}
      />
    </StageShell>
  );
}
