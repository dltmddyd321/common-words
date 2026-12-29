/**
 * 소개글에서 찾은 표현을 세 갈래로 나눈다.
 *
 * ① concretize (구체화하기): 자주 쓰이는 모호한 꾸밈말.
 *    손님이 직접 확인할 수 있는 특징으로 바꾸도록 안내한다.
 * ② cut (덜어내기): 근거 없이 누구나 쓸 수 있는 공허한 단정·인사말.
 *    같은 업종 AI 답변에서도 드물게 관찰된다. 근거가 없으면 빼거나 사실로 바꾸도록 안내한다.
 * ③ keep (살리고 보강하기): 규모·방식처럼 사실로 확인할 수 있는 서비스 특징(kind === "feature").
 *    이미 구체적이므로 숫자와 조건을 더하도록 안내한다.
 */
export const TIER_ORDER = ["concretize", "cut", "keep"];

export const TIERS = {
  concretize: {
    id: "concretize",
    number: "①",
    label: "구체화하기",
    tagline: "뜻이 넓은 꾸밈말 — 손님이 직접 확인할 수 있는 특징으로",
  },
  cut: {
    id: "cut",
    number: "②",
    label: "덜어내기",
    tagline: "근거 없이 누구나 쓸 수 있는 단정·인사말 — 빼거나 사실로",
  },
  keep: {
    id: "keep",
    number: "③",
    label: "살리고 보강하기",
    tagline: "사실로 확인되는 서비스 특징 — 숫자와 조건을 더해",
  },
};

// "최고의", "최선을 다하는"처럼 근거 없이 어느 가게에나 붙일 수 있는 공허한 단정·인사말.
// 데이터에서도 드물게 관찰되는 표현들이며, 표현 목록(src/expressions.js)의 id로 고른다.
export const HOLLOW_CLAIMS = new Set([
  "best", // 최고의
  "devoted", // 최선을 다하는
  "everyone", // 누구나 좋아하는
  "satisfying", // 만족스러운
  "heart", // 마음을 전하는
  "memorable", // 오래 기억될
  "precious", // 소중한 순간
  "taste", // 취향 저격
  "healthy-change", // 건강한 변화
  "life-shot", // 인생샷
  "life-hair", // 인생 헤어
]);

const CUT_MEMO =
  "이 표현만으로는 가게의 실제 강점이 드러나지 않아요. 근거가 없다면 빼거나 사실로 바꿔 보세요. " +
  "(공식 수상·인증처럼 근거가 있으면 유지)";

const CONCRETIZE_MEMO_DEFAULT =
  "이 표현이 가리키는 특징을 손님이 직접 확인할 수 있는 말(재료·시간·가격·공간·음악 등)로 적어 보세요.";

