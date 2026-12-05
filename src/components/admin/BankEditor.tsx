"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { COGNITIVE_DOMAINS, DOMAIN_LABELS } from "@/lib/cognitiveBank";
import type { CognitiveDomain } from "@/lib/cognitiveBank";
import { ALLOWED_TYPES, BANK_KEYS, validateBank } from "@/lib/bankValidation";
import type { BankIssue } from "@/lib/bankValidation";

type Item = Record<string, unknown>;
type Bank = Record<CognitiveDomain, Item[]>;
type Level = "all" | "easy" | "medium" | "hard";

interface Draft {
  id: string;
  difficulty: string;
  type: string;
  prompt: string;
  options: string;
  answer: string;
  instruction: string;
  delaySeconds: string;
}

// at은 편집 중인 문제의 위치다(null이면 새 문제). id를 바꿔도 같은 문제를 가리키려고 위치로 찾는다.
interface Editing {
  at: number | null;
  orig: Item | null;
  draft: Draft;
}

const INPUT = "rounded border border-slate-300 px-2 py-1 font-normal";
const BTN = "rounded border border-slate-400 px-2 py-1 hover:bg-slate-100";

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const answerText = (v: unknown) => (Array.isArray(v) ? v.join(", ") : str(v));
const flat = (bank: Bank) => COGNITIVE_DOMAINS.flatMap((d) => bank[d]);

function blankDraft(domain: CognitiveDomain): Draft {
  return {
    id: "",
    difficulty: "easy",
    type: ALLOWED_TYPES[domain][0],
    prompt: "",
    options: "",
    answer: "",
    instruction: "",
    delaySeconds: "",
  };
}

function toDraft(q: Item): Draft {
  const opts = q.options;
  return {
    id: str(q.id),
    difficulty: str(q.difficulty),
    type: str(q.type),
    prompt: str(q.prompt),
    options: Array.isArray(opts) ? opts.join("\n") : "",
    answer: answerText(q.answer),
    instruction: str(q.instruction),
    delaySeconds: str(q.delaySeconds),
  };
}

// 대화상자 값을 문제 객체로 바꾼다. 키는 BANK_KEYS 순서이고, 비어 있는 선택 필드는 키를 뺀다.
function toItem(domain: CognitiveDomain, d: Draft, orig: Item | null): Item {
  // shortcut: array answers are not editable here (none exist), edit JSON directly if needed
  const numeric =
    d.type === "letterCancellation" ||
    (orig !== null && typeof orig.answer === "number" && orig.type === d.type);
  const options = d.options
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s !== "");
  const fields: Record<string, unknown> = {
    id: d.id,
    domain,
    difficulty: d.difficulty,
    type: d.type,
    prompt: d.prompt,
    options: options.length > 0 ? options : undefined,
    answer: numeric ? Number(d.answer) : d.answer,
    instruction: d.instruction.trim() !== "" ? d.instruction : undefined,
    delaySeconds: domain === "delayedRecall" ? Number(d.delaySeconds) : undefined,
  };
  const item: Item = {};
  for (const key of BANK_KEYS) if (fields[key] !== undefined) item[key] = fields[key];
  return item;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

