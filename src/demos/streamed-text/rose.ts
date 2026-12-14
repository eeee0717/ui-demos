const size = 64;
const radius = 26;
const trailLength = 1.6;
const trailSegments = 48;

function rosePoint(angle: number) {
  const distance = radius * Math.cos(3 * angle);
  return {
    x: size / 2 + distance * Math.cos(angle),
    y: size / 2 + distance * Math.sin(angle),
  };
}

export function createRose(canvas: HTMLCanvasElement) {
  const density = devicePixelRatio > 2 ? 3 : 2;
  canvas.width = size * density;
  canvas.height = size * density;
  const context = canvas.getContext("2d");

  if (!context) {
    return undefined;
  }

  const guide = new Path2D();
  const start = rosePoint(0);
  guide.moveTo(start.x, start.y);

  for (let step = 1; step <= 128; step += 1) {
    const point = rosePoint((Math.PI * step) / 128);
    guide.lineTo(point.x, point.y);
  }
  guide.closePath();

  context.scale(density, density);
  context.lineCap = "round";
  let stillInk = "";

  return (seconds: number, reducedMotion: boolean) => {
    const ink = getComputedStyle(canvas).color;
    if (reducedMotion && stillInk === ink) {
      return;
    }
    stillInk = ink;
    context.strokeStyle = ink;
    context.clearRect(0, 0, size, size);
    context.globalAlpha = reducedMotion ? 0.65 : 0.18;
    context.lineWidth = 2.4;
    context.stroke(guide);

    if (reducedMotion) {
      return;
    }

    const angle = seconds * 2;
    let previous = rosePoint(angle - trailLength);

    for (let index = 1; index <= trailSegments; index += 1) {
      const progress = index / trailSegments;
      const point = rosePoint(angle - trailLength * (1 - progress));
      context.beginPath();
      context.moveTo(previous.x, previous.y);
      context.lineTo(point.x, point.y);
      context.globalAlpha = progress ** 1.8;
      context.lineWidth = 0.4 + 7 * progress ** 0.9;
      context.stroke();
      previous = point;
    }
  };
}
