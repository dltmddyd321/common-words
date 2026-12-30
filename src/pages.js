import { findExpressions } from "./match.js";
import { cluesOf, countTiers, memoFor, tierOf, TIER_ORDER, TIERS } from "./tiers.js";
import { compareCounts } from "./compare.js";
import { EXAMPLES, HEADLINE_IDS } from "./examples.js";

/**
 * 정적 HTML 페이지 생성기(브라우저에서도 findingsHtml을 그대로 쓴다).
 * 첫 화면 HTML 자체에 예시 소개글의 교정 결과를 미리 그려 두어,
 * 스크립트를 실행하지 않은 정적 HTML만 보아도 핵심 발견 수치와 세 갈래 교정이 보이게 한다.
 */
export const SITE_URL = "https://dltmddyd321.github.io/common-words/";
export const GENRANK_URL = "https://www.genrank.com/ko-kr";
export const GITHUB_URL = "https://github.com/dltmddyd321/common-words";
export const ALL_ANSWERS = "all";

export function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function answerCount(expression, region, data) {
  return region === ALL_ANSWERS ? expression.answers : (expression.regions?.[region] ?? 0);
}

function sampleSize(region, data) {
  return region === ALL_ANSWERS ? data.sample.answers : data.sample.regions[region];
}

function headlineExpressions(data) {
  const ids = data.id === "overall" ? [] : (HEADLINE_IDS[data.id] ?? []);
  const picked = ids.map((id) => data.expressions.find((expression) => expression.id === id)).filter(Boolean);
  if (picked.length >= 2) return picked.slice(0, 2);
  return data.expressions.filter((expression) => tierOf(expression) !== "keep").slice(0, 2);
}

/** 첫 화면 "데이터에서 나온 발견" 블록. 정적 HTML과 업종 전환 시 JS가 같은 함수를 쓴다. */
export function findingsHtml(data, overall = null) {
  const [first, second] = headlineExpressions(data);
  const best = data.expressions.find((expression) => expression.id === "best");
  const devoted = data.expressions.find((expression) => expression.id === "devoted");
  const total = data.sample.answers;
  const facts = [
    first && { tier: tierOf(first), label: first.label, answers: first.answers },
    second && { tier: tierOf(second), label: second.label, answers: second.answers },
    { tier: "cut", label: "최고의", answers: best?.answers ?? 0 },
    { tier: "cut", label: "최선을 다하겠습니다", answers: devoted?.answers ?? 0 },
  ].filter(Boolean);

  const factItems = facts
    .map(
      (fact) =>
        `<li class="fact tier-${fact.tier}"><strong>${esc(fact.label)}</strong> ${fact.answers} / ${total}건</li>`,
    )
    .join("");

  let overallLine = "";
  if (overall && data.id === "cafe") {
    const countOf = (id) => overall.expressions.find((expression) => expression.id === id)?.answers ?? 0;
    overallLine =
      ` 6개 업종 합계 AI 답변 ${overall.answers.toLocaleString("en-US")}건에서도 ` +
      `'분위기' ${countOf("mood")}건 · '최고의' ${countOf("best")}건 · '최선을 다하는' ${countOf("devoted")}건입니다.`;
  }

  return `<div class="findings-head">
  <h2 id="findings-title">데이터에서 나온 발견</h2>
  <p class="week-badge">측정 주 <strong>${esc(data.week)}</strong> · 출처 <a href="${GENRANK_URL}" target="_blank" rel="noopener noreferrer">GenRank.com</a></p>
</div>
<ul class="fact-list">${factItems}</ul>
<p class="note findings-note">${esc(data.name)} AI 답변 ${total}건(질문 ${data.sample.questions}개, ${esc(data.week)} 주)을 직접 센 결과입니다. 가장 흔한 말은 '최고의'가 아니라 '${esc(first?.label ?? "")}'였고, 덜어낼 말은 빈도가 낮은 쪽에 있었습니다.${overallLine}</p>`;
}

