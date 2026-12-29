/**
 * 소개글에서 표현이 나온 자리를 찾는다. 글은 이 함수 밖으로 나가지 않는다.
 * @param {string} text 소개글
 * @param {{id: string, label: string, pattern: string}[]} expressions 업종 JSON의 expressions
 * @returns {{start: number, end: number, text: string, expression: object}[]} 앞에서부터, 서로 겹치지 않게
 */
export function findExpressions(text, expressions) {
  const hits = expressions
    .flatMap((expression) =>
      [...text.matchAll(new RegExp(expression.pattern, "g"))].map((match) => ({
        start: match.index,
        end: match.index + match[0].trimEnd().length,
        expression,
      })),
    )
    .toSorted((a, b) => a.start - b.start || b.end - a.end)
    .reduce((kept, hit) => (kept.length && hit.start < kept.at(-1).end ? kept : [...kept, hit]), []);

  // "신선"만 잡히면 "한"이 떨어져 보이므로 낱말 끝까지 넓힌다. 붙여 쓴 다음 표현은 넘지 않는다.
  return hits.map((hit, index) => {
    const wordEnd = hit.end + text.slice(hit.end).match(/^[가-힣]*/)[0].length;
    const end = Math.min(wordEnd, hits[index + 1]?.start ?? wordEnd);
    return { ...hit, end, text: text.slice(hit.start, end) };
  });
}
