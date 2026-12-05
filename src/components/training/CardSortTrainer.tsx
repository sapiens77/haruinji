"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause } from "lucide-react";
import { CardTrialLog, classifyCardChoice, practiceSessionId } from "@/lib/evaluation";
import { savePracticeSession } from "@/lib/evaluationStore";
import {
  CARD_MODES,
  CardMode,
  CardRule,
  REFERENCE_CARDS,
  TrainingCard,
  CARD_PRACTICE_TRIALS,
  cardPoints,
  cardSpec,
  createSortCard,
  fixedRule,
  matchingReference,
  ruleAt,
  rulePrompt,
} from "@/lib/screenTraining";
import { GAMES } from "@/components/training/games/catalog";
import {
  AnswerTile,
  BigButton,
  ChromeButton,
  CenterFeedback,
  RIGHT_MS,
  GameHeader,
  PlayArea,
  ResultCard,
  StageShell,
  type ResultItem,
} from "@/components/training/games/StageKit";
import { TrainingCardFace } from "@/components/training/TrainingCardFace";

type Phase = "setup" | "play" | "result";
type TileState = "idle" | "right" | "wrong" | "off";

const GAME = GAMES.find((item) => item.id === "cards")!;
const OPTION =
  "min-h-14 rounded-[16px] border-[3px] border-hj-ink bg-hj-tile px-4 text-[19px] font-extrabold break-keep aria-pressed:bg-[var(--g)] aria-pressed:text-white";
// 묶음 설명 상자: 가장 긴 설명 높이로 자리를 잡고, 고른 옵션의 설명만 보인다.
const DETAIL =
  "mt-2.5 grid rounded-[16px] border-[3px] border-hj-ink bg-hj-tile px-4 py-2 text-[18px] leading-[1.35] font-extrabold break-keep text-hj-muted";

