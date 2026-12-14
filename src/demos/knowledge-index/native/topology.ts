import type { CanvasRenderingContext2D } from "nsh";
import { accent, accentInk, palette, type DiagramPalette } from "./palette";
import type { IndexedSource, SourceId } from "./sources";

type Point = readonly [number, number];
type Curve = readonly [Point, Point, Point, Point];

const routes: Record<SourceId, Curve> = {
  docs: [
    [69, 62],
    [131, 31],
    [164, 96],
    [205, 119],
  ],
  repo: [
    [451, 62],
    [389, 34],
    [358, 92],
    [315, 119],
  ],
  help: [
    [69, 219],
    [122, 260],
    [159, 192],
    [205, 165],
  ],
  notes: [
    [451, 219],
    [395, 259],
    [358, 192],
    [315, 165],
  ],
  files: [
    [260, 255],
    [258, 232],
    [262, 213],
    [260, 192],
  ],
};

function along(curve: Curve, progress: number): Point {
  const rest = 1 - progress;
  const weights = [rest ** 3, 3 * rest ** 2 * progress, 3 * rest * progress ** 2, progress ** 3];
  return [
    curve.reduce((sum, point, index) => sum + point[0] * weights[index], 0),
    curve.reduce((sum, point, index) => sum + point[1] * weights[index], 0),
  ];
}

function trace(context: CanvasRenderingContext2D, route: Curve, from: number, to: number) {
  context.beginPath();
  context.moveTo(...along(route, from));
  const steps = Math.max(1, Math.ceil((to - from) * 36));
  for (let step = 1; step <= steps; step += 1) {
    context.lineTo(...along(route, from + ((to - from) * step) / steps));
  }
  context.stroke();
}

function node(
  context: CanvasRenderingContext2D,
  center: Point,
  color: string,
  lit: boolean,
  theme: DiagramPalette,
) {
  const [x, y] = center;
  context.beginPath();
  context.roundRect(x - 13, y - 13, 26, 26, 4);
  context.fillStyle = lit ? theme.paper : theme.idle;
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = lit ? color : theme.border;
  context.stroke();

  context.beginPath();
  context.arc(x, y, 3, 0, 2 * Math.PI);
  context.fillStyle = lit ? color : theme.muted;
  context.fill();
}

function plate(context: CanvasRenderingContext2D, centerY: number, face: string, edge: string) {
  context.beginPath();
  context.moveTo(260, centerY - 33);
  context.lineTo(322, centerY - 4);
  context.quadraticCurveTo(329, centerY, 322, centerY + 4);
  context.lineTo(267, centerY + 30);
  context.quadraticCurveTo(260, centerY + 34, 253, centerY + 30);
  context.lineTo(198, centerY + 4);
  context.quadraticCurveTo(191, centerY, 198, centerY - 4);
  context.closePath();
  context.fillStyle = face;
  context.fill();
  context.strokeStyle = edge;
  context.lineWidth = 2.3;
  context.stroke();
}

export function drawTopology(
  context: CanvasRenderingContext2D,
  sources: IndexedSource[],
  time: number,
  reducedMotion: boolean,
  mode: "light" | "dark",
) {
  const theme = palette[mode];
  const { width, height } = context.canvas;
  context.scale(width / 520, height / 280);
  context.clearRect(0, 0, 520, 280);
  context.lineCap = "round";
  context.lineJoin = "round";

  context.fillStyle = theme.grid;
  for (let x = 14; x < 520; x += 18) {
    for (let y = 14; y < 280; y += 18) {
      context.fillRect(x, y, 1.4, 1.4);
    }
  }

  for (const source of sources) {
    const route = routes[source.id];
    const color = mode === "dark" ? source.darkColor : source.color;
    const lit = source.status === "syncing" || source.status === "ready";
    context.strokeStyle = theme.muted;
    context.lineWidth = 1.4;
    context.setLineDash([2, 5]);
    trace(context, route, 0, 1);
    context.setLineDash([]);

    if (lit) {
      const length = reducedMotion ? 1 : Math.min(1, 0.05 + source.progress * 2.25);
      context.strokeStyle = color;
      context.lineWidth = 2.25;
      trace(context, route, 0, length);

      if (source.status === "syncing" && !reducedMotion) {
        const head = ((time / 950) % 1) * length;
        context.strokeStyle = theme.ink;
        context.lineWidth = 3;
        trace(context, route, Math.max(0, head - 0.15), head);
        context.fillStyle = theme.ink;
        context.beginPath();
        context.arc(...along(route, head), 2, 0, 2 * Math.PI);
        context.fill();
      }
    }

    node(context, route[0], color, lit, theme);
  }

  const lit = sources.some((source) => source.status === "ready" || source.status === "syncing");
  const edge = theme.border;

  plate(context, 174, edge, edge);
  plate(context, 157, theme.base, edge);
  plate(context, 141, theme.panel, edge);
  plate(context, 125, lit ? accent : theme.idle, edge);

  context.save();
  context.translate(260, 125);
  context.transform(1, -0.46, 1, 0.46, 0, 0);
  context.strokeStyle = lit ? accentInk : theme.ink;
  context.lineWidth = 1.5;
  context.strokeRect(-16, -16, 32, 32);
  context.fillStyle = lit ? accentInk : theme.ink;
  for (let row = -1; row <= 1; row += 1) {
    for (let column = -1; column <= 1; column += 1) {
      context.fillRect(column * 8 - 1.6, row * 8 - 1.6, 3.2, 3.2);
    }
  }
  context.restore();

  for (const [index, source] of sources.entries()) {
    const color = mode === "dark" ? source.darkColor : source.color;
    context.fillStyle = source.indexed ? color : theme.muted;
    context.beginPath();
    context.arc(241 + index * 7, 157 + index * 3.4, 2.1, 0, 2 * Math.PI);
    context.fill();
  }
}
