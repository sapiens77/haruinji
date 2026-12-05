"use client";

import { Fragment } from "react";
import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { GAMES } from "./catalog";
import { wordPairRounds } from "./choiceRounds";
import { AnswerTile, CenterFeedback, GameHeader, PlayArea, ResultCard, StageShell } from "./StageKit";
import { useChoiceRounds } from "./useChoiceRounds";

const GAME = GAMES.find((g) => g.id === "semanticAssociation")!;
const Q = "text-center text-[32px] leading-[1.25] font-black tracking-[-0.02em] break-keep short:text-[28px] wide:text-[40px]";
const PAIR = "flex flex-wrap items-center justify-center gap-2.5";
const EQ = "text-[34px] font-black text-[var(--gd)] short:text-[28px]";
// 360x640(short)에서 정답 카드까지 한 줄에 들어가게 줄인다. 쉬움 정답은 최대 4글자다.
const CARD = "rounded-[18px] border-[3px] border-hj-ink bg-hj-tile px-[18px] py-3 text-[34px] font-black shadow-[0_5px_0_var(--color-hj-ink)] short:px-3 short:py-2 short:text-[28px]";
const HOLE = "min-w-[2.4em] rounded-[18px] border-[3px] border-dashed border-[var(--gd)] bg-[var(--gs)] px-[18px] py-3 text-center text-[34px] font-black text-[var(--gd)] short:px-3 short:py-2 short:text-[28px]";
const FILLED = "rounded-[18px] border-[3px] border-hj-ink bg-hj-right px-[18px] py-3 text-[34px] font-black text-white shadow-[0_5px_0_var(--color-hj-ink)] short:px-3 short:py-2 short:text-[28px]";

export function WordPairGame({ quizzes, onExit }: { quizzes: CognitiveQuiz[]; onExit: () => void }) {
  const g = useChoiceRounds("semanticAssociation", () => wordPairRounds(quizzes));
  const round = g.round;

  if (g.phase === "result" || !round) {
    return (
      <ResultCard
        game={GAME}
        score={g.results.filter((x) => x === true).length}
        total={g.results.filter((x) => x !== null).length}
        chips={g.rounds.map((r, i) => ({ ok: g.results[i], label: r.label }))}
        onAgain={g.restart}
        onOther={onExit}
      />
    );
  }

  const answered = g.phase === "feedback";
  const ok = g.picked === round.answer;
  const toneOf = (value: string): "idle" | "right" | "wrong" | "off" => {
    if (!answered) return "idle";
    if (value === round.answer) return "right";
    return value === g.picked ? "wrong" : "off";
  };

  const hole = answered ? <b className={FILLED}>{round.label}</b> : <b className={HOLE}>?</b>;
  const v = round.visual;
  // 모양은 문항 종류마다 다르다: 유의어 ≈, 사슬 →, 범주 ↓. 글만 있는 문항은 질문만 보인다.
  const vis =
    v.kind === "syn" ? (
      <div className={PAIR}>
        <b className={CARD}>{v.word}</b>
        <span className={EQ}>≈</span>
        {hole}
      </div>
    ) : v.kind === "chain" ? (
      <div className={PAIR}>
        {v.chain.map((w, i) => (
          <Fragment key={i}>
            {i > 0 && <span className={EQ}>→</span>}
            {w === "?" ? hole : <b className={CARD}>{w}</b>}
          </Fragment>
        ))}
      </div>
    ) : v.kind === "cat" ? (
      <>
        <div className={PAIR}>
          {v.words.map((w, i) => (
            <b key={i} className={CARD}>
              {w}
            </b>
          ))}
        </div>
        <span className={EQ}>↓</span>
        {hole}
      </>
    ) : null;

  const scene = (
    <>
      {vis}
      <p className={Q}>{round.prompt}</p>
    </>
  );

  const feedback = answered ? (
    <CenterFeedback
      ok={ok}
      title={ok ? "맞았어요!" : "아쉬워요"}
      slabs={[
        { kind: "pick", label: "고른 답", value: round.options?.find((o) => o.value === g.picked)?.label },
        { kind: "answer", label: "정답", value: round.label },
      ]}
      onNext={g.next}
    />
  ) : undefined;

  const answers = round.options?.map((o) => (
    <AnswerTile key={o.value} state={toneOf(o.value)} onClick={() => g.pick(o.value)}>
      {o.label}
    </AnswerTile>
  ));

  return (
    <StageShell game={GAME}>
      <GameHeader game={GAME} done={g.index} total={g.rounds.length} rule={GAME.rule} onQuit={() => { g.quit(); onExit(); }} />
      <PlayArea layout="choice" scene={scene} feedback={feedback} answers={answers} />
    </StageShell>
  );
}
