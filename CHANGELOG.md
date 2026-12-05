# Changelog

All notable changes to **HaruInji (하루인지)** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-05

### Added
- **10 Senior-Friendly Interactive Cognitive Games** on full-viewport touch stages:
  - Hangul Stroop (`stroop`), Card Sorting (`cards`), Today's Calendar (`orientation`), Word Search (`selectiveAttention`), Word Memory (`memoryEncoding`), Number Quiz (`numberConcepts`), Word Pairs (`semanticAssociation`), Connect in Order (`attentionSwitching`), Delayed Recall (`delayedRecall`), and Story Cards (`selfExpression`).
- **Validated 240-Question Cognitive Bank** (`data/bank/*.json`):
  - 8 cognitive domains × 3 difficulty levels (`easy`, `medium`, `hard`) × 10 items per cell.
  - Automated 24-rule integrity validator (`npm run validate:bank`, rules `R01`–`R24`) and bank diff changelog generator (`npm run changelog:bank`).
- **Local-First Practice Records**:
  - Stores practice sessions strictly in browser `localStorage` with JSON export and full local deletion—no server tracking or external database required.
- **Dev-Only Question Bank Editor** (`/admin/bank`, `/api/admin/bank`):
  - Enabled exclusively under `next dev` (`*.dev.tsx` / `*.dev.ts`) with full validation before atomic JSON writes.
- **Standalone Training Flow & Health Endpoint**:
  - Screen-by-screen domain/difficulty trainer at `/train` and health endpoint at `/api/health`.
- **Open-Source Infrastructure**:
  - MIT License, bilingual documentation (`README.md` / `README.ko.md`), `CONTRIBUTING.md`, question-bank review checklist (`docs/BANK_REVIEW_CHECKLIST.md`), GitHub Actions CI workflow, and issue templates.
