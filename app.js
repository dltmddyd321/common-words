import { findExpressions } from "./src/match.js";

const ALL_ANSWERS = "all";
const LINKS_PER_EXPRESSION = 2;
const EXAMPLE_TEXT = "분위기 좋은 감성 카페입니다. 최고의 커피를 준비합니다.";
const EXAMPLE_INDUSTRY = "cafe";

const byId = (id) => document.getElementById(id);
const industrySelect = byId("industry");
const regionSelect = byId("region");
const textInput = byId("text");
const results = byId("results");

let industryData = null;
let latestRequest = 0;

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

function renderHighlight(text, hits, region) {
  const parts = hits.flatMap(({ start, end, expression }, index) => [
    text.slice(hits[index - 1]?.end ?? 0, start),
    createElement("mark", text.slice(start, end), expression.kind),
    createElement("sup", answerCount(expression, region), expression.kind),
  ]);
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
  const bar = createElement("div", "", `bar ${expression.kind}`);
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

function createHit(expression, region) {
  const heading = createElement("h3", expression.label);
  heading.append(createElement("small", expression.kind === "feature" ? "서비스 특징" : "꾸밈말"));
  const count = createElement("p", "", "count");
  count.append(createElement("strong", answerCount(expression, region)), ` / ${sampleSize(region)}건`);
  const item = document.createElement("li");
  item.append(heading, count, createBar(expression, region), createDetails(expression));
  return item;
}

function summarize(expressions, region) {
  if (!expressions.length) return "선정한 표현 목록과 일치하는 말이 없습니다. 독창성이나 검색 성과를 뜻하지는 않습니다.";
  const [top] = expressions;
  const count = answerCount(top, region);
  if (!count) return "줄 그은 표현은 이 표본에 한 번도 나오지 않았습니다.";
  return `가장 많이 나온 표현은 ‘${top.label}’입니다. AI 답변 ${sampleSize(region)}건 중 ${count}건에 있었습니다.`;
}

function render() {
  const text = textInput.value.trim();
  results.hidden = !industryData || !text;
  byId("blank").hidden = !industryData || Boolean(text);
  if (results.hidden) return;

  const region = regionSelect.value;
  const regionName = region === ALL_ANSWERS ? "전체 표본" : region;
  const hits = findExpressions(text, industryData.expressions);
  const expressions = [...new Set(hits.map((hit) => hit.expression))]
    .toSorted((a, b) => answerCount(b, region) - answerCount(a, region));

  renderHighlight(text, hits, region);
  byId("summary").textContent = summarize(expressions, region);
  byId("sample").textContent = `${industryData.name} · ${regionName} · ${industryData.week} 주`;
  byId("hits").replaceChildren(...expressions.map((expression) => createHit(expression, region)));
  byId("source").textContent =
    `${industryData.name} ${regionName} AI 답변 ${sampleSize(region)}건을 자체 집계했습니다(${industryData.week} 주). ` +
    "한 답변에 같은 표현이 여러 번 나와도 한 번만 셌습니다.";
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
  render();
}

async function start() {
  try {
    const { industries } = await readJson("data/index.json");
    industrySelect.replaceChildren(...industries.map(({ id, name }) => new Option(name, id)));
    industrySelect.value = EXAMPLE_INDUSTRY;
    textInput.value ||= EXAMPLE_TEXT;
    await selectIndustry();
  } catch (error) {
    showError("데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", error);
  }
}

industrySelect.addEventListener("change", selectIndustry);
regionSelect.addEventListener("change", render);
textInput.addEventListener("input", render);
byId("form").addEventListener("submit", (event) => {
  event.preventDefault();
  render();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  results.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
});

start();
