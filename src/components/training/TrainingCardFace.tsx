import { SHAPE_LABEL, STROOP_INK, TrainingCard } from "@/lib/screenTraining";

// 도형 크기와 자리는 프로토타입 face()와 같다(viewBox 100x72, 개수에 따라 한 변 30/26/21).
function shapes(card: TrainingCard) {
  const count = card.count;
  const s = count <= 2 ? 30 : count === 3 ? 26 : 21;
  const gap = 4;
  const x0 = (100 - (count * s + (count - 1) * gap)) / 2;
  const cy = 36;
  const h = s / 2 - 3;
  return Array.from({ length: count }, (_, k) => {
    const cx = x0 + k * (s + gap) + s / 2;
    if (card.shape === "circle") return <circle key={k} cx={cx} cy={cy} r={s / 2} />;
    if (card.shape === "square") return <rect key={k} x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={3} />;
    if (card.shape === "cross") {
      return <path key={k} d={`M${cx - 3} ${cy - s / 2}h6v${h}h${h}v6h-${h}v${h}h-6v-${h}h-${h}v-6h${h}z`} />;
    }
    const points = Array.from({ length: 10 }, (_, j) => {
      const r = j % 2 ? s * 0.24 : s * 0.54;
      const a = -Math.PI / 2 + (j * Math.PI) / 5;
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
    return <polygon key={k} points={points} />;
  });
}

// 너비는 호출부 className이 정한다(없으면 size). 틀은 두지 않고 그림만 그린다. 선택 표시는 AnswerTile 상태가 맡는다.
export function TrainingCardFace({
  card,
  label,
  size = 148,
  className,
}: {
  card: TrainingCard;
  label?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span className="flex flex-col items-center justify-center">
      {label && <span className="mb-1 text-[18px] font-extrabold text-hj-muted">{label}</span>}
      <svg viewBox="0 0 100 72" width={size} className={className} aria-hidden="true">
        <g fill={STROOP_INK[card.color]} stroke="#1a1612" strokeWidth={1.4} strokeLinejoin="round">
          {shapes(card)}
        </g>
      </svg>
      <span className="sr-only">
        {card.color} {SHAPE_LABEL[card.shape]} {card.count}개
      </span>
    </span>
  );
}
