"use client";

import React from "react";

type IntroScreenProps = {
  onStart: () => void;
};

export function IntroScreen({ onStart }: IntroScreenProps) {
  return (
    <section
      className="h-screen overflow-hidden bg-white text-slate-900 flex flex-col items-center justify-center gap-8 px-6 sm:px-10"
    >
      <h1 className="text-4xl sm:text-5xl font-black leading-tight text-center">
        하루인지 인지훈련에 오신 것을 환영합니다
      </h1>

      <div className="grid w-full max-w-lg gap-4 text-left">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <p className="text-lg sm:text-xl font-bold">훈련 영역</p>
          <p className="mt-1 text-base sm:text-lg text-slate-700 leading-relaxed">
            주의력, 기억력, 언어, 실행기능 등 일상 인지 기능을 훈련하는 과제들입니다.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <p className="text-lg sm:text-xl font-bold">난이도</p>
          <p className="mt-1 text-base sm:text-lg text-slate-700 leading-relaxed">
            초급부터 상급까지 단계별로 구성되어 있습니다. 자신의 수준에 맞게 시작하세요.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <p className="text-lg sm:text-xl font-bold">문제 수</p>
          <p className="mt-1 text-base sm:text-lg text-slate-700 leading-relaxed">
            한 훈련에 보통 10~20문제가 출제되며, 끝까지 풀면 연습 기록이 저장됩니다.
          </p>
        </div>
      </div>

      <button
        onClick={onStart}
        className="mt-4 sm:mt-8 w-full sm:max-w-xs rounded-3xl border-2 border-slate-900 bg-slate-900 px-8 sm:px-12 py-5 sm:py-6 text-3xl sm:text-4xl font-black text-white shadow-xl hover:bg-slate-800 transition active:scale-95"
      >
        시작
      </button>
    </section>
  );
}
