"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import confetti from "canvas-confetti";
import { Check, ChevronRight, Info, LayoutGrid, Mic, RotateCcw, X, type LucideIcon } from "lucide-react";
import { gameVars, type GameMeta } from "./catalog";

// 게임 화면 공통 부품. 클래스 문자열과 값은 HANDOFF §2–§4 그대로다.

export function StageShell({ game, children }: { game: GameMeta; children: ReactNode }) {
  return (
    <main
      style={gameVars(game)}
      className="hj-stage flex h-full min-h-0 flex-col gap-2.5 overflow-hidden bg-hj-stage px-3 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] text-hj-ink short:gap-2 short:pt-2.5 wide:gap-3.5 wide:px-7 wide:pt-5 wide:pb-7"
    >
      {children}
    </main>
  );
}

export function ChromeButton({
  onClick,
  icon: Icon,
  label,
  "aria-label": ariaLabel,
}: {
  onClick: () => void;
  icon: LucideIcon;
  label: string;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="mb-1 inline-flex min-h-14 shrink-0 items-center gap-1.5 rounded-[18px] border-[3px] border-hj-ink bg-hj-tile pr-[18px] pl-3.5 text-[19px] font-extrabold shadow-[0_4px_0_var(--color-hj-ink)] transition-[transform,box-shadow] duration-75 active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-hj-ink)]"
    >
      <Icon size={24} strokeWidth={3} aria-hidden />
      {label}
    </button>
  );
}

function GameName({ game }: { game: GameMeta }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <span className="grid size-11 shrink-0 place-items-center rounded-[14px] border-[3px] border-hj-ink bg-[var(--g)] text-white">
        <game.icon size={26} strokeWidth={2.5} aria-hidden />
      </span>
      <span className="truncate text-[22px] font-black tracking-[-0.02em]">{game.name}</span>
    </div>
  );
}

export function GameHeader({
  game,
  done,
  total,
  rule,
  onQuit,
  extra,
}: {
  game: GameMeta;
  done: number;
  total: number;
  rule: string;
  onQuit?: () => void;
  extra?: ReactNode;
}) {
  const cur = Math.min(done + 1, total);
  return (
    <>
      <header className="flex shrink-0 items-center gap-2.5">
        {onQuit && <ChromeButton onClick={onQuit} icon={X} label="그만" />}
        <GameName game={game} />
        {extra}
        <span className="text-[22px] font-black whitespace-nowrap tabular-nums" aria-label={`${total}개 중 ${cur}번째`}>
          {cur} / {total}
        </span>
      </header>
      <div aria-hidden className="grid shrink-0 gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {Array.from({ length: total }, (_, i) => (
          <i
            key={i}
            className={`h-3 rounded-full border-2 border-hj-ink ${i < done ? "bg-hj-ink" : i === done ? "bg-[var(--g)]" : "bg-hj-tile"}`}
          />
        ))}
      </div>
      <p className="flex shrink-0 items-start gap-2.5 rounded-[18px] bg-[var(--gs)] px-4 py-3 text-[20px] leading-[1.35] font-extrabold break-keep text-[var(--gd)] short:px-3.5 short:py-2 short:text-[18px] wide:px-5 wide:py-3.5 wide:text-[24px]">
        <Info size={24} strokeWidth={2.5} className="mt-0.5 shrink-0" aria-hidden />
        {rule}
      </p>
    </>
  );
}

const SCENE = "flex min-h-0 flex-col gap-2.5 overflow-hidden rounded-[24px] bg-hj-stage-deep p-3.5 shadow-[inset_0_4px_0_rgba(26,22,18,0.10)] short:p-2.5 wide:p-6";
const STIM = "flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-3";

