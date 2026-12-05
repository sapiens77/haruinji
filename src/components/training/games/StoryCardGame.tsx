"use client";

import { Fragment, useEffect, useState } from "react";
import { Check, Mic } from "lucide-react";
import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { AnswerTile, GameHeader, PlayArea, ResultCard, StageShell, type ResultItem } from "./StageKit";
import { NoQuiz, gameOf } from "./RecallBoardGame";
import { storyRounds } from "./recallRounds";
import { usePlayLog } from "./usePlayLog";

// 결과 칩 이름: 빈칸 뒤는 줄이고 앞 14자만 쓴다.
const chipLabel = (prompt: string) => prompt.replace(/_{3,}.*$/, "…").slice(0, 14);

// __________ 빈칸을 밑줄 칸으로 바꾼다.
function withBlanks(prompt: string) {
  const parts = prompt.split(/_{3,}/);
  return parts.map((part, j) => (
    <Fragment key={j}>
      {part}
      {j < parts.length - 1 && (
        <span
          aria-label="빈칸"
          className="mx-[0.15em] inline-block h-[0.9em] w-[3em] border-b-[5px] border-[var(--g)]"
        />
      )}
    </Fragment>
  ));
}

export function StoryCardGame({ quizzes, onExit }: { quizzes: CognitiveQuiz[]; onExit: () => void }) {
  const [run, setRun] = useState(0);
  // 다시 하기는 세션을 새로 마운트해 카드를 새로 섞는다.
  return <StorySession key={run} quizzes={quizzes} onExit={onExit} onAgain={() => setRun((n) => n + 1)} />;
}

function StorySession({
  quizzes,
  onExit,
  onAgain,
}: {
  quizzes: CognitiveQuiz[];
  onExit: () => void;
  onAgain: () => void;
}) {
  const game = gameOf("selfExpression");
  const [rounds] = useState(() => storyRounds(quizzes));
  const [res, setRes] = useState<ResultItem[]>([]);
  const log = usePlayLog("selfExpression");
  const saidCount = res.filter((c) => c.said).length;
  const finished = rounds.length > 0 && res.length >= rounds.length;

  // 카드가 뜨면 시계를 켠다. 다 넘기면 한 판을 저장한다. 채점하지 않으므로 시행은 모두 correct: null이다.
  useEffect(() => {
    if (res.length < rounds.length) log.begin();
  }, [res.length, rounds.length, log]);
  useEffect(() => {
    if (finished) log.save(true, saidCount);
  }, [finished, saidCount, log]);

  if (rounds.length === 0) return <NoQuiz game={game} onExit={onExit} />;

  const i = res.length;
  if (i >= rounds.length) {
    return (
      <ResultCard
        game={game}
        score={res.filter((c) => c.said).length}
        total={null}
        chips={res}
        onAgain={onAgain}
        onOther={onExit}
      />
    );
  }

  const card = rounds[i];
  // 채점하지 않는다. 말했는지 여부와 카드 이름만 남기고, 말한 내용은 어디에도 저장하지 않는다.
  const answer = (said: boolean) => {
    log.mark(chipLabel(card.prompt), null);
    setRes((r) => (r.length === i ? [...r, { ok: null, said, label: chipLabel(card.prompt) }] : r));
  };

  return (
    <StageShell game={game}>
      <GameHeader
        game={game}
        done={i}
        total={rounds.length}
        rule={game.rule}
        onQuit={() => {
          log.save(false, saidCount);
          onExit();
        }}
      />
      <PlayArea
        layout="stack"
        scene={
          <>
            <div className="flex w-[calc(100%-12px)] max-w-[560px] -rotate-1 flex-col gap-2.5 rounded-[26px] border-[3px] border-hj-ink bg-hj-tile px-[22px] py-5 shadow-[0_8px_0_var(--color-hj-ink)] short:px-[18px] short:py-4">
              <span className="text-[18px] font-extrabold text-[var(--gd)]">이야기 {i + 1}</span>
              <p className="text-[32px] leading-[1.4] font-black break-keep short:text-[28px] wide:text-[40px]">
                {withBlanks(card.prompt)}
              </p>
              {card.hint && <p className="text-[20px] font-bold text-hj-muted">예: {card.hint}</p>}
            </div>
            <p className="flex items-center gap-2 text-[19px] font-extrabold text-[var(--gd)]">
              <Mic size={22} strokeWidth={2.5} aria-hidden />
              소리 내어 말해 보세요.
            </p>
            <p className="text-[20px] font-bold text-hj-muted">말한 내용은 저장하지 않아요.</p>
          </>
        }
        answers={[
          <AnswerTile key="said" state="go" onClick={() => answer(true)}>
            <Check size={28} strokeWidth={3} aria-hidden />
            다 말했어요
          </AnswerTile>,
          <AnswerTile key="skip" state="idle" onClick={() => answer(false)}>
            넘기기
          </AnswerTile>,
        ]}
        answerClass="grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
      />
    </StageShell>
  );
}
