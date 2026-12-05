"use client";

import { Play, X } from "lucide-react";
import { GAMES, gameVars } from "./catalog";
import { FullscreenButton } from "./FullscreenButton";
import { ChromeButton } from "./StageKit";
import { GameSpecimen } from "./specimens";

// 홈 캐비닛. 토큰을 누르면 고르기만 하고, 시작은 패널의 '시작하기'로 한다.
export function GameSelect({
  selected,
  onSelect,
  onStart,
  onClose,
}: {
  selected: number;
  onSelect: (index: number) => void;
  onStart: () => void;
  onClose: () => void;
}) {
  const g = GAMES[selected];
  return (
    <main
      style={gameVars(g)}
      className="hj-stage grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-3 overflow-hidden bg-hj-stage px-3 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] text-hj-ink short:gap-2 short:pt-2.5 wide:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] wide:grid-rows-[auto_minmax(0,1fr)] wide:gap-x-7 wide:gap-y-5 wide:px-7 wide:pt-5 wide:pb-7"
    >
      <header className="group flex items-center justify-between gap-3 wide:col-span-2">
        <p className="flex min-w-0 items-baseline gap-2.5">
          <b className="text-[26px] font-black tracking-[-0.03em]">하루인지</b>
          {/* 640px 아래에서 전체화면 버튼이 그려지면 폭이 모자라 숨긴다(360x640 실측) */}
          <span className="text-[17px] font-bold whitespace-nowrap text-hj-muted max-sm:group-has-[[data-fullscreen]]:hidden">오늘의 놀이</span>
        </p>
        <div className="flex items-center gap-2.5">
          <FullscreenButton />
          <ChromeButton onClick={onClose} icon={X} label="닫기" aria-label="닫기 · 평가 기록으로" />
        </div>
      </header>
      <section
        aria-labelledby="hj-box"
        className="mb-2 flex min-h-0 flex-col gap-2.5 rounded-[28px] border-[3px] border-hj-ink bg-[var(--g)] p-[18px] text-white shadow-[0_8px_0_var(--color-hj-ink)] short:gap-2 short:p-3.5 wide:gap-3.5 wide:p-7"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl border-[3px] border-hj-ink bg-hj-tile text-[var(--gd)] short:size-11">
            <g.icon className="size-8 short:size-[26px]" strokeWidth={2.5} aria-hidden />
          </span>
          <span className="text-[17px] leading-[1.3] font-extrabold wide:text-[19px]">
            {selected + 1} / {GAMES.length} · {g.area}
          </span>
        </div>
        <h1
          id="hj-box"
          className="text-[40px] leading-[1.08] font-black tracking-[-0.03em] short:text-[32px] wide:text-[60px]"
        >
          {g.name}
        </h1>
        <p className="text-[21px] leading-[1.35] font-bold break-keep short:text-[19px] wide:text-[26px]">{g.rule}</p>
        <div
          aria-hidden
          className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[20px] border-[3px] border-hj-ink bg-hj-tile p-2.5 text-hj-ink"
        >
          <GameSpecimen id={g.id} />
        </div>
        <button
          type="button"
          onClick={onStart}
          className="mb-1.5 flex min-h-[72px] items-center justify-center gap-3 rounded-[22px] border-[3px] border-hj-ink bg-hj-ink text-[26px] font-black text-hj-tile shadow-[0_6px_0_var(--gd)] transition-[transform,box-shadow] duration-75 active:translate-y-1 active:shadow-[0_2px_0_var(--gd)] short:min-h-16 short:text-[24px]"
        >
          <Play size={30} strokeWidth={3} aria-hidden />
          시작하기
        </button>
      </section>
      <nav aria-label="놀이 고르기" className="grid grid-cols-5 gap-2 wide:grid-cols-2 wide:auto-rows-[minmax(0,1fr)] wide:gap-3">
        {GAMES.map((x, i) => (
          <button
            key={x.id}
            type="button"
            style={gameVars(x)}
            aria-pressed={i === selected}
            aria-label={x.name}
            onClick={() => onSelect(i)}
            className="group mb-1 flex min-h-20 flex-col items-center justify-center gap-[5px] rounded-[18px] border-[3px] border-hj-ink bg-[var(--gs)] px-0.5 py-1.5 text-[var(--gd)] shadow-[0_4px_0_var(--color-hj-ink)] transition-[transform,box-shadow] duration-75 active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-hj-ink)] aria-pressed:translate-y-[3px] aria-pressed:bg-[var(--g)] aria-pressed:text-white aria-pressed:shadow-[0_1px_0_var(--color-hj-ink)] short:min-h-[66px] wide:min-h-0 wide:flex-row wide:justify-start wide:gap-3.5 wide:px-[18px] wide:py-2.5"
          >
            <x.icon className="size-7 short:size-6 wide:size-[34px]" strokeWidth={2.5} aria-hidden />
            <span className="text-[16px] font-extrabold whitespace-nowrap text-hj-ink group-aria-pressed:text-white wide:hidden">
              {x.short}
            </span>
            <span className="hidden flex-col text-left text-[22px] leading-[1.2] font-black text-hj-ink group-aria-pressed:text-white wide:flex">
              {x.name}
              <small className="text-[16px] font-bold text-hj-muted group-aria-pressed:text-white">{x.area}</small>
            </span>
          </button>
        ))}
      </nav>
    </main>
  );
}
