// 문제 뱅크 검사 규칙. 순수 모듈이다. CLI(scripts/validate-bank.mjs)와 관리 화면이 같은 규칙을 쓴다.
// 입력을 바꾸지 않고 어떤 입력에도 throw하지 않는다.
import type { CognitiveDomain, CognitiveDifficulty } from "./cognitiveBank";

export const BANK_KEYS = [
  "id",
  "domain",
  "difficulty",
  "type",
  "prompt",
  "options",
  "answer",
  "instruction",
  "delaySeconds",
] as const;

// 영역별 허용 type. 실제 데이터 기준이다(원안 목록과 다르다. 계획 §1).
export const ALLOWED_TYPES: Record<CognitiveDomain, readonly string[]> = {
  orientation: ["multiple-choice", "open-ended"],
  selectiveAttention: ["pictureSearch", "letterCancellation", "stroop"],
  memoryEncoding: ["immediateRecall", "categorization", "pictureWordAssociation"],
  numberConcepts: [
    "number-sequence",
    "even-number",
    "greater-than",
    "two-digit-add",
    "two-digit-subtract",
    "two-digit-mixed",
    "change-calculation",
    "date-calculation",
    "time-calculation",
  ],
  semanticAssociation: ["synonym", "category", "chain"],
  attentionSwitching: ["numberSequence", "numberKoreanAlternating", "mixedAscending"],
  delayedRecall: ["wordList", "story", "pictureDetails"],
  selfExpression: ["selfIntroduction", "diaryRecall", "moodExpression", "hometownMemory", "freeExpression"],
};

export interface BankIssue {
  rule: string;
  id: string | null;
  message: string;
}

export interface BankReport {
  total: number;
  counts: Record<CognitiveDomain, Record<CognitiveDifficulty, number>>;
  issues: BankIssue[];
}

type Counts = BankReport["counts"];
type Obj = Record<string, unknown>;

interface State {
  issues: BankIssue[];
  counts: Counts;
  ids: Set<string>;
  content: Map<string, string>;
}

const REQUIRED_KEYS = ["id", "domain", "difficulty", "type", "prompt", "answer"];
const MIN_PER_CELL = 10;
// R12 선택형 대상. 세 영역은 type 전부, 나머지는 아래 type만이다.
const CHOICE_DOMAINS: readonly string[] = ["numberConcepts", "semanticAssociation", "attentionSwitching"];
const CHOICE_TYPES: readonly string[] = [
  "orientation/multiple-choice",
  "selectiveAttention/pictureSearch",
  "selectiveAttention/stroop",
  "delayedRecall/story",
  "delayedRecall/pictureDetails",
];

