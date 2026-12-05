"use client";

import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { GAMES } from "./catalog";
import { numberRounds } from "./choiceRounds";
import { AnswerTile, CenterFeedback, GameHeader, PlayArea, ResultCard, StageShell } from "./StageKit";
import { useChoiceRounds } from "./useChoiceRounds";

const GAME = GAMES.find((g) => g.id === "numberConcepts")!;
const Q = "text-center text-[32px] leading-[1.25] font-black tracking-[-0.02em] break-keep short:text-[28px] wide:text-[40px]";
const CHIP = "grid size-[52px] place-items-center rounded-[14px] border-[3px] text-[26px] font-black";

export function NumberGame({ quizzes, onExit }: { quizzes: CognitiveQuiz[]; onExit: () => void }) {
  const g = useChoiceRounds("numberConcepts", () => numberRounds(quizzes));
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

  const seq = round.visual.seq;
  const scene = (
    <>
      <p className={Q}>{round.prompt}</p>
      {seq ? (
        <div className="flex max-w-[360px] flex-wrap justify-center gap-2">
          {seq.map((t, i) =>
            t === "?" ? (
              <b
                key={i}
                className={`${CHIP} ${answered ? "border-hj-ink bg-hj-right text-white" : "border-dashed border-[var(--gd)] bg-[var(--gs)] text-[var(--gd)]"}`}
              >
                {answered ? round.label : "?"}
              </b>
            ) : (
              <b key={i} className={`${CHIP} border-hj-ink bg-hj-tile`}>
                {t}
              </b>
            ),
          )}
        </div>
      ) : round.visual.badge ? (
        <span className="rounded-full border-[3px] border-hj-ink bg-[var(--g)] px-[22px] py-2.5 text-[30px] font-black text-white shadow-[0_5px_0_var(--color-hj-ink)]">
          {round.visual.badge}
        </span>
      ) : null}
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
      <span className="text-[44px] font-black tabular-nums short:text-[40px] wide:text-[60px]">{o.label}</span>
    </AnswerTile>
  ));

  return (
    <StageShell game={GAME}>
      <GameHeader game={GAME} done={g.index} total={g.rounds.length} rule={GAME.rule} onQuit={() => { g.quit(); onExit(); }} />
      <PlayArea layout="choice" scene={scene} feedback={feedback} answers={answers} />
    </StageShell>
  );
}