export const PLAY = {
  choice: { wrap: "flex min-h-0 flex-1 flex-col gap-3 wide:flex-row wide:gap-6", scene: `${SCENE} flex-1 wide:flex-[1.15]`, answers: "grid shrink-0 grid-cols-2 gap-3 wide:flex-1 wide:auto-rows-[minmax(0,1fr)] wide:gap-4" },
  board: { wrap: "flex min-h-0 flex-1 flex-col gap-3 wide:flex-row wide:gap-6", scene: `${SCENE} shrink-0 wide:flex-[0.8] wide:justify-center`, answers: "grid min-h-0 flex-1 auto-rows-[minmax(0,1fr)] gap-3 wide:flex-[1.4] wide:gap-4" },
  full: { wrap: "flex min-h-0 flex-1 flex-col gap-3 wide:gap-6", scene: `${SCENE} flex-1`, answers: "shrink-0" },
  stack: { wrap: "flex min-h-0 flex-1 flex-col gap-3 wide:gap-6", scene: `${SCENE} flex-1`, answers: "grid shrink-0 gap-3 wide:mx-auto wide:w-full wide:max-w-[760px]" },
} as const;

export function PlayArea({
  layout,
  scene,
  feedback,
  answers,
  answerClass,
}: {
  layout: keyof typeof PLAY;
  scene: ReactNode;
  feedback?: ReactNode;
  answers: ReactNode;
  answerClass?: string;
}) {
  return (
    <div className={PLAY[layout].wrap}>
      <section className={PLAY[layout].scene}>
        <div data-stim tabIndex={-1} className={STIM}>
          {scene}
        </div>
        {feedback}
      </section>
      <section className={`${PLAY[layout].answers} ${answerClass ?? ""}`}>{answers}</section>
    </div>
  );
}

const TILE = "relative mb-1.5 flex items-center justify-center gap-2.5 rounded-[20px] border-[3px] px-3 py-2 text-center text-[26px] leading-[1.2] font-extrabold break-keep transition-[transform,box-shadow,background-color] duration-75 short:text-[24px] wide:text-[36px]";
const TILE_SIZE = "min-h-[88px] short:min-h-[68px] wide:min-h-0";
const TILE_BOARD = "min-h-16 short:min-h-16 wide:min-h-16";
const TILE_STATE = {
  idle: "border-hj-ink bg-hj-tile text-hj-ink shadow-[0_6px_0_var(--color-hj-ink)] active:translate-y-1 active:shadow-[0_2px_0_var(--color-hj-ink)]",
  go: "border-hj-ink bg-[var(--g)] text-white shadow-[0_6px_0_var(--color-hj-ink)] active:translate-y-1 active:shadow-[0_2px_0_var(--color-hj-ink)]",
  right: "border-hj-ink bg-hj-right text-white shadow-[0_6px_0_var(--color-hj-ink)]",
  wrong: "animate-hj-shake border-hj-ink bg-hj-wrong text-white shadow-[0_6px_0_var(--color-hj-ink)]",
  off: "translate-y-1 border-hj-edge bg-hj-off text-hj-muted shadow-[0_2px_0_var(--color-hj-edge)]",
  missed: "translate-y-1 border-dashed border-hj-right bg-hj-right-soft text-hj-right-deep shadow-none",
} as const;

