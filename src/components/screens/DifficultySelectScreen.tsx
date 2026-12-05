"use client";

import React, { useState } from "react";
import { type CognitiveDifficulty } from "@/lib/cognitiveBank";

type DifficultySelectScreenProps = {
  onSelect: (difficulty: CognitiveDifficulty) => void;
  onBack: () => void;
};

const DIFFICULTIES: { value: CognitiveDifficulty; label: string }[] = [
  { value: "easy", label: "쉬움" },
  { value: "medium", label: "보통" },
  { value: "hard", label: "어려움" },
];

export function DifficultySelectScreen({
  onSelect,
  onBack,
}: DifficultySelectScreenProps) {
  const [selected, setSelected] = useState<CognitiveDifficulty | null>(null);

  return (
    <section
      className="h-screen overflow-hidden bg-white text-slate-900 flex flex-col items-center justify-center gap-6 px-6 sm:px-8"
    >
      <h2 className="text-3xl sm:text-4xl font-black leading-tight text-center">
        난이도를 선택하세요
      </h2>
      <p className="text-base sm:text-lg text-slate-600 text-center">
        자신의 수준에 맞는 난이도를 골라 문제 풀이를 시작하세요.
      </p>

      <div className="flex flex-col w-full max-w-md gap-3">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.value}
            type="button"
            onClick={() => {
              setSelected(d.value);
              onSelect(d.value);
            }}
            className={`w-full rounded-3xl border-2 px-8 py-5 text-2xl font-black shadow-lg active:scale-95 transition ${
              selected === d.value
                ? "border-indigo-600 bg-indigo-600 text-white shadow-indigo-200"
                : "border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mt-6 w-full max-w-xs rounded-3xl border border-slate-300 bg-white px-8 py-4 text-base font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition active:scale-95"
      >
        뒤로 가기
      </button>
    </section>
  );
}
