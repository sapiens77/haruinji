# 하루인지 (HaruInji)

[![CI](https://github.com/sapiens77/haruinji/actions/workflows/ci.yml/badge.svg)](https://github.com/sapiens77/haruinji/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)](https://www.typescriptlang.org/)

[English](README.md) | **한국어 (Korean)**

> **"매일 한 화면으로 지키는 맑은 기억, 하루인지"**  
> 어르신과 가족 보호자·요양보호사·사회복지사를 위한 **화면 인지 놀이 10종, 자동 검증 240문항 문제 뱅크, 브라우저 로컬 연습 기록 플랫폼**

---

## 안내 사항

하루인지의 점수와 기록은 **일상적인 인지 연습 기록**이며, 의학적 검사나 임상적 진단이 아닙니다.

---

## 주요 기능

### 1. 어르신 친화 화면 인지 놀이 10종
스마트폰·태블릿·데스크톱 화면에서 큰 터치 버튼, 명확한 시각 피드백, 전체화면 모드로 부담 없이 연습할 수 있습니다.

| # | 놀이 이름 | 인지 영역 | 놀이 방식 |
|---|---|---|---|
| 1 | 한글 스트룹 | 억제 (`stroop`) | 글자 뜻에 흔들리지 않고 실제 글자 색상 고르기 |
| 2 | 카드 분류 | 규칙 전환 (`cards`) | 규칙에 맞는 그림/개수 카드 분류하기 |
| 3 | 오늘 달력 | 지남력 (`orientation`) | 기기 시계 기반 오늘 날짜·요일·시간대 빈칸 채우기 |
| 4 | 같은 낱말 찾기 | 선택적 주의 (`selectiveAttention`) | 9칸 보드에서 목표 낱말 모두 찾기 |
| 5 | 단어 기억 | 기억 등록 (`memoryEncoding`) | 다섯 단어를 본 뒤 방해 단어 사이에서 다시 고르기 |
| 6 | 숫자 맞히기 | 수 개념 (`numberConcepts`) | 수열·짝수·크기 비교·계산·거스름돈 맞히기 |
| 7 | 낱말 짝 | 의미 연결 (`semanticAssociation`) | 유의어·범주·의미 연상 낱말 고르기 |
| 8 | 순서 잇기 | 주의 전환 및 순서 (`attentionSwitching`) | 숫자·한글을 순서대로 차례차례 눌러 잇기 |
| 9 | 나중에 떠올리기 | 지연 회상 (`delayedRecall`) | 외운 단어를 잠시 뒤에 다시 떠올려 고르기 |
| 10 | 이야기 카드 | 자기 표현 (`selfExpression`) | 카드 빈칸을 채우며 소리 내어 이야기 나누기 |

### 2. 자동 검증되는 240문항 문제 뱅크
- `data/bank/*.json`에 **8개 인지 영역 × 3단계 난이도(`easy`, `medium`, `hard`) × 각 10문항 = 총 240문항**이 구조화되어 있습니다.
- **24개 자동 검사 규칙(`R01`–`R24`, `npm run validate:bank`)** 으로 필수 필드, 칸별 최소 문항 수, 정답 유효성, 스트룹 색상 일치, 자기표현 비채점 규칙 등을 자동 검증합니다.
- 개발 서버(`next dev`)에서만 활성화되는 **로컬 문제 뱅크 편집기(`/admin/bank`)** 를 포함하며, 운영 빌드에서는 자동으로 제외됩니다.

### 3. 서버 전송 없는 브라우저 로컬 연습 기록
- 모든 연습 기록은 현재 브라우저의 `localStorage`(`haruinji.evaluation.v1`)에만 저장되며 외부 서버로 전송되지 않습니다.
- 기록 화면에서 연습 추이를 확인하고, JSON 파일로 내보내거나 언제든 전체 삭제할 수 있습니다.

---

## 빠른 시작

### 요구 환경
- **Node.js 22.6 이상** (Node 내장 `--experimental-strip-types`로 TypeScript 테스트 직접 실행)
- **npm 10 이상**

### 로컬 실행

```bash
git clone https://github.com/sapiens77/haruinji.git
cd haruinji
npm ci
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)으로 접속합니다.

### 주요 경로

| 경로 | 설명 | 활성화 조건 |
|---|---|---|
| `/` | 화면 인지 놀이 10종 및 로컬 연습 기록 대시보드 | 항상 |
| `/train` | 영역·난이도 선택형 화면 단위 인지 연습 흐름 | 항상 |
| `/api/health` | JSON 헬스 체크 엔드포인트 | 항상 |
| `/admin/bank` | 문제 뱅크 편집 화면 (`*.dev.tsx`) | `next dev` 전용 |
| `/api/admin/bank` | 전체 검증 후 원자적 저장 API (`*.dev.ts`) | `next dev` 전용 |

> `/admin/bank` 편집 화면을 사용할 때는 로컬 루프백으로만 실행하는 것을 권장합니다:
> ```bash
> npm run dev -- -H 127.0.0.1
> ```

---

## 검증 및 테스트 명령어

```bash
# 문제 뱅크 240문항 자동 규칙 검사 (R01–R24)
npm run validate:bank

# ESLint 정적 분석
npm run lint

# 전체 자동 테스트 8종 실행
npm test

# 프로덕션 standalone 빌드 (prebuild에서 validate:bank 자동 실행)
npm run build

# data/bank 커밋 변경 요약 생성 (로컬 확인용, 미추적)
npm run changelog:bank -- --since=2026-01-01
```

---

## Docker 실행

포함된 멀티스테이지 [`Dockerfile`](Dockerfile)로 Next.js `standalone` 프로덕션 이미지를 바로 빌드·실행할 수 있습니다.

```bash
docker build -t haruinji:local .
docker run --rm -p 3000:3000 haruinji:local
```

헬스 체크: `GET http://localhost:3000/api/health`

---

## 디렉토리 구조

```text
haruinji/
├── data/bank/                  # 8개 인지 영역 JSON 문제 뱅크 (240문항)
├── docs/
│   └── BANK_REVIEW_CHECKLIST.md # 치료사·기획자·개발자용 문제 뱅크 검수 체크리스트
├── public/                     # 정적 리소스 및 PWA manifest
├── scripts/                    # 뱅크 검증기, 변경 로그 도구, Node 테스트 8종
├── src/
│   ├── app/                    # Next.js App Router 페이지 및 API 라우트
│   ├── components/
│   │   ├── admin/              # 개발 전용 문제 뱅크 편집기 UI
│   │   ├── evaluation/         # 로컬 연습 기록·요약 대시보드
│   │   ├── screens/            # 단계별 화면 훈련 플로우
│   │   └── training/           # 화면 인지 놀이 10종 및 스테이지 키트
│   └── lib/                    # 순수 인지 로직, 뱅크 검증 엔진, localStorage 저장소
├── Dockerfile                  # Node 22 멀티스테이지 standalone 빌드
└── .github/                    # GitHub Actions CI 및 Issue 템플릿
```

---

## 로드맵

- 전문가 검수 기반 문제 뱅크 확장 및 음성 낭독용 해설 문구 고도화
- 웹 핵심 로직과 골든 테스트 픽스처를 공유하는 오프라인 우선 모바일/태블릿(Flutter) 컴패니언 앱 개발

---

## 기여하기

버그 제보, 시니어 접근성 개선, 문제 문항 검수 등 모든 기여를 환영합니다!  
[`CONTRIBUTING.md`](CONTRIBUTING.md) 및 [`docs/BANK_REVIEW_CHECKLIST.md`](docs/BANK_REVIEW_CHECKLIST.md)를 참고해 주세요.

## 라이선스

[MIT License](LICENSE)를 따릅니다.