export function AnswerTile({
  state,
  board,
  onClick,
  children,
}: {
  state: keyof typeof TILE_STATE;
  board?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  const disabled = state === "right" || state === "wrong" || state === "off" || state === "missed";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${TILE} ${board ? TILE_BOARD : TILE_SIZE} ${TILE_STATE[state]}`}
    >
      {children}
      {state === "right" && (
        <span className="absolute -top-3 -right-2 wide:-top-3.5 grid size-6 place-items-center rounded-full bg-white text-hj-right">
          <Check size={16} strokeWidth={3.5} aria-hidden />
        </span>
      )}
      {state === "wrong" && (
        <span className="absolute -top-3 -right-2 wide:-top-3.5 grid size-6 place-items-center rounded-full bg-white text-hj-wrong">
          <X size={16} strokeWidth={3.5} aria-hidden />
        </span>
      )}
      {state === "missed" && (
        <span className="absolute -top-3 -right-2 wide:-top-3.5 grid h-6 place-items-center rounded-full bg-hj-right px-2.5 text-[16px] font-black text-white">
          놓침
        </span>
      )}
    </button>
  );
}

// 답한 뒤 화면 가운데에 띄우는 피드백. 위치는 바깥 막(grid place-items-center)이 잡는다.
// translate로 가운데 맞추지 않으므로 안쪽 X 원의 흔들림(translate 키프레임)이 위치를 건드리지 않는다.
export const RIGHT_MS = 1500; // 맞음 카드가 머무는 시간. 부르는 쪽 타이머가 쓴다.
const NEXT_GUARD_MS = 500; // 틀림 카드가 뜬 직후의 누름은 무시한다. 폰에서 버튼이 방금 누른 타일 자리와 겹친다.

export type FeedbackSlab = { kind: "pick" | "answer"; label: string; value: ReactNode };

const CF_WRAP = "fixed inset-0 z-50 grid animate-hj-fade place-items-center overflow-hidden bg-hj-ink/50 p-4";
const CF_CARD =
  "flex w-full animate-hj-pop flex-col items-center gap-3 rounded-[28px] border-[3px] border-hj-ink bg-hj-tile text-center shadow-[0_8px_0_var(--color-hj-ink)] short:gap-2 wide:gap-4";
const CF_CARD_OK = "max-w-[340px] px-5 pt-7 pb-[26px] short:px-[18px] short:pt-[22px] short:pb-5 wide:max-w-[400px] wide:px-7 wide:pt-9 wide:pb-8";
const CF_CARD_NO = "max-w-[400px] px-5 pt-6 pb-[18px] short:px-4 short:pt-4 short:pb-3 wide:max-w-[520px] wide:px-8 wide:pt-8 wide:pb-[26px]";
const CF_MARK_OK = "relative grid size-28 shrink-0 animate-hj-check place-items-center rounded-full bg-hj-right text-white short:size-24 wide:size-[136px]";
const CF_MARK_NO = "grid size-[88px] shrink-0 animate-hj-shake-slow place-items-center rounded-full bg-hj-wrong text-white short:size-[72px] wide:size-[104px]";
const CF_RING = "pointer-events-none absolute inset-0 animate-hj-ring rounded-full border-[5px] border-hj-right opacity-0";
const CF_ICON_OK = "size-[68px] short:size-14 wide:size-20";
const CF_ICON_NO = "size-[52px] short:size-11 wide:size-[60px]";
const CF_TITLE_OK = "text-[40px] leading-[1.15] font-black tracking-[-0.02em] break-keep text-hj-right-deep short:text-[36px] wide:text-[48px]";
const CF_TITLE_NO = "text-[36px] leading-[1.15] font-black tracking-[-0.02em] break-keep text-hj-wrong-deep short:text-[32px] wide:text-[44px]";
const CF_HINT = "text-[22px] leading-[1.3] font-extrabold break-keep text-hj-muted short:text-[20px] wide:text-[24px]";
const CF_SLAB = "flex flex-col items-start gap-0.5 rounded-[20px] border-[3px] px-3.5 pt-2 pb-2.5 text-left short:px-3 short:pt-1.5 short:pb-2 wide:px-[18px] wide:pt-2.5 wide:pb-3";
const CF_SLAB_TONE = { pick: "border-hj-wrong bg-hj-wrong-soft", answer: "border-dashed border-hj-right bg-hj-right-soft" } as const;
const CF_KEY = "flex items-center gap-2 text-[19px] leading-[1.3] font-black wide:text-[22px]";
const CF_KEY_TONE = { pick: "text-hj-wrong-deep", answer: "text-hj-right-deep" } as const;
const CF_DOT = "grid size-7 shrink-0 place-items-center rounded-full text-white wide:size-8";
const CF_DOT_TONE = { pick: "bg-hj-wrong", answer: "bg-hj-right" } as const;
const CF_VALUE = "flex flex-wrap items-center gap-x-4 text-[32px] leading-[1.2] font-black break-keep text-hj-ink short:text-[28px] wide:text-[36px]";

export function CenterFeedback({
  ok,
  title,
  hint,
  slabs = [],
  nextLabel = "다음",
  onNext,
}: {
  ok: boolean;
  title: string;
  hint?: string;
  slabs?: FeedbackSlab[];
  nextLabel?: "다음" | "계속" | "결과";
  onNext?: () => void;
}) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = performance.now();
    btn.current?.focus({ preventScroll: true });
    // 틀림 카드에는 버튼이 하나뿐이다. Tab이 카드 밖으로 나가지 않게 버튼에 고정한다.
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !btn.current) return;
      e.preventDefault();
      btn.current.focus();
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      // 닫힌 뒤 포커스가 사라졌으면 다음 문제의 장면으로 옮긴다. 답 타일이 아니므로 Enter 반복 입력이 답이 되지 않는다.
      requestAnimationFrame(() => {
        if (document.activeElement && document.activeElement !== document.body) return;
        document.querySelector<HTMLElement>(".hj-stage [data-stim]")?.focus({ preventScroll: true });
      });
    };
  }, []);

  const Mark = ok ? Check : X;
  return (
    <div data-feedback={ok ? "right" : "wrong"} className={CF_WRAP}>
      <div
        role={ok ? "status" : "alertdialog"}
        aria-modal={ok ? undefined : true}
        aria-labelledby={`${id}-t`}
        aria-describedby={ok ? undefined : `${id}-d`}
        className={`${CF_CARD} ${ok ? CF_CARD_OK : CF_CARD_NO}`}
      >
        <span className={ok ? CF_MARK_OK : CF_MARK_NO}>
          {ok && <span aria-hidden className={CF_RING} />}
          <Mark strokeWidth={4} aria-hidden className={ok ? CF_ICON_OK : CF_ICON_NO} />
        </span>
        <p id={`${id}-t`} className={ok ? CF_TITLE_OK : CF_TITLE_NO}>
          {title}
        </p>
        {ok ? (
          hint && <p className={CF_HINT}>{hint}</p>
        ) : (
          <>
            <div id={`${id}-d`} className="flex w-full flex-col gap-2.5">
              {hint && <p className={CF_HINT}>{hint}</p>}
              {slabs.map((s, i) => {
                const Icon = s.kind === "pick" ? X : Check;
                return (
                  <div key={i} className={`${CF_SLAB} ${CF_SLAB_TONE[s.kind]}`}>
                    <p className={`${CF_KEY} ${CF_KEY_TONE[s.kind]}`}>
                      <span className={`${CF_DOT} ${CF_DOT_TONE[s.kind]}`}>
                        <Icon size={18} strokeWidth={4} aria-hidden />
                      </span>
                      {s.label}
                    </p>
                    <div className={CF_VALUE}>{s.value}</div>
                  </div>
                );
              })}
            </div>
            <button
              ref={btn}
              type="button"
              onClick={() => {
                if (performance.now() - openedAt.current >= NEXT_GUARD_MS) onNext?.();
              }}
              className={`${BIG} ${BIG_PRIMARY} mt-1 w-full wide:min-h-20 wide:text-[26px]`}
            >
              {nextLabel}
              <ChevronRight size={28} strokeWidth={3} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const BIG = "mb-1.5 flex min-h-[72px] items-center justify-center gap-2.5 rounded-[22px] border-[3px] border-hj-ink px-4 text-[24px] font-black whitespace-nowrap transition-[transform,box-shadow] duration-75 disabled:translate-y-1 disabled:border-hj-edge disabled:bg-hj-off disabled:text-hj-muted disabled:shadow-[0_2px_0_var(--color-hj-edge)]";
const BIG_PRIMARY = "bg-hj-ink text-hj-tile shadow-[0_6px_0_var(--g)] active:translate-y-1 active:shadow-[0_2px_0_var(--g)]";
const BIG_ALT = "bg-hj-tile text-hj-ink shadow-[0_6px_0_var(--color-hj-ink)] active:translate-y-1 active:shadow-[0_2px_0_var(--color-hj-ink)]";

export function BigButton({
  variant = "primary",
  icon: Icon,
  onClick,
  disabled,
  children,
}: {
  variant?: "primary" | "alt";
  icon?: LucideIcon;
  onClick?: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${BIG} ${variant === "alt" ? BIG_ALT : BIG_PRIMARY}`}
    >
      {Icon && <Icon size={26} strokeWidth={3} aria-hidden />}
      {children}
    </button>
  );
}

