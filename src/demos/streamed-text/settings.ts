export const labels = {
  soft: "Soft edge",
  decode: "Decode",
  pixel: "Pixel trail",
  blur: "Blur in",
  rise: "Rise",
};

export type Effect = keyof typeof labels;
export type Unit = "letter" | "word" | "phrase";
export const effectIds = Object.keys(labels) as Effect[];

const values = {
  speed: 110,
  edge: 18,
  tint: 85,
  hue: 140,
  tail: 7,
  flicker: 55,
  strength: 55,
  width: 8,
  pixel: 3,
  tone: 45,
  particles: 2,
  duration: 400,
  blur: 1.5,
  distance: 2,
};

export type Setting = keyof typeof values;
export type Tuning = typeof values & { unit: Unit };

export const defaults: Record<Effect, Tuning> = {
  soft: { ...values, unit: "letter" },
  decode: { ...values, unit: "letter" },
  pixel: { ...values, unit: "letter" },
  blur: { ...values, unit: "word" },
  rise: { ...values, unit: "phrase", duration: 500 },
};

export const descriptions: Record<Effect, string> = {
  soft: "前缘带一点渐变，随着后续文字出现，慢慢回到正文色。",
  decode: "最前方的字短暂闪过替代字符，再清晰地落定。",
  pixel: "新出现的字先铺成像素块，再变细、变清晰。",
  blur: "文字原地淡入，模糊先消退，透明度随后落定。",
  rise: "文字轻轻向上浮入，同时淡入并变清晰。",
};

export const sliders: Record<Effect, Setting[]> = {
  soft: ["edge", "tint", "hue"],
  decode: ["tail", "flicker", "strength"],
  pixel: ["width", "pixel", "tone", "particles"],
  blur: ["duration", "blur"],
  rise: ["duration", "distance"],
};

type Slider = { label: string; min: number; max: number; suffix: string; step?: number };

export const sliderConfig: Record<Setting, Slider> = {
  speed: { label: "速度", min: 20, max: 300, suffix: " 字符/秒" },
  edge: { label: "前缘", min: 2, max: 40, suffix: " 字符" },
  tint: { label: "染色", min: 0, max: 100, suffix: "%" },
  hue: { label: "色相范围", min: 0, max: 240, suffix: "°" },
  tail: { label: "替代范围", min: 2, max: 30, suffix: " 字符" },
  flicker: { label: "闪烁间隔", min: 20, max: 200, suffix: " ms" },
  strength: { label: "强度", min: 10, max: 100, suffix: "%" },
  width: { label: "像素范围", min: 1, max: 12, suffix: " 字符" },
  pixel: { label: "像素尺寸", min: 1, max: 5, suffix: " px", step: 0.5 },
  tone: { label: "不透明度", min: 10, max: 100, suffix: "%" },
  particles: { label: "颗粒数", min: 0, max: 8, suffix: " 个" },
  duration: { label: "时长", min: 100, max: 1200, suffix: " ms", step: 10 },
  blur: { label: "模糊", min: 0, max: 8, suffix: " px", step: 0.5 },
  distance: { label: "上浮", min: 0, max: 10, suffix: " px", step: 0.5 },
};
