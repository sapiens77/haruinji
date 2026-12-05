// 검사 규칙 회귀 테스트. 실제 뱅크 사본에서 문제 한 곳만 바꾸고, 나온 issue가 기대와 정확히 같은지 본다.
import assert from "node:assert/strict";
import { COGNITIVE_BANK } from "../src/lib/cognitiveBank";
import { validateBank } from "../src/lib/bankValidation";

const fresh = () => structuredClone(COGNITIVE_BANK);
const byId = (items, id) => items.find((q) => q.id === id);
const codes = (report) => report.issues.map((i) => `${i.rule}:${i.id}`);

function runCase(name, mutate, expected) {
  const items = fresh();
  mutate(items);
  const report = validateBank(items);
  assert.deepEqual(codes(report), expected, name);
  return report;
}

const clean = runCase("clean bank", () => {}, []);
assert.equal(clean.total, 240);
for (const cells of Object.values(clean.counts)) {
  for (const n of Object.values(cells)) assert.equal(n, 10);
}

runCase(
  "R09 duplicate id",
  (items) => {
    items.push({ ...structuredClone(byId(items, "ori_e1")), prompt: "복사본 문제" });
  },
  ["R09:ori_e1"],
);

runCase("R01 missing prompt", (items) => { delete byId(items, "ori_e2").prompt; }, ["R01:ori_e2"]);

runCase("R12 answer not in options", (items) => { byId(items, "nc_e1").answer = "11"; }, ["R12:nc_e1"]);

runCase("R04 unknown field", (items) => { byId(items, "sem_e1").optoins = ["x", "y"]; }, ["R04:sem_e1"]);

runCase("R08 type not allowed in domain", (items) => { byId(items, "me_e1").type = "wordList"; }, ["R08:me_e1"]);

const r11 = runCase(
  "R11 cell under 10",
  (items) => { items.splice(items.findIndex((q) => q.id === "ori_e10"), 1); },
  ["R11:null"],
);
assert.ok(r11.issues[0].message.includes("orientation/easy 9문제"), r11.issues[0].message);

runCase("R14 stroop color mismatch", (items) => { byId(items, "sa_h1").answer = "빨강"; }, ["R14:sa_h1"]);

runCase("R13 letter count not a number", (items) => { byId(items, "sa_m1").answer = "4"; }, ["R13:sa_m1"]);

runCase("R21 self-expression answer without example prefix", (items) => { byId(items, "se_e1").answer = "김영희"; }, ["R21:se_e1"]);

runCase("R07 duplicate option", (items) => { byId(items, "nc_e2").options = ["2", "3", "3", "5"]; }, ["R07:nc_e2"]);

runCase("R20 missing delaySeconds", (items) => { delete byId(items, "dr_e_1").delaySeconds; }, ["R20:dr_e_1"]);

runCase(
  "R24 switching sequence differs from prompt",
  (items) => {
    const q = byId(items, "as_e1");
    q.answer = "1→2→3→4→6";
    q.options[0] = "1→2→3→4→6";
  },
  ["R24:as_e1"],
);

runCase("R01 null item reported, no throw", (items) => { items.push(null); }, ["R01:null"]);

runCase("R22 two even options", (items) => { byId(items, "nc_e4").options = ["2", "5", "8", "9"]; }, ["R22:nc_e4"]);

console.log("validate-bank rules ok (15 cases)");
