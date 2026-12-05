// 문제 뱅크 검사 CLI. 오류가 하나라도 있으면 종료 코드 1을 돌려준다.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { COGNITIVE_BANK } from "../src/lib/cognitiveBank";
import { validateBank } from "../src/lib/bankValidation";

const report = validateBank(COGNITIVE_BANK);

for (const [domain, cells] of Object.entries(report.counts)) {
  console.log(`${domain.padEnd(20)}easy ${cells.easy}  medium ${cells.medium}  hard ${cells.hard}`);
}
for (const issue of report.issues) {
  console.log(`[${issue.rule}] ${issue.message}`);
}

const generatedAt = new Date().toISOString();
const dir = path.join(process.cwd(), ".reports", "bank-validation");
mkdirSync(dir, { recursive: true });
const file = path.join(dir, `bank-report-${generatedAt.replace(/[:.]/g, "-")}.json`);
writeFileSync(
  file,
  JSON.stringify({ generatedAt, total: report.total, counts: report.counts, issues: report.issues }, null, 2),
);
console.log(`보고서: ${file}`);

const failed = report.issues.length;
console.log(`validate:bank: ${report.total}문제, 오류 ${failed}건 → ${failed === 0 ? "통과" : "실패"}`);
process.exitCode = failed === 0 ? 0 : 1;
