"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BookOpen } from "lucide-react";
import type { CognitiveQuiz } from "../../../lib/cognitiveBank";
import { GAMES, type GameId, type GameMeta } from "./catalog";
import { AnswerTile, BigButton, CenterFeedback, GameHeader, PlayArea, ResultCard, RIGHT_MS, StageShell, type ResultItem } from "./StageKit";
import { delayedRecallSet, immediateRecallSet } from "./recallRounds";
import { usePlayLog } from "./usePlayLog";

// HANDOFF §3: 단어 기억은 단어당 2.2초, 나중에 떠올리기는 외우기 5초 뒤 버튼, 쉬기는 15초(남은 5초부터 버튼).
const WORD_MS = 2200;
const STUDY_WAIT_MS = 5000;
const REST_SECONDS = 15;
const REST_ENABLE_AT = 5;

type Mode = "immediate" | "delayed";
type Phase = "study" | "rest" | "recall" | "result";
type TileState = "idle" | "right" | "wrong" | "off" | "missed";
type Screen = {
  rule: string;
  layout: "stack" | "board";
  scene: ReactNode;
  answers: ReactNode;
  answerClass?: string;
  feedback?: ReactNode;
};

export function gameOf(id: GameId): GameMeta {
  const g = GAMES.find((x) => x.id === id);
  if (!g) throw new Error(`게임 정보가 없어요: ${id}`);
  return g;
}

export function NoQuiz({ game, onExit }: { game: GameMeta; onExit: () => void }) {
  return (
    <StageShell game={game}>
      <PlayArea
        layout="stack"
        scene={<p className="text-center text-[32px] leading-[1.25] font-black break-keep">준비된 문제가 없어요</p>}
        answers={
          <BigButton variant="alt" onClick={onExit}>
            나가기
          </BigButton>
        }
      />
    </StageShell>
  );
}

export function RecallBoardGame({ mode, quizzes, onExit }: { mode: Mode; quizzes: CognitiveQuiz[]; onExit: () => void }) {
  const [run, setRun] = useState(0);
  // 다시 하기는 세션을 새로 마운트해 상태와 타이머를 모두 처음으로 되돌린다.
  return <RecallSession key={run} mode={mode} quizzes={quizzes} onExit={onExit} onAgain={() => setRun((n) => n + 1)} />;
}

