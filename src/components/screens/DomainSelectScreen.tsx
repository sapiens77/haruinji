// src/components/screens/DomainSelectScreen.tsx
// 인지 영역 선택 화면 — 8개 영역을 큰 그리드 버튼으로 표시.
// 영역 선택 시 onSelect(domain)로 다음 화면(난이도 선택)으로 이동.
// 인증/토큰 불필요. 한 화면에 딱 맞게 배치 (스크롤 금지).
"use client";

import React from "react";
import {
  COGNITIVE_DOMAINS,
  DOMAIN_LABELS,
  type CognitiveDomain,
} from "@/lib/cognitiveBank";
import {
  ArrowLeft,
  Brain,
  Calculator,
  Clock,
  Link,
  Map,
  MessageSquare,
  RefreshCw,
  Target,
} from "lucide-react";

export interface DomainSelectScreenProps {
  onSelect: (domain: CognitiveDomain) => void;
  onBack: () => void;
}

const DOMAIN_ICONS: Record<CognitiveDomain, React.ElementType> = {
  orientation: Map,
  selectiveAttention: Target,
  memoryEncoding: Brain,
  numberConcepts: Calculator,
  semanticAssociation: Link,
  attentionSwitching: RefreshCw,
  delayedRecall: Clock,
  selfExpression: MessageSquare,
};

export const DomainSelectScreen: React.FC<DomainSelectScreenProps> = ({
  onSelect,
  onBack,
}) => {
  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-900 overflow-hidden flex flex-col">
      {/* 헤더: 뒤로 가기 + 제목 */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 bg-white border-b border-slate-200 shrink-0">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-sm sm:text-base hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span className="hidden sm:inline">뒤로</span>
        </button>
        <h1 className="font-black text-lg sm:text-xl tracking-tight text-slate-900">
          인지 영역 선택
        </h1>
        <div className="w-10 sm:w-12 shrink-0" />
      </header>

      <main className="flex-1 overflow-hidden px-4 sm:px-6 py-5 sm:py-8">
        <p className="text-sm sm:text-base text-slate-600 mb-6 sm:mb-10 text-center">
          훈련하고 싶은 인지 영역을 선택해 주세요.
        </p>

        {/* 2열 × 4행 그리드: 8개 영역, 버튼이 남은 높이를 모두 채워 한 화면에 맞춤 */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5 h-full">
          {COGNITIVE_DOMAINS.map((domain) => {
            const Icon = DOMAIN_ICONS[domain];
            const label = DOMAIN_LABELS[domain];
            return (
              <button
                key={domain}
                type="button"
                onClick={() => onSelect(domain)}
                className="flex flex-col items-center justify-center gap-2 px-4 py-5 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 font-bold text-lg sm:text-xl leading-none shadow-sm hover:border-emerald-500 hover:bg-emerald-50 active:bg-emerald-100 transition-all touch-manipulation"
              >
                <Icon className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600 shrink-0" />
                <span className="text-center">{label}</span>
                <span className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {domain}
                </span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
};
