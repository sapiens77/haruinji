// U8: 게임 데이터 함수가 HANDOFF §5·§6 계약대로 도는지 실제 easy 문제은행으로 확인한다.
// 실행: node --experimental-strip-types --import ./scripts/register-ts-paths.mjs scripts/test-game-rounds.mjs
// 데이터 파일이 아직 없으면 그 검사만 "모듈을 불러오지 못함"으로 실패한다(다른 단위 미완성).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const GAMES = "../src/components/training/games";
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
const NOW = new Date(2026, 9, 31, 15, 0); // 2026-10-31 토요일 오후 3시
// 가장 작은 판: 360x640 Chrome 실측 연결 순서 판 안쪽 316x380px (측정값, scratch/u11a/probe-board.mjs, 2026-10-31)
const SMALLEST_BOARD = { w: 316, h: 380 };
// 말 지름 68px (ConnectOrderGame.tsx:16, short:size-[68px]) + 8px
const MIN_TOKEN_GAP_PX = 76;

function seeded(seed) {
  // mulberry32: 같은 시드면 같은 순서로 섞는다.
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function load(path) {
  try {
    return await import(path);
  } catch (e) {
    throw new Error(`모듈을 불러오지 못함 (${path}): ${e.message.split("\n")[0]}`);
  }
}

async function easy(domain) {
  const { getQuizzesByDomainAndDifficulty } = await load("../src/lib/cognitiveBank");
  return getQuizzesByDomainAndDifficulty(domain, "easy");
}

async function quizzesOf(domain, difficulty) {
  const { getQuizzesByDomainAndDifficulty } = await load("../src/lib/cognitiveBank");
  return getQuizzesByDomainAndDifficulty(domain, difficulty);
}

const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push([true, name]);
  } catch (e) {
    results.push([false, name, e.message]);
  }
}

await check("orientationRounds: 5문항, 정답은 10 · 31 · 토 · 오후", async () => {
  const { orientationRounds } = await load(`${GAMES}/choiceRounds`);
  const quizzes = await easy("orientation");
  for (const seed of SEEDS) {
    const rounds = orientationRounds(quizzes, NOW, seeded(seed));
    assert.equal(rounds.length, 5, `seed ${seed}: 라운드 ${rounds.length}개 (기대 5)`);
    assert.deepEqual(
      rounds.slice(0, 4).map((r) => r.answer),
      ["10", "31", "토", "오후"],
      `seed ${seed}: r1–r4 정답`,
    );
  }
});

await check("orientationRounds: r1–r3 보기 4개(중복 없음, 정답 포함), r4 보기 2개(정답 포함)", async () => {
  const { orientationRounds } = await load(`${GAMES}/choiceRounds`);
  const quizzes = await easy("orientation");
  for (const seed of SEEDS) {
    const rounds = orientationRounds(quizzes, NOW, seeded(seed));
    for (const i of [0, 1, 2]) {
      const vals = rounds[i].options.map((o) => o.value);
      assert.equal(vals.length, 4, `seed ${seed}: r${i + 1} 보기 ${vals.length}개 (기대 4)`);
      assert.equal(new Set(vals).size, 4, `seed ${seed}: r${i + 1} 보기 중복 [${vals}]`);
      assert.ok(vals.includes(rounds[i].answer), `seed ${seed}: r${i + 1} 보기에 정답 ${rounds[i].answer} 없음`);
    }
    const vals = rounds[3].options.map((o) => o.value);
    assert.equal(vals.length, 2, `seed ${seed}: r4 보기 ${vals.length}개 (기대 2)`);
    assert.ok(vals.includes(rounds[3].answer), `seed ${seed}: r4 보기에 정답 ${rounds[3].answer} 없음`);
  }
});

await check("orientationRounds: 5번째 문항은 STALE_ORIENTATION의 원문항이 아님", async () => {
  const { orientationRounds, STALE_ORIENTATION } = await load(`${GAMES}/choiceRounds`);
  const quizzes = await easy("orientation");
  for (const seed of SEEDS) {
    const r5 = orientationRounds(quizzes, NOW, seeded(seed))[4];
    assert.ok(r5, `seed ${seed}: 5번째 라운드가 없음`);
    const src = quizzes.filter((q) => q.prompt === r5.prompt);
    assert.ok(src.length > 0, `seed ${seed}: 5번째 문항 prompt가 문제은행에 없음 (${r5.prompt})`);
    const stale = src.find((q) => STALE_ORIENTATION.includes(q.id));
    assert.ok(!stale, `seed ${seed}: 제외 목록 문항 ${stale?.id}가 5번째로 나옴`);
  }
});

