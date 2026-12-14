import { createPixelPainter } from "./pixels";
import type { Effect, Tuning } from "./settings";
import { splitGraphemes } from "./units";

const accentHue = 155;

function accentColor(hue: number) {
  return `light-dark(oklch(0.55 0.17 ${hue}), oklch(0.82 0.16 ${hue}))`;
}

export function createReveal(
  output: HTMLDivElement,
  pixels: HTMLCanvasElement,
  effect: Effect,
  tuning: Tuning,
  reduced: boolean,
) {
  const timed = reduced || effect === "blur" || effect === "rise";
  const renderer =
    effect === "pixel" && !reduced ? createPixelPainter(pixels, output, tuning) : undefined;
  const live: {
    node: HTMLSpanElement;
    text: string;
    at: number;
    position: number;
    ghost?: HTMLSpanElement;
  }[] = [];
  let front = 0;
  let paintedFront = -1;

  output.style.setProperty("--reveal-duration", `${tuning.duration}ms`);
  output.style.setProperty("--reveal-blur-time", `${tuning.duration * 0.6}ms`);
  output.style.setProperty("--reveal-blur", `${(effect === "rise" ? 1 : tuning.blur) / 16}em`);
  output.style.setProperty("--reveal-rise", `${tuning.distance / 16}em`);

  function insert(fragment: DocumentFragment, unit: string, now: number) {
    const content = timed ? unit.trimEnd() : unit;
    const pieces = timed
      ? [content, unit.slice(content.length)]
      : tuning.unit === "letter"
        ? [unit]
        : splitGraphemes(unit);
    for (const text of pieces) {
      if (!text) {
        continue;
      }

      if (/^\s+$/u.test(text)) {
        fragment.append(text);
        continue;
      }

      const node = document.createElement("span");
      node.className = timed
        ? `stream-reveal stream-reveal-${reduced ? "reduced" : effect}`
        : "stream-glyph";
      node.textContent = text;
      fragment.append(node);

      let ghost: HTMLSpanElement | undefined;
      if (effect === "decode" && !reduced) {
        ghost = document.createElement("span");
        ghost.className = "stream-ghost";
        ghost.setAttribute("aria-hidden", "true");
        node.append(ghost);
      }

      live.push({ node, text, at: now, position: ++front, ghost });
    }
  }

  function settle() {
    for (const { node, text } of live) {
      node.replaceWith(text);
    }
    live.length = 0;
    renderer?.clear();
  }

  function paint(now: number, doneAt: number) {
    const currentFront =
      front + (Number.isFinite(doneAt) ? ((now - doneAt) * tuning.speed) / 1000 : 0);
    if (!timed && effect === "soft" && currentFront === paintedFront) {
      return live.length > 0;
    }
    paintedFront = currentFront;
    const drawPixel = renderer?.frame();

    for (let index = live.length - 1; index >= 0; index -= 1) {
      const { node, text, at, position, ghost } = live[index];
      const age = now - at;
      const distance = currentFront - position + 0.5;
      let keep = false;

      if (timed) {
        keep = age < (reduced ? 150 : tuning.duration);
      } else if (effect === "soft") {
        const progress = Math.min(1, distance / (2.4 * tuning.edge));
        const mix = tuning.tint * (1 - progress ** 2);
        const hue = accentHue + tuning.hue * (0.5 - progress);
        node.style.opacity = String(Math.min(1, distance / tuning.edge));
        node.style.color = `color-mix(in oklab, ${accentColor(hue)} ${mix}%, var(--stream-ink))`;
        keep = progress < 1;
      } else if (effect === "decode" && ghost && distance < tuning.tail) {
        const progress = distance / tuning.tail;
        const set = /^\p{Script=Han}/u.test(text)
          ? "雾光舟云山月川灯"
          : /^[ijlft!.,:;|1]$/u.test(text)
            ? "il1!:;|."
            : "A64Z83kF2R9y0x";
        const hash =
          Math.imul(position + 13, 1597334677) ^
          Math.imul(Math.floor(age / tuning.flicker) + 5, 2654435761);
        ghost.textContent = set[(hash >>> 0) % set.length];
        ghost.style.color = accentColor(accentHue + 120 * (0.5 - progress));
        ghost.style.opacity = String((tuning.strength / 100) * (0.55 + 0.45 * progress));
        node.style.color = "transparent";
        keep = true;
      } else if (
        effect === "pixel" &&
        drawPixel &&
        distance < tuning.width + Math.ceil(tuning.width / 2)
      ) {
        const drawn = drawPixel(node, text, position, age, distance >= tuning.width);
        node.style.color = drawn ? "transparent" : "";
        keep = true;
      }

      if (!keep) {
        node.replaceWith(text);
        live.splice(index, 1);
      }
    }

    return live.length > 0;
  }

  return { insert, paint, settle };
}
