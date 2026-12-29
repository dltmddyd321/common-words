import { TIER_ORDER } from "./tiers.js";

/**
 * 처음 분석한 원문과 지금 글의 탐지 개수를 나란히 놓는다.
 * 점수나 확률이 아니라 "몇 곳에서 탐지됐는가"의 차이다.
 * 안내 방향: 구체화·덜어내기 후보는 줄어드는 것, 관찰된 특징 표현은 늘어나는 것.
 */
export function compareCounts(before, after) {
  return TIER_ORDER.map((tier) => {
    const change = after[tier] - before[tier];
    return {
      tier,
      before: before[tier],
      after: after[tier],
      change,
      direction: change > 0 ? "up" : change < 0 ? "down" : "same",
      alignsWithGuide: tier === "keep" ? change > 0 : change < 0,
    };
  });
}

/** +2 / −1 / 변화 없음 */
export function formatChange(change) {
  if (change === 0) return "변화 없음";
  return `${change > 0 ? "+" : "−"}${Math.abs(change)}곳`;
}

/**
 * 입력 한 번이 원문 스냅샷에 어떤 영향을 주는지 정한다.
 * - 글을 비우면 스냅샷도 비운다(새 원문을 기다림).
 * - 스냅샷이 없을 때 붙여넣으면 그 글이 원문이 된다. 직접 타이핑 중이면 null을 돌려주고,
 *   앱이 잠시 입력이 멈췄을 때 스냅샷으로 찍는다.
 * - 스냅샷이 있고 아직 손대지 않은 원문을 통째로 다른 글로 붙여넣으면 새 원문으로 삼는다.
 * - 그 밖의 수정은 원문을 그대로 둔 채 "지금 글"로만 취급한다.
 * @param {{snapshot: string|null, previousText: string, nextText: string, inputType?: string}} input
 * @returns {string|null}
 */
export function nextSnapshot({ snapshot, previousText, nextText, inputType = "" }) {
  if (!nextText.trim()) return null;
  const isPaste = inputType.startsWith("insertFrom");
  if (snapshot === null) return isPaste ? nextText : null;
  if (isPaste && previousText.trim() === snapshot.trim() && !nextText.includes(previousText.trim())) {
    return nextText;
  }
  return snapshot;
}
