"use client";

import React, { useEffect, useState } from "react";
import {
  EVALUATION_SOURCES,
  EvaluationFile,
  LearnerProfile,
  buildPracticeStatus,
  emptyEvaluation,
  parseOptionalInteger,
  percentText,
  practiceTaskName,
  sessionMetrics,
  summarizeByTask,
} from "@/lib/evaluation";
import {
  EVALUATION_CHANGE_EVENT,
  clearEvaluation,
  loadEvaluation,
  saveLearnerProfile,
} from "@/lib/evaluationStore";

export function EvaluationHome() {
  const [file, setFile] = useState<EvaluationFile>(emptyEvaluation);
  const [name, setName] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [educationYears, setEducationYears] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      const loaded = loadEvaluation();
      setFile(loaded);
      setName(loaded.profile?.displayName ?? "");
      setBirthYear(loaded.profile?.birthYear?.toString() ?? "");
      setEducationYears(loaded.profile?.educationYears?.toString() ?? "");
      setNote(loaded.profile?.note ?? "");
    };
    refresh();
    window.addEventListener(EVALUATION_CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVALUATION_CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const status = buildPracticeStatus(file);
  const recent = [...file.sessions].reverse().slice(0, 8);
  const byTask = summarizeByTask(file);

  function saveProfile() {
    const displayName = name.trim();
    const birth = parseOptionalInteger(birthYear);
    const education = parseOptionalInteger(educationYears);
    const thisYear = new Date().getFullYear();
    if (displayName.length < 1 || displayName.length > 40) {
      setMessage("부르는 이름은 1~40자로 적어 주세요.");
      return;
    }
    if (!birth.ok) {
      setMessage("출생 연도는 숫자만 적거나 비워 주세요.");
      return;
    }
    if (!education.ok) {
      setMessage("교육 연수는 0~40의 정수이거나 빈칸입니다.");
      return;
    }
    if (birth.value !== null && (birth.value < 1910 || birth.value > thisYear)) {
      setMessage("출생 연도를 확인하거나 비워 주세요.");
      return;
    }
    if (education.value !== null && (education.value < 0 || education.value > 40)) {
      setMessage("교육 연수는 0~40의 정수이거나 빈칸입니다.");
      return;
    }
    const profile: LearnerProfile = {
      displayName,
      birthYear: birth.value,
      educationYears: education.value,
      note: note.trim().slice(0, 200),
      updatedAt: new Date().toISOString(),
    };
    try {
      saveLearnerProfile(profile);
    } catch {
      setMessage("이 브라우저에 저장하지 못했습니다. 저장 공간이 부족할 수 있습니다.");
      return;
    }
    setMessage("이 브라우저에 이용자 정보를 저장했습니다. 서버로 보내지 않습니다.");
  }

  function exportRecord() {
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "haruinji-practice-record.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function clearRecord() {
    if (!window.confirm("이 브라우저의 연습 기록과 이용자 정보를 지울까요? 되돌릴 수 없습니다.")) return;
    clearEvaluation();
    setMessage("기록을 지웠습니다.");
  }

  return (
    <section className="space-y-4">
      <div className="rounded-3xl bg-slate-900 p-5 text-white sm:p-7">
        <p className="text-sm font-bold text-emerald-300">진단이 아닌 연습 기록</p>
        <h2 className="mt-1 text-2xl font-black sm:text-3xl">현재 연습과 누적 연습</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
          화면 놀이 10종은 문제마다 맞혔는지와 걸린 시간을, 판마다 끝까지 했는지를 이 브라우저에 남깁니다. 서버로 보내지 않습니다.
        </p>
      </div>

      <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
        점수와 아래 문장으로 치매나 인지장애를 판단하지 마세요. 의료 판단은 이 앱 밖에 있습니다.
      </p>

      <article className="rounded-3xl border border-slate-200 bg-white p-5">
        <h3 className="text-lg font-black">놀이별 기록</h3>
        <ul className="mt-3 space-y-2">
          {byTask.map((line) => (
            <li key={line.task} className="break-keep rounded-2xl bg-slate-50 px-3 py-2 text-sm leading-relaxed">
              <p>
                <span className="font-black">{line.name}</span>
                <span className="ml-2 text-slate-600">끝까지 {line.completed}회 · 중단 {line.quit}회</span>
              </p>
              <p className="text-slate-800">
                {line.last === null
                  ? "아직 끝낸 판이 없습니다"
                  : `최근 결과 · 맞힌 비율 ${percentText(line.last.accuracy)} · 평균 ${line.last.meanRtMs === null ? "—" : `${(line.last.meanRtMs / 1000).toFixed(1)}초`}`}
              </p>
              <p className="text-xs text-slate-500">{line.timeBasis}</p>
            </li>
          ))}
        </ul>
      </article>

      <div className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-3xl border border-slate-200 bg-white p-5">
          <h3 className="text-lg font-black">현재 연습 상태</h3>
          <p className="mt-2 text-2xl font-black text-emerald-800">{status.label}</p>
          <p className="mt-1 text-sm text-slate-600">{status.cellLabel ?? "완료한 연습 없음"} · 같은 방식 {status.completedInCell}회</p>
          {status.current && (
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl bg-slate-50 p-3"><dt className="text-slate-500">맞힌 비율</dt><dd className="text-xl font-black">{percentText(status.current.accuracy)}</dd></div>
              <div className="rounded-2xl bg-slate-50 p-3"><dt className="text-slate-500">평균 반응</dt><dd className="text-xl font-black">{status.current.meanRtMs === null ? "—" : `${Math.round(status.current.meanRtMs)}ms`}</dd></div>
              {status.current.interferenceCostMs !== null && (
                <div className="rounded-2xl bg-slate-50 p-3"><dt className="text-slate-500">간섭 비용</dt><dd className="text-xl font-black">{`${Math.round(status.current.interferenceCostMs)}ms`}</dd></div>
              )}
              {(status.task === "stroop" || status.task === "card-sort") && (
                <div className="rounded-2xl bg-slate-50 p-3"><dt className="text-slate-500">시간 초과</dt><dd className="text-xl font-black">{status.current.timeoutCount}</dd></div>
              )}
            </dl>
          )}
        </article>
        <article className="rounded-3xl border border-slate-200 bg-white p-5">
          <h3 className="text-lg font-black">누적 연습 상태</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-800">
            {status.sentences.map((sentence) => <li key={sentence}>{sentence}</li>)}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">{status.appRuleNote}</p>
        </article>
      </div>

      <form
        className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          saveProfile();
        }}
      >
        <h3 className="text-lg font-black">이용자 정보</h3>
        <p className="text-sm text-slate-600">이름, 출생 연도, 교육 연수는 이 브라우저에만 있습니다. 교육 연수는 스트룹 반복 연습 논문에서 이득과 함께 보고된 맥락이라 받아 둡니다.</p>
        <label className="block text-sm font-bold">부르는 이름
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-bold">출생 연도
            <input inputMode="numeric" value={birthYear} onChange={(event) => setBirthYear(event.target.value)} placeholder="비워 둘 수 있음" className="mt-1 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base" />
          </label>
          <label className="block text-sm font-bold">교육 연수
            <input inputMode="numeric" value={educationYears} onChange={(event) => setEducationYears(event.target.value)} placeholder="비워 둘 수 있음" className="mt-1 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base" />
          </label>
        </div>
        <label className="block text-sm font-bold">연습 메모
          <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} className="mt-1 min-h-24 w-full rounded-xl border border-slate-300 px-3 py-2 text-base" placeholder="진단명이나 약 이름은 적지 마세요." />
        </label>
        <button type="submit" className="min-h-12 rounded-xl bg-emerald-600 px-5 font-black text-white">정보 저장</button>
        {message && <p className="text-sm font-bold text-emerald-800">{message}</p>}
      </form>

      <article className="rounded-3xl border border-slate-200 bg-white p-5">
        <h3 className="text-lg font-black">최근 판 기록</h3>
        {recent.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">화면 놀이에서 한 판을 하면 여기에 나타납니다.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {recent.map((session) => (
              <li key={session.id} className="break-keep rounded-2xl bg-slate-50 px-3 py-2 text-sm">
                <span className="font-black">{practiceTaskName(session.task)}{session.mode ? ` · ${session.mode}` : ""}</span>
                <span className="ml-2 text-slate-600">{session.finishedAt.slice(0, 16).replace("T", " ")} · {session.completed ? "끝까지" : "중단"} · 맞힌 비율 {percentText(sessionMetrics(session.trials).accuracy)} · 문항 {session.trials.length}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button onClick={exportRecord} className="min-h-12 rounded-xl border border-slate-300 px-4 font-bold">JSON으로 내보내기</button>
          <button onClick={clearRecord} className="min-h-12 rounded-xl border border-rose-300 px-4 font-bold text-rose-700">이 브라우저 기록 지우기</button>
        </div>
      </article>

      <article className="rounded-3xl border border-slate-200 bg-white p-5">
        <h3 className="text-lg font-black">논문을 어디에 썼는지</h3>
        <ul className="mt-3 space-y-3">
          {EVALUATION_SOURCES.map((source) => (
            <li key={source.id} className="text-sm leading-relaxed">
              <a href={source.url} className="font-black text-emerald-800 underline" target="_blank" rel="noreferrer">{source.title}</a>
              <span className="ml-2 text-slate-500">{source.year}</span>
              <span className="mt-1 block text-slate-700">{source.usedFor}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          카드의 고집·유지 실패 표시는 위스콘신 검사 채점 매뉴얼을 그대로 가져온 것이 아닙니다. 규칙이 바뀐 뒤 이전 규칙의 카드를 고르면 고집, 같은 규칙에서 맞힌 다음 다른 규칙의 카드를 고르면 유지 실패입니다. 고른 카드 번호는 원자료로 남습니다.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          나머지 8종의 기록은 논문에서 고른 지표가 아니라 앱이 정한 공통 지표(맞힌 비율, 걸린 시간, 끝까지 했는지)입니다.
        </p>
      </article>
    </section>
  );
}
