import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { descriptiveText } from "../src/answer-text.js";
import { INDUSTRIES } from "../src/expressions.js";
import { findExpressions } from "../src/match.js";

const cafe = INDUSTRIES.find((industry) => industry.id === "cafe").expressions;
const found = (text) => findExpressions(text, cafe).map((hit) => hit.text);

test("소개글에서 흔한 표현의 자리를 앞에서부터 찾는다", () => {
  const text = "분위기 좋은 감성 카페입니다. 비 오는 날엔 LP를 틀어 드립니다.";
  const hits = findExpressions(text, cafe);
  assert.deepEqual(hits.map((hit) => hit.text), ["분위기", "감성"]);
  assert.ok(hits.every((hit) => text.slice(hit.start, hit.end) === hit.text));
});

test("낱말 중간에서 끊지 않고, 붙여 쓴 표현은 따로 찾는다", () => {
  assert.deepEqual(found("신선한 커피, 최선을 다하겠습니다"), ["신선한", "최선을 다하겠습니다"]);
  assert.deepEqual(found("감성분위기 카페"), ["감성", "분위기"]);
});

test("모양만 같은 말은 잡지 않는다", () => {
  assert.deepEqual(found("대형견도 들어올 수 있습니다"), []);
  assert.deepEqual(found("서울특별시 마포구"), []);
  assert.deepEqual(found("안정성이 좋은 의자"), []);
});

test("겹치는 표현은 가장 긴 것 하나만 표시한다", () => {
  const florist = INDUSTRIES.find((industry) => industry.id === "florist").expressions;
  const hits = findExpressions("특별한 날 정성스럽게 만든 꽃다발", florist);
  assert.deepEqual(hits.map((hit) => hit.expression.id), ["special-day", "sincere"]);
});

test("흔한 표현이 없거나 빈 글이면 빈 목록이다", () => {
  assert.deepEqual(found(""), []);
  assert.deepEqual(found("화요일은 밤 9시까지 엽니다"), []);
});

test("AI가 되묻는 문장과 주소는 집계에서 빠진다", () => {
  const answer = "조용한 카페입니다.\n동행에 따라 분위기가 맞는 곳으로 더 추천해 드릴게요.\n[링크](https://example.com/감성)";
  const text = descriptiveText(answer);
  assert.match(text, /조용한/);
  assert.doesNotMatch(text, /분위기|감성/);
});

test("배포용 데이터는 표본 크기를 넘지 않고 답변 원문을 싣지 않는다", async () => {
  for (const { id } of INDUSTRIES) {
    const data = JSON.parse(await readFile(new URL(`../data/${id}.json`, import.meta.url), "utf8"));
    for (const expression of data.expressions) {
      assert.ok(expression.answers <= data.sample.answers);
      for (const [region, count] of Object.entries(expression.regions)) assert.ok(count <= data.sample.regions[region]);
    }
    assert.doesNotMatch(JSON.stringify(data), /response_text/);
  }
});
