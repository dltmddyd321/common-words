import { findExpressions } from "./src/match.js";
import { cluesOf, countTiers, memoFor, tierOf, TIERS, TIER_ORDER } from "./src/tiers.js";
import { compareCounts, formatChange, nextSnapshot } from "./src/compare.js";

const ALL_ANSWERS = "all";
const LINKS_PER_EXPRESSION = 2;
const EXAMPLE_TEXT =
  "분위기 좋은 감성 카페입니다. 최고의 커피를 준비합니다. 넓은 매장과 수제 디저트가 있습니다.";
const EXAMPLE_INDUSTRY = "cafe";
const SNAPSHOT_PAUSE_MS = 1200; // 직접 타이핑을 멈추면 그 글을 원문 스냅샷으로 찍는다

const COMPARE_LABELS = {
  concretize: "구체화 후보",
  cut: "덜어내기 후보",
  keep: "관찰된 특징 표현",
};

const byId = (id) => document.getElementById(id);
const industrySelect = byId("industry");
const regionSelect = byId("region");
const textInput = byId("text");
const results = byId("results");

let industryData = null;
let latestRequest = 0;
let snapshotText = null; // 처음 분석한 원문 스냅샷
let previousValue = ""; // 직전 입력값 (붙여넣기로 원문이 통째로 바뀌었는지 판단)
let snapshotTimer = 0;
let lastAfter = null; // 직전 비교 수치 (숫자가 바뀐 순간에만 표시 효과)
let resnapshotFlash = false;

async function readJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

