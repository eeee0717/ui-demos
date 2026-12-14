import { expect, test } from "bun:test";
import { simulateChunks } from "../src/demos/streamed-text/samples";
import type { Unit } from "../src/demos/streamed-text/settings";
import { readUnits, splitGraphemes } from "../src/demos/streamed-text/units";

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const fixtures = [
  "",
  "a \r\n b",
  "one  two",
  "你好！下一句。",
  "👩🏽‍💻 e\u0301 🇨🇳",
  "A.\r\nB.\u0301 C",
];
const alphabet = ["a", "Z", "3", " ", "\t", "\r", "\n", "你", "。", "」", "👩🏽‍💻", "e\u0301"];
const units: Unit[] = ["letter", "word", "phrase"];

function* responses() {
  yield* fixtures;
  for (let seed = 1; seed <= 256; seed += 1) {
    let state = seed;
    let response = "";
    for (let index = 0; index < seed % 61; index += 1) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      response += alphabet[(state >>> 16) % alphabet.length];
    }
    yield response;
  }
}

test("mock chunk deadlines strictly increase and deliver every grapheme once", () => {
  for (const response of responses()) {
    const expected = Array.from(segmenter.segment(response), ({ segment }) => segment);
    expect(splitGraphemes(response)).toEqual(expected);
    const chunks = simulateChunks(response);
    expect(chunks.map(({ text }) => text).join("")).toBe(response);
    expect(chunks.flatMap(({ text }) => splitGraphemes(text))).toEqual(expected);
    for (const [index, chunk] of chunks.entries()) {
      expect(chunk.text.length).toBeGreaterThan(0);
      expect(chunk.at).toBeGreaterThan(index ? chunks[index - 1].at : 0);
    }
  }
});

test("presentation units do not change when transport boundaries move", () => {
  for (const response of responses()) {
    const graphemes = Array.from(segmenter.segment(response), ({ segment }) => segment);
    for (const unit of units) {
      const expected = readUnits(response, true, unit).units;
      expect(expected.join("")).toBe(response);
      expect(
        expected.flatMap((text) => Array.from(segmenter.segment(text), ({ segment }) => segment)),
        `${unit}, grapheme boundaries, ${JSON.stringify(response)}`,
      ).toEqual(graphemes);
      for (const batchSize of [1, 2, 5, 11]) {
        const emitted: string[] = [];
        let pending = "";
        for (let offset = 0; offset < graphemes.length; offset += batchSize) {
          const received = graphemes.slice(offset, offset + batchSize).join("");
          const result = readUnits(pending + received, false, unit);
          expect(result.units.join("") + result.pending).toBe(pending + received);
          emitted.push(...result.units);
          pending = result.pending;
        }
        emitted.push(...readUnits(pending, true, unit).units);
        expect(emitted, `${unit}, batch ${batchSize}, ${JSON.stringify(response)}`).toEqual(
          expected,
        );
      }
    }
  }
});
