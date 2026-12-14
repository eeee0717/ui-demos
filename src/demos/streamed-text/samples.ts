import { splitGraphemes } from "./units";

export const samples = {
  en: {
    prompt: "Open a short story set on the last train home.",
    response:
      "The last train was already moving when Mara noticed the empty seat beside her was warm. " +
      "Beyond the window, rain turned the city into long ribbons of light. " +
      "She unfolded the note someone had slipped beneath her glove: Get off at the station that doesn’t exist.",
  },
  zh: {
    prompt: "给我写一个发生在末班列车上的故事开头。",
    response:
      "末班列车驶出站台时，林澈才发现身旁的空座还带着余温。" +
      "车窗外，雨把城市的灯光拖成细长的线。她摊开压在手套下的纸条，上面只写了一句话：" +
      "在不存在的那一站下车。",
  },
};

const burstSizes = [13, 6, 26, 18, 11, 32, 9];
const gaps = [430, 55, 270, 110, 520, 75, 180];

export function simulateChunks(text: string) {
  const characters = splitGraphemes(text);
  const scale = text.length > 85 && !/\s/u.test(text) ? 0.57 : 1;
  const chunks = [];
  let offset = 0;
  let time = 870;

  for (let index = 0; offset < characters.length; index += 1) {
    const end = offset + Math.max(1, Math.round(burstSizes[index % burstSizes.length] * scale));
    chunks.push({ at: time, text: characters.slice(offset, end).join("") });
    offset = end;
    time += gaps[index % gaps.length];
  }

  return chunks;
}