const CONCRETIZE_MEMOS = {
  mood: "어떤 분위기인가요? 손님이 직접 확인할 수 있는 특징을 적어 보세요.",
  emotional: "어떤 감성인가요? 손님이 직접 확인할 수 있는 특징을 적어 보세요.",
  various: "무엇이 다양한가요? 개수나 종류를 손님이 확인할 수 있게 적어 보세요.",
  popular: "어떤 점이 인기인가요? 대표 메뉴·시간대·리뷰 수처럼 확인 가능한 사실을 적어 보세요.",
  famous: "무엇으로 유명한가요? 방송·수상·경력처럼 확인 가능한 근거가 있다면 함께 적어 보세요.",
  clean: "어디가 깔끔한가요? 위생·정리처럼 손님이 확인할 수 있는 특징을 적어 보세요.",
  quiet: "얼마나 조용한가요? 좌석 간격·음악·시간대처럼 확인 가능한 특징을 적어 보세요.",
  value: "얼마나 합리적인가요? 가격이나 구성처럼 숫자로 확인되는 사실을 적어 보세요.",
  reasonable: "얼마나 합리적인가요? 가격이나 구성처럼 숫자로 확인되는 사실을 적어 보세요.",
  quality: "무엇이 좋은 품질인지 재료·원산지·공정처럼 확인 가능한 사실을 적어 보세요.",
  kind: "어떻게 친절한가요? 손님이 경험할 수 있는 구체적인 응대나 서비스를 적어 보세요.",
  special: "무엇이 특별한가요? 다른 곳과 다른 점을 확인 가능한 사실로 적어 보세요.",
  cozy: "어떤 점이 아늑한가요? 조명·좌석·음악처럼 손님이 확인할 수 있는 특징을 적어 보세요.",
  comfortable: "어떤 점이 편안한가요? 좌석·간격·시간 제한처럼 손님이 확인할 수 있는 특징을 적어 보세요.",
  pleasant: "어떤 점이 쾌적한가요? 환기·청결·좌석 간격처럼 손님이 확인할 수 있는 특징을 적어 보세요.",
  trendy: "어떤 점이 트렌디한가요? 인테리어·메뉴·음악처럼 확인 가능한 특징을 적어 보세요.",
  unique: "무엇이 독특한가요? 다른 곳과 다른 점을 구체적인 사실로 적어 보세요.",
  relaxed: "어떤 점이 여유로운가요? 좌석·시간 제한·음악처럼 확인 가능한 특징을 적어 보세요.",
  calm: "어떤 점이 차분한가요? 조명·음악·좌석처럼 확인 가능한 특징을 적어 보세요.",
  sophisticated: "어떤 점이 세련된가요? 인테리어·디자인·구성처럼 확인 가능한 특징을 적어 보세요.",
  natural: "어떤 점이 자연스러운가요? 시술 방식·기법처럼 확인 가능한 특징을 적어 보세요.",
  professional: "어떤 점이 전문적인가요? 자격·경력·장비처럼 확인 가능한 사실을 적어 보세요.",
  systematic: "어떻게 체계적인가요? 과정·단계·소요 시간처럼 확인 가능한 사실을 적어 보세요.",
  attentive: "어떻게 세심한가요? 손님이 경험할 수 있는 구체적인 응대나 절차를 적어 보세요.",
  meticulous: "어떻게 꼼꼼한가요? 과정·확인 절차처럼 손님이 확인할 수 있는 특징을 적어 보세요.",
  private: "어떻게 프라이빗한가요? 독립 공간·칸막이·예약 방식처럼 확인 가능한 특징을 적어 보세요.",
  sincere: "정성이 어떻게 드러나나요? 재료·공정·준비 과정처럼 확인 가능한 사실을 적어 보세요.",
  healing: "어떤 점이 힐링인가요? 공간·음악·시간처럼 손님이 확인할 수 있는 특징을 적어 보세요.",
  fresh: "신선함을 어떻게 확인할 수 있나요? 입고 주기·원산지·당일 제조처럼 적어 보세요.",
  view: "어떤 풍경이 보이나요? 창가·테라스·층수처럼 확인 가능한 특징을 적어 보세요.",
  'open-view': "어떤 풍경이 보이나요? 창·테라스·층수처럼 확인 가능한 특징을 적어 보세요.",
  deep: "어떤 재료로 그 맛이 나는지 적어 보세요.",
  rich: "어떤 재료·조리법으로 진한 맛이 나는지 적어 보세요.",
  hearty: "어떤 구성·양으로 든든한지 숫자와 함께 적어 보세요.",
  generous: "얼마나 푸짐한지 양·인분·구성으로 적어 보세요.",
  neat: "어떤 점이 정갈한지 상차림·그릇·재료로 적어 보세요.",
  handmade: "무엇을 직접 만드는지(도우·소스·빵 등) 적어 보세요.",
  homemade: "어떤 메뉴·반찬이 집밥 스타일인지 구체적으로 적어 보세요.",
  'hand-taste': "어떤 조리법·비법으로 그 손맛이 나는지 적어 보세요.",
  'face-shape': "얼굴형별로 어떤 시술을 권하는지 구체적으로 적어 보세요.",
  skill: "어떤 자격·경력·수상으로 실력을 확인할 수 있는지 적어 보세요.",
  detail: "어떤 디테일을 챙기는지 구체적인 예를 적어 보세요.",
  delicate: "어떤 부분이 섬세한지 구체적인 예를 적어 보세요.",
  pretty: "어떤 색·디자인이 예쁜지 구체적으로 적어 보세요.",
  daily: "데일리로 어떤 디자인을 추천하는지 예를 적어 보세요.",
  stylish: "어떤 점이 감각적인지 꽃·색·구성으로 구체적으로 적어 보세요.",
  'special-day': "어떤 날에 어떤 꽃을 추천하는지 구체적으로 적어 보세요.",
  'body-mind': "몸과 마음에 어떤 변화가 있는지 구체적으로 적어 보세요.",
  'for-me': "나에게 맞추는 기준(체형·목표·시간)이 무엇인지 적어 보세요.",
  'right-posture': "어떤 자세를 어떻게 잡아 주는지 구체적으로 적어 보세요.",
  steady: "어떻게 꾸준히 이어 가는지(기간·횟수·관리) 적어 보세요.",
  'taste-fit': "어떤 취향·상황에 맞추는지 구체적으로 적어 보세요.",
};

