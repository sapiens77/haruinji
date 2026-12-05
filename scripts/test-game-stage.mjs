import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";

const dash = readFileSync("src/components/HaruInjiDashboard.tsx", "utf8");
const screenBranch = dash.slice(dash.indexOf('if (surface === "screen")'));
assert.ok(screenBranch.length > 0, "screen stage branch missing");
assert.match(screenBranch, /fixed inset-0 z-40 flex h-dvh flex-col overflow-hidden/);
assert.doesNotMatch(screenBranch.slice(0, 900), /하루인지 v0\.3/);
assert.doesNotMatch(screenBranch.slice(0, 900), /표면을 고르세요/);

const home = readFileSync("src/components/training/ScreenTraining.tsx", "utf8");
assert.match(home, /flex h-full min-h-0 flex-col overflow-hidden/);
assert.match(home, /COGNITIVE_DOMAINS/);
assert.match(home, /DOMAIN_LABELS/);
assert.match(home, /getQuizzesByDomainAndDifficulty/);
assert.doesNotMatch(home, /space-y-4/);
assert.doesNotMatch(home, /grid-rows-2/);

for (const file of [
  "src/components/training/StroopTrainer.tsx",
  "src/components/training/CardSortTrainer.tsx",
]) {
  const text = readFileSync(file, "utf8");
  assert.match(text, /flex h-full min-h-0 flex-col overflow-hidden/);
  assert.match(text, /min-h-0 flex-1 overflow-y-auto/);
  assert.match(text, /shrink-0/);
}
// U8 추가 단언 (HANDOFF §6). 위의 기존 단언은 그대로 둔다. 이 블록의 실패는 모아서 한꺼번에 낸다.
const GAME_DIR = "src/components/training/games";
const GAME_SCREENS = ["OrientationGame", "WordSearchGame", "RecallBoardGame", "NumberGame", "WordPairGame", "ConnectOrderGame", "StoryCardGame"];
const failures = [];
const read = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    failures.push(`파일 없음 (다른 단위가 아직 안 만들었을 수 있음): ${file}`);
    return null;
  }
};
const has = (text, re, msg) => {
  if (text !== null && !re.test(text)) failures.push(msg);
};
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) return walk(p);
    return /\.(tsx?|css)$/.test(e.name) ? [p] : [];
  });

