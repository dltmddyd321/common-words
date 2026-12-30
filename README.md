# 다들 하는 말

가게 소개글을 붙여넣으면, 같은 업종을 추천한 AI 답변에 자주 나온 표현을 짚어 몇 건에 나왔는지 보여 줍니다. 찾은 표현은 세 갈래로 나누어 교정 메모를 드리고, 글을 고치는 동안 탐지 개수가 어떻게 바뀌는지 원문 스냅샷과 실시간으로 비교해 보여 줍니다.

- 메인: https://dltmddyd321.github.io/common-words/
- 업종별 페이지: https://dltmddyd321.github.io/common-words/cafe/ · `/korean/` · `/hair/` · `/nail/` · `/pilates/` · `/florist/`
- 저장소: https://github.com/dltmddyd321/common-words
- 측정 주: **2026-12-27** · **출처: GenRank.com** (표현 선정과 집계는 자체적으로 했습니다)

## 첫 화면에 바로 보이는 것

- 페이지를 열면 예시 소개글(업종마다 하나)로 초기 분석이 즉시 실행됩니다. 카페 기준으로 `분위기 370 / 498건`, `감성 259 / 498건`, `최고의 2 / 498건`, `최선을 다하겠습니다 0 / 498건`, 세 갈래 밑줄과 교정 메모, 원문 대비 비교 패널이 첫 화면에 바로 보입니다.
- 같은 내용이 **정적 HTML(`index.html`, `{업종}/index.html`) 자체에 미리 그려져** 있습니다(`scripts/build-pages.mjs`가 생성). 스크립트를 실행하지 않고 HTML만 보아도 핵심 발견 수치·측정 주·출처·세 갈래 교정이 확인됩니다.
- 결과 요약 헤더와 각 표현 카드 옆에 `측정 주 2026-12-27 · 출처: GenRank.com` 배지를 표시합니다.
- 표현마다 GenRank.com 원본 질문 링크(`https://www.genrank.com/ko-kr/q/...`)를 결과에서 바로 보여 줍니다.

## 세 갈래 교정

- **① 구체화하기 (빨간 실선)** — `분위기`, `감성`처럼 뜻이 넓어 손님이 확인할 수 있는 정보가 되기 어려운 꾸밈말(카페 498건 중 `분위기` 370건처럼 자주 관찰됨). 손님이 직접 확인할 수 있는 특징으로 바꾸도록 표현별 교정 메모를 드립니다.
- **② 덜어내기 (회색 취소선·흐림)** — `최고의`, `최선을 다하는`처럼 근거 없이 누구나 쓸 수 있는 공허한 단정·인사말. 같은 업종 AI 답변에서도 드물게(0~몇 건) 관찰됩니다. 빼거나 사실로 바꾸도록 안내합니다(공식 수상·인증처럼 근거가 있으면 유지).
- **③ 살리고 보강하기 (파란 점선)** — `1:1`, `넓은`, `수제`, `색감`처럼 규모·방식·재료가 사실로 확인되는 서비스 특징. 좌석 수·대상·시간·예약 조건처럼 확인 가능한 숫자와 사실을 더하도록 안내합니다.
- 갈래는 `src/tiers.js`의 `tierOf()`가 정합니다. `kind: "feature"`는 ③, `HOLLOW_CLAIMS`에 든 style 표현은 ②, 나머지 style 표현은 ①입니다.

## 원문 스냅샷과 실시간 전후 비교

- 처음 분석한 원문 스냅샷을 유지하고, 사용자가 소개글을 고치는 순간 **실제 탐지 개수 변화**만 표시합니다(예: `구체화 후보 3 → 1`, `덜어내기 후보 2 → 0`, `관찰된 특징 표현 1 → 3`).
- 개수는 글자에 탐지된 자리 수이며, 점수·AI 추천 확률·검색 노출 개선율 같은 지표는 넣지 않습니다.
- 원문 스냅샷은 페이지에 처음 뜬 예시 글, 또는 아직 손대지 않은 글을 통째로 바꿔 붙여넣은 글로 찍힙니다. 직접 타이핑을 멈추면(1.2초) 그 글을 원문으로 찍고, 글을 모두 비우면 새 원문을 기다립니다. 언제든 `지금 글을 원문으로 다시 찍기`로 기준을 바꿀 수 있습니다.
- 데이터에 없는 표현이나 범위는 ‘표본에서 미관찰(0건)’로만 적으며, ‘유일한 강점’이라고 부르지 않습니다.

## 내 가게 소개글 저장 & 히스토리 (다시 찾아올 이유)

