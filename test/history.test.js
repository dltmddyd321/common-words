import assert from "node:assert/strict";
import test from "node:test";
import {
  addSave,
  formatSavedAt,
  historyRows,
  latestFor,
  makeSave,
  MAX_SAVES,
  parseSaves,
  removeSave,
  savedSummary,
  STORAGE_KEY,
} from "../src/history.js";

const counts = { concretize: 2, cut: 2, keep: 2 };

test("저장 항목에 측정 주·탐지 수·시각이 기록된다", () => {
  const save = makeSave({
    text: "분위기 좋은 카페",
    industry: "cafe",
    industryName: "카페",
    region: "all",
    week: "2026-12-27",
    counts,
    savedAt: "2026-12-30T07:00:00.000Z",
  });
  assert.equal(save.week, "2026-12-27");
  assert.equal(save.industry, "cafe");
  assert.deepEqual(save.counts, counts);
  assert.equal(save.total, 6);
  assert.match(save.id, /^save-/);
  assert.equal(formatSavedAt("2026-12-30T07:00:00.000Z"), "2026. 12. 30. 16:00");
  assert.match(savedSummary(save), /측정 주 2026-12-27/);
  assert.match(savedSummary(save), /구체화 후보 2곳/);
});

test("localStorage 문자열을 안전하게 읽고 깨진 항목은 버린다", () => {
  assert.equal(STORAGE_KEY, "common-words.saves.v1");
  assert.deepEqual(parseSaves(null), []);
  assert.deepEqual(parseSaves("not json"), []);
  assert.deepEqual(parseSaves('{"a":1}'), []);
  const good = makeSave({ text: "글", industry: "cafe", week: "2026-12-27", counts });
  const list = parseSaves(JSON.stringify([good, { id: "x" }, null]));
  assert.equal(list.length, 1);
  assert.equal(list[0].id, good.id);
});

test("최근 저장을 앞에 두고 MAX_SAVES개까지만 보관한다", () => {
  let saves = [];
  for (let i = 0; i < MAX_SAVES + 3; i += 1) {
    saves = addSave(saves, makeSave({ text: `글 ${i}`, industry: "cafe", week: "2026-12-27", counts }));
  }
  assert.equal(saves.length, MAX_SAVES);
  assert.equal(saves[0].text, `글 ${MAX_SAVES + 2}`);
});

test("업종별 가장 최근 저장을 찾고 삭제할 수 있다", () => {
  const a = makeSave({ text: "a", industry: "cafe", week: "2026-12-27", counts, savedAt: "2026-12-30T01:00:00Z" });
  const b = makeSave({ text: "b", industry: "hair", week: "2026-12-27", counts, savedAt: "2026-12-30T02:00:00Z" });
  const c = makeSave({ text: "c", industry: "cafe", week: "2026-12-27", counts, savedAt: "2026-12-30T03:00:00Z" });
  const list = [c, b, a];
  assert.equal(latestFor(list, "cafe").id, c.id);
  assert.equal(latestFor(list, "nail"), null);
  assert.deepEqual(removeSave(list, c.id).map((s) => s.text), ["b", "a"]);
});

test("지난 저장 대비 지금 글의 탐지 수 변화를 계산한다", () => {
  const previous = makeSave({ text: "before", industry: "cafe", week: "2026-12-27", counts });
  const rows = historyRows(previous, { concretize: 0, cut: 0, keep: 3 });
  assert.deepEqual(
    rows.map(({ tier, before, after, change, text, alignsWithGuide }) => [tier, before, after, change, text, alignsWithGuide]),
    [
      ["concretize", 2, 0, -2, "−2곳", true],
      ["cut", 2, 0, -2, "−2곳", true],
      ["keep", 2, 3, 1, "+1곳", true],
    ],
  );
  const same = historyRows(previous, counts);
  assert.ok(same.every((row) => row.text === "변화 없음"));
});
