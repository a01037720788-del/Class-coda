import { SHEETS_API_URL as FALLBACK_API_URL } from "./sheetsConfig";

/**
 * Google Apps Script 웹 앱 클라이언트
 *
 * Google Apps Script 웹 앱과 직접 통신합니다.
 * - 인증 판단은 전적으로 서버가 합니다. 브라우저에는 불투명한 토큰만 보관합니다.
 * - Content-Type 을 text/plain 으로 보내 CORS preflight(OPTIONS)를 피합니다.
 *   (Apps Script 웹 앱은 OPTIONS 요청을 처리하지 않습니다)
 */

// 우선순위: 빌드 환경변수 → sheetsConfig.js 에 적어 둔 주소
const API_URL = (import.meta.env.VITE_SHEETS_API_URL || FALLBACK_API_URL || "").trim();
const TOKEN_KEY = "coda_session_token";

export function isConfigured() {
  return API_URL.length > 0;
}

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* 저장 불가 환경 무시 */ }
}

export function clearToken() {
  setToken("");
}

// Share only simultaneous identical reads, never completed results or writes.
const pendingReads = new Map();
const shareableReads = new Set(["getStudentProfile", "getStudentSubjects", "getStudentProgress", "getStudentUnitOverrides", "adminListUnitOverrides", "adminListStudents"]);
function call(action, payload = {}) {
  if (!shareableReads.has(action)) {
    // A subsequent read must not join a request started before a mutation.
    pendingReads.clear();
    return request(action, payload);
  }
  const key = JSON.stringify([getToken(), action, payload]);
  if (pendingReads.has(key)) return pendingReads.get(key);
  const promise = request(action, payload).finally(() => {
    if (pendingReads.get(key) === promise) pendingReads.delete(key);
  });
  pendingReads.set(key, promise);
  return promise;
}

async function request(action, payload = {}) {
  if (!isConfigured()) {
    throw new Error("백엔드 주소가 설정되지 않았습니다. (VITE_SHEETS_API_URL)");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), action === "validateSession" ? 15000 : 120000);
  let res, text;
  try {
  res = await fetch(API_URL, {
    signal: controller.signal,
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, token: getToken(), ...payload }),
  });
  text = await res.text();
  } catch (error) {
    if (error.name === "AbortError") throw new Error("서버 응답 시간이 초과되었습니다. 다시 시도해 주세요.");
    throw error;
  } finally { clearTimeout(timer); }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`서버 응답을 해석할 수 없습니다. (HTTP ${res.status})`);
  }
  if (!data.ok) {
    const err = new Error(data.message || "요청이 실패했습니다.");
    err.code = data.error;
    throw err;
  }
  return data.data;
}

/* ── 인증 ───────────────────────────────────────────────────────────── */

/** 로그인 성공 시 토큰을 저장하고 학생 정보를 반환합니다. */
export async function login(loginId, password) {
  const data = await call("login", { login_id: loginId, password });
  setToken(data.token);
  return data.student;
}

/**
 * 저장된 토큰이 아직 유효한지 서버에 확인합니다.
 * - 서버가 "무효"라고 답하면 null (만료 · 로그아웃 · 비활성 계정)
 * - 서버에 연결할 수 없으면 예외를 던집니다 → 일시적 오류를 로그아웃으로 처리하지 않도록
 */
export async function validateSession() {
  if (!getToken()) return null;
  const data = await call("validateSession");
  return data.valid ? data.student : null;
}

export async function logout() {
  try { await call("logout"); } catch { /* 무시 */ }
  clearToken();
}

export function getStudentProfile() {
  return call("getStudentProfile");
}

export function getStudentSubjects() {
  return call("getStudentSubjects");
}

/* ── 학습 기록 ──────────────────────────────────────────────────────── */

export function getStudentProgress(subject) {
  return call("getStudentProgress", subject ? { subject } : {});
}

export function saveStudentProgress({ subject, unitId, completed, data, patch, counts }) {
  return call("saveStudentProgress", { subject, unit_id: unitId, completed, data, patch, counts });
}

export function saveQuizResult({ subject, unitId, itemNumber, score, answer, data }) {
  return call("saveQuizResult", {
    subject, unit_id: unitId, item_number: itemNumber, score, answer, data,
  });
}

export function saveMissionSubmission({ subject, unitId, missionNumber, submission, isCorrect, data }) {
  return call("saveMissionSubmission", {
    subject, unit_id: unitId, mission_number: missionNumber,
    submission, is_correct: isCorrect, data,
  });
}

