import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { EXAMPLES } from "../src/examples.js";
import { findExpressions } from "../src/match.js";
import { findingsHtml, pageHtml } from "../src/pages.js";
import { countTiers } from "../src/tiers.js";

const readJson = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
const index = await readJson("data/index.json");
const dataById = new Map();
for (const { id } of index.industries) dataById.set(id, await readJson(`data/${id}.json`));

test("업종별 예시 소개글은 세 갈래가 모두 탐지된다", () => {
  for (const { id } of index.industries) {
    const data = dataById.get(id);
    assert.ok(EXAMPLES[id], `${id} 예시 글 없음`);
    const counts = countTiers(findExpressions(EXAMPLES[id], data.expressions));
    assert.ok(counts.concretize > 0, `${id} 구체화 후보`);
    assert.ok(counts.cut > 0, `${id} 덜어내기 후보`);
    assert.ok(counts.keep > 0, `${id} 관찰된 특징 표현`);
  }
});

test("메인 페이지 정적 HTML에 카페 핵심 발견 수치와 세 갈래 교정이 들어 있다", () => {
  const html = pageHtml({ data: dataById.get("cafe"), industries: index.industries, index, root: "", isRoot: true });
  for (const needle of [
    "분위기</strong> 370 / 498건",
    "감성</strong> 259 / 498건",
    "최고의</strong> 2 / 498건",
    "최선을 다하겠습니다</strong> 0 / 498건",
    "측정 주 <strong>2026-12-27</strong>",
    "출처 <a href=\"https://www.genrank.com/ko-kr\"",
    'mark class="tier-concretize">분위기</mark><sup class="tier-concretize">370</sup>',
    'mark class="tier-cut">최고의</mark><sup class="tier-cut">2</sup>',
    'mark class="tier-keep">넓은</mark><sup class="tier-keep">253</sup>',
  ]) {
    assert.ok(html.includes(needle), `없음: ${needle}`);
  }
  assert.match(html, /교정 메모 <\/strong>어떤 분위기인가요/);
  assert.match(html, /id="compare"/);
  assert.match(html, /id="summary"[^>]*>탐지된 자리: ① 구체화 후보 2곳 · ② 덜어내기 후보 2곳 · ③ 관찰된 특징 표현 2곳/);
  assert.match(html, /https:\/\/www\.genrank\.com\/ko-kr\/q\/places-cafes--gg-hanam/);
  for (const { id } of index.industries) assert.ok(html.includes(`href="${id}/"`), `업종 링크 ${id}`);
  assert.ok(!html.includes("response_text"));
});

test("업종별 정적 페이지는 고유한 제목·설명·발견 수치를 가진다", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const { id, name } of index.industries) {
    const data = dataById.get(id);
    const html = pageHtml({ data, industries: index.industries, index, root: "../", isRoot: false });
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    const ogTitle = html.match(/<meta property="og:title" content="([^"]+)"/)[1];
    assert.ok(title.includes(name), `${id} 제목에 업종 이름`);
    assert.equal(ogTitle, `${name} 소개글, 다들 하는 말인가요?`);
    assert.ok(description.includes(`AI 답변 ${data.sample.answers}건`), `${id} 설명에 표본 수`);
    assert.ok(html.includes(`<link rel="canonical" href="https://dltmddyd321.github.io/common-words/${id}/">`));
    assert.ok(html.includes(`data-root="../"`));
    assert.ok(html.includes(`data-industry="${id}"`));
    assert.ok(html.includes(`<option value="${id}" selected>`));
    assert.ok(html.includes(`<a href="../${id}/" aria-current="page">`));
    assert.ok(html.includes(`측정 주 <strong>${data.week}</strong> · 출처`));
    assert.ok(html.includes(`${data.name} · 전체 표본 · ${data.week} 주 · 출처: GenRank.com`));
    assert.ok(html.includes(`<textarea id="text"`));
    titles.add(title);
    descriptions.add(description);
  }
  assert.equal(titles.size, index.industries.length);
  assert.equal(descriptions.size, index.industries.length);
});

test("발견 블록은 업종 데이터에서 계산되고 0건 표현은 0으로 적는다", () => {
  const nail = findingsHtml(dataById.get("nail"));
  assert.match(nail, /꼼꼼한<\/strong> 260 \/ 432건/);
  assert.match(nail, /최고의<\/strong> 0 \/ 432건/);
  assert.match(nail, /최선을 다하겠습니다<\/strong> 0 \/ 432건/);
  assert.match(nail, /측정 주 <strong>2026-12-27<\/strong>/);
});