const css = read("src/app/globals.css");
has(css, /--color-hj-ink:\s*#1a1612/, "globals.css: --color-hj-ink #1a1612 없음");
has(css, /@custom-variant short\b/, "globals.css: @custom-variant short 없음");
has(css, /@custom-variant wide\b/, "globals.css: @custom-variant wide 없음");
has(css, /prefers-reduced-motion/, "globals.css: prefers-reduced-motion 없음");

has(screenBranch, /<ScreenTraining\s+onClose=/, "HaruInjiDashboard.tsx: screen 분기의 ScreenTraining에 onClose 없음");
// U1 (play-eval): 홈은 화면 놀이·기록 두 화면이고, 워크북 흔적이 없어야 한다.
if (/WorkbookViewer|workbookGenerator|window\.print|인쇄|워크북/.test(dash)) failures.push("HaruInjiDashboard.tsx: 워크북·인쇄 흔적이 남아 있음");
has(dash, /useState<"screen" \| "record">\("screen"\)/, "HaruInjiDashboard.tsx: surface가 screen·record 두 값이 아니거나 기본값이 screen이 아님");
has(screenBranch, /<ScreenTraining\s+onClose=\{\(\) => setSurface\("record"\)/, "HaruInjiDashboard.tsx: 놀이 닫기가 기록 화면으로 가지 않음");
has(dash, /화면 놀이 평가/, "HaruInjiDashboard.tsx: 기록 화면 제목 '화면 놀이 평가' 없음");
has(dash, />\s*화면 놀이\s*</, "HaruInjiDashboard.tsx: 탭 '화면 놀이' 없음");
has(dash, />\s*기록\s*</, "HaruInjiDashboard.tsx: 탭 '기록' 없음");
has(dash, /aria-current=/, "HaruInjiDashboard.tsx: 기록 탭 aria-current 없음");
const select = read(`${GAME_DIR}/GameSelect.tsx`);
has(select, /aria-label="닫기 · 평가 기록으로"/, "GameSelect.tsx: 닫기 aria-label이 '평가 기록으로'가 아님");
if (select !== null && /워크북/.test(select)) failures.push("GameSelect.tsx: 워크북 문구가 남아 있음");

const kit = read(`${GAME_DIR}/StageKit.tsx`);
has(kit, /연습 기록이며 진단이 아닙니다/, "StageKit.tsx: 결과 카드 안내 문구 없음");
has(kit, /role="status"/, 'StageKit.tsx: role="status" 없음');
has(kit, /disableForReducedMotion/, "StageKit.tsx: disableForReducedMotion 없음");
has(kit, /export function CenterFeedback/, "StageKit.tsx: CenterFeedback 없음");
has(kit, /export const RIGHT_MS = 1500/, "StageKit.tsx: RIGHT_MS 1500 없음");
has(kit, /"alertdialog"/, "StageKit.tsx: 오답 카드 role alertdialog 없음");
has(kit, /aria-modal=/, "StageKit.tsx: aria-modal 없음");
has(kit, /fixed inset-0 z-50 grid animate-hj-fade place-items-center overflow-hidden bg-hj-ink\/50 p-4/, "StageKit.tsx: 가운데 막 클래스 없음");
has(kit, /data-stim tabIndex=\{-1\}/, "StageKit.tsx: 닫힌 뒤 포커스 자리(data-stim tabIndex -1) 없음");
for (const t of ["hj-fade", "hj-check", "hj-ring", "hj-shake-slow"]) has(css, new RegExp(`--animate-${t}:`), `globals.css: --animate-${t} 없음`);
has(read(`${GAME_DIR}/GameSelect.tsx`), /aria-pressed/, "GameSelect.tsx: aria-pressed 없음");

// U7: FeedbackBar 제거 및 전체 게임 검증
if (kit !== null && /function FeedbackBar/.test(kit)) failures.push("StageKit.tsx: FeedbackBar가 남아 있음");
const FEEDBACK_FILES = [
  `${GAME_DIR}/OrientationGame.tsx`, `${GAME_DIR}/NumberGame.tsx`, `${GAME_DIR}/WordPairGame.tsx`,
  `${GAME_DIR}/WordSearchGame.tsx`, `${GAME_DIR}/ConnectOrderGame.tsx`, `${GAME_DIR}/RecallBoardGame.tsx`,
  "src/components/training/StroopTrainer.tsx", "src/components/training/CardSortTrainer.tsx",
];
for (const file of FEEDBACK_FILES) {
  const text = read(file);
  has(text, /CenterFeedback/, `${file}: CenterFeedback을 쓰지 않음`);
  // 옛 자동 진행 시간: 객관식 900, 스트룹 850, 카드 900, 판형 1100, 순서 잇기 되돌림 600. 지금(바꾸기 전) 이 정규식은 딱 그 7줄에만 맞는다.
  if (text !== null && /FeedbackBar|, (850|900|1100|600)\)/.test(text)) failures.push(`${file}: 옛 피드백 막대나 옛 자동 진행 시간이 남아 있음`);
}
const hook = read(`${GAME_DIR}/useChoiceRounds.ts`);
has(hook, /RIGHT_MS\)/, "useChoiceRounds.ts: RIGHT_MS 자동 진행 없음");
if (hook !== null && /, 900\)/.test(hook)) failures.push("useChoiceRounds.ts: 900ms 자동 진행이 남아 있음");
for (const file of ["src/components/training/StroopTrainer.tsx", "src/components/training/CardSortTrainer.tsx"]) {
  const text = read(file);
  has(text, /if \(feedback\) return;/, `${file}: 카드가 떠 있을 때 키 입력을 막지 않음`);
  has(text, /proceed\.current = go/, `${file}: 오답이 '다음'을 기다리지 않음`);
  if (text !== null && /short:hidden/.test(text)) failures.push(`${file}: 피드백 때 숨기는 short:hidden이 남아 있음`);
}

for (const name of GAME_SCREENS) {
  has(home, new RegExp(`\\b${name}\\b`), `ScreenTraining.tsx: ${name} 없음`);
  has(read(`${GAME_DIR}/${name}.tsx`), /StageShell|ResultCard/, `${name}.tsx: StageShell·ResultCard를 쓰지 않음`);
}

// 이모지 금지: 연습 화면 코드 전부와 globals.css. HaruInjiDashboard는 기존 문자(©, 이모지)가 있어 뺀다.
for (const file of [...walk("src/components/training"), "src/app/globals.css"]) {
  const text = read(file);
  if (text !== null && /\p{Extended_Pictographic}/u.test(text)) failures.push(`${file}: 이모지 문자가 있음`);
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  console.error(`${failures.length}개 실패`);
  process.exit(1);
}
console.log("game stage markup ok");
