"use client";

import {
  EvaluationFile,
  LearnerProfile,
  PracticeSession,
  appendSession,
  emptyEvaluation,
  parseEvaluation,
} from "./evaluation";

export const EVALUATION_STORAGE_KEY = "haruinji.evaluation.v1";
export const EVALUATION_CHANGE_EVENT = "haruinji-evaluation";

function write(file: EvaluationFile) {
  window.localStorage.setItem(EVALUATION_STORAGE_KEY, JSON.stringify(file));
  window.dispatchEvent(new Event(EVALUATION_CHANGE_EVENT));
}

export function loadEvaluation(): EvaluationFile {
  if (typeof window === "undefined") return emptyEvaluation();
  try {
    const raw = window.localStorage.getItem(EVALUATION_STORAGE_KEY);
    return raw ? parseEvaluation(raw) : emptyEvaluation();
  } catch {
    return emptyEvaluation();
  }
}

export function saveLearnerProfile(profile: LearnerProfile) {
  const file = loadEvaluation();
  write({ ...file, profile });
}

export function savePracticeSession(session: PracticeSession) {
  try {
    write(appendSession(loadEvaluation(), session));
  } catch {
    // 저장이 실패해도 훈련 화면은 끝낸다. 기록은 다음 완료에서 다시 시도한다.
  }
}

export function clearEvaluation() {
  write(emptyEvaluation());
}