export type ResultItem = { ok: boolean | null; said?: boolean; label: string };

const CHIP = "inline-flex min-h-12 items-center gap-1.5 rounded-full border-[3px] py-1 text-[22px] font-black short:min-h-10 short:py-0.5 short:pr-3 short:pl-2 short:text-[18px] wide:min-h-14 wide:text-[26px]";

// 말함(said) → 넘김(ok null) → 맞음/틀림 순으로 모양을 고른다. 프로토타입 resultHTML과 같다.
function ResultChip({ c, i, total, compact }: { c: ResultItem; i: number; total: number | null; compact: boolean }) {
  const Icon = c.said ? Mic : c.ok === null ? ChevronRight : c.ok ? Check : X;
  const tone = c.said
    ? "border-[var(--gd)] bg-[var(--gs)] text-[var(--gd)]"
    : c.ok === true
      ? "border-hj-right bg-hj-right-soft text-hj-right-deep"
      : "border-hj-wrong bg-hj-wrong-soft text-hj-wrong-deep";
  const text =
    c.ok === null
      ? c.said
        ? c.label
        : `넘김 · ${c.label}`
      : compact
        ? `${i + 1}`
        : `${total ? `${i + 1} · ` : ""}${c.label}`;
  return (
    <li className={`${CHIP} ${compact ? "pr-3 pl-2" : "pr-4 pl-2.5"} ${tone}`}>
      <Icon size={20} strokeWidth={c.ok === null || c.said ? 3 : 3.5} aria-hidden />
      <span>{text}</span>
    </li>
  );
}