export function BankEditor() {
  const [bank, setBank] = useState<Bank | null>(null);
  const [domain, setDomain] = useState<CognitiveDomain>("orientation");
  const [level, setLevel] = useState<Level>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [serverIssues, setServerIssues] = useState<BankIssue[]>([]);
  const [message, setMessage] = useState("불러오는 중…");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    fetch("/api/admin/bank")
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(str(body.message) || `HTTP ${res.status}`);
        setBank(body.bank);
        setMessage("");
      })
      .catch((e: unknown) => setMessage(`불러오기 실패: ${e instanceof Error ? e.message : String(e)}`));
  }, []);

  // 대화상자의 열림 상태는 브라우저가 갖고 있으므로 React 상태에 맞춰 열고 닫는다.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (editing && !d.open) d.showModal();
    if (!editing && d.open) d.close();
  }, [editing]);

  const report = useMemo(() => (bank ? validateBank(flat(bank)) : null), [bank]);
  const issueCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of report?.issues ?? []) if (i.id !== null) m.set(i.id, (m.get(i.id) ?? 0) + 1);
    return m;
  }, [report]);
  // 입력할 때마다 이 문제를 반영한 뱅크 전체를 검사한다.
  const live = useMemo(() => {
    if (!bank || !editing) return [];
    const item = toItem(domain, editing.draft, editing.orig);
    const list = [...bank[domain]];
    if (editing.at === null) list.push(item);
    else list[editing.at] = item;
    return validateBank(flat({ ...bank, [domain]: list })).issues.filter(
      (i) => i.id === item.id || i.rule === "R11",
    );
  }, [bank, domain, editing]);

  if (!bank || !report) return <div role="status" className="p-6 text-sm">{message}</div>;

  const term = query.trim().toLowerCase();
  const rows = bank[domain]
    .map((q, at) => ({ q, at }))
    .filter(
      ({ q }) =>
        (level === "all" || str(q.difficulty) === level) &&
        (term === "" || str(q.id).toLowerCase().includes(term) || str(q.prompt).toLowerCase().includes(term)),
    );
  const r11 = report.issues.filter((i) => i.rule === "R11");

  // 영역 배열 전체를 보낸다. 서버가 거절하면 파일과 화면 뱅크를 그대로 둔다.
  async function put(next: Item[], verb: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/admin/bank?domain=${domain}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const body = await res.json();
      if (!res.ok) {
        const issues: BankIssue[] = body.issues ?? [
          { rule: "SERVER", id: null, message: str(body.message) || `HTTP ${res.status}` },
        ];
        setServerIssues(issues);
        const list = issues.map((i) => `[${i.rule}] ${i.message}`).join(" / ");
        setMessage(`${verb} 실패 — 서버 issue ${issues.length}건: ${list}`);
        return false;
      }
      setBank((prev) => (prev ? { ...prev, [domain]: next } : prev));
      setMessage(`${verb} — ${body.total}문제, 오류 0건`);
      return true;
    } catch (e) {
      setMessage(`${verb} 실패: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }

  function openNew() {
    setServerIssues([]);
    setEditing({ at: null, orig: null, draft: blankDraft(domain) });
  }

  function openEdit(q: Item, at: number) {
    setServerIssues([]);
    setEditing({ at, orig: q, draft: toDraft(q) });
  }

  function setField(key: keyof Draft, value: string) {
    setEditing((e) => (e ? { ...e, draft: { ...e.draft, [key]: value } } : e));
  }

  const save = async () => {
    if (!editing) return;
    const item = toItem(domain, editing.draft, editing.orig);
    const list = [...bank[domain]];
    if (editing.at === null) list.push(item);
    else list[editing.at] = item;
    if (await put(list, "저장됨")) setEditing(null);
  };

  const remove = async (q: Item, at: number) => {
    if (!window.confirm(`${str(q.id)} 문제를 지울까요?`)) return;
    await put(bank[domain].filter((_, i) => i !== at), "삭제됨");
  };

  return (
    <main className="mx-auto max-w-6xl p-6 text-slate-900">
      <h1 className="mb-1 text-xl font-bold">문제 뱅크 편집 (개발 서버 전용)</h1>
      <div role="status" className="mb-3 text-sm">
        <p>{message}</p>
        {r11.map((i) => (
          <p key={i.message} className="text-amber-700">
            [{i.rule}] {i.message}
          </p>
        ))}
      </div>

      <nav className="mb-3 flex flex-wrap gap-2">
        {COGNITIVE_DOMAINS.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === domain}
            className={`${BTN} ${d === domain ? "bg-slate-800 text-white" : ""}`}
            onClick={() => setDomain(d)}
          >
            {DOMAIN_LABELS[d]} ({bank[d].length})
          </button>
        ))}
      </nav>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <select className={INPUT} aria-label="난이도" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
          <option value="all">전체 난이도</option>
          <option value="easy">easy</option>
          <option value="medium">medium</option>
          <option value="hard">hard</option>
        </select>
        <input
          className={INPUT}
          aria-label="검색"
          placeholder="id 또는 문제 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="button" className={BTN} onClick={openNew}>
          새 문제
        </button>
        <span className="text-slate-500">{rows.length}문제 표시</span>
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-1 pr-2">id</th>
            <th className="pr-2">난이도</th>
            <th className="pr-2">type</th>
            <th className="pr-2">문제 (앞 40자)</th>
            <th className="pr-2">정답</th>
            <th className="pr-2">오류</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map(({ q, at }) => {
            const errors = issueCount.get(str(q.id)) ?? 0;
            return (
              <tr key={at} className="border-b align-top">
                <td className="py-1 pr-2 font-mono">{str(q.id)}</td>
                <td className="pr-2">{str(q.difficulty)}</td>
                <td className="pr-2">{str(q.type)}</td>
                <td className="pr-2">{str(q.prompt).slice(0, 40)}</td>
                <td className="pr-2">{answerText(q.answer)}</td>
                <td className={`pr-2 ${errors > 0 ? "font-bold text-red-700" : ""}`}>{errors}</td>
                <td className="whitespace-nowrap">
                  <button type="button" className={BTN} onClick={() => openEdit(q, at)}>
                    편집
                  </button>{" "}
                  <button type="button" className={BTN} onClick={() => void remove(q, at)}>
                    삭제
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <dialog ref={dialogRef} onClose={() => setEditing(null)} className="w-full max-w-2xl rounded-lg p-0">
        {editing && (
          <form
            className="flex flex-col gap-3 p-6"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <h2 className="text-lg font-bold">
              {editing.at === null ? "새 문제" : `문제 편집 — ${str(editing.orig?.id)}`}
            </h2>
            <Field label="id">
              <input className={INPUT} value={editing.draft.id} onChange={(e) => setField("id", e.target.value)} />
            </Field>
            <Field label="difficulty">
              <select
                className={INPUT}
                value={editing.draft.difficulty}
                onChange={(e) => setField("difficulty", e.target.value)}
              >
                <option value="easy">easy</option>
                <option value="medium">medium</option>
                <option value="hard">hard</option>
              </select>
            </Field>
            <Field label="type">
              <select className={INPUT} value={editing.draft.type} onChange={(e) => setField("type", e.target.value)}>
                {ALLOWED_TYPES[domain].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="prompt">
              <textarea
                className={INPUT}
                rows={3}
                value={editing.draft.prompt}
                onChange={(e) => setField("prompt", e.target.value)}
              />
            </Field>
            <Field label="options (한 줄에 보기 하나, 없으면 비움)">
              <textarea
                className={INPUT}
                rows={4}
                value={editing.draft.options}
                onChange={(e) => setField("options", e.target.value)}
              />
            </Field>
            <Field label="answer">
              <input
                className={INPUT}
                value={editing.draft.answer}
                onChange={(e) => setField("answer", e.target.value)}
              />
            </Field>
            <Field label="instruction (없으면 비움)">
              <textarea
                className={INPUT}
                rows={2}
                value={editing.draft.instruction}
                onChange={(e) => setField("instruction", e.target.value)}
              />
            </Field>
            {domain === "delayedRecall" && (
              <Field label="delaySeconds">
                <input
                  type="number"
                  className={INPUT}
                  value={editing.draft.delaySeconds}
                  onChange={(e) => setField("delaySeconds", e.target.value)}
                />
              </Field>
            )}

            <ul className="text-sm">
              {live.length === 0 && <li className="text-emerald-700">검사 통과</li>}
              {live.map((i, n) => (
                <li key={n} className="text-red-700">
                  [{i.rule}] {i.message}
                </li>
              ))}
            </ul>
            {serverIssues.length > 0 && (
              <ul className="text-sm">
                <li className="font-bold text-red-700">저장되지 않음 — 서버 검사 실패</li>
                {serverIssues.map((i, n) => (
                  <li key={n} className="text-red-700">
                    [{i.rule}] {i.message}
                  </li>
                ))}
              </ul>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" className={BTN} onClick={() => dialogRef.current?.close()}>
                취소
              </button>
              <button type="submit" className={BTN}>
                저장
              </button>
            </div>
          </form>
        )}
      </dialog>
    </main>
  );
}
