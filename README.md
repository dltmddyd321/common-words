# 다들 하는 말

가게 소개글을 붙여넣으면, 같은 업종을 추천한 AI 답변에 자주 나온 표현을 짚어 몇 건에 나왔는지 보여 줍니다.

사이트: https://dltmddyd321.github.io/common-words/

## 구조

- `data/index.json`: 업종 목록. `data/{업종}.json`: 표현별 집계(많이 나온 순)
- `src/match.js`: `findExpressions(소개글, data.expressions)`가 글에서 표현의 자리를 돌려줍니다. 브라우저에서 그대로 불러 씁니다.
- `src/expressions.js`: 사람이 고른 표현 목록
- `scripts/collect.mjs`, `scripts/build-data.mjs`: 답변 수집과 집계

## 집계 파일의 숫자

- `index.json`의 `overall`: 여섯 업종을 합친 통합 표본. 모든 업종에 공통으로 있는 표현만 담습니다. 업종별 수치와 나란히 비교하지 않습니다.
- 한 답변이 여러 표현에 함께 세어지므로 표현끼리 숫자를 더하지 않습니다.
- `sample.answers`: 비교한 답변 수. 질문 하나에 AI 여섯 곳의 답변이 하나씩 있습니다.
- `expressions[].answers`: 그 표현이 한 번이라도 나온 답변 수
- `kind`: `style`은 꾸밈말, `feature`는 규모·방식처럼 사실로 확인할 수 있는 서비스 특징
- `variants`: 그 표현으로 묶어 센 실제 말(많이 나온 순, 최대 네 개). 서로 다른 말을 묶지 않았으면 빈 배열
- `national`: 전국 질문의 답변만 센 수. 카페는 프랜차이즈 질문이 많아 지역 질문과 성격이 다릅니다.
- `regions`: 답변이 30건 이상인 시·도만 있습니다.
- `questions`: 그 표현이 많이 나온 질문 세 개

AI가 되묻는 문장, 정확성 안내 문장, 링크 주소는 모든 표현에서 똑같이 제외했습니다(`src/answer-text.js`). 이 수는 비교 표본에서 관찰된 빈도입니다. 실제 가게 소개글에 흔하다는 뜻이 아니고, 적게 나왔다고 그 가게만의 특징이라는 뜻도 아닙니다.

## 실행

Node.js 22 이상이 필요하고 설치할 패키지는 없습니다.

```
GENRANK_API_KEY=... npm run collect   # 답변 원문을 raw/에 저장(약 450건 할당량 사용)
npm run build:data
npm test
```

`raw/`에는 답변 원문이 있으므로 커밋하거나 배포하지 않습니다.

출처: GenRank.com. 표현을 고르고 센 것은 이 프로젝트이며 GenRank.com의 분석이 아닙니다.