const KEEP_MEMO_DEFAULT =
  "이미 구체적인 특징이에요. 좌석 수·대상·시간·예약 조건처럼 확인 가능한 숫자와 사실을 더해 보세요.";

const KEEP_MEMOS = {
  'one-on-one': "이미 구체적인 특징이에요. 대상(초보·재활), 시간·횟수(60분·주 2회), 예약 조건처럼 확인 가능한 숫자를 더해 보세요.",
  large: "규모를 숫자로 보여 주세요. 좌석 수·층수·평수처럼 확인 가능한 숫자를 더해 보세요.",
  spacious: "이미 구체적인 특징이에요. 좌석 수·테이블 수·평수처럼 확인 가능한 숫자를 더해 보세요.",
  signature: "대표 메뉴 이름과 가격, 왜 대표인지 한 줄을 더해 보세요.",
  photo: "어떤 사진을 어디서 찍을 수 있는지 구체적으로 적어 보세요.",
  handmade: "무엇을 직접 만드는지(도우·소스·빵 등) 적어 보세요.",
  authentic: "전통 방식·창업 연도·가족 운영처럼 확인 가능한 사실을 더해 보세요.",
  seasonal: "어떤 제철 재료를 언제 쓰는지 적어 보세요.",
  'old-shop': "개업 연도나 이어 온 이야기처럼 확인 가능한 사실을 더해 보세요.",
  'face-shape': "얼굴형별로 어떤 시술을 권하는지 구체적으로 적어 보세요.",
  experienced: "경력 연수나 자격·수상처럼 확인 가능한 숫자를 더해 보세요.",
  damage: "손상 최소화를 위해 쓰는 약제·기법을 구체적으로 적어 보세요.",
  lasting: "유지 기간(2~3주 등)이나 보완 조건을 숫자로 적어 보세요.",
  monthly: "이달의 아트 가격과 바뀌는 시기를 적어 보세요.",
  glam: "어떤 디자인·파츠로 화려한지 구체적으로 적어 보세요.",
  simple: "어떤 디자인이 심플한지 예를 들어 적어 보세요.",
  body: "어떤 동작·기구로 교정하는지 적어 보세요.",
  'small-group': "한 반 정원(최대 몇 명)과 수업 시간을 숫자로 적어 보세요.",
  beginner: "초보자를 위한 첫 수업·준비물·난이도를 적어 보세요.",
  latest: "어떤 기구·시설인지 이름과 도입 시기를 적어 보세요.",
  fresh: "신선함을 어떻게 확인할 수 있는지(입고 주기·원산지·당일 제조) 적어 보세요.",
  abundant: "꽃송이 수·크기·구성처럼 확인 가능한 숫자를 더해 보세요.",
  colour: "어떤 색감인지 구체적인 색이나 꽃 종류로 적어 보세요.",
};

/** 표현이 속한 갈래(concretize | cut | keep) */
export function tierOf(expression) {
  if (expression.kind === "feature") return "keep";
  if (HOLLOW_CLAIMS.has(expression.id)) return "cut";
  return "concretize";
}

/** 표현에 맞는 교정 한 줄 안내 */
export function memoFor(expression) {
  const tier = tierOf(expression);
  if (tier === "cut") return CUT_MEMO;
  if (tier === "keep") return KEEP_MEMOS[expression.id] ?? KEEP_MEMO_DEFAULT;
  return CONCRETIZE_MEMOS[expression.id] ?? CONCRETIZE_MEMO_DEFAULT;
}

/**
 * 데이터에 "같은 답변에서 함께 관찰된 단서 단어"가 있을 때만 꺼낸다.
 * 지어낸 수치를 쓰지 않도록, 수치가 정수인 항목만 통과시키고 없으면 빈 배열이다.
 * @param {{clues?: {text?: unknown, answers?: unknown}[]}} expression
 * @returns {{text: string, answers: number}[]}
 */
export function cluesOf(expression) {
  if (!Array.isArray(expression.clues)) return [];
  return expression.clues.flatMap((clue) => {
    if (!clue || typeof clue.text !== "string" || !clue.text.trim()) return [];
    if (!Number.isInteger(clue.answers) || clue.answers <= 0) return [];
    return [{ text: clue.text.trim(), answers: clue.answers }];
  });
}

/**
 * 탐지된 자리(hit)들을 갈래별로 센다. 글자에 나온 횟수 그대로다.
 * @param {{expression: object}[]} hits
 * @returns {{concretize: number, cut: number, keep: number}}
 */
export function countTiers(hits) {
  const counts = { concretize: 0, cut: 0, keep: 0 };
  for (const hit of hits) counts[tierOf(hit.expression)] += 1;
  return counts;
}