export function ResultCard({
  game,
  score,
  total,
  chips,
  extra,
  onAgain,
  onOther,
}: {
  game: GameMeta;
  score: number;
  total: number | null;
  chips: ResultItem[];
  extra?: string;
  onAgain: () => void;
  onOther: () => void;
}) {
  useEffect(() => {
    confetti({
      particleCount: 110,
      spread: 80,
      startVelocity: 38,
      origin: { y: 0.3 },
      colors: [game.g, game.gs, "#166534", "#fffaf3", "#1a1612"],
      disableForReducedMotion: true,
    });
    // 결과 화면을 떠날 때 색종이를 지운다. 다음 화면 위에 남지 않게 한다.
    return () => {
      confetti.reset();
    };
  }, [game]);

  return (
    <StageShell game={game}>
      <header className="flex shrink-0 items-center gap-2.5">
        <GameName game={game} />
      </header>
      <section
        aria-labelledby="hj-result"
        className="mb-2 flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-[28px] border-[3px] border-hj-ink bg-hj-tile p-[22px] shadow-[0_8px_0_var(--color-hj-ink)] short:gap-2 short:p-4 wide:grid wide:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] wide:grid-rows-[minmax(0,1fr)_auto] wide:gap-x-8 wide:p-8"
      >
        <div className="flex flex-col gap-1.5">
          <p id="hj-result" className="text-[20px] font-extrabold text-[var(--gd)]">
            한 판 끝났어요
          </p>
          <p className="flex items-baseline gap-2">
            <b className="text-[104px] leading-[0.95] font-black tracking-[-0.04em] tabular-nums short:text-[72px] wide:text-[160px]">
              {score}
            </b>
            <span className="text-[40px] font-black text-hj-muted">{total ? `/ ${total}` : "개"}</span>
          </p>
          <p className="text-[24px] font-black">
            {game.unit}
            {extra ? ` · ${extra}` : ""}
          </p>
        </div>
        <ul className="flex min-h-0 flex-1 flex-wrap content-start gap-2 overflow-hidden wide:col-start-2 wide:row-start-1 wide:content-center">
          {chips.map((c, i) => (
            <ResultChip key={i} c={c} i={i} total={total} compact={chips.length > 8} />
          ))}
        </ul>
        <p role="status" className="flex shrink-0 items-center gap-2 text-[18px] font-bold text-hj-muted wide:col-span-2">
          <Info size={22} aria-hidden />
          연습 기록이며 진단이 아닙니다.
        </p>
      </section>
      <div className="grid shrink-0 grid-cols-2 gap-3 wide:ml-auto wide:w-full wide:max-w-[720px]">
        <BigButton variant="alt" icon={LayoutGrid} onClick={onOther}>
          다른 게임
        </BigButton>
        <BigButton icon={RotateCcw} onClick={onAgain}>
          다시 하기
        </BigButton>
      </div>
    </StageShell>
  );
}
