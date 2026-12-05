"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause } from "lucide-react";
import { practiceSessionId, StroopTrialLog } from "@/lib/evaluation";
import { savePracticeSession } from "@/lib/evaluationStore";
import {
  STROOP_DIFFICULTIES,
  STROOP_INK,
  STROOP_MODES,
  STROOP_QUESTION_COUNTS,
  StroopDifficulty,
  StroopMode,
  StroopTrial,
  createStroopRound,
  stroopAnswer,
  stroopPoints,
  stroopSpec,
  suggestStroopDifficulty,
} from "@/lib/screenTraining";
import { GAMES } from "@/components/training/games/catalog";
import {
  AnswerTile,
  BigButton,
  ChromeButton,
  CenterFeedback,
  GameHeader,
  PlayArea,
  ResultCard,
  RIGHT_MS,
  StageShell,
  type ResultItem,
} from "@/components/training/games/StageKit";

type Phase = "setup" | "play" | "result";
type TileState = "idle" | "right" | "wrong" | "off";

const GAME = GAMES.find((item) => item.id === "stroop")!;
const OPTION =
  "min-h-14 rounded-[16px] border-[3px] border-hj-ink bg-hj-tile px-4 text-[19px] font-extrabold break-keep aria-pressed:bg-[var(--g)] aria-pressed:text-white";
const TOGGLE =
  "flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-[16px] border-[3px] border-hj-ink bg-hj-tile px-4 text-[19px] font-extrabold break-keep has-[:checked]:bg-[var(--g)] has-[:checked]:text-white";

// 묶음 설명 상자: 설명을 한 칸에 겹쳐 가장 긴 설명 높이로 자리를 잡고, 고른 옵션의 설명만 보인다.
const DETAIL =
  "mt-2.5 grid rounded-[16px] border-[3px] border-hj-ink bg-hj-tile px-4 py-2 text-[18px] leading-[1.35] font-extrabold break-keep text-hj-muted";