function analyzeExample(data) {
  const text = EXAMPLES[data.id] ?? "";
  const region = ALL_ANSWERS;
  const hits = findExpressions(text, data.expressions);
  const found = new Map();
  for (const { expression } of hits) {
    const entry = found.get(expression.id) ?? { expression, times: 0 };
    entry.times += 1;
    found.set(expression.id, entry);
  }
  const entries = [...found.values()].toSorted(
    (a, b) => answerCount(b.expression, region, data) - answerCount(a.expression, region, data),
  );
  return { text, region, hits, counts: countTiers(hits), entries };
}

function highlightHtml(text, hits, data, region) {
  let cursor = 0;
  const parts = [];
  for (const { start, end, expression } of hits) {
    const tier = tierOf(expression);
    parts.push(esc(text.slice(cursor, start)));
    parts.push(
      `<mark class="tier-${tier}">${esc(text.slice(start, end))}</mark>` +
        `<sup class="tier-${tier}">${answerCount(expression, region, data)}</sup>`,
    );
    cursor = end;
  }
  parts.push(esc(text.slice(cursor)));
  return parts.join("");
}

function summarize(entries, counts, region, data) {
  if (!entries.length) {
    return "선정한 표현 목록과 일치하는 말이 없습니다. 독창성이나 검색 성과를 뜻하지는 않습니다.";
  }
  const tally =
    `탐지된 자리: ${TIERS.concretize.number} 구체화 후보 ${counts.concretize}곳 · ` +
    `${TIERS.cut.number} 덜어내기 후보 ${counts.cut}곳 · ${TIERS.keep.number} 관찰된 특징 표현 ${counts.keep}곳.`;
  const [{ expression: top }] = entries;
  const count = answerCount(top, region, data);
  if (!count) {
    return `${tally} 줄 그은 표현은 이 범위의 표본에서 미관찰(0건)입니다. 미관찰이 다른 가게와 다르다는 뜻은 아닙니다.`;
  }
  return `${tally} 그중 가장 많이 나온 표현은 ‘${top.label}’으로, AI 답변 ${sampleSize(region, data)}건 중 ${count}건에 있었습니다.`;
}

const COMPARE_LABELS = {
  concretize: "구체화 후보",
  cut: "덜어내기 후보",
  keep: "관찰된 특징 표현",
};

function compareHtml(text, counts) {
  const rows = compareCounts(counts, counts)
    .map(({ tier, before, after, change, direction, alignsWithGuide }) => {
      const info = TIERS[tier];
      const deltaClass = `compare-delta ${direction}${alignsWithGuide ? " aligns" : ""}`;
      return `<div class="compare-item tier-${tier}">
      <dt>${info.number} ${COMPARE_LABELS[tier]}</dt>
      <dd><span class="compare-num before">${before}</span><span class="compare-arrow">→</span><span class="compare-num after">${after}</span><span class="compare-unit">곳</span><span class="${deltaClass}">${change === 0 ? "변화 없음" : change > 0 ? `+${change}곳` : `−${Math.abs(change)}곳`}</span></dd>
    </div>`;
    })
    .join("\n    ");

  return `<section id="compare" class="compare" aria-labelledby="compare-title">
      <div class="compare-head">
        <h3 id="compare-title">처음 분석한 원문 → 지금 글</h3>
        <button type="button" id="resnapshot" class="text-button">지금 글을 원문으로 다시 찍기</button>
      </div>
      <p id="compare-hint" class="note">아직 고친 곳이 없어요. 위 소개글을 고치면 탐지된 자리 수가 어떻게 바뀌는지 여기에 바로 보입니다.</p>
      <dl id="compare-grid" class="compare-grid">
    ${rows}
      </dl>
      <details class="snapshot-details">
        <summary>처음 분석한 원문 보기</summary>
        <p id="snapshot-text">${esc(text)}</p>
      </details>
      <p class="note compare-note">점수나 예상 성과가 아니라 글에서 탐지된 자리 수입니다. 구체화·덜어내기 후보는 줄어들수록, 관찰된 특징 표현은 늘어날수록 이 안내의 방향과 맞습니다.</p>
    </section>`;
}

