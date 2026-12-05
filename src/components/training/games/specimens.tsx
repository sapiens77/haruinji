"use client";

import type { ReactNode } from "react";
import { RotateCcwClock } from "lucide-react";
import { TrainingCardFace } from "@/components/training/TrainingCardFace";
import { FOUR_COLORS, STROOP_INK } from "@/lib/screenTraining";
import type { GameId } from "./catalog";

// 시작 카드 견본. 실제 자극 모양을 줄인 그림이다(장식 아님). 프로토타입 SPEC와 같다.
// 상위 상자가 aria-hidden이므로 접근성 이름은 달지 않는다.

const SP = "flex max-w-full flex-wrap items-center justify-center gap-3";
const EQ = "text-[34px] font-black text-[var(--gd)]";
const CHIP_BASE =
  "rounded-xl px-3 py-1.5 text-center text-[20px] font-extrabold short:px-2 short:py-1 short:text-[17px] wide:px-4 wide:py-2 wide:text-[26px]";
const CHIP = `${CHIP_BASE} border-2 border-hj-edge`;
// 같은 낱말 찾기 3x3 칸용. CHIP과 같되 짧은 화면에서 세로를 더 줄인다(CHIP은 나중에 떠올리기 견본이 쓰므로 그대로 둔다).
const CELL = "rounded-xl border-2 border-hj-edge px-3 py-1.5 text-center text-[20px] font-extrabold wide:px-4 wide:py-2 wide:text-[26px] short:px-2 short:py-0.5 short:text-[17px] short:leading-none";
const CELL_HIT = "rounded-xl border-[3px] border-hj-ink bg-[var(--g)] px-3 py-1.5 text-center text-[20px] font-extrabold text-white wide:px-4 wide:py-2 wide:text-[26px] short:px-2 short:py-0.5 short:text-[17px] short:leading-none";
const NCHIP = "grid size-[52px] place-items-center rounded-[14px] border-[3px] text-[26px] font-black short:size-10 short:text-[22px]";
const NCHIP_ON = `${NCHIP} border-hj-ink bg-hj-tile`;
const NCHIP_HOLE = `${NCHIP} border-dashed border-[var(--gd)] bg-[var(--gs)] text-[var(--gd)]`;
const WCARD_BASE = "rounded-[18px] px-[18px] py-3 text-[28px] font-black";
const WCARD = `${WCARD_BASE} border-[3px] border-hj-ink bg-hj-tile shadow-[0_5px_0_var(--color-hj-ink)]`;
const WHOLE = `${WCARD_BASE} border-[3px] border-dashed border-[var(--gd)] bg-[var(--gs)] text-[var(--gd)] min-w-[2.4em] text-center`;
const SLOT =
  "inline-grid min-w-[1.5em] place-items-center rounded-xl border-[3px] border-dashed border-hj-edge px-[0.12em] leading-[1.15] text-hj-muted";
const CAL_DOT = "absolute top-1/2 -mt-1.5 size-3 rounded-full border-2 border-hj-ink bg-hj-stage";
// 카드 두 장과 화살표가 한 줄에 들어가도록 그림을 줄인다(상자 안쪽 너비 390 298 · 360 276 · 1280 576).
const CARD =
  "grid place-items-center rounded-[22px] border-[3px] border-hj-ink bg-hj-tile px-2.5 py-2 shadow-[0_4px_0_var(--color-hj-ink)] short:px-1.5 short:py-1 [&_svg]:h-auto [&_svg]:w-[88px] short:[&_svg]:w-[84px] wide:[&_svg]:w-[200px]";

const WORDS = ["사과", "포도", "사과", "수박", "바나나", "포도", "바나나", "사과", "수박"];
const NODES: [number, number, string, boolean][] = [
  [30, 90, "1", true],
  [100, 28, "2", true],
  [160, 80, "3", true],
  [196, 26, "4", false],
  [62, 30, "5", false],
];

