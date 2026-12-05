// 관리 API 회귀 테스트. 저장소 data/bank를 임시 폴더로 복사해 그 사본에만 쓴다.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GET, PUT } from "../src/app/api/admin/bank/route.dev.ts";

const repoBank = fileURLToPath(new URL("../data/bank/", import.meta.url));
// data/는 git에 추적되지 않아 git diff로는 바뀌었는지 알 수 없다. 바이트로 비교한다.
const snapshot = () =>
  Object.fromEntries(readdirSync(repoBank).map((f) => [f, readFileSync(join(repoBank, f), "utf8")]));
const before = snapshot();

const ORIGIN = "http://localhost:3000";
const put = (query, body, headers = { Origin: ORIGIN }) =>
  PUT(
    new Request(`${ORIGIN}/api/admin/bank${query}`, {
      method: "PUT",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const dir = mkdtempSync(join(tmpdir(), "admin-bank-"));
const file = (domain) => join(dir, "data", "bank", `${domain}.json`);
const read = (domain) => readFileSync(file(domain), "utf8");
const load = (domain) => JSON.parse(read(domain));
const rulesOf = async (res) => (await res.json()).issues.map((i) => i.rule);

const cwd = process.cwd();
try {
  mkdirSync(join(dir, "data"));
  cpSync(repoBank, join(dir, "data", "bank"), { recursive: true });
  process.chdir(dir);

  // 1. GET: 8개 영역, 합계 240
  const g = await GET();
  const gb = await g.json();
  assert.equal(g.status, 200);
  assert.equal(Object.keys(gb.bank).length, 8);
  assert.equal(Object.values(gb.bank).flat().length, 240);

  // 2. 정상 저장: 파일 바이트가 JSON.stringify 형식과 같고, 다시 읽으면 바뀐 값이 나온다
  const ori = load("orientation");
  ori.find((q) => q.id === "ori_e1").prompt += " (테스트)";
  let r = await put("?domain=orientation", ori);
  assert.equal(r.status, 200);
  assert.equal(read("orientation"), JSON.stringify(ori, null, 2) + "\n");
  const again = await (await GET()).json();
  assert.ok(again.bank.orientation.find((q) => q.id === "ori_e1").prompt.endsWith("(테스트)"));

  // 3. id 중복 → 422 R09, 파일 그대로
  const dupBefore = read("orientation");
  const dup = load("orientation");
  dup.find((q) => q.id === "ori_e2").id = "ori_e1";
  r = await put("?domain=orientation", dup);
  assert.equal(r.status, 422);
  assert.ok((await rulesOf(r)).includes("R09"));
  assert.equal(read("orientation"), dupBefore);

  // 4. easy 한 문제를 빼서 칸이 9문제 → 422 R11, 파일 그대로
  const shortBefore = read("orientation");
  const short = load("orientation").filter((q) => q.id !== "ori_e10");
  r = await put("?domain=orientation", short);
  assert.equal(r.status, 422);
  assert.ok((await rulesOf(r)).includes("R11"));
  assert.equal(read("orientation"), shortBefore);

  // 5. Origin 없음 또는 다른 출처 → 403, 파일 그대로
  const originBefore = read("orientation");
  assert.equal((await put("?domain=orientation", load("orientation"), {})).status, 403);
  assert.equal(
    (await put("?domain=orientation", load("orientation"), { Origin: "http://evil.example" })).status,
    403,
  );
  assert.equal(read("orientation"), originBefore);

  // 6. 잘못된 domain → 400
  assert.equal((await put("?domain=../../etc", [])).status, 400);
  assert.equal((await put("?domain=../package", [])).status, 400);

  // 7. 배열이 아닌 본문 → 400
  assert.equal((await put("?domain=orientation", '{"a":1}')).status, 400);

  // 8. 다른 영역 문제가 섞임 → 422 FILE, 파일 그대로
  const mixedBefore = read("orientation");
  const mixed = [...load("orientation"), load("numberConcepts")[0]];
  r = await put("?domain=orientation", mixed);
  assert.equal(r.status, 422);
  assert.ok((await rulesOf(r)).includes("FILE"));
  assert.equal(read("orientation"), mixedBefore);

  // 9. 운영 모드 → GET·PUT 모두 404
  const env = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    assert.equal((await GET()).status, 404);
    assert.equal((await put("?domain=orientation", load("orientation"))).status, 404);
  } finally {
    if (env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = env;
  }

  // 10. 깨진 JSON → GET 500, message에 파일 이름
  writeFileSync(file("orientation"), "{ broken");
  r = await GET();
  assert.equal(r.status, 500);
  assert.ok((await r.json()).message.includes("orientation.json"));
} finally {
  process.chdir(cwd);
  rmSync(dir, { recursive: true, force: true });
}

assert.deepEqual(snapshot(), before, "저장소 data/bank가 바뀌었다");
console.log("admin bank api ok (10 cases)");