function createElement(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

function showError(message, error) {
  console.error(error);
  byId("error").textContent = message;
}

function sampleSize(region) {
  return region === ALL_ANSWERS ? industryData.sample.answers : industryData.sample.regions[region];
}

function answerCount(expression, region) {
  return region === ALL_ANSWERS ? expression.answers : (expression.regions[region] ?? 0);
}

function prefersReducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function renderHighlight(text, hits, region) {
  const parts = hits.flatMap(({ start, end, expression }, index) => {
    const tier = tierOf(expression);
    return [
      text.slice(hits[index - 1]?.end ?? 0, start),
      createElement("mark", text.slice(start, end), `tier-${tier}`),
      createElement("sup", answerCount(expression, region), `tier-${tier}`),
    ];
  });
  byId("highlight").replaceChildren(...parts, text.slice(hits.at(-1)?.end ?? 0));
}

function createQuestionLink({ slug, text }) {
  const link = createElement("a", text);
  link.href = `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function createBar(expression, region) {
  const bar = createElement("div", "", `bar tier-${tierOf(expression)}`);
  const fill = document.createElement("span");
  fill.style.width = `${(100 * answerCount(expression, region)) / sampleSize(region)}%`;
  bar.append(fill);
  return bar;
}

function createDetails({ variants, questions }) {
  const details = createElement("div", "", "details");
  if (variants.length) details.append(createElement("span", `함께 센 말: ${variants.join(", ")}`));
  if (questions.length) {
    details.append(
      createElement("span", "많이 나온 질문:"),
      ...questions.slice(0, LINKS_PER_EXPRESSION).map(createQuestionLink),
    );
  }
  return details;
}

function createHit(expression, region, times) {
  const tier = tierOf(expression);
  const observed = answerCount(expression, region);
  const item = createElement("li", "", `hit tier-${tier}`);

  const head = createElement("div", "", "hit-head");
  const heading = createElement("h4", expression.label, "hit-label");
  heading.append(createElement("small", `내 글에서 ${times}곳`, "hit-times"));
  const count = createElement("p", "", "count");
  count.append(createElement("strong", observed), ` / ${sampleSize(region)}건`);
  if (!observed) count.append(createElement("span", "이 범위 표본에서 미관찰", "unobserved"));
  head.append(heading, count);

  const memo = createElement("p", "", "memo");
  memo.append(createElement("strong", "교정 메모 "), memoFor(expression));

  item.append(head, createBar(expression, region), memo);

  // 같은 답변에서 함께 관찰된 구체적 단어가 데이터에 있을 때만, 실제 건수 그대로 보여 준다.
  const clues = cluesOf(expression);
  if (clues.length) {
    const clueBox = createElement("p", "", "clues");
    clueBox.append(createElement("strong", "같은 AI 답변에서 함께 관찰된 단어 "));
    clues.forEach((clue, index) => {
      if (index) clueBox.append(", ");
      clueBox.append(
        createElement("span", `‘${clue.text}’ ${clue.answers}건 / 전체 표본 ${industryData.sample.answers}건`, "clue"),
      );
    });
    item.append(clueBox);
  }

  item.append(createDetails(expression));
  return item;
}

function renderGroups(entries, region) {
  const groups = TIER_ORDER.map((tier) => {
    const list = entries.filter(({ expression }) => tierOf(expression) === tier);
    if (!list.length) return null;
    const info = TIERS[tier];
    const section = createElement("section", "", `tier-group tier-${tier}`);
    section.setAttribute("aria-labelledby", `tier-${tier}-title`);

    const heading = createElement("h3", "", "tier-heading");
    heading.id = `tier-${tier}-title`;
    heading.append(
      createElement("span", info.number, "tier-number"),
      createElement("span", info.label, "tier-label"),
      createElement("small", info.tagline, "tier-tagline"),
    );

    const listElement = createElement("ul", "", "tier-list");
    listElement.append(...list.map(({ expression, times }) => createHit(expression, region, times)));
    section.append(heading, listElement);
    return section;
  }).filter(Boolean);
  byId("tier-groups").replaceChildren(...groups);
}

function renderCompare(text) {
  const panel = byId("compare");
  if (snapshotText === null || !text) {
    panel.hidden = true;
    lastAfter = null;
    return;
  }
  panel.hidden = false;

  const original = snapshotText.trim();
  const same = original === text;
  const beforeCounts = countTiers(findExpressions(original, industryData.expressions));
  const afterCounts = countTiers(findExpressions(text, industryData.expressions));

  if (resnapshotFlash && same) {
    byId("compare-hint").textContent = "지금 글을 원문으로 다시 찍었어요. 여기서부터 다시 비교합니다.";
    resnapshotFlash = false;
  } else {
    byId("compare-hint").textContent = same
      ? "아직 고친 곳이 없어요. 위 소개글을 고치면 탐지된 자리 수가 어떻게 바뀌는지 여기에 바로 보입니다."
      : "처음 분석한 원문과 지금 글에서 탐지된 자리 수입니다. 글자 수가 아니라 탐지된 자리만 셉니다.";
  }
  byId("snapshot-text").textContent = snapshotText;

  const rows = compareCounts(beforeCounts, afterCounts);
  const animate = !prefersReducedMotion();
  byId("compare-grid").replaceChildren(
    ...rows.map(({ tier, before, after, change, direction, alignsWithGuide }) => {
      const info = TIERS[tier];
      const item = createElement("div", "", `compare-item tier-${tier}`);
      const term = createElement("dt", `${info.number} ${COMPARE_LABELS[tier]}`);
      const value = createElement("dd", "");

      const beforeNumber = createElement("span", before, "compare-num before");
      const afterNumber = createElement("span", after, "compare-num after");
      if (animate && lastAfter && lastAfter[tier] !== after) {
        afterNumber.classList.add("bump");
        afterNumber.addEventListener("animationend", () => afterNumber.classList.remove("bump"), { once: true });
      }
      const delta = createElement("span", formatChange(change), `compare-delta ${direction}`);
      if (alignsWithGuide) delta.classList.add("aligns");

      value.append(
        beforeNumber,
        createElement("span", "→", "compare-arrow"),
        afterNumber,
        createElement("span", "곳", "compare-unit"),
        delta,
      );
      item.append(term, value);
      return item;
    }),
  );
  lastAfter = afterCounts;
}

function summarize(entries, counts, region) {
  if (!entries.length) {
    return "선정한 표현 목록과 일치하는 말이 없습니다. 독창성이나 검색 성과를 뜻하지는 않습니다.";
  }
  const tally =
    `탐지된 자리: ${TIERS.concretize.number} 구체화 후보 ${counts.concretize}곳 · ` +
    `${TIERS.cut.number} 덜어내기 후보 ${counts.cut}곳 · ${TIERS.keep.number} 관찰된 특징 표현 ${counts.keep}곳.`;
  const [{ expression: top }] = entries;
  const count = answerCount(top, region);
  if (!count) {
    return `${tally} 줄 그은 표현은 이 범위의 표본에서 미관찰(0건)입니다. 미관찰이 다른 가게와 다르다는 뜻은 아닙니다.`;
  }
  return `${tally} 그중 가장 많이 나온 표현은 ‘${top.label}’으로, AI 답변 ${sampleSize(region)}건 중 ${count}건에 있었습니다.`;
}

function render() {
  const text = textInput.value.trim();
  results.hidden = !industryData || !text;
  byId("blank").hidden = !industryData || Boolean(text);
  if (results.hidden) return;

  const region = regionSelect.value;
  const regionName = region === ALL_ANSWERS ? "전체 표본" : region;
  const hits = findExpressions(text, industryData.expressions);
  const counts = countTiers(hits);

  const found = new Map();
  for (const { expression } of hits) {
    const entry = found.get(expression.id) ?? { expression, times: 0 };
    entry.times += 1;
    found.set(expression.id, entry);
  }
  const entries = [...found.values()].toSorted(
    (a, b) => answerCount(b.expression, region) - answerCount(a.expression, region),
  );

  renderHighlight(text, hits, region);
  renderCompare(text);
  byId("summary").textContent = summarize(entries, counts, region);
  byId("sample").textContent = `${industryData.name} · ${regionName} · ${industryData.week} 주`;
  renderGroups(entries, region);
  byId("source").textContent =
    `${industryData.name} ${regionName} AI 답변 ${sampleSize(region)}건을 자체 집계했습니다(${industryData.week} 주). ` +
    "한 답변에 같은 표현이 여러 번 나와도 한 번만 셌습니다.";
}

function scheduleDraftSnapshot() {
  clearTimeout(snapshotTimer);
  snapshotTimer = setTimeout(() => {
    if (snapshotText === null && textInput.value.trim()) {
      snapshotText = textInput.value;
      previousValue = textInput.value;
      lastAfter = null;
      render();
    }
  }, SNAPSHOT_PAUSE_MS);
}

async function selectIndustry() {
  const request = ++latestRequest;
  const isStale = () => request !== latestRequest;
  try {
    const data = await readJson(`data/${encodeURIComponent(industrySelect.value)}.json`);
    if (isStale()) return;
    industryData = data;
    regionSelect.replaceChildren(
      new Option("전체 표본", ALL_ANSWERS),
      ...Object.keys(data.sample.regions).map((region) => new Option(region, region)),
    );
    byId("error").textContent = "";
  } catch (error) {
    if (isStale()) return;
    industryData = null;
    showError("업종 데이터를 불러오지 못했어요.", error);
  }
  lastAfter = null;
  render();
}

async function start() {
  try {
    const { industries } = await readJson("data/index.json");
    industrySelect.replaceChildren(...industries.map(({ id, name }) => new Option(name, id)));
    industrySelect.value = EXAMPLE_INDUSTRY;
    textInput.value ||= EXAMPLE_TEXT;
    previousValue = textInput.value;
    snapshotText = textInput.value; // 첫 화면의 예시 글을 원문 스냅샷으로 찍는다
    await selectIndustry();
  } catch (error) {
    showError("데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", error);
  }
}

industrySelect.addEventListener("change", selectIndustry);
regionSelect.addEventListener("change", render);

textInput.addEventListener("input", (event) => {
  const previousText = previousValue;
  const nextText = textInput.value;
  previousValue = nextText;
  const inputType = event instanceof InputEvent ? event.inputType : "";
  const next = nextSnapshot({ snapshot: snapshotText, previousText, nextText, inputType });
  if (next !== snapshotText) {
    snapshotText = next;
    lastAfter = null;
  }
  if (nextText.trim() && inputType.startsWith("insertFrom")) clearTimeout(snapshotTimer);
  if (snapshotText === null && nextText.trim()) scheduleDraftSnapshot();
  if (!nextText.trim()) clearTimeout(snapshotTimer);
  render();
});

byId("resnapshot").addEventListener("click", () => {
  clearTimeout(snapshotTimer);
  snapshotText = textInput.value.trim() ? textInput.value : null;
  previousValue = textInput.value;
  lastAfter = null;
  resnapshotFlash = true;
  render();
});

byId("form").addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(snapshotTimer);
  if (snapshotText === null && textInput.value.trim()) snapshotText = textInput.value;
  render();
  const reduceMotion = prefersReducedMotion();
  results.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
});

start();
