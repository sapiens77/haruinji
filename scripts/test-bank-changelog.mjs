// bank-changelog 시험. 임시 git 저장소에 커밋을 쌓고, 스크립트가 쓴 CHANGELOG-BANK.md를 검사한다.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const script = resolve(dirname(fileURLToPath(import.meta.url)), "bank-changelog.mjs");
const tmp = mkdtempSync(join(tmpdir(), "bank-changelog-"));
const repo = join(tmp, "repo");
const quiet = ["ignore", "pipe", "pipe"];

const sh = (args, date) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], {
    cwd: repo,
    encoding: "utf8",
    stdio: quiet,
    env: date ? { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : process.env,
  });

const q = (id, prompt = `${id} 문항`) => ({ id, prompt });
const json = (items) => JSON.stringify(items, null, 2) + "\n";
const hasLine = (md, line) => md.split("\n").includes(line);

function commit(title, date, files) {
  for (const [rel, body] of Object.entries(files)) {
    const path = join(repo, rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
  }
  sh(["add", "-A"]);
  sh(["commit", "-qm", title], date);
}

function runChangelog(args = []) {
  const stdout = execFileSync(process.execPath, [script, ...args], { cwd: repo, encoding: "utf8", stdio: quiet });
  return { stdout: stdout.trim(), md: readFileSync(join(repo, "CHANGELOG-BANK.md"), "utf8") };
}

try {
  mkdirSync(repo);
  sh(["init", "-q"]);
  commit("c1-seed", "2026-10-01T12:00:00+0900", { "data/bank/orientation.json": json([q("a"), q("b")]) });
  commit("c2-edit", "2026-11-02T12:00:00+0900", { "data/bank/orientation.json": json([q("a", "수정된 문항"), q("c")]) });
  commit("c3-readme", "2026-11-03T12:00:00+0900", { "README.md": "readme\n" });
  const bulk = Array.from({ length: 25 }, (_, i) => q(`nc${String(i + 1).padStart(2, "0")}`));
  commit("c4-bulk", "2026-11-04T12:00:00+0900", { "data/bank/numberConcepts.json": json(bulk) });

  // 1~4: 전체 기록. README만 바뀐 커밋은 data/bank 밖이라 나오지 않는다.
  const all = runChangelog();
  assert.equal(all.stdout, "CHANGELOG-BANK.md: 커밋 3개");
  assert.ok(hasLine(all.md, "- orientation.json: 추가 2, 수정 0, 삭제 0 — a, b"), all.md);
  assert.ok(hasLine(all.md, "- orientation.json: 추가 1, 수정 1, 삭제 1 — c, a, b"), all.md);
  assert.ok(!all.md.includes("c3-readme"), all.md);
  const ids20 = Array.from({ length: 20 }, (_, i) => `nc${String(i + 1).padStart(2, "0")}`).join(", ");
  assert.ok(hasLine(all.md, `- numberConcepts.json: 추가 25, 수정 0, 삭제 0 — ${ids20}, 외 5개`), all.md);

  // 5: --since. 두 형식(=와 공백)이 같은 결과여야 한다.
  const since = runChangelog(["--since=2026-11-01"]);
  assert.equal(since.stdout, "CHANGELOG-BANK.md: 커밋 2개");
  assert.deepEqual(runChangelog(["--since", "2026-11-01"]), since);
  assert.ok(!since.md.includes("c1-seed"), since.md);
  const iC4 = since.md.indexOf("c4-bulk");
  const iC2 = since.md.indexOf("c2-edit");
  assert.ok(iC2 >= 0 && iC4 >= 0 && iC4 < iC2, since.md);

  // 6: 깨진 JSON은 그 파일 줄만 실패로 쓰고 계속한다(exit 0).
  commit("c5-broken", "2026-11-05T12:00:00+0900", { "data/bank/orientation.json": '[{"id": "a", ' });
  const broken = runChangelog();
  assert.equal(broken.stdout, "CHANGELOG-BANK.md: 커밋 4개");
  assert.ok(broken.md.split("\n").some((line) => line.startsWith("- orientation.json: JSON을 읽지 못함 (")), broken.md);

  // 7: git 저장소가 아니면 exit 1. 상위 폴더의 저장소를 찾지 않도록 ceiling을 준다.
  const outside = join(tmp, "outside");
  mkdirSync(outside);
  let failure = null;
  try {
    execFileSync(process.execPath, [script], {
      cwd: outside,
      encoding: "utf8",
      stdio: quiet,
      env: { ...process.env, GIT_CEILING_DIRECTORIES: tmp },
    });
  } catch (err) {
    failure = err;
  }
  assert.ok(failure && failure.status === 1, "git 저장소가 아니면 exit 1");
  assert.ok(String(failure.stderr).startsWith("fatal:"), String(failure.stderr));

  console.log("bank-changelog ok (7 cases)");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
