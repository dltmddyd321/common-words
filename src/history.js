import { compareCounts, formatChange } from "./compare.js";

/**
 * "내 가게 소개글 저장 & 히스토리" (localStorage 기반).
 * 저장 시점의 측정 주와 탐지 수(세 갈래)를 함께 남기고, 지난 저장 대비 변화를 비교한다.
 */
export const STORAGE_KEY = "common-words.saves.v1";
export const MAX_SAVES = 12;

export function makeSave({
  text,
  industry,
  industryName,
  region = "all",
  week,
  counts,
  savedAt = new Date().toISOString(),
}) {
  const clean = {
    concretize: Number(counts?.concretize) || 0,
    cut: Number(counts?.cut) || 0,
    keep: Number(counts?.keep) || 0,
  };
  return {
    id: `save-${savedAt}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    industry,
    industryName,
    region,
    week,
    counts: clean,
    total: clean.concretize + clean.cut + clean.keep,
    savedAt,
  };
}

function isSave(save) {
  return Boolean(
    save &&
      typeof save.id === "string" &&
      typeof save.text === "string" &&
      typeof save.industry === "string" &&
      typeof save.savedAt === "string" &&
      save.counts &&
      ["concretize", "cut", "keep"].every((tier) => Number.isInteger(save.counts[tier])),
  );
}

/** localStorage에서 읽은 문자열을 안전하게 목록으로 바꾼다. 깨진 값은 버린다. */
export function parseSaves(raw) {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(isSave) : [];
  } catch {
    return [];
  }
}

/** 새 저장을 맨 앞에 넣고 최근 MAX_SAVES개만 남긴다. */
export function addSave(list, save) {
  return [save, ...list].slice(0, MAX_SAVES);
}

export function removeSave(list, id) {
  return list.filter((save) => save.id !== id);
}

/** 그 업종에서 가장 최근에 저장한 소개글 */
export function latestFor(list, industry) {
  return list.find((save) => save.industry === industry) ?? null;
}

/** 지난 저장의 탐지 수 → 지금 글의 탐지 수 변화 (compareCounts 재사용) */
export function historyRows(previousSave, currentCounts) {
  return compareCounts(previousSave.counts, currentCounts).map((row) => ({
    ...row,
    text: formatChange(row.change),
  }));
}

export function formatSavedAt(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function savedSummary(save) {
  return (
    `${save.industryName ?? save.industry} · 측정 주 ${save.week} · ` +
    `구체화 후보 ${save.counts.concretize}곳 · 덜어내기 후보 ${save.counts.cut}곳 · 관찰된 특징 표현 ${save.counts.keep}곳`
  );
}
