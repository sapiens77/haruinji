// src/components/screens/TrainingFlow.tsx
// 화면 단위 인지 훈련 플로우.
// Intro(설명) → 영역 선택 → 난이도 선택 → 문제 풀이 → 결과, 한 화면에 정확히 핏.
// 각 화면이 뷰포트 1개를 맡는다. 인증/토큰 불필요.

"use client";

import React, { useCallback, useState } from "react";
import {
  CognitiveDifficulty,
  CognitiveDomain,
  CognitiveQuiz,
  DOMAIN_LABELS,
  getQuizzesByDomainAndDifficulty,
} from "@/lib/cognitiveBank";
import { IntroScreen } from "@/components/screens/IntroScreen";
import { DomainSelectScreen } from "@/components/screens/DomainSelectScreen";
import { DifficultySelectScreen } from "@/components/screens/DifficultySelectScreen";
import { QuestionScreen } from "@/components/screens/QuestionScreen";

type FlowScreen = "intro" | "domain" | "difficulty" | "question" | "result";

export function TrainingFlow() {
  const [flow, setFlow] = useState<FlowScreen>("intro");
  const [domain, setDomain] = useState<CognitiveDomain | null>(null);
  const [difficulty, setDifficulty] = useState<CognitiveDifficulty | null>(null);
  const [quizzes, setQuizzes] = useState<CognitiveQuiz[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const currentQuiz = quizzes[index];

  const DIFFICULTY_LABELS: Record<CognitiveDifficulty, string> = {
    easy: "쉬움",
    medium: "보통",
    hard: "어려움",
  };

  const start = useCallback(() => setFlow("domain"), []);

  const restart = useCallback(() => {
    setFlow("intro");
    setDomain(null);
    setDifficulty(null);
    setQuizzes([]);
    setIndex(0);
    setScore({ correct: 0, total: 0 });
  }, []);

  const handleSelectDomain = useCallback(
    (d: CognitiveDomain) => {
      setDomain(d);
      setFlow("difficulty");
    },
    []
  );

  const handleSelectDifficulty = useCallback(
    (d: CognitiveDifficulty) => {
      if (!domain) return;
      const qs = getQuizzesByDomainAndDifficulty(domain, d);
      setDifficulty(d);
      setQuizzes(qs);
      setIndex(0);
      setScore({ correct: 0, total: 0 });
      setFlow("question");
    },
    [domain]
  );

  const handleAnswer = useCallback(
    (isCorrect: boolean) => {
      setScore((prev) => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
      }));
      if (index + 1 < quizzes.length) {
        setIndex(index + 1);
      } else {
        setFlow("result");
      }
    },
    [index, quizzes.length]
  );

  const goBack = useCallback(() => {
    if (flow === "domain") {
      setFlow("intro");
    } else if (flow === "difficulty") {
      setFlow("domain");
      setDomain(null);
    } else if (flow === "question") {
      setFlow("difficulty");
      setDifficulty(null);
    }
  }, [flow]);

  return (
    <>
      {flow === "intro" && <IntroScreen onStart={start} />}

      {flow === "domain" && (
        <DomainSelectScreen onSelect={handleSelectDomain} onBack={restart} />
      )}

      {flow === "difficulty" && domain && (
        <DifficultySelectScreen
          onSelect={handleSelectDifficulty}
          onBack={goBack}
        />
      )}

      {flow === "question" && currentQuiz && (
        <QuestionScreen
          quiz={currentQuiz}
          onAnswer={handleAnswer}
          onBack={goBack}
        />
      )}

      {flow === "result" && (
        <section
          className="h-screen overflow-hidden bg-white text-slate-900 flex flex-col items-center justify-center gap-6 px-6 sm:px-8"
        >
          <h1 className="text-5xl font-black text-center">훈련 완료</h1>
          {domain && difficulty && (
            <p className="text-xl sm:text-lg text-slate-500 text-center">
              {DOMAIN_LABELS[domain]} · {DIFFICULTY_LABELS[difficulty]}
            </p>
          )}
          <p className="text-3xl sm:text-4xl text-center text-slate-600">
            {score.correct} / {score.total} 정답
          </p>
          <button
            onClick={restart}
            className="w-full sm:max-w-xs rounded-3xl border-2 border-slate-900 bg-slate-900 px-8 sm:px-12 py-5 sm:py-6 text-3xl sm:text-4xl font-bold text-white shadow-xl hover:bg-slate-800 transition active:scale-95"
          >
            처음으로
          </button>
        </section>
      )}
    </>
  );
}
