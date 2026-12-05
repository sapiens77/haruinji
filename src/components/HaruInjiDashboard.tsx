// src/components/HaruInjiDashboard.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { EvaluationHome } from "@/components/evaluation/EvaluationHome";
import { ScreenTraining } from "@/components/training/ScreenTraining";
import { Brain } from "lucide-react";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f1b16]";

export const HaruInjiDashboard: React.FC = () => {
  const [surface, setSurface] = useState<"screen" | "record">("screen");
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // 놀이 화면이 사라지면 포커스를 잃으므로 기록 화면 제목으로 옮긴다.
    if (surface === "record") titleRef.current?.focus();
  }, [surface]);

  if (surface === "screen") {
    return (
      <div className="fixed inset-0 z-40 flex h-dvh flex-col overflow-hidden bg-hj-stage text-hj-ink">
        <ScreenTraining onClose={() => setSurface("record")} />
      </div>
    );
  }

  const tabClass = (on: boolean) =>
    `min-h-12 rounded-lg px-3 text-sm font-medium transition-colors ${focusRing} ${
      on ? "bg-[#1f1b16] text-[#f7f4ee]" : "text-[#5e554a] hover:bg-[#efe9df]"
    }`;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#f7f4ee] text-[#1f1b16]">
      <header className="sticky top-0 z-30 border-b border-[#1f1b16]/8 bg-[#fdfbf7]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#1f1b16] text-[#f7f4ee]">
              <Brain className="size-4" strokeWidth={1.5} aria-hidden />
            </div>
            <div>
              <span className="text-xl font-medium tracking-normal">하루인지</span>
              <span className="mt-1 block h-0.5 w-8 bg-[#1f1b16]" aria-hidden />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <section className="mb-8">
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="mb-4 text-3xl font-medium leading-snug tracking-normal"
          >
            화면 놀이 평가
          </h1>
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#1f1b16]/8 bg-[#fdfbf7] p-1">
            <button type="button" onClick={() => setSurface("screen")} className={tabClass(false)}>
              화면 놀이
            </button>
            <button type="button" aria-current="page" className={tabClass(true)}>
              기록
            </button>
          </div>
        </section>

        <EvaluationHome />
      </main>

      <footer className="mt-12 border-t border-[#1f1b16]/8 py-6 text-center text-xs text-[#7b7266]">
        <p>하루인지 · 어르신 인지 연습</p>
      </footer>
    </div>
  );
};
