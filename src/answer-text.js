// AI가 가게를 소개한 말이 아니라 되묻거나 양해를 구하는 문장. "분위기가 맞는 곳으로 추천해 드릴게요"를 세지 않으려고 뺀다.
const CHATTER = /알려\s?주시면|알려\s?주세요|말씀해|추천해\s?드릴|좁혀|가시나요|원하시나요|찾으시나요|싶으신가요|정확하지 않은|에 따라 (?:분위기|어울리)/;
const URL = /\(?\[?https?:\/\/[^\s)\]]+[)\]]*/g;

/** 답변 원문에서 주소와 대화용 문장을 뺀 글을 돌려준다. */
export function descriptiveText(answer) {
  return answer
    .replace(URL, " ")
    .split(/\n|(?<=[.!?])\s+/)
    .filter((sentence) => !CHATTER.test(sentence))
    .join("\n");
}