function isRecord(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isText(v: unknown): v is string {
  return typeof v === "string" && v.trim() !== "";
}

function isDomain(v: unknown): v is CognitiveDomain {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(ALLOWED_TYPES, v);
}

function isDifficulty(v: unknown): v is CognitiveDifficulty {
  return v === "easy" || v === "medium" || v === "hard";
}

function isAnswer(v: unknown): boolean {
  if (typeof v === "number") return Number.isFinite(v);
  if (Array.isArray(v)) return v.length > 0 && v.every(isText);
  return isText(v);
}

// 메시지와 비교에 쓸 문자열. JSON 변환이 실패해도 throw하지 않는다.
function show(v: unknown): string {
  if (typeof v === "object" && v !== null) {
    try {
      return JSON.stringify(v) ?? "?";
    } catch {
      return "?";
    }
  }
  return typeof v === "string" ? v : String(v);
}

function trimmed(parts: string[]): string[] {
  return parts.map((p) => p.trim());
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  const x = new Set(a);
  const y = new Set(b);
  return x.size === y.size && Array.from(x).every((w) => y.has(w));
}

function sameMultiset(a: readonly string[], b: readonly string[]): boolean {
  return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
}

function isChoice(domain: CognitiveDomain, typeName: string): boolean {
  return CHOICE_DOMAINS.includes(domain) || CHOICE_TYPES.includes(`${domain}/${typeName}`);
}

// 보기 꼴 검사. 문제가 있으면 사유 하나를, 없으면 null을 돌려준다.
function optionsError(v: unknown): string | null {
  if (!Array.isArray(v)) return "보기가 배열이 아님";
  const list: unknown[] = v;
  if (list.length < 2) return "보기가 2개 미만";
  if (!list.every((o) => typeof o === "string" && o.length > 0 && o.trim() === o)) {
    return "보기가 비었거나 문자열이 아니거나 앞뒤에 공백이 있음";
  }
  const dup = list.find((o, i) => list.indexOf(o) !== i);
  return dup === undefined ? null : `보기 '${show(dup)}' 중복`;
}

function push(st: State, rule: string, id: string | null, message: string): void {
  st.issues.push({ rule, id, message });
}

// 문제 한 개를 검사한다. 필드가 앞 규칙에서 틀렸으면 그 필드를 쓰는 뒤 규칙은 건너뛴다.
function checkItem(raw: unknown, index: number, st: State): void {
  if (!isRecord(raw)) {
    push(st, "R01", null, `(id 없음 #${index + 1}): 문제가 객체가 아님`);
    return;
  }
  const idText = typeof raw.id === "string" ? raw.id : null;
  const label = idText !== null && idText.trim() !== "" ? idText : `(id 없음 #${index + 1})`;
  const at = (rule: string, message: string) => push(st, rule, idText, `${label}: ${message}`);

  // R01 필수 필드, R02 id 형식, R04 모르는 필드
  for (const key of REQUIRED_KEYS) {
    if (raw[key] === undefined) at("R01", `필수 필드 '${key}' 없음`);
  }
  if (raw.id !== undefined && !(typeof raw.id === "string" && /^\S+$/.test(raw.id))) {
    at("R02", "id가 비었거나 공백이 있거나 문자열이 아님");
  }
  for (const key of Object.keys(raw)) {
    if (!(BANK_KEYS as readonly string[]).includes(key)) at("R04", `알 수 없는 필드 '${key}'`);
  }

  // R03 열거값, R05 글자 필드
  const domain = isDomain(raw.domain) ? raw.domain : null;
  const difficulty = isDifficulty(raw.difficulty) ? raw.difficulty : null;
  if (raw.domain !== undefined && domain === null) at("R03", `domain '${show(raw.domain)}'은 없는 영역`);
  if (raw.difficulty !== undefined && difficulty === null) {
    at("R03", `difficulty '${show(raw.difficulty)}'은 없는 난이도`);
  }
  for (const key of ["type", "prompt", "instruction"]) {
    if (raw[key] !== undefined && !isText(raw[key])) at("R05", `'${key}'가 비었거나 문자열이 아님`);
  }
  const typeName = isText(raw.type) ? raw.type : null;
  const prompt = isText(raw.prompt) ? raw.prompt : null;

  // R06 정답 꼴
  const answer = raw.answer;
  const answerOk = isAnswer(answer);
  if (answer !== undefined && !answerOk) at("R06", "정답이 비었거나 형식이 맞지 않음");

  // R07 보기 꼴. 보기 꼴이 틀리면 R07이 보고했으므로 보기 규칙은 조용히 건너뛴다.
  const hasOpts = raw.options !== undefined;
  const optErr = hasOpts ? optionsError(raw.options) : null;
  if (optErr !== null) at("R07", optErr);
  const opts = hasOpts && optErr === null ? (raw.options as string[]) : null;
  // 보기가 반드시 있어야 하는 규칙용. 보기 자체가 없을 때만 여기서 보고한다.
  const needOpts = (rule: string): string[] | null => {
    if (!hasOpts) at(rule, "보기(options)가 없음");
    return opts;
  };

  // R08 type 허용 목록
  if (domain !== null && typeName !== null && !ALLOWED_TYPES[domain].includes(typeName)) {
    at("R08", `${domain}에 없는 type '${typeName}' (허용: ${ALLOWED_TYPES[domain].join(", ")})`);
  }

  // R09 id 중복
  if (idText !== null) {
    if (st.ids.has(idText)) at("R09", "id 중복");
    else st.ids.add(idText);
  }

  // R10 같은 영역에서 지문·보기·정답이 같은 문제
  // shortcut: 정답 5와 문자열 "5"를 같은 값으로 본다, 뱅크에 두 형태가 섞이면 타입까지 비교하도록 바꾼다
  if (domain !== null && prompt !== null && answerOk) {
    const key = JSON.stringify([domain, prompt, show(raw.options ?? null), show(answer)]);
    const first = st.content.get(key);
    if (first !== undefined) at("R10", `${first}와 내용이 같음`);
    else st.content.set(key, label);
  }

  // R11 칸 수는 영역·난이도가 맞는 문제만 센다
  if (domain !== null && difficulty !== null) st.counts[domain][difficulty] += 1;

  // 아래는 type별 규칙이다. type이 허용 목록에 없으면 건너뛴다.
  if (domain === null || typeName === null || !ALLOWED_TYPES[domain].includes(typeName)) return;
  const kind = `${domain}/${typeName}`;

  // R12 선택형: 정답은 보기 안에 있어야 한다
  if (isChoice(domain, typeName)) {
    const o = needOpts("R12");
    if (o !== null && answerOk && !o.includes(show(answer))) {
      at("R12", `정답 '${show(answer)}'이 보기에 없음 (보기: ${o.join(", ")})`);
    }
  }

  // R13 글자 지우기: 정답은 개수(정수)이고 보기에 'N개'가 있어야 한다
  if (kind === "selectiveAttention/letterCancellation" && answerOk) {
    if (typeof answer !== "number" || !Number.isInteger(answer) || answer < 0) {
      at("R13", `정답은 개수(정수)여야 함, 받은 값 '${show(answer)}'`);
    } else if (!hasOpts || (opts !== null && !opts.includes(`${answer}개`))) {
      at("R13", `보기에 '${answer}개'가 없음`);
    }
  }

  // R14 스트룹: 지문의 글자 색이 정답과 같아야 한다
  if (kind === "selectiveAttention/stroop" && prompt !== null && answerOk) {
    const m = /글자 색:\s*(\S+)/.exec(prompt);
    if (m === null) at("R14", "지문에 '글자 색:'이 없음");
    else if (m[1] !== show(answer)) at("R14", `문제의 글자 색 '${m[1]}'과 정답 '${show(answer)}'이 다름`);
  }

  // R15 열린 질문에는 보기가 없어야 한다
  if (kind === "orientation/open-ended" && hasOpts) at("R15", "열린 질문에 보기가 있음");

  // R16 즉시 회상: 제시 단어 순서가 정답과 같고 보기는 없다
  if (kind === "memoryEncoding/immediateRecall" && prompt !== null && answerOk) {
    if (hasOpts) at("R16", "즉시 회상 문제에 보기가 있음");
    const shown = trimmed(prompt.split("·"));
    const want = trimmed(show(answer).split(","));
    if (JSON.stringify(shown) !== JSON.stringify(want)) at("R16", "정답 단어가 제시 단어와 다름");
  }

  // R17 범주 분류: 정답의 범주별 단어 = 보기 = 제시 단어
  if (kind === "memoryEncoding/categorization" && prompt !== null && answerOk) {
    const o = needOpts("R17");
    if (o !== null) {
      const groups = show(answer).split("/").map((g) => g.slice(g.indexOf(":") + 1));
      const fromAnswer = trimmed(groups.flatMap((g) => g.split("·")));
      if (!sameSet(fromAnswer, o) || !sameSet(trimmed(prompt.split("·")), o)) {
        at("R17", "정답 단어 집합이 보기와 다름");
      }
    }
  }

  // R18 그림-단어: 정답의 '그림=단어' 쌍에서 나온 단어 = 보기
  if (kind === "memoryEncoding/pictureWordAssociation" && answerOk) {
    const o = needOpts("R18");
    if (o !== null) {
      const words = trimmed(show(answer).split(",").map((p) => p.slice(p.indexOf("=") + 1)));
      if (!sameSet(words, o)) at("R18", "정답 단어 집합이 보기와 다름");
    }
  }

  // R19 단어 목록: 정답 단어가 모두 보기에 있고, 지문에 정답 목록이 그대로 있다
  if (kind === "delayedRecall/wordList" && prompt !== null && answerOk) {
    const o = needOpts("R19");
    if (o !== null) {
      const missing = trimmed(show(answer).split(",")).find((w) => !o.includes(w));
      if (missing !== undefined) at("R19", `정답 단어 '${missing}'이 보기에 없음`);
      else if (!prompt.includes(show(answer))) at("R19", "지문에 정답 단어 목록이 없음");
    }
  }

  // R20 지연 시간: 지연 회상만 양의 정수 delaySeconds를 가진다
  if (domain === "delayedRecall") {
    const d = raw.delaySeconds;
    if (!(typeof d === "number" && Number.isInteger(d) && d > 0)) {
      at("R20", "delaySeconds가 없거나 양의 정수가 아님");
    }
  } else if (raw.delaySeconds !== undefined) {
    at("R20", "delaySeconds는 지연 회상 영역에만 있어야 함");
  }

  // R21 자기표현: 정답은 '예시:'로 시작하는 예시 답변이다. 정답 비교는 하지 않는다.
  if (domain === "selfExpression" && answerOk && !/^예시\s*[:：]/.test(show(answer))) {
    at("R21", "자기표현 정답은 '예시:'로 시작해야 함");
  }

  // R22 짝수: 짝수 보기가 정확히 하나이고 그것이 정답이다
  if (kind === "numberConcepts/even-number" && answerOk) {
    const o = needOpts("R22");
    if (o !== null) {
      const evens = o.filter((x) => Number.isInteger(Number(x)) && Number(x) % 2 === 0);
      if (evens.length !== 1) at("R22", `짝수 보기가 ${evens.length}개`);
      else if (evens[0] !== show(answer)) at("R22", `짝수 보기 '${evens[0]}'과 정답 '${show(answer)}'이 다름`);
    }
  }

  // R23 큰 수: 'N보다 큰' 보기가 정확히 하나이고 그것이 정답이다
  if (kind === "numberConcepts/greater-than" && prompt !== null && answerOk) {
    const o = needOpts("R23");
    const m = /(\d+)보다 큰/.exec(prompt);
    if (o !== null && m === null) {
      at("R23", "지문에 'N보다 큰'이 없음");
    } else if (o !== null && m !== null) {
      const n = Number(m[1]);
      const bigger = o.filter((x) => Number(x) > n);
      if (bigger.length !== 1) at("R23", `${n}보다 큰 보기가 ${bigger.length}개`);
      else if (bigger[0] !== show(answer)) {
        at("R23", `${n}보다 큰 보기 '${bigger[0]}'과 정답 '${show(answer)}'이 다름`);
      }
    }
  }

  // R24 주의 전환: 정답 순서의 항목 집합 = 제시 항목 집합
  if (domain === "attentionSwitching" && prompt !== null && answerOk) {
    const shown = trimmed(prompt.slice(prompt.lastIndexOf(":") + 1).split(","));
    const want = trimmed(show(answer).split("→"));
    if (!sameMultiset(shown, want)) at("R24", "정답 항목이 제시 항목과 다름");
  }
}

function emptyCounts(): Counts {
  const counts = {} as Counts;
  for (const domain of Object.keys(ALLOWED_TYPES) as CognitiveDomain[]) {
    counts[domain] = { easy: 0, medium: 0, hard: 0 };
  }
  return counts;
}

// 문제 뱅크 전체를 검사한다. 입력을 바꾸지 않는다.
export function validateBank(items: readonly unknown[]): BankReport {
  const st: State = { issues: [], counts: emptyCounts(), ids: new Set<string>(), content: new Map<string, string>() };
  items.forEach((raw, index) => checkItem(raw, index, st));
  for (const domain of Object.keys(st.counts) as CognitiveDomain[]) {
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      const n = st.counts[domain][difficulty];
      if (n < MIN_PER_CELL) push(st, "R11", null, `(전체): ${domain}/${difficulty} ${n}문제 (최소 ${MIN_PER_CELL})`);
    }
  }
  return { total: items.length, counts: st.counts, issues: st.issues };
}
