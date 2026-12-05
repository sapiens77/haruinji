// src/lib/cognitiveBank.ts
// 인지재활 8개 영역 문제 뱅크 통합 모듈 (총 240문제)
// 문제 원본은 data/bank/<영역>.json이다. 고친 뒤 npm run validate:bank로 검사한다.
//
// 포함 영역 (각 영역별 30문제, 난이도 쉬움/보통/어려움 각 10개):
//   1. orientation          지남력
//   2. selectiveAttention   선택적 주의
//   3. memoryEncoding       기억 등록
//   4. numberConcepts       수 개념
//   5. semanticAssociation  의미 연결
//   6. attentionSwitching   주의 전환 및 순서
//   7. delayedRecall        지연 회상
//   8. selfExpression       자기 표현
//

// ========================================================================
// 1. 통합 로직에서 사용할 데이터 지역 바인딩
// ========================================================================
import orientation from "../../data/bank/orientation.json";
import selectiveAttention from "../../data/bank/selectiveAttention.json";
import memoryEncoding from "../../data/bank/memoryEncoding.json";
import numberConcepts from "../../data/bank/numberConcepts.json";
import semanticAssociation from "../../data/bank/semanticAssociation.json";
import attentionSwitching from "../../data/bank/attentionSwitching.json";
import delayedRecall from "../../data/bank/delayedRecall.json";
import selfExpression from "../../data/bank/selfExpression.json";

// ========================================================================
// 2. 통합 타입
// ========================================================================
export type CognitiveDomain =
  | "orientation"
  | "selectiveAttention"
  | "memoryEncoding"
  | "numberConcepts"
  | "semanticAssociation"
  | "attentionSwitching"
  | "delayedRecall"
  | "selfExpression";

export type CognitiveDifficulty = "easy" | "medium" | "hard";

export interface CognitiveQuiz {
  id: string;
  domain: CognitiveDomain;
  difficulty: CognitiveDifficulty;
  type: string;
  prompt: string;
  options?: string[];
  answer: string | string[] | number;
  instruction?: string;
  delaySeconds?: number;
}

// ========================================================================
// 4. 통합 문제 뱅크 (영역 × 30문제 = 총 240문제)
// ========================================================================
export const COGNITIVE_BANK = [
  ...orientation,
  ...selectiveAttention,
  ...memoryEncoding,
  ...numberConcepts,
  ...semanticAssociation,
  ...attentionSwitching,
  ...delayedRecall,
  ...selfExpression,
] as CognitiveQuiz[];

// ========================================================================
// 5. 메타 정보
// ========================================================================
export const COGNITIVE_DOMAINS: ReadonlyArray<CognitiveDomain> = [
  "orientation",
  "selectiveAttention",
  "memoryEncoding",
  "numberConcepts",
  "semanticAssociation",
  "attentionSwitching",
  "delayedRecall",
  "selfExpression",
] as const;

export const DOMAIN_LABELS: Record<CognitiveDomain, string> = {
  orientation: "지남력",
  selectiveAttention: "선택적 주의",
  memoryEncoding: "기억 등록",
  numberConcepts: "수 개념",
  semanticAssociation: "의미 연결",
  attentionSwitching: "주의 전환 및 순서",
  delayedRecall: "지연 회상",
  selfExpression: "자기 표현",
} as const;

export function getQuizzesByDomainAndDifficulty(
  domain: CognitiveDomain,
  difficulty: CognitiveDifficulty,
): CognitiveQuiz[] {
  return COGNITIVE_BANK.filter(
    (q) => q.domain === domain && q.difficulty === difficulty,
  );
}