export default {
  isConfigured, getToken, setToken, clearToken,
  login, validateSession, logout,
  getStudentProfile, getStudentSubjects,
  getStudentProgress, saveStudentProgress, saveQuizResult, saveMissionSubmission,
};
/** 관리자 전용 학생 목록 — 서버에서 관리자 토큰을 확인합니다. */
export function adminDeletionList() { return call('adminDeletionList'); }
export function adminStudentDeletion(studentId, name, operation, subject) { return call('adminStudentDeletion',{student_id:studentId,name,operation,subject}); }
export function adminListStudents() { return call("adminListStudents"); }

export function adminCreateStudent(data) { return call('adminCreateStudent',{data}); }
export function adminUpdateStudent(studentId,data) { return call('adminUpdateStudent',{student_id:studentId,data}); }
export function adminSetStudentStatus(studentId,active) { return call('adminSetStudentStatus',{student_id:studentId,active}); }
export function adminResetStudentPassword(studentId,password) { return call('adminResetStudentPassword',{student_id:studentId,password}); }

// CODA_002 단원 오버라이드 API (관리자 세션 필요)
export function adminListUnitOverrides(subject) { return call('adminListUnitOverrides',{subject}); }
export function adminSaveUnitOverride(subject,unit) { return call('adminSaveUnitOverride',{subject,unit}); }

// CODA_003: 학생 인증 토큰으로 자신의 수강 과목 변경분만 조회
export function getStudentUnitOverrides(subject) { return call('getStudentUnitOverrides', {subject}); }

/** 관리자 AI 단원 생성 (Google Apps Script 서버 측 OpenAI 호출) */
export function generateAIUnit(payload) { return call("generateAIUnit", { payload }); }

/** 본인 비밀번호 변경. 성공 시 서버에서 기존 세션을 종료합니다. */
export function changeMyPassword(oldPassword, newPassword) { return call("changeMyPassword", { old_password: oldPassword, new_password: newPassword }); }

/** 관리자 전용 AI 문제 정리 (Apps Script) */
export function cleanupQuestions(questions, context) { return call("cleanupQuestions", { questions, context }); }

/** 관리자 AI 설명 채우기 (Google Apps Script) */
export function fillUnitDescription(prompt) { return call("fillUnitDescription", { prompt }); }

/** 관리자 미션 AI 정리 및 시작/정답 코드 생성 */
export function cleanupMissions(missions, subject) { return call("cleanupMissions", { missions, subject }); }

/** 로그인 세션을 사용해 Google Apps Script에 AI 채점을 요청합니다. */
export function gradeCodeWithAI(payload) {
  return call("gradeCodeWithAI", { grading: payload });
}

/** COS PRO 문제 AI 분류: 관리자 세션 필수, 한 번에 최대 20개 */
export function adminClassifyCOSProblems(subject, problems) { return call("adminClassifyCOSProblems", { subject, problems }); }

/** 관리자 전용 AI 콘텐츠 생성 (Google Apps Script) */
export function generateAIContent({subject, actionType, prompt, schema}) {
  return call("generateAIContent", {subject, action_type: actionType, prompt, schema});
}

/** 관리자 Python → C++17 전체 단원 AI 변환 (저장은 별도 수행) */
export function convertPythonUnit({ prompt }) {
  return call("convertPythonUnit", { prompt });
}

/** 관리자 전용 Python 미션 랜덤 테스트 생성/재계산 (AI 추정, 실제 실행 아님) */
export function generatePythonMissionTests(payload) {
  return call("generatePythonMissionTests", payload);
}

/** 관리자 전용: 문제 설명을 바탕으로 AI 정답 코드 생성 */
export function generateAIAnswerCode(payload) {
  return call("generateAIAnswerCode", payload);
}



export function listNotifications(userId) { return call('listNotifications',{user_id:userId}); }
export function updateNotification(id,changes) { return call('updateNotification',{id,...changes}); }
export function getTeacherNote(unitId) { return call('getTeacherNote',{unit_id:unitId}); }
export function saveTeacherNote(data) { return call('saveTeacherNote',data); }
export function saveStudentPresence(data) { return call('saveStudentPresence',data); }

export function listAlgorithmSubmissions(unitId) { return call('listAlgorithmSubmissions', {unit_id:unitId}); }
export function saveAlgorithmSubmission(unitId, problemId, result) { return call('saveAlgorithmSubmission', {unit_id:unitId,problem_id:problemId,result}); }

export function saveHTMLMissionSubmission(payload) { return call("saveHTMLMissionSubmission",payload); }

export const checkPresence = (data) => call("checkPresence", data);
export const adminScreenCheck = (mode) => call("adminScreenCheck", {mode});