export function CardSortTrainer({ senior, onBack }: { senior: boolean; onBack: () => void }) {
  const [mode, setMode] = useState<CardMode>("B");
  const [phase, setPhase] = useState<Phase>("setup");
  const [trialIndex, setTrialIndex] = useState(0);
  const [practiceStep, setPracticeStep] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [rule, setRule] = useState<CardRule>("count");
  const [card, setCard] = useState<TrainingCard | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reveal, setReveal] = useState<number | null>(null);
  const [lastPick, setLastPick] = useState<number | null>(null);
  const [lastTimedOut, setLastTimedOut] = useState(false);
  const [results, setResults] = useState<ResultItem[]>([]);
  const lock = useRef(false);
  const pending = useRef<number | null>(null);
  const proceed = useRef<(() => void) | null>(null); // 틀렸을 때 '다음'이 부를 넘김 함수
  const logs = useRef<CardTrialLog[]>([]);
  const liveScore = useRef(0); // 게임 중 그만이 저장할 점수. 피드백 중에는 state보다 한 문제 앞설 수 있다.
  const trialStarted = useRef(0);
  const sessionStarted = useRef(0);
  const saved = useRef(false);
  const pausedMs = useRef(0);
  const pauseStarted = useRef<number | null>(null);
  const cardRef = useRef<TrainingCard | null>(null);
  const practiceRef = useRef(false);
  const practiceStepRef = useRef(1);
  const spec = cardSpec(mode);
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
      task: "card-sort",
      mode,
      difficulty: null,
      senior,
      startedAt: new Date(sessionStarted.current).toISOString(),
      finishedAt: new Date().toISOString(),
      completed,
      score: nextScore,
      trials: logs.current.slice(),
    });
  }

  function begin(nextMode = mode) {
    clearPending();
    const nextSpec = cardSpec(nextMode);
    const startRule = fixedRule(nextMode) ?? "shape";
    lock.current = false;
    logs.current = [];
    liveScore.current = 0;
    saved.current = false;
    pausedMs.current = 0;
    pauseStarted.current = null;
    sessionStarted.current = Date.now();
    trialStarted.current = Date.now();
    practiceRef.current = true;
    practiceStepRef.current = 1;
    setMode(nextMode);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setTrialIndex(0);
    setPracticeStep(1);
    setRule(startRule);
    const first = createSortCard();
    cardRef.current = first;
    setCard(first);
    setPaused(false);
    setFeedback(null);
    setReveal(null);
    setRemaining(nextSpec.seconds === null ? null : nextSpec.seconds * 1000);
    setResults([]);
    setPhase("play");
  }

  function advance(nextScore: number, nextStreak: number, nextCorrect: number, index: number, currentRule: CardRule) {
    if (index + 1 >= spec.trials) {
      setScore(nextScore);
      setCorrectCount(nextCorrect);
      if (!saved.current) persist(true, nextScore);
      setPhase("result");
      return;
    }
    trialStarted.current = Date.now();
    pausedMs.current = 0;
    pauseStarted.current = null;
    const nextIndex = index + 1;
    const nextRule = ruleAt(mode, nextIndex, nextStreak, currentRule);
    const streakForNext = mode === "E" && nextRule !== currentRule ? 0 : nextStreak;
    setScore(nextScore);
    setStreak(streakForNext);
    setCorrectCount(nextCorrect);
    setTrialIndex(nextIndex);
    setRule(nextRule);
    const nextCard = createSortCard(Math.random, cardRef.current);
    cardRef.current = nextCard;
    setCard(nextCard);
    setFeedback(null);
    setReveal(null);
    setRemaining(spec.seconds === null ? null : spec.seconds * 1000);
    lock.current = false;
  }

  function finish(chosenIndex: number | null) {
    if (lock.current || !card) return;
    lock.current = true;
    if (practiceRef.current) {
      setLastPick(chosenIndex);
      setLastTimedOut(chosenIndex === null);
      const correct = chosenIndex !== null && chosenIndex === matchingReference(card, rule);
      const nextStep = practiceStepRef.current + 1;
      setReveal(spec.announced ? matchingReference(card, rule) : null);
      setFeedback(correct ? "연습입니다. 맞았어요." : "연습입니다. 다른 규칙을 떠올려 보세요.");
      const go = () => {
        pending.current = null;
        proceed.current = null;
        const nextCard = createSortCard(Math.random, cardRef.current);
        cardRef.current = nextCard;
        trialStarted.current = Date.now();
        pausedMs.current = 0;
        pauseStarted.current = null;
        setCard(nextCard);
        setFeedback(null);
        setReveal(null);
        setRemaining(spec.seconds === null ? null : spec.seconds * 1000);
        if (nextStep > CARD_PRACTICE_TRIALS) {
          practiceRef.current = false;
          setPracticeStep(null);
        } else {
          practiceStepRef.current = nextStep;
          setPracticeStep(nextStep);
        }
        lock.current = false;
      };
      if (correct) pending.current = window.setTimeout(go, RIGHT_MS);
      else proceed.current = go;
      return;
    }
    const previous = logs.current.at(-1);
    const timedOut = chosenIndex === null;
    const classified = classifyCardChoice({
      card,
      rule,
      previousRule: previous?.rule ?? null,
      previousCorrect: previous?.correct ?? false,
      chosenIndex,
      timedOut,
      match: matchingReference,
    });
    logs.current.push({
      kind: "card-sort",
      trialIndex,
      rule,
      previousRule: previous?.rule ?? null,
      card,
      chosenIndex,
      timedOut,
      rtMs: Math.max(100, reactionMs()),
      ...classified,
    });
    const correct = classified.correct;
    const answer = classified.correctIndex;
    setLastPick(chosenIndex);
    setLastTimedOut(timedOut);
    setResults((items) => [...items, { ok: correct, label: `${answer + 1}번` }]);
    const gained = cardPoints(correct, streak);
    const nextScore = score + gained.points;
    liveScore.current = nextScore;
    if (trialIndex + 1 >= spec.trials) persist(true, nextScore);
    setReveal(spec.announced ? answer : null);
    setFeedback(correct ? `맞았어요. +${gained.points}점` : spec.announced ? "아니에요. 표시된 카드가 정답입니다." : "아니에요. 다른 규칙을 떠올려 보세요.");
    const go = () => {
      pending.current = null;
      proceed.current = null;
      advance(nextScore, gained.streak, correctCount + (correct ? 1 : 0), trialIndex, rule);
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
    if (phase === "play" && remaining === 0 && !feedback) finish(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, phase, feedback, trialIndex]);

  useEffect(() => {
    if (phase !== "play") return;
    const onKey = (event: KeyboardEvent) => {
      if (feedback) return;
      if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
        return;
      }
      const number = Number(event.key);
      if (!paused && !feedback && number >= 1 && number <= 4) finish(number - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused, feedback, card, rule, trialIndex, streak, score, correctCount]);

  // 게임 중 그만: 실제 응답이 하나라도 있으면 끝내지 않은 판으로 남긴다. 연습 시행은 logs에 없어 저장되지 않는다.
  function quit() {
    if (phase === "play" && logs.current.length > 0) persist(false, liveScore.current);
    onBack();
  }

  if (phase === "setup") {
    const modeInfo = CARD_MODES.find((item) => item.id === mode);
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <StageShell game={GAME}>
          <GameHeader game={GAME} done={0} total={spec.trials} rule={modeInfo?.summary ?? ""} onQuit={onBack} />
          <div className="min-h-0 flex-1 overflow-y-auto -m-2 p-2 scroll-py-3">
            <div className="flex flex-col gap-2.5">
              <p className="text-[18px] leading-[1.35] font-extrabold break-keep text-hj-muted">
                위스콘신 카드 분류 검사의 원리를 빌린 연습입니다. 정식 검사용 카드도, 의료 진단 도구도 아닙니다.
              </p>
              <div className="grid grid-cols-4 gap-2">
                {REFERENCE_CARDS.map((reference, index) => (
                  <TrainingCardFace key={index} card={reference} label={`기준 ${index + 1}`} className="h-auto w-full" />
                ))}
              </div>
              <div>
                <div className="grid grid-cols-2 gap-2.5 wide:grid-cols-5">
                  {CARD_MODES.map((item) => (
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
                        <small className="ml-2 hidden whitespace-nowrap text-[18px] text-hj-brand group-aria-pressed:text-white wide:inline">{item.level}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <div className={DETAIL}>
                  {CARD_MODES.map((item) => (
                    <p key={item.id} className={`col-start-1 row-start-1 ${item.id === mode ? "" : "invisible"}`}>
                      {item.summary}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-col">
            <BigButton onClick={() => begin(mode)}>시작하기</BigButton>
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
          total={spec.trials}
          chips={results}
          extra={`${score}점`}
          onAgain={() => setPhase("setup")}
          onOther={onBack}
        />
      </div>
    );
  }

  if (!card) return null;

  const correctIndex = matchingReference(card, rule);
  const correct = lastPick === correctIndex;
  const practice = practiceStep !== null;
  const rightIndex = reveal ?? (correct ? lastPick : null);
  const tile = (index: number): TileState => (feedback === null ? "idle" : index === rightIndex ? "right" : index === lastPick ? "wrong" : "off");
  const limitMs = (spec.seconds ?? 1) * 1000;

  const title = correct ? "맞았어요!" : lastTimedOut ? "시간이 지났어요" : "아쉬워요";
  const rethink = spec.announced ? "" : "다른 규칙을 떠올려 보세요.";
  const hint = correct
    ? practice ? "연습입니다." : `+${cardPoints(true, streak).points}점`
    : [practice ? "연습입니다." : "", rethink].filter(Boolean).join(" ") || undefined;
  const cardValue = (i: number) => (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid place-items-center rounded-[14px] border-[3px] border-hj-ink bg-hj-tile px-2 py-1">
        <TrainingCardFace card={REFERENCE_CARDS[i]} className="h-auto w-24 short:w-20 wide:w-[120px]" />
      </span>
      {i + 1}번
    </span>
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <StageShell game={GAME}>
        <GameHeader
          game={GAME}
          done={practiceStep === null ? trialIndex : practiceStep - 1}
          total={practiceStep === null ? spec.trials : CARD_PRACTICE_TRIALS}
          rule={rulePrompt(rule, !spec.announced)}
          onQuit={quit}
        />
        <PlayArea
          layout="choice"
          answerClass="grid-cols-2"
          scene={
            <>
              <div className="rounded-[22px] border-[3px] border-hj-ink bg-hj-tile px-[18px] py-3.5 short:px-[15px] short:py-3 shadow-[0_6px_0_var(--color-hj-ink)]">
                <TrainingCardFace card={card} className="h-auto w-[min(230px,58vw)] short:w-[140px] wide:w-[360px]" />
              </div>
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
            </>
          }
          feedback={feedback === null ? undefined : (
              <CenterFeedback
                ok={correct}
                title={title}
                hint={hint}
                slabs={[
                  ...(lastPick === null ? [] : [{ kind: "pick" as const, label: "고른 답", value: cardValue(lastPick) }]),
                  ...(reveal === null ? [] : [{ kind: "answer" as const, label: "정답", value: cardValue(reveal) }]),
                ]}
                onNext={() => proceed.current?.()}
              />
            )}
          answers={REFERENCE_CARDS.map((reference, index) => (
            <AnswerTile
              key={index}
              state={tile(index)}
              onClick={() => {
                if (!paused && !feedback) finish(index);
              }}
            >
              <span className="absolute top-1.5 left-3 text-[17px] font-black">{index + 1}번</span>
              <TrainingCardFace card={reference} className="h-auto w-[118px] short:w-[76px] wide:w-[190px]" />
            </AnswerTile>
          ))}
        />
      </StageShell>
    </div>
  );
}
