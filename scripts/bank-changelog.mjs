// 문제 은행 변경 로그. 커밋마다 data/bank의 이전/이후 JSON을 id로 비교해 CHANGELOG-BANK.md를 다시 쓴다.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";

const firstLine = (text) => String(text).split("\n")[0];

function git(args, cwd) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    throw new Error(firstLine(err.stderr || err.message));
  }
}

// 파일 한 개의 id → 내용(JSON 문자열) 지도. 내용 비교는 JSON.stringify로 한다.
function readBank(top, spec) {
  const data = JSON.parse(git(["show", spec], top));
  if (!Array.isArray(data) || data.some((q) => q === null || typeof q !== "object")) {
    throw new Error("문제 배열이 아님");
  }
  return new Map(data.map((q) => [String(q.id), JSON.stringify(q)]));
}

function fileSummary(top, sha, status, path) {
  let before, after;
  try {
    before = status === "A" ? new Map() : readBank(top, `${sha}^:${path}`);
    after = status === "D" ? new Map() : readBank(top, `${sha}:${path}`);
  } catch (err) {
    return `- ${basename(path)}: JSON을 읽지 못함 (${firstLine(err.message)})`;
  }
  const added = [...after.keys()].filter((id) => !before.has(id));
  const changed = [...after.keys()].filter((id) => before.has(id) && before.get(id) !== after.get(id));
  const removed = [...before.keys()].filter((id) => !after.has(id));
  const ids = [...added, ...changed, ...removed];
  const more = ids.length > 20 ? `, 외 ${ids.length - 20}개` : "";
  const tail = ids.length ? ` — ${ids.slice(0, 20).join(", ")}${more}` : "";
  return `- ${basename(path)}: 추가 ${added.length}, 수정 ${changed.length}, 삭제 ${removed.length}${tail}`;
}

function main() {
  const { values } = parseArgs({ options: { since: { type: "string" } } });
  const since = values.since;
  const top = git(["rev-parse", "--show-toplevel"], process.cwd()).trim();

  const logArgs = ["log", "--no-merges", "--date=short", "--format=%H%x1f%ad%x1f%an%x1f%s"];
  if (since !== undefined) logArgs.push(`--since=${since}`);
  logArgs.push("--", "data/bank");
  const commits = git(logArgs, top)
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [sha, date, author, subject] = line.split("\x1f");
      return { sha, date, author, subject };
    });

  const entries = [];
  for (const c of commits) {
    // 이름 바뀜(R)을 끄고 A/M/D로만 받는다. 아래 상태 분기가 이 셋만 가정한다.
    const files = git(
      ["diff-tree", "--root", "--no-commit-id", "-r", "--no-renames", "--name-status", c.sha, "--", "data/bank"],
      top,
    )
      .split("\n")
      .filter(Boolean)
      .map((line) => line.split("\t"))
      .filter(([, path]) => path.endsWith(".json"));
    if (files.length === 0) continue;
    entries.push([
      `## ${c.date} ${c.sha.slice(0, 7)} ${c.subject} (${c.author})`,
      ...files.map(([status, path]) => fileSummary(top, c.sha, status, path)),
    ]);
  }

  const lines = [
    "# 문제 은행 변경 로그",
    `(자동 생성: npm run changelog:bank — 커밋하지 않는다) 기간: ${since ? `${since} 이후` : "전체"}`,
    "",
  ];
  if (entries.length === 0) lines.push("변경 없음", "");
  for (const [heading, ...rows] of entries) lines.push(heading, ...rows, "");
  writeFileSync(join(top, "CHANGELOG-BANK.md"), lines.join("\n"));
  console.log(`CHANGELOG-BANK.md: 커밋 ${entries.length}개`);
}

try {
  main();
} catch (err) {
  console.error(firstLine(err.message));
  process.exitCode = 1;
}
