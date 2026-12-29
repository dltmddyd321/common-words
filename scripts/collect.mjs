// GenRank.com API에서 답변 원문을 raw/에 받는다. raw/는 커밋하거나 배포하지 않는다.
// 사용: GENRANK_API_KEY=... node scripts/collect.mjs [업종 id ...]
import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { INDUSTRIES } from "../src/expressions.js";

const PAUSE_MS = 2200; // 분당 30회 한도
const SLUGS_PER_CALL = 50;
const key = process.env.GENRANK_API_KEY;
if (!key) throw new Error("환경 변수 GENRANK_API_KEY가 필요합니다.");

async function get(path, query = {}) {
  await sleep(PAUSE_MS);
  const url = `https://www.genrank.com/api/v2${path}?${new URLSearchParams({ ...query, language: "ko" })}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(45_000) });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status} ${(await response.text()).slice(0, 300)}`);
  return response.json();
}

async function results(slugs) {
  const batches = Array.from({ length: Math.ceil(slugs.length / SLUGS_PER_CALL) }, (_, i) =>
    slugs.slice(i * SLUGS_PER_CALL, (i + 1) * SLUGS_PER_CALL));
  const pages = [];
  for (const batch of batches) pages.push((await get("/questions/results", { slugs: batch.join(",") })).results);
  return pages.flat();
}

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !INDUSTRIES.some((industry) => industry.id === id));
if (unknown.length) throw new Error(`모르는 업종: ${unknown.join(", ")}`);
await mkdir("raw", { recursive: true });
const { regions } = await get("/regions");
for (const { id, category } of INDUSTRIES.filter((industry) => !wanted.length || wanted.includes(industry.id))) {
  const { questions } = await get(`/categories/${category}/questions`, { limit: 50 });
  const here = regions.filter((region) => region.leaves.some((leaf) => leaf.key === category && leaf.published));
  const national = await results(questions.filter((q) => q.status === "active").map((q) => q.slug));
  const regional = await results(here.map((region) => `${category}--${region.slug}`));
  await writeFile(`raw/${category}.json`, JSON.stringify({ national, regional }));
  console.log(id, "전국 질문", national.length, "지역 질문", regional.length);
}
await writeFile("raw/regions.json", JSON.stringify(regions));