- `이 소개글 저장` 버튼으로 현재 소개글·업종·비교 범위·**측정 주(2026-12-27)**·**탐지 수(구체화/덜어내기/특징)**를 브라우저 `localStorage`(`common-words.saves.v1`)에 저장합니다. 입력한 글은 서버로 보내지 않습니다.
- 저장한 글은 목록에서 `불러오기`·`삭제`할 수 있고, 최근 12개까지 보관합니다.
- 같은 업종의 **지난 저장 대비 지금 글** 탐지 수 변화(예: `구체화 후보 2 → 0, −2곳`)를 히스토리 카드에 보여 줍니다. 저장할 때마다 새 기준이 됩니다.
- 로직은 `src/history.js`(저장 항목 생성·파싱·추가·삭제·최근 저장·변화 비교)에 있고 `test/history.test.js`로 검사합니다. localStorage를 쓸 수 없는 환경(차단·시크릿 모드 등)에서는 저장하지 못했다는 안내를 보여 줍니다.

## 업종별 정적 페이지 (검색 노출)

`npm run build:pages`가 `data/*.json`에서 정적 페이지를 만듭니다.

- `/` (메인, 카페 예시) · `/cafe/` · `/korean/` · `/hair/` · `/nail/` · `/pilates/` · `/florist/` — 각각 `index.html`
- 업종마다 고유한 `<title>`, `<meta name="description">`, `<meta property="og:title">`, canonical URL과 업종별 정적 발견 수치·예시 분석 결과가 들어 있습니다.
- 메인과 모든 업종 페이지 머리의 `업종별 페이지:` 링크로 오갈 수 있고, 업종 선택 상자로도 바꿀 수 있습니다(바꾸면 해당 업종 데이터와 예시 글로 다시 분석).
- `robots.txt`와 `sitemap.xml`도 함께 생성합니다.

## 오류·빈 결과 처리

- **빈 입력** — 글을 모두 지우면 결과 영역에 안내 문구를 보여 주고, 빈 채로 제출하면 “소개글을 입력해 주세요” 오류를 표시하고 입력창으로 초점을 옮깁니다.
- **탐지 0건** — 선정한 표현이 하나도 없으면 “선정한 표현 목록과 일치하는 말이 없어요” 안내 카드를 보여 주고, 세 갈래 안내(숫자·사실 더하기)로 이어 줍니다. 빈 계층 목록은 그리지 않습니다.
- **데이터 fetch 실패** — `data/index.json` 또는 `data/{업종}.json`을 불러오지 못하면 “데이터를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.” 오류와 **`다시 시도` 버튼**을 보여 줍니다. 첫 로드에 실패해도 정적 HTML에 미리 그려 둔 결과는 그대로 남습니다. 요청은 15초 타임아웃이 있습니다.
- **저장 실패** — localStorage를 쓸 수 없으면 저장하지 못한 이유를 안내합니다.

## 구조

- `index.html`, `cafe/index.html` … `florist/index.html`, `robots.txt`, `sitemap.xml`: `scripts/build-pages.mjs`가 생성하는 정적 페이지
- `app.js`: 브라우저에서 분석·교정 표시·전후 비교·저장/히스토리·오류 처리
- `src/pages.js`: 정적 HTML 생성기(`pageHtml`, `findingsHtml`) — 브라우저와 Node가 함께 씀
- `src/examples.js`: 업종별 첫 화면 예시 소개글(`EXAMPLES`), 발견 블록 대표 표현(`HEADLINE_IDS`)
- `src/match.js`: `findExpressions(소개글, data.expressions)`가 글에서 표현의 자리를 돌려줍니다.
- `src/tiers.js`: 세 갈래 분류(`tierOf`), 갈래별 교정 메모(`memoFor`), 갈래별 탐지 개수(`countTiers`), 단서 단어 검증(`cluesOf`)
- `src/compare.js`: 전후 탐지 개수 비교(`compareCounts`), 원문 스냅샷 규칙(`nextSnapshot`)
- `src/history.js`: localStorage 저장·히스토리 비교
- `src/expressions.js`: 사람이 고른 표현 목록(`INDUSTRIES`: 업종별 id·name·category·표현)
- `src/answer-text.js`: 집계에서 제외할 문장 정리
- `scripts/collect.mjs`, `scripts/build-data.mjs`, `scripts/build-pages.mjs`, `scripts/build-all.mjs`: 수집 → 집계 → 페이지 생성
- `test/*.test.js`: `node --test` 단위 테스트
- `data/index.json`: 업종 목록. `data/{업종}.json`: 표현별 집계(많이 나온 순)

## 데이터 출처: GenRank.com API v2

