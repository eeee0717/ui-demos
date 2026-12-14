import type { Unit } from "./settings";

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const whitespace = /^\s+$/u;
const cjk = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const closingPunctuation = /^[\p{Pe}\p{Pf}、。，！？；：,.!?;:…]/u;

export function splitGraphemes(text: string) {
  if (!/[^ -~\t\r\n]/u.test(text) && !text.includes("\r\n")) {
    return text.split("");
  }
  return Array.from(graphemes.segment(text), ({ segment }) => segment);
}

function readPhrases(source: string, flush: boolean) {
  const units: string[] = [];
  const boundary = /(?:[,.;:!?，。；：！？]+[\p{Pe}\p{Pf}"']*|(?:\r?\n)+)(?:(?!\r\n)[^\S\n])*/gu;
  const segments = graphemes.segment(source);
  let from = 0;

  for (const match of source.matchAll(boundary)) {
    const last = segments.containing(match.index + match[0].length - 1)!;
    const end = last.index + last.segment.length;
    if (end <= from) {
      continue;
    }
    if (end === source.length && !flush) {
      break;
    }
    units.push(source.slice(from, end));
    from = end;
  }

  const remaining = source.slice(from);
  if (flush && remaining) {
    units.push(remaining);
  }
  return { units, pending: flush ? "" : remaining };
}

export function readUnits(source: string, flush: boolean, unit: Unit = "word") {
  if (unit === "phrase") {
    return readPhrases(source, flush);
  }
  if (unit === "letter") {
    const units = splitGraphemes(source);
    return { units, pending: flush ? "" : (units.pop() ?? "") };
  }

  const units: string[] = [];
  let text = "";
  let isCjk = false;
  let hasSpace = false;

  for (const { segment } of graphemes.segment(source)) {
    if (whitespace.test(segment)) {
      text += segment;
      hasSpace = true;
      continue;
    }

    const nextIsCjk = cjk.test(segment);

    if (text && (hasSpace || nextIsCjk || (isCjk && !closingPunctuation.test(segment)))) {
      units.push(text);
      text = "";
    }

    if (!text) {
      isCjk = nextIsCjk;
    }

    text += segment;
    hasSpace = false;
  }

  if (flush && text) {
    units.push(text);
  }

  return { units, pending: flush ? "" : text };
}