function RecallSession({
  mode,
  quizzes,
  onExit,
  onAgain,
}: {
  mode: Mode;
  quizzes: CognitiveQuiz[];
  onExit: () => void;
  onAgain: () => void;
}) {
  const game = gameOf(mode === "immediate" ? "memoryEncoding" : "delayedRecall");
  const [data] = useState(() => (mode === "immediate" ? immediateRecallSet(quizzes) : delayedRecallSet(quizzes)));
  const [phase, setPhase] = useState<Phase>("study");
  const [k, setK] = useState(0);
  const [ready, setReady] = useState(false);
  const [left, setLeft] = useState(REST_SECONDS);
  const [picks, setPicks] = useState<number[]>([]);
  const n = data?.words.length ?? 0;
  const log = usePlayLog(mode === "immediate" ? "memoryEncoding" : "delayedRecall");
  const pickedHits = data ? data.words.filter((w) => picks.some((i) => data.board[i] === w)).length : 0;

  // 고르기 화면이 뜨면 시계를 켠다(고를 때마다 pick이 다시 켠다). 결과 단계에 닿으면 한 판을 저장한다.
  useEffect(() => {
    if (phase === "recall") log.begin();
  }, [phase, log]);
  useEffect(() => {
    if (phase === "result") log.save(true, pickedHits);
  }, [phase, pickedHits, log]);

  // 단어 기억: 단어 하나당 2.2초. 마지막 단어 뒤에는 떠올리기로 간다.
  useEffect(() => {
    if (mode !== "immediate" || phase !== "study") return;
    const id = setTimeout(() => {
      if (k < n - 1) setK(k + 1);
      else setPhase("recall");
    }, WORD_MS);
    return () => clearTimeout(id);
  }, [mode, phase, k, n]);

  // 나중에 떠올리기: 외우기 5초 뒤에 버튼을 켠다.
  useEffect(() => {
    if (mode !== "delayed" || phase !== "study") return;
    const id = setTimeout(() => setReady(true), STUDY_WAIT_MS);
    return () => clearTimeout(id);
  }, [mode, phase]);

  // 쉬기: 1초에 하나씩 줄여 15초 뒤(0에 해당할 때) 자동으로 떠올리기로 간다.
  useEffect(() => {
    if (phase !== "rest") return;
    const id = setTimeout(() => {
      if (left > 1) setLeft(left - 1);
      else setPhase("recall");
    }, 1000);
    return () => clearTimeout(id);
  }, [phase, left]);

  // 다 맞히면 맞음 카드를 1.5초 보여 주고 결과로 간다.
  const perfect = !!data && picks.length >= n && picks.every((i) => data.words.includes(data.board[i]));
  useEffect(() => {
    if (phase !== "recall" || !perfect) return;
    const id = setTimeout(() => setPhase("result"), RIGHT_MS);
    return () => clearTimeout(id);
  }, [phase, perfect]);

  if (!data) return <NoQuiz game={game} onExit={onExit} />;
  const { words, board } = data;

  const hit = (i: number) => words.includes(board[i]);
  const chips: ResultItem[] = words.map((w) => ({ ok: picks.some((i) => board[i] === w), label: w }));
  const hits = chips.filter((c) => c.ok).length;
  const done = picks.length >= n;
  const pick = (i: number) => {
    if (done || picks.includes(i)) return;
    log.mark(board[i], hit(i));
    log.begin();
    setPicks((p) => (p.length < n && !p.includes(i) ? [...p, i] : p));
  };
  const nextWord = () => {
    if (k < n - 1) setK(k + 1);
    else setPhase("recall");
  };
  const tile = (i: number): TileState => {
    if (picks.includes(i)) return hit(i) ? "right" : "wrong";
    if (!done) return "idle";
    return hit(i) ? "missed" : "off";
  };

  if (phase === "result") {
    return (
      <ResultCard game={game} score={hits} total={n} chips={chips} onAgain={onAgain} onOther={onExit} />
    );
  }

  let s: Screen;
  if (phase === "study" && mode === "immediate") {
    s = {
      rule: "단어가 하나씩 나옵니다. 잘 보아 두세요.",
      layout: "stack",
      scene: (
        <>
          <div className="flex min-w-[min(280px,100%)] flex-col items-center gap-2 rounded-[26px] border-[3px] border-hj-ink bg-hj-tile px-7 py-[22px] shadow-[0_8px_0_var(--color-hj-ink)] short:px-[22px] short:py-4">
            <span className="text-[18px] font-extrabold text-hj-muted">
              외우기 {k + 1} / {n}
            </span>
            <b className="text-[64px] leading-[1.1] font-black tracking-[-0.02em] short:text-[52px] wide:text-[96px]">
              {words[k]}
            </b>
          </div>
          <div aria-hidden className="flex gap-2.5">
            {words.map((_, i) => (
              <i
                key={i}
                className={`size-5 rounded-full border-[3px] border-hj-ink ${i <= k ? "bg-[var(--g)]" : "bg-hj-tile"}`}
              />
            ))}
          </div>
        </>
      ),
      answers: (
        <BigButton variant="alt" onClick={nextWord}>
          다음 단어 ›
        </BigButton>
      ),
      answerClass: "grid-cols-1",
    };
  } else if (phase === "study") {
    s = {
      rule: "다섯 단어를 천천히 읽고 기억해 두세요.",
      layout: "stack",
      scene: (
        <>
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--gs)] px-3.5 py-1.5 text-[18px] font-extrabold text-[var(--gd)]">
            <BookOpen size={20} strokeWidth={3} aria-hidden />
            외우기
          </span>
          <div className="grid w-full max-w-[440px] grid-cols-2 gap-2.5">
            {words.map((w, i) => (
              <b
                key={i}
                className={`grid min-h-16 place-items-center rounded-[18px] border-[3px] border-hj-ink bg-hj-tile text-[30px] font-black shadow-[0_4px_0_var(--color-hj-ink)] ${i === n - 1 && n % 2 === 1 ? "col-span-2" : ""}`}
              >
                {w}
              </b>
            ))}
          </div>
        </>
      ),
      answers: (
        <BigButton disabled={!ready} onClick={() => setPhase("rest")}>
          {ready ? "다 외웠어요 ›" : "잠시 뒤에 누를 수 있어요"}
        </BigButton>
      ),
      answerClass: "grid-cols-1",
    };
  } else if (phase === "rest") {
    s = {
      rule: "잠깐 쉬어 갑니다. 숫자를 거꾸로 세어 주세요.",
      layout: "stack",
      scene: (
        <>
          <div
            className="grid size-[168px] place-items-center rounded-full border-[3px] border-hj-ink short:size-[136px]"
            style={{ background: `conic-gradient(var(--g) ${left / REST_SECONDS}turn, var(--color-hj-tile) 0)` }}
          >
            <b className="grid size-[124px] place-items-center rounded-full border-[3px] border-hj-ink bg-hj-stage-deep text-[48px] font-black tabular-nums short:size-[100px] short:text-[40px]">
              {left}
            </b>
          </div>
          <p className="text-center text-[32px] leading-[1.25] font-black tracking-[-0.02em] break-keep short:text-[28px] wide:text-[40px]">
            20부터 거꾸로
            <br />
            소리 내어 세어 보세요
          </p>
          <p className="text-[32px] font-black tracking-[0.02em]">20, 19, 18 …</p>
        </>
      ),
      answers: (
        <BigButton disabled={left > REST_ENABLE_AT} onClick={() => setPhase("recall")}>
          {left > REST_ENABLE_AT ? "잠시 뒤에 누를 수 있어요" : "다 셌어요 ›"}
        </BigButton>
      ),
      answerClass: "grid-cols-1",
    };
  } else {
    s = {
      rule: mode === "immediate" ? "방금 본 단어 5개를 골라 주세요." : "아까 외운 단어 5개를 골라 주세요.",
      layout: "board",
      scene: (
        <p className="text-[20px] font-extrabold text-hj-muted wide:text-[26px]">
          고른 단어 <b className="text-hj-ink tabular-nums">{picks.length} / {n}</b>
        </p>
      ),
      feedback: !done ? undefined : hits === n ? (
        <CenterFeedback ok title="다 떠올렸어요!" />
      ) : (
        <CenterFeedback
          ok={false}
          title="아쉬워요"
          hint={`${hits}개 떠올렸어요`}
          slabs={[
            { kind: "pick", label: "잘못 고른 단어", value: picks.filter((i) => !hit(i)).map((i) => <span key={i}>{board[i]}</span>) },
            { kind: "answer", label: "놓친 단어", value: words.filter((w) => !picks.some((i) => board[i] === w)).map((w) => <span key={w}>{w}</span>) },
          ]}
          nextLabel="결과"
          onNext={() => setPhase("result")}
        />
      ),
      answers: board.map((w, i) => (
        <AnswerTile key={i} state={tile(i)} board onClick={() => pick(i)}>
          {w}
        </AnswerTile>
      )),
      answerClass: "grid-cols-2",
    };
  }

  const progress = phase === "recall" ? picks.length : phase === "study" && mode === "immediate" ? k : 0;
  return (
    <StageShell game={game}>
      <GameHeader
        game={game}
        done={progress}
        total={n}
        rule={s.rule}
        onQuit={() => {
          log.save(false, hits);
          onExit();
        }}
      />
      <PlayArea layout={s.layout} scene={s.scene} answers={s.answers} answerClass={s.answerClass} feedback={s.feedback} />
    </StageShell>
  );
}
