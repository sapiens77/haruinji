import {
  BookOpen,
  Calculator,
  CalendarDays,
  Link,
  MessageCircle,
  Palette,
  RotateCcwClock,
  ScanSearch,
  Shapes,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { DOMAIN_LABELS } from "../../../lib/cognitiveBank";

export type GameId =
  | "stroop"
  | "cards"
  | "orientation"
  | "selectiveAttention"
  | "memoryEncoding"
  | "numberConcepts"
  | "semanticAssociation"
  | "attentionSwitching"
  | "delayedRecall"
  | "selfExpression";

export type GameMeta = {
  id: GameId;
  name: string;
  short: string;
  area: string;
  icon: LucideIcon;
  g: string;
  gd: string;
  gs: string;
  rule: string;
  unit: string;
};

export const GAMES: GameMeta[] = [
  { id: "stroop", name: "한글 스트룹", short: "스트룹", area: "억제", icon: Palette, g: "#A43C2F", gd: "#752017", gs: "#FFDFD8", rule: "글자의 실제 색상을 골라 주세요.", unit: "맞힌 문제" },
  { id: "cards", name: "카드 분류", short: "카드", area: "규칙 전환", icon: Shapes, g: "#6451AC", gd: "#43337C", gs: "#E7E4FF", rule: "그림의 개수가 같은 카드를 찾아 주세요.", unit: "맞힌 카드" },
  { id: "orientation", name: "오늘 달력", short: "달력", area: DOMAIN_LABELS.orientation, icon: CalendarDays, g: "#006EA4", gd: "#004A76", gs: "#CEEDFE", rule: "오늘 달력의 빈칸을 채워 주세요.", unit: "맞힌 칸" },
  { id: "selectiveAttention", name: "같은 낱말 찾기", short: "찾기", area: DOMAIN_LABELS.selectiveAttention, icon: ScanSearch, g: "#9D3A67", gd: "#701F46", gs: "#FFDDEA", rule: "위의 낱말과 같은 칸을 모두 눌러 주세요.", unit: "실수 없이 찾은 판" },
  { id: "memoryEncoding", name: "단어 기억", short: "기억", area: DOMAIN_LABELS.memoryEncoding, icon: BookOpen, g: "#345FB2", gd: "#1C3E81", gs: "#DCE7FD", rule: "다섯 단어를 보고, 본 단어를 골라 주세요.", unit: "기억한 단어" },
  { id: "numberConcepts", name: "숫자 맞히기", short: "숫자", area: DOMAIN_LABELS.numberConcepts, icon: Calculator, g: "#007834", gd: "#00531B", gs: "#D3F0D9", rule: "빈칸이나 질문에 맞는 숫자를 눌러 주세요.", unit: "맞힌 문제" },
  { id: "semanticAssociation", name: "낱말 짝", short: "낱말", area: DOMAIN_LABELS.semanticAssociation, icon: Link, g: "#8F520D", gd: "#633500", gs: "#FBE3CC", rule: "뜻이 이어지는 낱말을 골라 주세요.", unit: "맞힌 문제" },
  { id: "attentionSwitching", name: "순서 잇기", short: "순서", area: DOMAIN_LABELS.attentionSwitching, icon: Waypoints, g: "#00706B", gd: "#004B47", gs: "#CDEFEA", rule: "작은 수부터 차례로 눌러 이어 주세요.", unit: "실수 없이 이은 판" },
  { id: "delayedRecall", name: "나중에 떠올리기", short: "회상", area: DOMAIN_LABELS.delayedRecall, icon: RotateCcwClock, g: "#5F6A12", gd: "#3E4600", gs: "#E8EDC2", rule: "외운 단어를 잠시 뒤에 다시 골라 주세요.", unit: "떠올린 단어" },
  { id: "selfExpression", name: "이야기 카드", short: "이야기", area: DOMAIN_LABELS.selfExpression, icon: MessageCircle, g: "#57534E", gd: "#3A3633", gs: "#E9E5E1", rule: "카드의 빈칸을 채워 소리 내어 말해 주세요.", unit: "나눈 이야기" },
];

export const gameVars = (g: GameMeta) => ({ "--g": g.g, "--gd": g.gd, "--gs": g.gs }) as CSSProperties;