export function StroopTrainer({
  senior,
  onSeniorChange,
  onBack,
}: {
  senior: boolean;
  onSeniorChange: (value: boolean) => void;
  onBack: () => void;
}) {
  const [difficulty, setDifficulty] = useState<StroopDifficulty>("medium");
  const [mode, setMode] = useState<StroopMode>("ink");
  const [questionCount, setQuestionCount] = useState<(typeof STROOP_QUESTION_COUNTS)[number]>(15);
  const [unlimited, setUnlimited] = useState(false);
  const [autoAdjust, setAutoAdjust] = useState(false);
  const [playTotal, setPlayTotal] = useState(15);
  const [notice, setNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("setup");
  const [trialIndex, setTrialIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [trial, setTrial] = useState<StroopTrial | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastPick, setLastPick] = useState<string | null>(null);
  const [lastTimedOut, setLastTimedOut] = useState(false);
  const [results, setResults] = useState<ResultItem[]>([]);
  const lock = useRef(false);
  const pending = useRef<number | null>(null);
  const proceed = useRef<(() => void) | null>(null); // 틀렸을 때 '다음'이 부를 넘김 함수
  const logs = useRef<StroopTrialLog[]>([]);
  const liveScore = useRef(0); // 게임 중 그만이 저장할 점수. 피드백 중에는 state보다 한 문제 앞설 수 있다.
  const trialStarted = useRef(0);
  const sessionStarted = useRef(0);
  const saved = useRef(false);
  const pausedMs = useRef(0);
  const pauseStarted = useRef<number | null>(null);
  const roundRef = useRef<StroopTrial[]>([]);
  const totalRef = useRef(15);
  const difficultyRef = useRef(difficulty);
  const modeRef = useRef(mode);
  const unlimitedRef = useRef(unlimited);
  const autoRef = useRef(autoAdjust);
  const spec = stroopSpec(difficulty, senior, mode);
  const timed = remaining !== null;

  function clearPending() {
    if (pending.current !== null) {
      window.clearTimeout(pending.current);
      pending.current = null;
    }
  }

  function reactionMs() {
    const openPause = pauseStarted.current === null ? 0 : Date.now() - pauseStarted.current;
    return Math.max(0, Date.now() - trialStarted.current - pausedMs.current - openPause);
  }

  function persist(completed: boolean, nextScore: number) {
    if (saved.current) return;
    saved.current = true;
    savePracticeSession({
      id: practiceSessionId(),
      task: "stroop",
      mode: modeRef.current,
      difficulty: difficultyRef.current,
      senior,
      startedAt: new Date(sessionStarted.current).toISOString(),
      finishedAt: new Date().toISOString(),
      completed,
      score: nextScore,
      trials: logs.current.slice(),
    });
  }

  function playSeconds() {
    if (senior) return 20;
    if (unlimitedRef.current) return null;
    return stroopSpec(difficultyRef.current, false, modeRef.current).seconds;
  }

  function maybeAdjust(answered: number) {
    if (!autoRef.current || answered < 10 || answered % 5 !== 0 || answered >= totalRef.current) return null;
    const next = suggestStroopDifficulty(
      difficultyRef.current,
      logs.current.slice(-10).map((item) => ({ correct: item.correct, rtMs: item.rtMs })),
      unlimitedRef.current,
    );
    if (next === difficultyRef.current) return null;
    const previousTitle = STROOP_DIFFICULTIES.find((item) => item.id === difficultyRef.current)?.title ?? difficultyRef.current;
    const nextTitle = STROOP_DIFFICULTIES.find((item) => item.id === next)?.title ?? next;
    difficultyRef.current = next;
    setDifficulty(next);
    const nextSpec = stroopSpec(next, senior, modeRef.current);
    const rest = createStroopRound({
      colors: nextSpec.colors,
      mode: modeRef.current,
      difficulty: next,
      trials: totalRef.current - answered,
      dualButtons: nextSpec.dualButtons,
    });
    roundRef.current = roundRef.current.slice(0, answered).concat(rest);
    return `최근 10문제 기준으로 난이도를 ${previousTitle}에서 ${nextTitle}으로 바꿉니다. 이후 문제는 그 기준입니다.`;
  }

  function begin() {
    clearPending();
    lock.current = false;
    logs.current = [];
    liveScore.current = 0;
    saved.current = false;
    pausedMs.current = 0;
    pauseStarted.current = null;
    sessionStarted.current = Date.now();
    trialStarted.current = Date.now();
    difficultyRef.current = difficulty;
    modeRef.current = mode;
    unlimitedRef.current = unlimited;
    autoRef.current = autoAdjust;
    const nextSpec = stroopSpec(difficulty, senior, mode);
    totalRef.current = questionCount;
    roundRef.current = createStroopRound({
      colors: nextSpec.colors,
      mode,
      difficulty,
      trials: questionCount,
      dualButtons: nextSpec.dualButtons,
    });
    const seconds = senior ? 20 : unlimited ? null : nextSpec.seconds;
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setTrialIndex(0);
    setPlayTotal(questionCount);
    setPaused(false);
    setFeedback(null);
    setNotice(null);
    setResults([]);
    setTrial(roundRef.current[0] ?? null);
    setRemaining(seconds === null ? null : seconds * 1000);
    setPhase("play");
  }

  function advance(nextScore: number, nextStreak: number, nextCorrect: number, index: number) {
    if (index + 1 >= totalRef.current) {
      setScore(nextScore);
      setStreak(nextStreak);
      setCorrectCount(nextCorrect);
      if (!saved.current) persist(true, nextScore);
      setPhase("result");
      return;
    }
    const nextIndex = index + 1;
    trialStarted.current = Date.now();
    pausedMs.current = 0;
    pauseStarted.current = null;
    const seconds = playSeconds();
    setScore(nextScore);
    setStreak(nextStreak);
    setCorrectCount(nextCorrect);
    setTrialIndex(nextIndex);
    setFeedback(null);
    setTrial(roundRef.current[nextIndex] ?? null);
    setRemaining(seconds === null ? null : seconds * 1000);
    lock.current = false;
  }

  function finish(correct: boolean, timedOut: boolean, response: string | null, index: number, streakBefore: number, scoreBefore: number, correctBefore: number) {
    if (lock.current || !trial) return;
    lock.current = true;
    logs.current.push({
      kind: "stroop",
      trialIndex: index,
      word: trial.word,
      ink: trial.ink,
      rule: trial.rule,
      congruent: trial.word === trial.ink,
      correct,
      timedOut,
      rtMs: Math.max(10, reactionMs()),
      response,
    });
    const gained = stroopPoints(correct, streakBefore);
    const answer = trial ? stroopAnswer(trial) : "";
    setLastPick(response);
    setLastTimedOut(timedOut);
    setResults((items) => [...items, { ok: correct, label: answer }]);
    const nextScore = scoreBefore + gained.points;
    liveScore.current = nextScore;
    const adjustment = maybeAdjust(index + 1);
    if (index + 1 >= totalRef.current) persist(true, nextScore);
    const base = correct ? `맞았어요. +${gained.points}점` : `아니에요. 정답은 ${answer}입니다.`;
    setNotice(adjustment);
    setFeedback(adjustment ? `${base} ${adjustment}` : base);
    // 맞으면 1.5초 뒤 자동으로, 틀리면 가운데 카드의 '다음'으로 넘어간다. rtMs는 위에서 이미 쟀고, advance가 다음 문제의 시작 시각을 새로 잡는다.
    const go = () => {
      pending.current = null;
      proceed.current = null;
      advance(nextScore, gained.streak, correctBefore + (correct ? 1 : 0), index);
    };
    if (correct) pending.current = window.setTimeout(go, RIGHT_MS);
    else proceed.current = go;
  }

  useEffect(() => clearPending, []);

  useEffect(() => {
    if (phase !== "play" || !paused) {
      if (pauseStarted.current !== null) {
        pausedMs.current += Date.now() - pauseStarted.current;
        pauseStarted.current = null;
      }
      return;
    }
    if (pauseStarted.current === null) pauseStarted.current = Date.now();
  }, [paused, phase]);

  useEffect(() => {
    if (phase !== "play" || paused || feedback || !timed) return;
    const id = window.setInterval(() => {
      setRemaining((ms) => (ms === null || ms <= 0 ? ms : ms - 100));
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, paused, feedback, trialIndex, timed]);

  useEffect(() => {
    if (phase === "play" && remaining === 0 && !feedback) {
      finish(false, true, null, trialIndex, streak, score, correctCount);
    }
    // finish is intentionally tied to the current trial snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, phase, feedback, trialIndex]);

  useEffect(() => {
    if (phase !== "play" || !trial) return;
    const onKey = (event: KeyboardEvent) => {
      if (feedback) return;
      if (event.key === " " || event.key === "Escape") {
        event.preventDefault();
        setPaused((value) => !value);
        return;
      }
      if (paused) return;
      if (trial.rule === "match") {
        if (event.key === "ArrowLeft" || event.key === "1") choose("같아요");
        if (event.key === "ArrowRight" || event.key === "2") choose("달라요");
        return;
      }
      const number = Number(event.key);
      if (number >= 1 && number <= trial.choices.length) choose(trial.choices[number - 1].label);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // choose reads the latest trial through closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, trial, paused, feedback, trialIndex, streak, score, correctCount]);

  // 게임 중 그만: 응답이 하나라도 있으면 끝내지 않은 판으로 남긴다. 이미 완료 저장됐다면 persist가 막는다.
  function quit() {
    if (phase === "play" && logs.current.length > 0) persist(false, liveScore.current);
    onBack();
  }

  function choose(label: string) {
    if (!trial || paused || feedback) return;
    const expected = stroopAnswer(trial);
    finish(label === expected, false, label, trialIndex, streak, score, correctCount);
  }

  if (phase === "setup") {
    const modeInfo = STROOP_MODES.find((item) => item.id === mode);
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <StageShell game={GAME}>
          <GameHeader game={GAME} done={0} total={questionCount} rule={modeInfo?.summary ?? ""} onQuit={onBack} />
          <div className="min-h-0 flex-1 overflow-y-auto -m-2 p-2 scroll-py-3">
            <div className="flex flex-col gap-2.5">
              <p className="text-[18px] leading-[1.35] font-extrabold break-keep text-hj-muted">
                이 훈련은 표준화된 임상 검사가 아닙니다. 점수는 오늘 연습한 기록일 뿐, 치매나 인지장애를 진단하지 않습니다.
              </p>
              <label className={TOGGLE}>
                <span className="flex flex-col">
                  <span>시니어 모드</span>
                  <small className="text-[18px] font-extrabold">제한시간을 문제당 20초로 둡니다.</small>
                </span>
                <input type="checkbox" checked={senior} onChange={(event) => onSeniorChange(event.target.checked)} className="h-6 w-6" />
              </label>
              <div>
                <h3 className="mb-2 text-[20px] font-black">난이도</h3>
                <div className="grid grid-cols-2 gap-2.5 wide:grid-cols-4">
                  {STROOP_DIFFICULTIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={difficulty === item.id}
                      onClick={() => setDifficulty(item.id)}
                      className={`${OPTION} flex items-center justify-center py-2 text-center`}
                    >
                      {item.title}
                    </button>
                  ))}
                </div>
                <div className={DETAIL}>
                  {STROOP_DIFFICULTIES.map((item) => (
                    <p key={item.id} className={`col-start-1 row-start-1 ${item.id === difficulty ? "" : "invisible"}`}>
                      {item.detail}
                    </p>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-[20px] font-black">훈련 방식</h3>
                <div className="grid grid-cols-2 gap-2.5 wide:grid-cols-5">
                  {STROOP_MODES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={mode === item.id}
                      onClick={() => setMode(item.id)}
                      className={`${OPTION} group flex items-center justify-center py-2 text-center`}
                    >
                      <span>
                        {item.title}
                        {" "}
                        <small className="ml-2 hidden whitespace-nowrap text-[18px] text-hj-brand group-aria-pressed:text-white wide:inline">{item.skill}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <div className={DETAIL}>
                  {STROOP_MODES.map((item) => (
                    <p key={item.id} className={`col-start-1 row-start-1 ${item.id === mode ? "" : "invisible"}`}>
                      {item.summary}
                    </p>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-[20px] font-black">문제 수</h3>
                <div className="grid grid-cols-4 gap-2.5">
                  {STROOP_QUESTION_COUNTS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={questionCount === count}
                      onClick={() => setQuestionCount(count)}
                      className={`${OPTION} justify-center`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
              <label className={TOGGLE}>
                <span className="flex flex-col">
                  <span>제한시간 없음</span>
                  <small className="text-[18px] font-extrabold">시니어 모드가 켜져 있으면 문제당 20초는 유지합니다.</small>
                </span>
                <input type="checkbox" checked={unlimited} onChange={(event) => setUnlimited(event.target.checked)} className="h-6 w-6" />
              </label>
              <label className={TOGGLE}>
                <span className="flex flex-col">
                  <span>난이도 자동 조절</span>
                  <small className="text-[18px] font-extrabold">10문제 이후 5문제마다, 최근 정확도와 반응시간으로 다음 문제를 다시 뽑습니다.</small>
                </span>
                <input type="checkbox" checked={autoAdjust} onChange={(event) => setAutoAdjust(event.target.checked)} className="h-6 w-6" />
              </label>
            </div>
          </div>
          <div className="flex shrink-0 flex-col">
            <BigButton onClick={begin}>시작하기</BigButton>
          </div>
        </StageShell>
      </div>
    );
  }

  if (phase === "result") {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <ResultCard
          game={GAME}
          score={correctCount}
          total={playTotal}
          chips={results}
          extra={`${score}점`}
          onAgain={() => setPhase("setup")}
          onOther={onBack}
        />
      </div>
    );
  }

  if (!trial) return null;

  const expected = stroopAnswer(trial);
  const correct = lastPick === expected;
  const tile = (label: string): TileState => (feedback === null ? "idle" : label === expected ? "right" : label === lastPick ? "wrong" : "off");
  const limitMs = (spec.seconds ?? 1) * 1000;
  const stacked = trial.choices.length > 4;

  const inkValue = (label: string) => (
    <span className="inline-flex items-center gap-2.5">
      {label in STROOP_INK && (
        <span
          aria-hidden="true"
          className="size-[30px] shrink-0 rounded-full border-[3px] border-hj-ink"
          style={{ backgroundColor: STROOP_INK[label as keyof typeof STROOP_INK] }}
        />
      )}
      {label}
    </span>
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <StageShell game={GAME}>
        <GameHeader
          game={GAME}
          done={trialIndex}
          total={playTotal}
          rule={trial.prompt}
          onQuit={quit}
        />
        <PlayArea
          layout="choice"
          answerClass={trial.choices.length > 4 ? "grid-cols-3" : "grid-cols-2"}
          scene={
            <>
              <p
                className="text-[104px] leading-none font-black whitespace-nowrap short:text-[84px] wide:text-[170px]"
                style={{ color: STROOP_INK[trial.ink] }}
              >
                {trial.word}
              </p>
              <div className="flex w-full items-center gap-3">
                <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
                  <p className="text-[18px] font-extrabold text-hj-muted">
                    {remaining === null ? "시간제한 없음" : `남은 시간 ${Math.ceil(remaining / 1000)}초`}
                  </p>
                  {remaining !== null && (
                    <div className="h-3.5 w-full max-w-[320px] rounded-full border-2 border-hj-ink bg-hj-tile">
                      <div className="h-full rounded-full bg-hj-ink" style={{ width: `${Math.max(0, (remaining / limitMs) * 100)}%` }} />
                    </div>
                  )}
                </div>
                <ChromeButton onClick={() => setPaused((value) => !value)} icon={Pause} label={paused ? "계속" : "멈춤"} />
              </div>
              {spec.dualButtons && (
                <p className="text-[18px] font-extrabold break-keep text-hj-muted">단추 색이 아니라 적힌 색 이름을 읽으세요.</p>
              )}
              {notice && <p className="text-[18px] font-extrabold break-keep text-hj-muted">{notice}</p>}
            </>
          }
          feedback={
            feedback === null ? undefined : (
              <CenterFeedback
                ok={correct}
                title={correct ? "맞았어요!" : lastTimedOut ? "시간이 지났어요" : "아쉬워요"}
                hint={correct ? `+${stroopPoints(true, streak).points}점` : undefined}
                slabs={[
                  ...(lastPick === null ? [] : [{ kind: "pick" as const, label: "고른 답", value: inkValue(lastPick) }]),
                  { kind: "answer", label: "정답", value: inkValue(expected) },
                ]}
                onNext={() => proceed.current?.()}
              />
            )
          }
          answers={
            trial.rule === "match" ? (
              (["같아요", "달라요"] as const).map((label) => (
                <AnswerTile key={label} state={tile(label)} onClick={() => choose(label)}>
                  {label}
                </AnswerTile>
              ))
            ) : (
              trial.choices.map((choice, index) => {
                const swatch = (
                  <span
                    aria-hidden="true"
                    className={`${stacked ? "size-[22px] wide:size-[30px]" : "size-[30px]"} shrink-0 rounded-full border-[3px] border-hj-ink`}
                    style={{ backgroundColor: STROOP_INK[choice.paint] }}
                  />
                );
                return (
                  <AnswerTile key={`${choice.label}-${index}`} state={tile(choice.label)} onClick={() => choose(choice.label)}>
                    {stacked ? (
                      <span className="flex flex-col items-center gap-1 wide:flex-row wide:gap-2.5">
                        {swatch}
                        {choice.label}
                      </span>
                    ) : (
                      <>
                        {swatch}
                        {choice.label}
                      </>
                    )}
                  </AnswerTile>
                );
              })
            )
          }
        />
        <p className="hidden text-[18px] font-extrabold break-keep text-hj-muted wide:block">
          {trial.rule === "match" ? "키보드 왼쪽/1은 같아요, 오른쪽/2는 달라요." : "키보드 숫자로도 고를 수 있습니다."}
        </p>
      </StageShell>
    </div>
  );
}