function hitHtml({ expression, times }, data, region) {
  const tier = tierOf(expression);
  const observed = answerCount(expression, region, data);
  const total = sampleSize(region, data);
  const unobserved = observed ? "" : `<span class="unobserved">이 범위 표본에서 미관찰</span>`;
  const width = ((100 * observed) / total).toFixed(3);
  const clues = cluesOf(expression);
  const clueHtml = clues.length
    ? `<p class="clues"><strong>같은 AI 답변에서 함께 관찰된 단어 </strong>${clues
        .map((clue) => `<span class="clue">‘${esc(clue.text)}’ ${clue.answers}건 / 전체 표본 ${data.sample.answers}건</span>`)
        .join(", ")}</p>`
    : "";
  const variants = expression.variants?.length
    ? `<span>함께 센 말: ${esc(expression.variants.join(", "))}</span>`
    : "";
  const questions = expression.questions?.length
    ? `<span>많이 나온 질문:</span>${expression.questions
        .slice(0, 2)
        .map(
          (question) =>
            `<a href="https://www.genrank.com/ko-kr/q/${encodeURIComponent(question.slug)}" target="_blank" rel="noopener noreferrer">${esc(question.text)}</a>`,
        )
        .join("")}`
    : "";
  const details = variants || questions ? `<div class="details">${variants}${questions}</div>` : "";

  return `<li class="hit tier-${tier}">
  <div class="hit-head">
    <h4 class="hit-label">${esc(expression.label)}<small class="hit-times">내 글에서 ${times}곳</small></h4>
    <p class="count"><strong>${observed}</strong> / ${total}건 ${unobserved}<span class="week-tag">${esc(data.week)} 주 · 출처 GenRank.com</span></p>
  </div>
  <div class="bar tier-${tier}"><span style="width:${width}%"></span></div>
  <p class="memo"><strong>교정 메모 </strong>${esc(memoFor(expression))}</p>
  ${clueHtml}${details}
</li>`;
}

function groupsHtml(entries, data, region) {
  return TIER_ORDER.map((tier) => {
    const list = entries.filter(({ expression }) => tierOf(expression) === tier);
    if (!list.length) return "";
    const info = TIERS[tier];
    return `<section class="tier-group tier-${tier}" aria-labelledby="tier-${tier}-title">
      <h3 class="tier-heading" id="tier-${tier}-title"><span class="tier-number">${info.number}</span><span class="tier-label">${esc(info.label)}</span><small class="tier-tagline">${esc(info.tagline)}</small></h3>
      <ul class="tier-list">${list.map((entry) => hitHtml(entry, data, region)).join("\n")}</ul>
    </section>`;
  })
    .join("\n");
}

