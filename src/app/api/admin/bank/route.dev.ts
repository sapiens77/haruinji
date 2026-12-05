// 문제 뱅크 편집 API. 파일 이름이 route.dev.ts라서 next dev에서만 라우트가 된다(next.config.ts).
// 쓰기 전에 bankValidation으로 뱅크 전체를 검사하고, 통과한 영역 파일만 원자적으로 바꾼다.
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { COGNITIVE_DOMAINS } from "../../../../lib/cognitiveBank";
import type { CognitiveDomain } from "../../../../lib/cognitiveBank";
import { validateBank } from "../../../../lib/bankValidation";
import type { BankIssue } from "../../../../lib/bankValidation";

// 운영 빌드에는 라우트가 없지만, 설정이 새더라도 요청 때마다 한 번 더 막는다.
const isProd = () => process.env.NODE_ENV === "production";
const gone = () => new Response(null, { status: 404 });
const json = (body: unknown, status = 200) => Response.json(body, { status });
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

const fileOf = (domain: CognitiveDomain) => join(process.cwd(), "data", "bank", `${domain}.json`);

function isDomain(v: string | null): v is CognitiveDomain {
  return v !== null && (COGNITIVE_DOMAINS as readonly string[]).includes(v);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

async function readDomain(domain: CognitiveDomain): Promise<unknown[]> {
  try {
    const parsed: unknown = JSON.parse(await readFile(fileOf(domain), "utf8"));
    if (!Array.isArray(parsed)) throw new Error("최상위가 배열이 아님");
    return parsed;
  } catch (e) {
    throw new Error(`${domain}.json: ${msg(e).split("\n")[0]}`);
  }
}

export async function GET(): Promise<Response> {
  if (isProd()) return gone();
  try {
    const bank = {} as Record<CognitiveDomain, unknown[]>;
    for (const d of COGNITIVE_DOMAINS) bank[d] = await readDomain(d);
    return json({ bank });
  } catch (e) {
    return json({ ok: false, message: msg(e) }, 500);
  }
}

// 영역 하나의 배열 전체를 바꾼다. 다른 영역 파일은 디스크에서 읽어 함께 검사한다.
export async function PUT(request: Request): Promise<Response> {
  if (isProd()) return gone();
  const url = new URL(request.url);
  // 다른 사이트 페이지가 브라우저로 보내는 쓰기를 막는다.
  if (request.headers.get("origin") !== url.origin) {
    return json({ ok: false, message: "같은 출처 요청만 받습니다" }, 403);
  }
  const domain = url.searchParams.get("domain");
  if (!isDomain(domain)) return json({ ok: false, message: "domain이 없는 영역" }, 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, message: "JSON 본문이 아님" }, 400);
  }
  if (!Array.isArray(body)) return json({ ok: false, message: "본문은 문제 배열이어야 함" }, 400);
  const items: unknown[] = body;

  const stray = items.flatMap((q): BankIssue[] =>
    isRecord(q) && q.domain !== domain
      ? [{ rule: "FILE", id: typeof q.id === "string" ? q.id : null, message: "다른 영역 문제" }]
      : [],
  );
  if (stray.length > 0) return json({ ok: false, issues: stray }, 422);

  const all: unknown[] = [];
  try {
    // 쓰려는 영역은 디스크 값을 읽지 않는다. 깨진 파일도 이 저장으로 고칠 수 있어야 한다.
    for (const d of COGNITIVE_DOMAINS) all.push(...(d === domain ? items : await readDomain(d)));
  } catch (e) {
    return json({ ok: false, message: msg(e) }, 500);
  }
  const report = validateBank(all);
  if (report.issues.length > 0) return json({ ok: false, issues: report.issues }, 422);

  // shortcut: last write wins across tabs, add a version check if several people edit at once
  const file = fileOf(domain);
  await writeFile(`${file}.tmp`, JSON.stringify(items, null, 2) + "\n");
  await rename(`${file}.tmp`, file);
  return json({ ok: true, total: report.total, counts: report.counts });
}