await check("numberRounds: 5문항, 정답은 보기에 있음, number-sequence는 빈칸 ? 1개", async () => {
  const { numberRounds } = await load(`${GAMES}/choiceRounds`);
  const quizzes = await easy("numberConcepts");
  let seqSeen = 0;
  for (const seed of SEEDS) {
    const rounds = numberRounds(quizzes, seeded(seed));
    assert.equal(rounds.length, 5, `seed ${seed}: 라운드 ${rounds.length}개 (기대 5)`);
    for (const r of rounds) {
      assert.ok(r.options?.some((o) => o.value === r.answer), `seed ${seed}: ${r.key} 정답 ${r.answer}이 보기에 없음`);
      const quiz = quizzes.find((q) => q.id === r.key);
      assert.ok(quiz, `seed ${seed}: key(${r.key})가 문제 id가 아님`);
      if (quiz.type !== "number-sequence") continue;
      seqSeen++;
      const blanks = (r.visual?.seq ?? []).filter((t) => t.includes("?")).length;
      assert.equal(blanks, 1, `seed ${seed}: ${r.key} 빈칸 ? ${blanks}개 (기대 1)`);
    }
  }
  assert.ok(seqSeen > 0, "number-sequence 문항이 한 번도 나오지 않아 빈칸을 검사하지 못함");
});

await check("wordPairRounds: 5문항, 정답은 보기에 있음, 유의어 질문의 낱말이 시각 자료에 있음", async () => {
  const { wordPairRounds } = await load(`${GAMES}/choiceRounds`);
  const quizzes = await easy("semanticAssociation");
  for (const seed of SEEDS) {
    const rounds = wordPairRounds(quizzes, seeded(seed));
    assert.equal(rounds.length, 5, `seed ${seed}: 라운드 ${rounds.length}개 (기대 5)`);
    for (const r of rounds) {
      assert.ok(r.options?.some((o) => o.value === r.answer), `seed ${seed}: 정답 ${r.answer}이 보기에 없음`);
      const word = r.prompt.match(/'([^']+)'와/)?.[1];
      assert.ok(word, `seed ${seed}: 유의어 질문 형식이 아님 (${r.prompt})`);
      assert.ok(JSON.stringify(r.visual).includes(word), `seed ${seed}: 시각 자료에 낱말 '${word}'이 없음`);
    }
  }
});

await check("wordPairRounds: 보기를 섞음 (정답이 항상 첫 보기인 것은 아님)", async () => {
  const { wordPairRounds } = await load(`${GAMES}/choiceRounds`);
  const quizzes = await easy("semanticAssociation");
  let total = 0;
  let first = 0;
  for (const seed of SEEDS) {
    for (const r of wordPairRounds(quizzes, seeded(seed))) {
      total++;
      if (r.options?.[0]?.value === r.answer) first++;
    }
  }
  assert.ok(first < total, `정답이 첫 보기인 라운드 ${first}/${total} — 은행 순서 그대로 나옴`);
});

await check("wordPairRounds: 보통 '어떤 범주' 문항 10개가 모두 범주형(cat) 화면으로 나옴 (은·는 둘 다)", async () => {
  const { wordPairRounds } = await load(`${GAMES}/choiceRounds`);
  const { getQuizzesByDomainAndDifficulty } = await load("../src/lib/cognitiveBank");
  const cats = getQuizzesByDomainAndDifficulty("semanticAssociation", "medium").filter((q) => q.prompt.includes("어떤 범주"));
  assert.equal(cats.length, 10, `보통 '어떤 범주' 문항 ${cats.length}개 (기대 10)`);
  for (const seed of SEEDS) {
    for (const q of cats) {
      // wordPairRounds는 5문항으로 자르므로 한 문항씩 넣는다. 빠지는 문항이 있으면 라운드가 0개가 된다.
      const rounds = wordPairRounds([q], seeded(seed));
      assert.equal(rounds.length, 1, `seed ${seed}: ${q.id} 라운드 ${rounds.length}개 (기대 1)`);
      const [r] = rounds;
      assert.equal(r.visual.kind, "cat", `seed ${seed}: ${q.id} 화면 ${r.visual.kind} (기대 cat): ${q.prompt}`);
      const words = q.prompt.split(" 어떤 범주")[0].replace(/[은는]$/, "").split(", ");
      assert.deepEqual(r.visual.words, words, `seed ${seed}: ${q.id} 낱말 묶음`);
    }
  }
});

await check("wordSearchRounds: 5판, 판마다 9칸, 목표 낱말은 정확히 3칸", async () => {
  const { wordSearchRounds } = await load(`${GAMES}/boardRounds`);
  const quizzes = await easy("selectiveAttention");
  for (const seed of SEEDS) {
    const rounds = wordSearchRounds(quizzes, seeded(seed));
    assert.equal(rounds.length, 5, `seed ${seed}: 판 ${rounds.length}개 (기대 5)`);
    for (const r of rounds) {
      assert.equal(r.board.length, 9, `seed ${seed}: 판 칸 수 ${r.board.length} (기대 9)`);
      const n = r.board.filter((x) => x === r.target).length;
      assert.equal(n, 3, `seed ${seed}: 목표 '${r.target}' ${n}칸 (기대 3)`);
    }
  }
});