export function pageHtml({ data, industries, index, root = "", isRoot = false }) {
  const { text, region, hits, counts, entries } = analyzeExample(data);
  const [first, second] = headlineExpressions(data);
  const best = data.expressions.find((expression) => expression.id === "best")?.answers ?? 0;
  const devoted = data.expressions.find((expression) => expression.id === "devoted")?.answers ?? 0;
  const answers = data.sample.answers;
  const questions = data.sample.questions;
  const canonical = isRoot ? SITE_URL : `${SITE_URL}${data.id}/`;

  const title = isRoot
    ? "다들 하는 말 | 우리 가게 소개글 속 흔한 표현 찾기"
    : `${data.name} 소개글 속 흔한 표현 찾기 — '${first.label}' ${first.answers}/${answers}건 | 다들 하는 말`;
  const description = isRoot
    ? "가게 소개글을 붙여 넣으면 같은 업종의 AI 답변에 자주 나온 표현을 찾아 구체화하기·덜어내기·살리고 보강하기 세 갈래로 교정 메모를 드리고, 고치는 동안 탐지 개수 변화를 실시간으로 비교해 보여 줍니다. 카페 AI 답변 498건 중 '분위기' 370건, '감성' 259건, '최고의' 2건, '최선을 다하는' 0건. 측정 주 2026-12-27 · 출처 GenRank.com."
    : `${data.name} AI 답변 ${answers}건(질문 ${questions}개, ${data.week} 주, 출처 GenRank.com) 중 '${first.label}' ${first.answers}건, '${second.label}' ${second.answers}건, '최고의' ${best}건, '최선을 다하는' ${devoted}건. ${data.name} 소개글을 붙여 넣으면 같은 업종 AI 답변에서 흔한 표현에 줄을 긋고 구체화하기·덜어내기·살리고 보강하기 세 갈래 교정 메모와 원문 대비 탐지 변화를 보여 줍니다.`;
  const ogTitle = isRoot ? "우리 가게 소개, 다들 하는 말인가요?" : `${data.name} 소개글, 다들 하는 말인가요?`;

  const h1 = isRoot
    ? "우리 가게 소개, <span>다들 하는 말인가요?</span>"
    : `${esc(data.name)} 소개글, <span>다들 하는 말인가요?</span>`;
  const intro = isRoot
    ? '소개글을 붙여 넣으면 같은 업종의 AI 답변에 자주 나온 표현에 줄을 긋고, 세 갈래 교정 메모를 드립니다. 고쳐 쓰는 동안 탐지 개수가 어떻게 바뀌는지 실시간으로 비교해 보세요. <span class="intro-extra">첫 화면의 예시 소개글은 열자마자 실제 데이터로 분석되어 있습니다.</span>'
    : `${esc(data.name)} AI 답변 ${answers}건(질문 ${questions}개, ${esc(data.week)} 주 · 출처 GenRank.com)에서 자주 나온 표현에 줄을 긋고, 세 갈래 교정 메모를 드립니다. 고쳐 쓰는 동안 탐지 개수가 어떻게 바뀌는지 실시간으로 비교해 보세요.`;

  const nav = industries
    .map(
      ({ id, name }) =>
        `<a href="${root}${id}/"${id === data.id ? ' aria-current="page"' : ""}>${esc(name)}</a>`,
    )
    .join("");
  const industryOptions = industries
    .map(
      ({ id, name }) =>
        `<option value="${esc(id)}"${id === data.id ? " selected" : ""}>${esc(name)}</option>`,
    )
    .join("");
  const regionOptions = [
    `<option value="${ALL_ANSWERS}" selected>전체 표본</option>`,
    ...Object.keys(data.sample.regions).map((name) => `<option value="${esc(name)}">${esc(name)}</option>`),
  ].join("");

  const regionName = "전체 표본";
  const summary = summarize(entries, counts, region, data);
  const sourceText = `${data.name} ${regionName} AI 답변 ${answers}건을 자체 집계했습니다(${data.week} 주 · 출처: GenRank.com). 한 답변에 같은 표현이 여러 번 나와도 한 번만 셌습니다.`;
  const sampleText = `${data.name} · ${regionName} · ${data.week} 주 · 출처: GenRank.com`;
  const findings = findingsHtml(data, index?.overall ?? null);

  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ko_KR">
  <meta property="og:site_name" content="다들 하는 말">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${esc(ogTitle)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${SITE_URL}share.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${root}favicon.svg">
  <link rel="stylesheet" href="${root}style.css">
</head>
<body data-root="${root}" data-industry="${esc(data.id)}">
<header>
  <p class="name">다들 하는 말</p>
  <h1>${h1}</h1>
  <p>${intro}</p>
  <nav class="industry-nav" aria-label="업종별 페이지">
    <span class="nav-label">업종별 페이지:</span>
    ${nav}
  </nav>
  <div id="findings" class="findings" aria-live="polite">
${findings}
  </div>
</header>

<main>
  <form id="form" novalidate>
    <div class="field">
      <label for="text">우리 가게 소개글</label>
      <textarea id="text" placeholder="가게 소개글을 여기에 붙여 넣어 주세요." maxlength="5000" aria-describedby="privacy">${esc(text)}</textarea>
      <p id="privacy" class="note">입력한 글은 이 브라우저 안에서만 처리합니다.</p>
    </div>
    <div class="field">
      <label for="industry">업종</label>
      <select id="industry">${industryOptions}</select>
    </div>
    <div class="field">
      <label for="region">비교 범위</label>
      <select id="region">${regionOptions}</select>
    </div>
    <button type="submit" id="analyze-btn">줄 그은 결과 보기</button>
    <button type="button" id="save-btn">이 소개글 저장</button>
    <div id="error" role="alert"></div>
  </form>

  <div class="results-col">
    <p id="blank" hidden>소개글을 적으면 여기에 줄을 그어 보여 드립니다. 위 예시처럼 가게 소개글을 붙여 넣거나 직접 적어 주세요.</p>

    <section id="results" aria-labelledby="summary">
      <div class="result-meta">
        <p class="week-badge">측정 주 <strong id="result-week">${esc(data.week)}</strong> · 출처 <a href="${GENRANK_URL}" target="_blank" rel="noopener noreferrer">GenRank.com</a></p>
        <p id="sample" class="note">${esc(sampleText)}</p>
      </div>

      <p id="highlight">${highlightHtml(text, hits, data, region)}</p>

      <ul class="legend">
        <li><mark class="tier-concretize">구체화하기</mark> 모호한 꾸밈말</li>
        <li><mark class="tier-cut">덜어내기</mark> 근거 없는 단정·인사말</li>
        <li><mark class="tier-keep">살리고 보강하기</mark> 구체적인 서비스 특징</li>
        <li><sup>숫자</sup> 그 표현이 나온 AI 답변 수</li>
      </ul>

      ${compareHtml(text, counts)}

      <h2 id="summary" aria-live="polite">${esc(summary)}</h2>

      <div id="no-hits" class="no-hits" hidden>
        <h3>선정한 표현 목록과 일치하는 말이 없어요</h3>
        <p>이미 구체적인 표현을 쓰고 있거나, 목록에 없는 표현일 수 있습니다. 독창성이나 검색 성과를 뜻하지는 않습니다. 아래 세 갈래 안내를 참고해 좌석 수·시간·대상처럼 손님이 확인할 수 있는 숫자와 사실을 더해 보세요.</p>
      </div>

      <div id="tier-groups" class="tier-groups">
${groupsHtml(entries, data, region)}
      </div>

      <div class="questions">
        <h3>이런 이야기를 더해 보세요</h3>
        <ul>
          <li>어떤 메뉴나 서비스를 제공하나요?</li>
          <li>언제 이용할 수 있나요?</li>
          <li>손님이 경험할 수 있는 구체적인 특징은 무엇인가요?</li>
        </ul>
      </div>
    </section>

    <section id="history" class="history" aria-labelledby="history-title">
      <div class="history-head">
        <h2 id="history-title">내 가게 소개글 저장 &amp; 히스토리</h2>
        <span id="saved-count" class="note"></span>
      </div>
      <p class="note">‘이 소개글 저장’을 누르면 이 브라우저(localStorage)에만 저장됩니다. 저장 시점의 측정 주와 탐지 수를 기록하고, 지난 저장과 지금 글의 탐지 수 변화를 비교해 보여 줍니다.</p>
      <div id="history-compare" class="history-compare" hidden></div>
      <ul id="saved-list" class="saved-list"></ul>
      <p id="saved-empty" class="note saved-empty">아직 저장한 소개글이 없어요. 왼쪽(또는 위) ‘이 소개글 저장’을 누르면 여기에 기록됩니다.</p>
      <p id="save-status" class="note save-status" aria-live="polite"></p>
    </section>
  </div>
</main>

<footer>
  <p id="source">${esc(sourceText)}</p>
  <p>이 수치는 AI 답변 표본의 관찰 빈도이며 실제 가게 소개글의 사용률이나 고객 수요를 나타내지 않습니다. 표현 목록은 직접 선정했으며 모든 표현을 분석하지 않습니다.</p>
  <p>같은 AI 답변에서 함께 관찰된 구체적 단어가 집계된 표현에만 그 실제 건수를 보여 드리며, 없는 표현의 수치는 지어내지 않습니다. 표본에서 관찰되지 않은 표현은 ‘미관찰’로 적을 뿐 ‘유일한 강점’이라는 뜻이 아닙니다.</p>
  <p>측정 주 ${esc(data.week)} · 출처 <a href="${GENRANK_URL}" target="_blank" rel="noopener noreferrer">GenRank.com</a> · 표현 선정과 집계는 자체적으로 했습니다. <a href="${GITHUB_URL}">코드와 집계 방법</a></p>
  <p>집계는 GitHub Actions가 매주 GenRank.com API v2(https://www.genrank.com/api/v2/docs.md)로 답변을 다시 받아 scripts/collect.mjs → scripts/build-data.mjs → scripts/build-pages.mjs 순서로 갱신합니다.</p>
</footer>
<script type="module" src="${root}app.js"></script>
</body>
</html>
`;
}
