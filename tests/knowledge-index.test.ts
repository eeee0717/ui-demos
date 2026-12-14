import { expect, test } from "bun:test";
import { demoSources, indexSource } from "../src/demos/knowledge-index/native/sources";

test("index progress is monotone and reaches the exact chunk total at the deadline", () => {
  for (const source of demoSources) {
    for (const start of [0, 248.2, 896.4, 1046.4, 1346.4, 1746.4, 3600000.125]) {
      const end = start + source.duration;
      const jobs = { [source.id]: start };
      const checkpoints = [
        start - 1,
        start,
        ...Array.from({ length: 64 }, (_, step) => start + (source.duration * step) / 64),
        end - 0.000001,
        end,
        end + 1,
      ];
      let progress = 0;
      let chunks = 0;
      for (const now of checkpoints) {
        const current = indexSource(source, jobs, now);
        expect(current.status, `${source.id} at ${now} given start ${start}`).toBe(
          now < start ? "queued" : now < end ? "syncing" : "ready",
        );
        expect(current.progress).toBeGreaterThanOrEqual(progress);
        expect(current.indexed).toBeGreaterThanOrEqual(chunks);
        expect(current.indexed).toBeLessThanOrEqual(source.chunks);
        expect(Number.isInteger(current.indexed)).toBe(true);
        expect(current.progress === 1).toBe(now >= end);
        expect(current.indexed === source.chunks).toBe(now >= end);
        progress = current.progress;
        chunks = current.indexed;
      }
    }
  }
});

test("an absent or cleared job remains idle regardless of prior progress", () => {
  for (const source of demoSources) {
    const completed = indexSource(source, { [source.id]: 0 }, source.duration);
    expect(completed.indexed).toBe(source.chunks);
    for (const now of [0, 1, source.duration, 1e9]) {
      expect(indexSource(source, {}, now)).toMatchObject({
        status: "idle",
        progress: 0,
        indexed: 0,
      });
    }
  }
});