await check("connectRounds: 5판, 토큰 집합 = 순서 집합, 위치 12–88 안, 말끼리 12 이상 떨어짐", async () => {
  const { connectRounds } = await load(`${GAMES}/boardRounds`);
  const quizzes = await easy("attentionSwitching");
  for (const seed of SEEDS) {
    const rounds = connectRounds(quizzes, seeded(seed));
    assert.equal(rounds.length, 5, `seed ${seed}: 판 ${rounds.length}개 (기대 5)`);
    for (const r of rounds) {
      assert.deepEqual(
        [...new Set(r.tokens)].sort(),
        [...new Set(r.order)].sort(),
        `seed ${seed}: 토큰 [${r.tokens}] ≠ 순서 [${r.order}]`,
      );
      assert.equal(r.pos.length, r.tokens.length, `seed ${seed}: 위치 ${r.pos.length}개 ≠ 토큰 ${r.tokens.length}개`);
      for (const p of r.pos) {
        assert.ok(p.x >= 12 && p.x <= 88 && p.y >= 12 && p.y <= 88, `seed ${seed}: 위치 (${p.x}, ${p.y})가 12–88 밖`);
      }
      // 같은 칸에 겹쳐 놓이면 거리가 12 아래로 줄어든다. 서로 다른 칸은 격자 때문에 13 이상 떨어진다.
      r.pos.forEach((a, i) =>
        r.pos.slice(i + 1).forEach((b) => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(d >= 12, `seed ${seed}: 말이 겹침 거리 ${d.toFixed(1)} (${a.x.toFixed(1)},${a.y.toFixed(1)}) / (${b.x.toFixed(1)},${b.y.toFixed(1)})`);
        }),
      );
    }
  }
});

await check("connectRounds: 가장 작은 판(316x380px)에서 모든 말 쌍이 지름 68 + 8px 이상 떨어짐 (모든 난이도, seed 1–500)", async () => {
  const { connectRounds } = await load(`${GAMES}/boardRounds`);
  let pairs = 0;
  for (const difficulty of ["easy", "medium", "hard"]) {
    const quizzes = await quizzesOf("attentionSwitching", difficulty);
    for (let seed = 1; seed <= 500; seed++) {
      for (const r of connectRounds(quizzes, seeded(seed))) {
        for (let i = 0; i < r.pos.length; i++) {
          for (let j = i + 1; j < r.pos.length; j++) {
            pairs++;
            const a = r.pos[i];
            const b = r.pos[j];
            const d = Math.hypot(((a.x - b.x) * SMALLEST_BOARD.w) / 100, ((a.y - b.y) * SMALLEST_BOARD.h) / 100);
            assert.ok(
              d >= MIN_TOKEN_GAP_PX,
              `${difficulty} seed ${seed}: [${r.tokens[i]}]·[${r.tokens[j]}] 거리 ${d.toFixed(1)}px (기대 ${MIN_TOKEN_GAP_PX}px 이상)`,
            );
          }
        }
      }
    }
  }
  assert.ok(pairs > 0, "검사한 말 쌍이 0개");
});

await check("immediateRecallSet: 기억 단어 5개, 판 8칸(중복 없음), 방해 3칸은 기억 단어가 아님", async () => {
  const { immediateRecallSet } = await load(`${GAMES}/recallRounds`);
  const quizzes = await easy("memoryEncoding");
  for (const seed of SEEDS) {
    const { words, board } = immediateRecallSet(quizzes, seeded(seed));
    assert.equal(words.length, 5, `seed ${seed}: 기억 단어 ${words.length}개 (기대 5)`);
    assert.equal(new Set(words).size, 5, `seed ${seed}: 기억 단어 중복 [${words}]`);
    assert.equal(board.length, 8, `seed ${seed}: 판 ${board.length}칸 (기대 8)`);
    assert.equal(new Set(board).size, 8, `seed ${seed}: 판 칸 중복 [${board}]`);
    assert.ok(words.every((w) => board.includes(w)), `seed ${seed}: 기억 단어가 판에 없음 [${words}]`);
    const extra = board.filter((w) => !words.includes(w));
    assert.equal(extra.length, 3, `seed ${seed}: 방해 ${extra.length}칸 (기대 3)`);
  }
});

