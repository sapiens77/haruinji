// src/app/train/page.tsx
// 화면 단위 인지 훈련 진입 페이지.
// 최초 로딩 설명 → 영역 선택 → 난이도 선택 → 문제 풀이 → 결과,
// 한 화면에 콘텐츠 하나가 정확히 핏 (스크롤 방식 지양).

import { TrainingFlow } from "@/components/screens/TrainingFlow";

export default function TrainPage() {
  return <TrainingFlow />;
}
