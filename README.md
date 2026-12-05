# HaruInji (하루인지)

[![CI](https://github.com/sapiens77/haruinji/actions/workflows/ci.yml/badge.svg)](https://github.com/sapiens77/haruinji/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)](https://www.typescriptlang.org/)

**English** | [한국어 (Korean)](README.ko.md)

> **Senior-friendly Korean cognitive exercise web platform featuring 10 interactive touch games, a validated 240-question cognitive bank, and privacy-first local practice records.**

---

## Disclaimer

HaruInji is designed for **daily cognitive exercise and caregiver-assisted practice**. Practice logs and scores are **not** medical assessments, clinical tests, or diagnoses.

---

## Key Features

### 1. 10 Senior-Friendly Interactive Games
Designed for large touch targets, clear visual feedback, optional fullscreen mode, and calm pacing on smartphones, tablets, and desktop screens:

| # | Game (KR) | Game (EN) | Cognitive Area |
|---|---|---|---|
| 1 | 한글 스트룹 | Hangul Stroop | Inhibition (`stroop`) |
| 2 | 카드 분류 | Card Sorting | Rule Switching (`cards`) |
| 3 | 오늘 달력 | Today's Calendar | Orientation (`orientation`) |
| 4 | 같은 낱말 찾기 | Word Search | Selective Attention (`selectiveAttention`) |
| 5 | 단어 기억 | Word Memory | Memory Encoding (`memoryEncoding`) |
| 6 | 숫자 맞히기 | Number Quiz | Number Concepts (`numberConcepts`) |
| 7 | 낱말 짝 | Word Pairs | Semantic Association (`semanticAssociation`) |
| 8 | 순서 잇기 | Connect in Order | Attention Switching (`attentionSwitching`) |
| 9 | 나중에 떠올리기 | Delayed Recall | Delayed Recall (`delayedRecall`) |
| 10 | 이야기 카드 | Story Cards | Self Expression (`selfExpression`) |

### 2. Validated 240-Question Cognitive Bank
- Stored as clean JSON files under `data/bank/*.json` across **8 domains × 3 difficulty tiers (`easy`, `medium`, `hard`) × 10 items = 240 questions**.
- Backed by a **24-rule automated validator** (`R01`–`R24`, `npm run validate:bank`) checking schema integrity, cell balance, answer membership, Stroop color consistency, counting accuracy types, and non-diagnostic wording rules.
- Includes a **local dev-only bank editor** (`/admin/bank`) automatically excluded from production builds.

### 3. Privacy-First Local Practice Records
- All practice records stay strictly inside the user's browser (`localStorage` key `haruinji.evaluation.v1`) and are **never sent to a remote server**.
- Users and caregivers can review trends, export records as JSON, or clear all local data at any time.

---

## Quick Start

### Prerequisites
- **Node.js 22.6+** (uses Node's `--experimental-strip-types` for zero-transpile TypeScript test execution)
- **npm 10+**

### Local Development

```bash
git clone https://github.com/sapiens77/haruinji.git
cd haruinji
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Routes

| Route | Description | Availability |
|---|---|---|
| `/` | Main 10-game cognitive stage & local practice record dashboard | Always |
| `/train` | Step-by-step domain & difficulty screen training flow | Always |
| `/api/health` | JSON health check endpoint | Always |
| `/admin/bank` | Question bank management UI (`*.dev.tsx`) | `next dev` only |
| `/api/admin/bank` | Validated atomic JSON bank editor API (`*.dev.ts`) | `next dev` only |

> When using `/admin/bank`, bind the dev server to loopback only:
> ```bash
> npm run dev -- -H 127.0.0.1
> ```

---

## Verification & Scripts

```bash
# Validate all 240 items in data/bank/*.json (rules R01–R24)
npm run validate:bank

# Run ESLint
npm run lint

# Run all 8 automated test suites
npm test

# Production standalone build (runs validate:bank automatically via prebuild)
npm run build

# Generate a local git diff summary for data/bank changes (untracked output)
npm run changelog:bank -- --since=2026-01-01
```

---

## Docker Deployment

HaruInji builds as a Next.js `standalone` container using the multi-stage [`Dockerfile`](Dockerfile):

```bash
docker build -t haruinji:local .
docker run --rm -p 3000:3000 haruinji:local
```

Health check: `GET http://localhost:3000/api/health`

---

## Project Structure

```text
haruinji/
├── data/bank/                  # 8-domain JSON question bank (240 validated items)
├── docs/
│   └── BANK_REVIEW_CHECKLIST.md # Clinician & developer question review guide (Korean)
├── public/                     # Static assets & PWA manifest
├── scripts/                    # Bank validator, changelog tool, and 8 Node test suites
├── src/
│   ├── app/                    # Next.js App Router pages & API routes
│   ├── components/
│   │   ├── admin/              # Dev-only bank editor UI
│   │   ├── evaluation/         # Local practice history & summary dashboard
│   │   ├── screens/            # Screen-by-screen training flow
│   │   └── training/           # 10 interactive cognitive games & stage kit
│   └── lib/                    # Pure domain logic, bank validator, local evaluation store
├── Dockerfile                  # Multi-stage Node 22 standalone build
└── .github/                    # GitHub Actions CI & issue templates
```

---

## Roadmap

- Expand clinician-reviewed question bank items and audio-friendly explanation drafts
- Dedicated offline-first mobile/tablet companion app (Flutter) sharing golden test fixtures with the web core logic

---

## Contributing

Contributions, bug reports, accessibility feedback, and question-bank reviews are very welcome! See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`docs/BANK_REVIEW_CHECKLIST.md`](docs/BANK_REVIEW_CHECKLIST.md).

## License

Licensed under the [MIT License](LICENSE).