await check("delayedRecallSet: 외울 단어 5개가 10칸 판에 모두 들어 있음", async () => {
  const { delayedRecallSet } = await load(`${GAMES}/recallRounds`);
  const quizzes = await easy("delayedRecall");
  for (const seed of SEEDS) {
    const { words, board } = delayedRecallSet(quizzes, seeded(seed));
    assert.equal(words.length, 5, `seed ${seed}: 외울 단어 ${words.length}개 (기대 5)`);
    assert.equal(board.length, 10, `seed ${seed}: 판 ${board.length}칸 (기대 10)`);
    const missing = words.filter((w) => !board.includes(w));
    assert.deepEqual(missing, [], `seed ${seed}: 판에 없는 단어 [${missing}]`);
  }
});

await check("storyRounds: 5장, '적어' 문항 제외, 빈칸(______) 있음", async () => {
  const { storyRounds } = await load(`${GAMES}/recallRounds`);
  const quizzes = await easy("selfExpression");
  for (const seed of SEEDS) {
    const rounds = storyRounds(quizzes, seeded(seed));
    assert.equal(rounds.length, 5, `seed ${seed}: 카드 ${rounds.length}장 (기대 5)`);
    for (const r of rounds) {
      assert.ok(!r.prompt.includes("적어"), `seed ${seed}: '적어' 문항이 섞임 (${r.prompt})`);
      assert.match(r.prompt, /_{3,}/, `seed ${seed}: 빈칸 없음 (${r.prompt})`);
    }
  }
});

// U3 (play-eval): 놀이 10종 기록 연결. 소스 단언이다. 실제 저장은 통합 검증 때 화면에서 본다.
const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const TRAINING = "../src/components/training";

await check("기록 연결: usePlayLog를 부르는 파일 5개, 훅은 시계·시행·저장을 가진다", async () => {
  for (const f of [
    `${GAMES}/useChoiceRounds.ts`,
    `${GAMES}/WordSearchGame.tsx`,
    `${GAMES}/ConnectOrderGame.tsx`,
    `${GAMES}/RecallBoardGame.tsx`,
    `${GAMES}/StoryCardGame.tsx`,
  ]) {
    const text = src(f);
    assert.match(text, /usePlayLog\(/, `${f}: usePlayLog를 쓰지 않음`);
    assert.match(text, /log\.save\(true,/, `${f}: 완료 저장(save(true, …))이 없음`);
    assert.match(text, /log\.save\(false,/, `${f}: 그만 저장(save(false, …))이 없음`);
  }
  const hook = src(`${GAMES}/usePlayLog.ts`);
  assert.match(hook, /createPlayLog\(task\)/, "usePlayLog.ts: createPlayLog(task)를 쓰지 않음");
  assert.match(hook, /savePracticeSession\(session\)/, "usePlayLog.ts: 세션을 savePracticeSession으로 저장하지 않음");
});

await check("기록 연결: 객관식 3종이 자기 과제 이름을 useChoiceRounds에 넘긴다", async () => {
  for (const [file, task] of [
    ["OrientationGame", "orientation"],
    ["NumberGame", "numberConcepts"],
    ["WordPairGame", "semanticAssociation"],
  ]) {
    assert.match(src(`${GAMES}/${file}.tsx`), new RegExp(`useChoiceRounds\\("${task}",`), `${file}: useChoiceRounds("${task}", …)가 없음`);
  }
});

await check("기록 연결: 같은 낱말 찾기·순서 잇기에 틀림 멈춤(hold)과 이어가기(resume)가 있다", async () => {
  for (const file of ["WordSearchGame", "ConnectOrderGame"]) {
    const text = src(`${GAMES}/${file}.tsx`);
    assert.match(text, /log\.hold\(\)/, `${file}: hold 없음`);
    assert.match(text, /log\.resume\(\)/, `${file}: resume 없음`);
  }
});

await check("기록 연결: 스트룹·카드는 persist(completed, 점수)로 저장하고 완료 리터럴이 없으며 게임 중 헤더는 quit", async () => {
  for (const file of ["StroopTrainer", "CardSortTrainer"]) {
    const text = src(`${TRAINING}/${file}.tsx`);
    assert.match(text, /function persist\(completed: boolean, nextScore: number\)/, `${file}: persist(completed, 점수) 없음`);
    assert.match(text, /^\s+completed,$/m, `${file}: 저장 경로가 인자 completed를 쓰지 않음`);
    assert.doesNotMatch(text, /completed: true/, `${file}: completed: true 고정 리터럴이 남아 있음`);
    assert.match(text, /onQuit=\{quit\}/, `${file}: 게임 중 헤더가 quit에 연결되지 않음`);
  }
});

let failed = 0;
for (const [ok, name, msg] of results) {
  if (ok) {
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name}\n     ${msg}`);
  }
}
console.log(`${results.length - failed}/${results.length} 검사 통과`);
process.exitCode = failed ? 1 : 0;
