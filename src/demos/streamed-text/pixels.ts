import type { Tuning } from "./settings";

const particleLifetime = 240;

export function createPixelPainter(canvas: HTMLCanvasElement, output: HTMLElement, tuning: Tuning) {
  const layer = canvas.getContext("2d");
  const mask = document.createElement("canvas");
  const maskContext = mask.getContext("2d", { willReadFrequently: true });

  if (!layer || !maskContext) {
    return undefined;
  }

  const style = getComputedStyle(output);
  const fontSize = Number.parseFloat(style.fontSize);
  const fontFamily = style.fontFamily;
  const fontWeight = style.fontWeight;
  const patterns = new Map<string, [number, number][]>();
  canvas.style.opacity = String(tuning.tone / 100);

  function clear() {
    layer!.clearRect(0, 0, canvas.width, canvas.height);
  }

  function frame() {
    const bounds = canvas.getBoundingClientRect();
    const density = devicePixelRatio;
    const width = Math.round(bounds.width * density);
    const height = Math.round(bounds.height * density);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    clear();
    layer!.fillStyle = getComputedStyle(output).color;

    return (node: HTMLElement, glyph: string, index: number, age: number, fine: boolean) => {
      const rect = node.getBoundingClientRect();
      const size = Math.max(
        2,
        Math.round(((tuning.pixel * fontSize) / 16) * density * (fine ? 0.5 : 1)),
      );
      const factor = density / size;
      const columns = Math.max(1, Math.ceil(rect.width * factor));
      const rows = Math.max(1, Math.ceil(rect.height * factor));
      const key = `${size}:${columns}:${rows}:${glyph}`;
      let blocks = patterns.get(key);

      if (!blocks) {
        mask.width = columns;
        mask.height = rows;
        const raster = maskContext!;
        raster.font = `${fontWeight} ${fontSize * factor}px ${fontFamily}`;
        const { fontBoundingBoxAscent, fontBoundingBoxDescent } = raster.measureText(glyph);
        const baseline = (rows + fontBoundingBoxAscent - fontBoundingBoxDescent) / 2;
        raster.fillText(glyph, 0, baseline);
        const { data } = raster.getImageData(0, 0, columns, rows);
        blocks = [];
        for (let position = 0; position < data.length / 4; position += 1) {
          if (data[position * 4 + 3] > 105) {
            blocks.push([position % columns, Math.floor(position / columns)]);
          }
        }
        patterns.set(key, blocks);
      }

      if (!blocks.length) {
        return false;
      }

      const left = Math.round((rect.left - bounds.left) * density);
      const top = Math.round((rect.top - bounds.top) * density);
      for (const [column, row] of blocks) {
        layer!.fillRect(left + column * size, top + row * size, size, size);
      }

      if (age < particleLifetime && !fine) {
        const progress = age / particleLifetime;
        const drift = 1 - (1 - progress) ** 3;
        const particleSize = progress < 0.55 ? size : Math.max(1, Math.round(size / 2));
        for (let particle = 0; particle < tuning.particles; particle += 1) {
          const [column, row] = blocks[(index * 31 + particle * 23) % blocks.length];
          const horizontal = (2 + ((index + particle) % 4)) * drift;
          const vertical = (1 + ((index + particle * 2) % 3)) * drift;
          layer!.fillRect(
            left + Math.round((column - horizontal) * size),
            top + Math.round((row - vertical) * size),
            particleSize,
            particleSize,
          );
        }
      }

      return true;
    };
  }

  return { clear, frame };
}
