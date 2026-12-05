# Contributing to HaruInji (하루인지)

Thank you for your interest in contributing to **HaruInji**! We welcome bug reports, accessibility improvements, cognitive exercise ideas, and question-bank reviews.

## Core Principles

1. **Senior-First Accessibility**: Keep touch targets generous, contrast clear, layouts uncluttered, and interactions calm and forgiving.
2. **Non-Diagnostic Language (Strict)**: HaruInji provides daily cognitive practice logs—**not** medical screening or clinical diagnosis. Never introduce diagnostic terms (e.g., `진단`, `판정`, `정상/비정상`, `치매 판정`) in UI copy, prompts, or guidance.
3. **Privacy-First Local Storage**: Practice records must remain local to the user's browser (`localStorage`) without hidden telemetry or third-party tracking.

## Development Setup

Requirements: **Node.js 22.6+** (for native `--experimental-strip-types` test execution) and **npm**.

```bash
npm ci
npm run dev -- -H 127.0.0.1
```

## Editing the Question Bank (`data/bank/*.json`)

You can edit questions either:
- Locally via the dev-only editor at `http://127.0.0.1:3000/admin/bank` (only available under `npm run dev`), or
- Directly in `data/bank/<domain>.json` (2-space indentation, trailing newline).

Please read [`docs/BANK_REVIEW_CHECKLIST.md`](docs/BANK_REVIEW_CHECKLIST.md) before modifying question items.

## Verification Before Opening a Pull Request

Run all four checks locally and make sure everything passes cleanly:

```bash
npm run validate:bank
npm run lint
npm test
npm run build
```

## Pull Request Guidelines

- Keep PRs focused and well-scoped.
- Describe the motivation and user impact (especially for senior UX or question wording changes).
- Never commit secrets, `.env` files, personal identifiers, or local tool artifacts.
