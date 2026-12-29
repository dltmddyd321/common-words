// raw/의 답변 원문에서 표현별로 "몇 건의 답변에 나왔는지"만 세어 data/에 쓴다.
import { readFile, writeFile } from "node:fs/promises";
import { INDUSTRIES } from "../src/expressions.js";
import { descriptiveText } from "../src/answer-text.js";

const MIN_REGION_ANSWERS = 30; // 이보다 적으면 시·도 비교를 싣지 않는다
const EVIDENCE_QUESTIONS = 3;
const SHOWN_VARIANTS = 4;
const METHOD = "표현이 한 번 이상 나온 답변 수입니다. 한 답변이 여러 표현에 세어질 수 있어 서로 더하지 않습니다. AI가 되묻는 문장, 정확성 안내 문장, 링크 주소는 모든 표현에서 똑같이 제외했습니다.";
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));

const regions = new Map((await readJson("raw/regions.json")).map((region) => [region.id, region]));
const sidoOf = (id) => {
  const region = regions.get(id);
  return region?.parent_id ? sidoOf(region.parent_id) : region;
};

const answersOf = (results, scope) =>
  results.flatMap(({ question, week_start, responses }) =>
    responses.filter((r) => r.response_text).map((r) => ({
      scope,
      week: week_start,
      slug: question.slug,
      question: question.text,
      sido: scope === "regional" ? sidoOf(question.region_id)?.name_ko : undefined,
      text: descriptiveText(r.response_text),
    })));

const index = [];
const byIndustry = [];
for (const { id, name, category, expressions } of INDUSTRIES) {
  const raw = await readJson(`raw/${category}.json`);
  const answers = [...answersOf(raw.national, "national"), ...answersOf(raw.regional, "regional")];
  const weeks = [...new Set(answers.map((a) => a.week))];
  if (weeks.length !== 1) throw new Error(`${id}: 측정 주가 섞여 있습니다 (${weeks})`);
  const sidoAnswers = Object.entries(Object.groupBy(answers.filter((a) => a.sido), (a) => a.sido))
    .filter(([, list]) => list.length >= MIN_REGION_ANSWERS);

  const counted = expressions.map((expression) => {
    const pattern = new RegExp(expression.pattern);
    const count = (list) => list.filter((a) => pattern.test(a.text)).length;
    const byQuestion = Object.values(Object.groupBy(answers, (a) => a.slug))
      .map((list) => ({ slug: list[0].slug, text: list[0].question, answers: count(list), of: list.length }))
      .filter((q) => q.answers)
      .toSorted((a, b) => b.answers - a.answers);
    const matched = answers.flatMap((a) => a.text.match(new RegExp(`(?:${expression.pattern})[가-힣]*`, "g")) ?? []);
    const groupsSeveralWords = expression.pattern.replace(/\([^)]*\)/g, "").includes("|");
    const variants = !groupsSeveralWords ? [] : Object.entries(Object.groupBy(matched, (text) => text.trim()))
      .toSorted(([, a], [, b]) => b.length - a.length)
      .slice(0, SHOWN_VARIANTS)
      .map(([text]) => text);
    return {
      ...expression,
      variants,
      answers: count(answers),
      national: count(answers.filter((a) => a.scope === "national")),
      regions: Object.fromEntries(sidoAnswers.map(([sido, list]) => [sido, count(list)])),
      questions: byQuestion.slice(0, EVIDENCE_QUESTIONS),
    };
  }).toSorted((a, b) => b.answers - a.answers);

  const data = {
    id, name, category,
    source: "GenRank.com",
    week: weeks[0],
    sample: {
      answers: answers.length,
      questions: new Set(answers.map((a) => a.slug)).size,
      national: answers.filter((a) => a.scope === "national").length,
      regions: Object.fromEntries(sidoAnswers.map(([sido, list]) => [sido, list.length])),
    },
    expressions: counted,
  };
  await writeFile(`data/${id}.json`, JSON.stringify(data, null, 1) + "\n");
  byIndustry.push(counted);
  index.push({ id, name, week: data.week, answers: data.sample.answers, questions: data.sample.questions });
  console.log(`\n${name} 답변 ${answers.length}건, 시·도`, data.sample.regions);
  console.log(counted.map((e) => `${e.label} ${e.answers}(전국 ${e.national})`).join(" · "));
}
// 여섯 업종에 모두 있는 표현만 통합 표본으로 더한다. 업종별 수치와 섞어 보여 주지 않는다.
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
const overall = {
  answers: sum(index.map((industry) => industry.answers)),
  expressions: byIndustry[0]
    .map(({ id, label, pattern }) => ({ id, label, pattern, found: byIndustry.map((list) => list.find((e) => e.id === id)) }))
    .filter(({ found }) => found.every(Boolean))
    .map(({ found, ...expression }) => ({ ...expression, answers: sum(found.map((e) => e.answers)) }))
    .toSorted((a, b) => b.answers - a.answers),
};
await writeFile("data/index.json", JSON.stringify({ source: "GenRank.com", method: METHOD, industries: index, overall }, null, 1) + "\n");