const SPEC: Record<GameId, ReactNode> = {
  stroop: (
    <div className="flex flex-col items-center gap-3">
      <span className="text-[64px] leading-none font-black short:text-[48px] wide:text-[96px]" style={{ color: STROOP_INK["빨강"] }}>
        파랑
      </span>
      <span className="flex gap-2">
        {FOUR_COLORS.map((c) => (
          <i key={c} className="size-[26px] rounded-full border-[3px] border-hj-ink" style={{ background: STROOP_INK[c] }} />
        ))}
      </span>
    </div>
  ),
  cards: (
    <div className={SP}>
      <div className={CARD}>
        <TrainingCardFace card={{ shape: "star", color: "파랑", count: 3 }} />
      </div>
      <span className={EQ}>→</span>
      <div className={CARD}>
        <TrainingCardFace card={{ shape: "square", color: "파랑", count: 3 }} />
      </div>
    </div>
  ),
  orientation: (
    <div className="flex w-[220px] flex-col overflow-hidden rounded-[22px] border-[3px] border-hj-ink bg-hj-tile shadow-[0_4px_0_var(--color-hj-ink)]">
      <div className="relative flex h-[34px] items-center justify-center border-b-[3px] border-hj-ink bg-[var(--g)] text-[16px] font-black text-white short:h-[26px] short:text-[15px]">
        <i aria-hidden className={`${CAL_DOT} left-3.5`} />
        <i aria-hidden className={`${CAL_DOT} right-3.5`} />
        오늘
      </div>
      <div className="flex flex-col items-center gap-2 p-2 short:gap-1 short:py-1">
        <div className="flex items-center gap-1 text-[28px] font-black short:text-[20px]">
          <b className={SLOT}>?</b>월<b className={SLOT}>?</b>일
        </div>
        <div className="flex items-center gap-1 text-[22px] font-black short:text-[16px]">
          <b className={SLOT}>?</b>요일
        </div>
      </div>
    </div>
  ),
  selectiveAttention: (
    <div className="grid grid-cols-3 gap-1.5 short:gap-1">
      {WORDS.map((w, i) => (
        <b key={`${w}-${i}`} className={w === "사과" ? CELL_HIT : CELL}>
          {w}
        </b>
      ))}
    </div>
  ),
  memoryEncoding: (
    <div className="flex flex-col items-center gap-2">
      <div className="flex min-w-0 flex-col items-center gap-2 rounded-[26px] border-[3px] border-hj-ink bg-hj-tile px-[26px] py-2.5 shadow-[0_4px_0_var(--color-hj-ink)]">
        <b className="text-[40px] leading-[1.1] font-black tracking-[-0.02em]">강아지</b>
      </div>
      <div className="flex gap-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className={`size-5 rounded-full border-[3px] border-hj-ink ${i < 3 ? "bg-[var(--g)]" : "bg-hj-tile"}`} />
        ))}
      </div>
    </div>
  ),
  numberConcepts: (
    <div className="flex max-w-[360px] flex-wrap justify-center gap-2 short:gap-1.5">
      {["1", "2", "3", "4", "?", "6"].map((t, i) => (
        <b key={`${t}-${i}`} className={t === "?" ? NCHIP_HOLE : NCHIP_ON}>
          {t}
        </b>
      ))}
    </div>
  ),
  semanticAssociation: (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <b className={WCARD}>기쁘다</b>
      <span className={EQ}>≈</span>
      <b className={WHOLE}>?</b>
    </div>
  ),
  attentionSwitching: (
    <svg viewBox="0 0 220 120" width={220} height={120} aria-hidden="true" className="shrink-0 short:h-[100px] short:w-[183px]">
      <polyline
        points="30,90 100,28 160,80"
        fill="none"
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ stroke: "var(--gd)" }}
      />
      {NODES.map(([x, y, t, done]) => (
        <g key={t}>
          <circle
            cx={x}
            cy={y}
            r={20}
            strokeWidth={3}
            style={{ fill: done ? "var(--g)" : "var(--color-hj-tile)", stroke: "var(--color-hj-ink)" }}
          />
          <text
            x={x}
            y={y + 8}
            textAnchor="middle"
            fontSize={22}
            fontWeight={900}
            style={{ fill: done ? "white" : "var(--color-hj-ink)" }}
          >
            {t}
          </text>
        </g>
      ))}
    </svg>
  ),
  delayedRecall: (
    <div className="flex flex-col items-center gap-2.5">
      <div className="grid grid-cols-[repeat(5,auto)] gap-1.5">
        {["시계", "꽃", "배", "의자", "문"].map((w) => (
          <b key={w} className={CHIP}>
            {w}
          </b>
        ))}
      </div>
      <span className="inline-flex items-center gap-2 rounded-full bg-[var(--gs)] px-3.5 py-1.5 text-[18px] font-extrabold text-[var(--gd)]">
        <RotateCcwClock size={20} strokeWidth={3} aria-hidden />
        잠시 뒤에 다시
      </span>
    </div>
  ),
  selfExpression: (
    <div className="flex w-[calc(100%-12px)] max-w-[300px] -rotate-1 flex-col gap-2.5 rounded-[26px] border-[3px] border-hj-ink bg-hj-tile px-4 py-3 short:py-1.5 shadow-[0_4px_0_var(--color-hj-ink)]">
      <p className="text-[22px] leading-[1.4] font-black break-keep short:text-[20px]">
        제가 가장 좋아하는 계절은{" "}
        <span aria-hidden className="mx-[0.15em] inline-block h-[0.9em] w-[3em] border-b-[5px] border-[var(--g)]" /> 입니다.
      </p>
    </div>
  ),
};

export function GameSpecimen({ id }: { id: GameId }) {
  return <>{SPEC[id]}</>;
}
