"use client";

import { Check, Mic } from "lucide-react";
import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { GAMES } from "./catalog";
import { orientationRounds, type OrientationVisual } from "./choiceRounds";
import { AnswerTile, CenterFeedback, GameHeader, PlayArea, ResultCard, StageShell } from "./StageKit";
import { useChoiceRounds } from "./useChoiceRounds";

const GAME = GAMES.find((g) => g.id === "orientation")!;
const Q = "text-center text-[32px] leading-[1.25] font-black tracking-[-0.02em] break-keep short:text-[28px] wide:text-[40px]";
const SLOT = "inline-grid min-w-[1.5em] place-items-center rounded-[12px] px-[0.12em] leading-[1.15]";

type Fill = NonNullable<OrientationVisual["fill"]>;

// 달력 칸: 채운 칸은 값, 지금 묻는 칸은 강조된 점선 ?, 나머지는 흐린 점선 ?다.
function Slot({ value, now }: { value?: string; now: boolean }) {
  if (value != null) return <b className={`${SLOT} text-hj-ink`}>{value}</b>;
  const tone = now
    ? "border-[3px] border-dashed border-[var(--gd)] bg-[var(--gs)] text-[var(--gd)]"
    : "border-[3px] border-dashed border-hj-edge text-hj-muted";
  return <b className={`${SLOT} ${tone}`}>?</b>;
}

function Calendar({ filled, now }: { filled: Partial<Record<Fill, string>>; now?: Fill }) {
  const year = new Date().getFullYear();
  return (
    <div
      role="group"
      aria-label="오늘 달력"
      className="flex w-[min(300px,100%)] shrink-0 flex-col overflow-hidden rounded-[22px] border-[3px] border-hj-ink bg-hj-tile shadow-[0_6px_0_var(--color-hj-ink)] wide:w-[400px]"
    >
      <div className="relative flex h-11 items-center justify-center border-b-[3px] border-hj-ink bg-[var(--g)] text-[20px] font-black text-white short:h-[26px] short:text-[15px] wide:h-14 wide:text-[24px]">
        <i aria-hidden className="absolute top-1/2 left-3.5 -mt-1.5 size-3 rounded-full border-2 border-hj-ink bg-hj-stage short:-mt-[5px] short:size-2.5" />
        <i aria-hidden className="absolute top-1/2 right-3.5 -mt-1.5 size-3 rounded-full border-2 border-hj-ink bg-hj-stage short:-mt-[5px] short:size-2.5" />
        {year}년
      </div>
      <div className="flex flex-col items-center gap-2 px-2.5 pt-3 pb-3.5 short:gap-0.5 short:pt-1.5 short:pb-2">
        <div className="flex items-center gap-1 text-[40px] font-black short:text-[26px] wide:text-[60px]">
          <Slot value={filled.month} now={now === "month"} />
          <span>월</span>
          <Slot value={filled.day} now={now === "day"} />
          <span>일</span>
        </div>
        <div className="flex items-center gap-1 text-[30px] font-black short:text-[20px] wide:text-[42px]">
          <Slot value={filled.wd} now={now === "wd"} />
          <span>요일</span>
        </div>
        <div className="flex items-center gap-2 text-[24px] font-black short:text-[18px] wide:text-[32px]">
          <span className="text-[20px] text-hj-muted short:text-[16px]">지금은</span>
          <Slot value={filled.ap} now={now === "ap"} />
        </div>
      </div>
    </div>
  );
}

export function OrientationGame({ quizzes, onExit }: { quizzes: CognitiveQuiz[]; onExit: () => void }) {
  const g = useChoiceRounds("orientation", () => orientationRounds(quizzes));
  const round = g.round;

  if (g.phase === "result" || !round) {
    return (
      <ResultCard
        game={GAME}
        score={g.results.filter((x) => x === true).length}
        total={g.results.filter((x) => x !== null).length}
        chips={g.rounds.map((r, i) => ({ ok: g.results[i], said: r.options === null, label: r.label }))}
        onAgain={g.restart}
        onOther={onExit}
      />
    );
  }

  const answered = g.phase === "feedback";
  // 답한 칸은 맞든 틀리든 채운다. 피드백 중인 현재 칸도 채워서 보인다.
  const shown = answered ? g.index + 1 : g.index;
  const filled: Partial<Record<Fill, string>> = {};
  for (const r of g.rounds.slice(0, shown)) if (r.visual.fill) filled[r.visual.fill] = r.visual.fillValue;

  const toneOf = (value: string): "idle" | "right" | "wrong" | "off" => {
    if (!answered) return "idle";
    if (value === round.answer) return "right";
    return value === g.picked ? "wrong" : "off";
  };
  const ok = g.picked === round.answer;

  const scene = round.visual.last ? (
    <>
      <span className="inline-flex items-center gap-2 rounded-full bg-[var(--gs)] px-3.5 py-1.5 text-[18px] font-extrabold text-[var(--gd)]">
        <Check size={20} strokeWidth={3} aria-hidden />
        달력을 다 채웠어요 · 마지막 문제
      </span>
      <p className={Q}>{round.prompt}</p>
    </>
  ) : (
    <>
      <Calendar filled={filled} now={round.visual.fill} />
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

  const answers = round.options ? (
    round.options.map((o) => (
      <AnswerTile key={o.value} state={toneOf(o.value)} onClick={() => g.pick(o.value)}>
        {o.label}
      </AnswerTile>
    ))
  ) : (
    <AnswerTile state="go" onClick={g.say}>
      <Mic size={26} strokeWidth={3} aria-hidden />
      말로 답했어요
    </AnswerTile>
  );

  return (
    <StageShell game={GAME}>
      <GameHeader game={GAME} done={g.index} total={g.rounds.length} rule={GAME.rule} onQuit={() => { g.quit(); onExit(); }} />
      <PlayArea layout={round.options ? "choice" : "stack"} scene={scene} feedback={feedback} answers={answers} />
    </StageShell>
  );
}
