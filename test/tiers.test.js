import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { compareCounts, formatChange, nextSnapshot } from "../src/compare.js";
import { INDUSTRIES } from "../src/expressions.js";
import { findExpressions } from "../src/match.js";
import { cluesOf, countTiers, HOLLOW_CLAIMS, memoFor, tierOf, TIER_ORDER, TIERS } from "../src/tiers.js";

const loadData = async (id) => JSON.parse(await readFile(new URL(`../data/${id}.json`, import.meta.url), "utf8"));
const cafeData = await loadData("cafe");

test("표현을 세 갈래(구체화하기·덜어내기·살리고 보강하기)로 나눈다", () => {
  const byId = (id) => cafeData.expressions.find((expression) => expression.id === id);

  assert.equal(tierOf(byId("mood")), "concretize"); // 분위기
  assert.equal(tierOf(byId("emotional")), "concretize"); // 감성
  assert.equal(tierOf(byId("large")), "keep"); // 대형 (서비스 특징)
  assert.equal(tierOf(byId("spacious")), "keep"); // 넓은 (서비스 특징)
  assert.equal(tierOf(byId("best")), "cut"); // 최고의
  assert.equal(tierOf(byId("devoted")), "cut"); // 최선을 다하는
  assert.deepEqual(TIER_ORDER, ["concretize", "cut", "keep"]);
  assert.deepEqual(
    TIER_ORDER.map((id) => TIERS[id].number),
    ["①", "②", "③"],
  );
});

test("모든 업종의 모든 표현이 한 갈래에 속하고, 서비스 특징은 살리고 보강하기다", async () => {
  const used = new Set();
  for (const { id } of INDUSTRIES) {
    const data = await loadData(id);
    for (const expression of data.expressions) {
      const tier = tierOf(expression);
      assert.ok(TIER_ORDER.includes(tier), `${id}/${expression.id}`);
      if (expression.kind === "feature") assert.equal(tier, "keep", `${id}/${expression.id}`);
      else assert.notEqual(tier, "keep", `${id}/${expression.id}`);
      used.add(expression.id);
    }
  }
  for (const id of HOLLOW_CLAIMS) assert.ok(used.has(id), `덜어내기 표현 id가 목록에 없음: ${id}`);
});

test("교정 메모가 갈래별로 다른 안내를 준다", () => {
  const byId = (id) => cafeData.expressions.find((expression) => expression.id === id);

  assert.equal(memoFor(byId("mood")), "어떤 분위기인가요? 손님이 직접 확인할 수 있는 특징을 적어 보세요.");
  for (const id of ["best", "devoted"]) {
    const memo = memoFor(byId(id));
    assert.match(memo, /근거가 없다면 빼거나 사실로 바꿔 보세요/);
    assert.match(memo, /공식 수상·인증처럼 근거가 있으면 유지/);
  }
  assert.match(memoFor(byId("spacious")), /확인 가능한 숫자/);
  assert.match(memoFor(byId("signature")), /대표 메뉴/);
  assert.equal(
    memoFor({ id: "some-new-feature", kind: "feature" }),
    "이미 구체적인 특징이에요. 좌석 수·대상·시간·예약 조건처럼 확인 가능한 숫자와 사실을 더해 보세요.",
  );
});

test("갈래별 탐지 개수를 글자에 나온 그대로 센다", () => {
  const before = "분위기 좋은 감성 카페입니다. 최고의 커피를 준비합니다.";
  const beforeHits = findExpressions(before, cafeData.expressions);
  assert.deepEqual(countTiers(beforeHits), { concretize: 2, cut: 1, keep: 0 });

  const after = "LP가 흐르는 카페입니다. 넓은 테이블 8개와 수제 디저트, 시그니처 음료가 있습니다.";
  const afterHits = findExpressions(after, cafeData.expressions);
  assert.deepEqual(countTiers(afterHits), { concretize: 0, cut: 0, keep: 3 });
});

test("전후 비교는 실제 탐지 개수 차이만 돌려준다", () => {
  const rows = compareCounts({ concretize: 2, cut: 1, keep: 0 }, { concretize: 0, cut: 0, keep: 3 });
  assert.deepEqual(rows, [
    { tier: "concretize", before: 2, after: 0, change: -2, direction: "down", alignsWithGuide: true },
    { tier: "cut", before: 1, after: 0, change: -1, direction: "down", alignsWithGuide: true },
    { tier: "keep", before: 0, after: 3, change: 3, direction: "up", alignsWithGuide: true },
  ]);
  assert.equal(formatChange(-2), "−2곳");
  assert.equal(formatChange(3), "+3곳");
  assert.equal(formatChange(0), "변화 없음");

  const worse = compareCounts({ concretize: 0, cut: 0, keep: 3 }, { concretize: 2, cut: 1, keep: 0 });
  assert.ok(worse.every((row) => row.direction !== "same" && !row.alignsWithGuide));
});

test("원문 스냅샷은 붙여넣기·비우기·수정을 구분해 유지된다", () => {
  const base = { snapshot: "예시 글", previousText: "예시 글" };
  // 아직 손대지 않은 원문을 다른 글로 통째로 붙여넣으면 새 원문이 된다
  assert.equal(nextSnapshot({ ...base, nextText: "내 가게 소개글", inputType: "insertFromPaste" }), "내 가게 소개글");
  // 원문에 덧붙이는 붙여넣기는 수정으로 취급한다
  assert.equal(nextSnapshot({ ...base, nextText: "예시 글 내 가게", inputType: "insertFromPaste" }), "예시 글");
  // 타이핑 수정은 원문을 바꾸지 않는다
  assert.equal(nextSnapshot({ ...base, nextText: "예시 글로 수정", inputType: "insertText" }), "예시 글");
  // 비우면 새 원문을 기다린다
  assert.equal(nextSnapshot({ ...base, nextText: "   ", inputType: "deleteContentBackward" }), null);
  // 스냅샷이 없을 때 붙여넣으면 그 글이 원문이 된다
  assert.equal(
    nextSnapshot({ snapshot: null, previousText: "", nextText: "분위기 좋은 카페", inputType: "insertFromPaste" }),
    "분위기 좋은 카페",
  );
  // 스냅샷이 없을 때 직접 타이핑은 앱이 잠시 멈춘 뒤 찍도록 null을 돌려준다
  assert.equal(
    nextSnapshot({ snapshot: null, previousText: "", nextText: "분위기", inputType: "insertText" }),
    null,
  );
});

test("단서 단어는 데이터에 실제로 있을 때만, 정수 수치 그대로 쓴다", async () => {
  assert.deepEqual(cluesOf({ id: "mood" }), []);
  assert.deepEqual(
    cluesOf({
      clues: [
        { text: "창가", answers: 28 },
        { text: "  ", answers: 3 },
        { text: "콘센트", answers: "28" },
        { text: "주차", answers: 0 },
      ],
    }),
    [{ text: "창가", answers: 28 }],
  );
  // 현재 공개 데이터에는 함께 관찰된 단어 집계가 없으므로 수치를 지어내지 않는다
  for (const { id } of INDUSTRIES) {
    const data = await loadData(id);
    for (const expression of data.expressions) assert.deepEqual(cluesOf(expression), []);
    for (const expression of data.expressions.filter((e) => e.kind === "feature")) {
      assert.ok(expression.answers > 0, `${id}/${expression.id}: 관찰된 특징 표현은 1건 이상이어야 한다`);
    }
  }
});
