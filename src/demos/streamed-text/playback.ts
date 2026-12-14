import { createReveal } from "./reveal";
import { createRose } from "./rose";
import { simulateChunks } from "./samples";
import type { Effect, Tuning } from "./settings";
import { readUnits, splitGraphemes } from "./units";

export type StreamPhase = "waiting" | "thinking" | "streaming" | "complete" | "stopped";

const backlogTarget = 0.4;
const drainTime = 300;
const thinkingDelay = 300;
const thinkingExit = 200;

export function playStream(
  output: HTMLDivElement,
  rose: HTMLCanvasElement,
  pixels: HTMLCanvasElement,
  text: string,
  effect: Effect,
  tuning: Tuning,
  onPhase: (phase: StreamPhase) => void,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const paintRose = createRose(rose);
  const reveal = createReveal(output, pixels, effect, tuning, reduced);
  const sample = simulateChunks(text);
  const queue: { text: string; length: number }[] = [];
  const start = performance.now();
  let previous = start;
  let frame: number;
  let chunkIndex = 0;
  let pending = "";
  let backlog = 0;
  let budget = 0;
  let rate = tuning.speed;
  let showedThinking = false;
  let canRevealAt = start;
  let drainBy = Infinity;
  let doneAt = Infinity;

  output.replaceChildren();
  onPhase("waiting");

  function cancel() {
    cancelAnimationFrame(frame);
    reveal.settle();
  }

  function stop() {
    cancel();
    output.normalize();
    onPhase("stopped");
  }

  function tick(now: number) {
    const elapsed = now - start;
    const delta = Math.min(0.05, Math.max(0, now - previous) / 1000);
    previous = now;

    if (chunkIndex === 0 && elapsed >= thinkingDelay && elapsed < sample[0].at) {
      if (!showedThinking) {
        showedThinking = true;
        onPhase("thinking");
      }
      paintRose?.((elapsed - thinkingDelay) / 1000, reduced);
    }

    const previousChunkIndex = chunkIndex;

    while (chunkIndex < sample.length && sample[chunkIndex].at <= elapsed) {
      pending += sample[chunkIndex].text;
      chunkIndex += 1;
    }

    const ended = chunkIndex === sample.length;

    if (chunkIndex !== previousChunkIndex) {
      if (previousChunkIndex === 0) {
        onPhase("streaming");
        canRevealAt = now + (showedThinking && !reduced ? thinkingExit : 0);
      }

      const available = readUnits(pending, ended, tuning.unit);
      pending = available.pending;

      for (const text of available.units) {
        const length = tuning.unit === "letter" ? 1 : splitGraphemes(text).length;
        backlog += length;
        queue.push({ text, length });
      }

      if (ended) {
        drainBy = start + sample[sample.length - 1].at + drainTime;
      }
    }

    const target = Math.max(0.4 * tuning.speed, (backlog + pending.length) / backlogTarget);
    rate += (target - rate) * Math.min(1, delta * 5);

    if (backlog > 0 && now >= canRevealAt) {
      const remainingSeconds = Math.max(0.001, (drainBy - now) / 1000);
      budget += Math.max(rate, backlog / remainingSeconds) * delta;
      const fragment = document.createDocumentFragment();

      while (queue.length && (queue[0].length <= budget || now >= drainBy)) {
        const { text, length } = queue.shift()!;
        backlog -= length;
        budget -= length;
        reveal.insert(fragment, text, now);
      }

      if (fragment.hasChildNodes()) {
        output.append(fragment);
      }
    }

    if (!backlog) {
      budget = 0;
      if (ended && !Number.isFinite(doneAt)) {
        doneAt = now;
      }
    }

    const animating = reveal.paint(now, doneAt);
    if (ended && !backlog && !animating) {
      output.normalize();
      onPhase("complete");
      return;
    }

    frame = requestAnimationFrame(tick);
  }

  frame = requestAnimationFrame(tick);
  return { cancel, stop };
}