- 기준 주: **2026-12-27** (측정 주는 GenRank.com이 돌려준 `week_start`)
- 사용 API: `https://www.genrank.com/api/v2` (문서: https://www.genrank.com/api/v2/docs.md)
  - `GET /regions` — 지역 목록(시·도와 업종별 leaf, `published` 여부). 지역 질문 slug(`{category}--{region.slug}`)을 만들 때 씁니다.
  - `GET /categories/{category}/questions?language=ko` — 업종 분야의 질문 목록(`slug`, `status`). `status === "active"`인 질문을 고릅니다.
  - `GET /questions/results?language=ko&slugs=<쉼표로 이은 slug>` — 질문별 AI 답변 원문(`responses[].response_text`)과 `week_start`. 한 번에 50개 slug까지, 분당 30회 한도에 맞춰 2.2초 간격으로 호출합니다.
- 인증: `Authorization: Bearer $GENRANK_API_KEY` 헤더. **API 키 값은 저장소에 넣지 않습니다**(`.gitignore`에 `.env*`, `raw/` 포함). 수집한 답변 원문 `raw/`도 커밋·배포하지 않습니다.
- 집계: 한 답변에 같은 표현이 여러 번 나와도 한 번만 셉니다(`data/{업종}.json`의 `answers`). AI가 되묻는 문장·정확성 안내 문장·링크 주소는 모든 표현에서 똑같이 제외합니다(`src/answer-text.js`). 한 답변이 여러 표현에 함께 세어지므로 표현끼리 숫자를 더하지 않습니다.
- 데이터 출처 표기: 화면 곳곳과 푸터에 `출처 GenRank.com` / `측정 주 2026-12-27 · 출처: GenRank.com`.

## 실행

Node.js 22 이상이 필요하고 설치할 패키지는 없습니다. 저장소 루트에서 실행합니다.

```bash
GENRANK_API_KEY=... npm run collect   # GenRank.com API v2로 답변 원문을 raw/에 저장(약 450건 할당량 사용)
npm run build:data                    # raw/ → data/{업종}.json, data/index.json
npm run build:pages                   # data/*.json → index.html, {업종}/index.html, robots.txt, sitemap.xml
npm run build                         # build:data → build:pages 한 번에
npm test                              # node --test 단위 테스트
python3 -m http.server 8000           # 로컬 확인 (모듈·fetch는 HTTP 서버에서만 동작)
```

기존 `data/*.json`이 있으면 `npm run build:pages`만으로 페이지를 다시 만들 수 있고, `npm test`는 API 키 없이 실행됩니다.

## 주간 자동 갱신 (GitHub Actions)

`.github/workflows/update-data.yml`이 **매주 월요일 09:00(한국 시간, `cron: "0 0 * * 1"`)**과 수동 실행(`workflow_dispatch`)으로 돕니다.

1. `actions/checkout` + `actions/setup-node`(Node 22)
2. `GENRANK_API_KEY: ${{ secrets.GENRANK_API_KEY }}` 시크릿으로 `npm run collect`
3. `npm run build:data` → `npm run build:pages` → `npm test`
4. 바뀐 `data/`, `index.html`, `*/index.html`, `robots.txt`, `sitemap.xml`을 커밋하고 `main`에 푸시 → GitHub Pages 자동 배포

시크릿 값은 저장소에 저장되지 않고 Actions 실행 환경에만 주입됩니다. 시크릿은 저장소 Settings → Secrets and variables → Actions에서 `GENRANK_API_KEY`라는 이름으로 설정합니다.

## 집계 파일의 숫자

- `index.json`의 `overall`: 여섯 업종을 합친 통합 표본. 모든 업종에 공통으로 있는 표현만 담습니다. 업종별 수치와 나란히 비교하지 않습니다.
- 한 답변이 여러 표현에 함께 세어지므로 표현끼리 숫자를 더하지 않습니다.
- `sample.answers`: 비교한 답변 수. 질문 하나에 AI 여섯 곳의 답변이 하나씩 있습니다.
- `expressions[].answers`: 그 표현이 한 번이라도 나온 답변 수
- `kind`: `style`은 꾸밈말, `feature`는 규모·방식처럼 사실로 확인할 수 있는 서비스 특징
- `variants`: 그 표현으로 묶어 센 실제 말(많이 나온 순, 최대 네 개). 서로 다른 말을 묶지 않았으면 빈 배열
- `national`: 전국 질문의 답변만 센 수. 카페는 프랜차이즈 질문이 많아 지역 질문과 성격이 다릅니다.
- `regions`: 답변이 30건 이상인 시·도만 있습니다.
- `questions`: 그 표현이 많이 나온 질문 세 개(첫 두 개를 화면에 링크로 보여 줍니다)
- `clues` (선택): 같은 AI 답변에서 그 표현과 **함께 관찰된** 구체적 단어와 그 단어가 나온 답변 수(`[{ "text": "창가", "answers": 28 }]`). 집계가 없는 표현에는 이 필드가 없으며, 화면은 수치를 지어내지 않고 아무것도 표시하지 않습니다. `scripts/build-data.mjs`는 아직 이 필드를 만들지 않습니다.

이 수는 비교 표본에서 관찰된 빈도입니다. 실제 가게 소개글에 흔하다는 뜻이 아니고, 적게 나왔다고 그 가게만의 특징이라는 뜻도 아닙니다. AI 추천이나 검색 노출을 보장하지 않습니다.

## 테스트

`test/match.test.js`, `test/tiers.test.js`, `test/history.test.js`, `test/pages.test.js`가 표현 탐지, 세 갈래 분류·교정 메모·탐지 개수, 전후 비교·원문 스냅샷, 저장·히스토리, 업종별 정적 페이지(제목·설명·발견 수치·세 갈래 표시·canonical·내부 링크)를 확인합니다.

출처: GenRank.com. 표현을 고르고 센 것은 이 프로젝트이며 GenRank.com의 분석이 아닙니다.
