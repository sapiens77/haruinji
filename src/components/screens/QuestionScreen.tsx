"use client";

import React, { useCallback, useState } from "react";
import { CognitiveQuiz } from "@/lib/cognitiveBank";

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "쉬움",
  medium: "보통",
  hard: "어려움",
};

export type QuestionScreenProps = {
  quiz: CognitiveQuiz;
  onAnswer: (isCorrect: boolean) => void;
  onBack: () => void;
};

function OptionGrid({
  options,
  selected,
  disabled,
  onSelect,
}: {
  options: string[];
  selected: string | null;
  disabled: boolean;
  onSelect: (option: string) => void;
}) {
  return (
    <div className="w-full grid grid-cols-1 gap-4 max-w-[560px]">
      {options.map((option, index) => (
        <button
          key={index}
          onClick={() => onSelect(option)}
          disabled={disabled}
          className={`w-full min-h-[92px] rounded-2xl border-2 bg-white px-6 py-4 text-start text-2xl font-bold text-slate-900 shadow-sm active:scale-[0.98] transition-transform duration-100 ${
            disabled
              ? selected === option
                ? "border-slate-400 bg-slate-100 text-slate-500"
                : "border-slate-200 opacity-60 cursor-not-allowed"
              : "border-slate-300 hover:border-emerald-400"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function FeedbackBlock({
  isCorrect,
  answerText,
}: {
  isCorrect: boolean;
  answerText: string;
}) {
  return (
    <section className="flex-1 flex flex-col items-center justify-center w-full max-w-[520px] text-center gap-3">
      <div
        className={`rounded-3xl px-8 py-10 flex flex-col items-center gap-2 ${
          isCorrect
            ? "bg-emerald-50 border border-emerald-200"
            : "bg-rose-50 border border-rose-200"
        }`}
      >
        <span className="text-6xl">{isCorrect ? "✅" : "❌"}</span>
        <p
          className={`text-3xl font-bold ${
            isCorrect ? "text-emerald-700" : "text-rose-700"
          }`}
        >
          {isCorrect ? "정답입니다!" : "틀렸습니다."}
        </p>
        {!isCorrect && (
          <p className="text-xl text-slate-600">정답: {answerText}</p>
        )}
      </div>
    </section>
  );
}

export function QuestionScreen({
  quiz,
  onAnswer,
  onBack,
}: QuestionScreenProps) {
  const options = quiz.options ?? [];
  const [submitted, setSubmitted] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const handleOptionSelect = useCallback(
    (option: string) => {
      if (submitted || !options.length) {
        return;
      }

      const answer = quiz.answer;
      const correct = Array.isArray(answer)
        ? answer.some((item) => String(item) === option)
        : String(answer) === option;

      setSelected(option);
      setIsCorrect(correct);
      setSubmitted(true);
      onAnswer(correct);
    },
    [submitted, options.length, quiz, onAnswer],
  );

  const answerText = Array.isArray(quiz.answer)
    ? quiz.answer.map(String).join(", ")
    : String(quiz.answer);

  return (
    <div className="h-screen min-h-[100dvh] overflow-hidden bg-white flex flex-col">
      <header className="shrink-0 border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
        <button
          onClick={onBack}
          aria-label="이전 화면으로 가기"
          className="flex items-center gap-2 text-xl font-semibold text-slate-700 active:opacity-80"
        >
          ← 뒤로
        </button>
        <span className="text-sm font-medium text-slate-500">
          {quiz.domain} · {DIFFICULTY_LABELS[quiz.difficulty] ?? quiz.difficulty}
        </span>
      </header>

      <main className="flex-1 overflow-hidden flex flex-col items-center gap-5 p-6">
        <section className="flex-1 flex flex-col justify-center items-center w-full max-w-[92%]">
          {quiz.instruction && (
            <p className="mb-3 text-lg font-semibold text-slate-500 text-center">
              {quiz.instruction}
            </p>
          )}
          <p className="text-4xl font-bold text-slate-900 leading-relaxed text-center break-words">
            {quiz.prompt}
          </p>
        </section>

        {options.length === 0 ? (
          <p className="text-xl text-slate-500 text-center">
            정답 입력 방식의 문제입니다.
          </p>
        ) : submitted ? (
          <FeedbackBlock isCorrect={isCorrect ?? false} answerText={answerText} />
        ) : (
          <OptionGrid
            options={options}
            selected={selected}
            disabled={submitted}
            onSelect={handleOptionSelect}
          />
        )}

        <button
          onClick={() => {
            // 이동은 onAnswer를 수신한 부모 컴포넌트가 수행합니다.
          }}
          disabled={!submitted}
          className="w-full shrink-0 min-h-[84px] rounded-2xl border-2 border-emerald-600 bg-emerald-600 px-6 text-white text-xl font-bold shadow-lg active:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitted ? "다음" : "보기를 선택해 주세요"}
        </button>
      </main>
    </div>
  );
}
