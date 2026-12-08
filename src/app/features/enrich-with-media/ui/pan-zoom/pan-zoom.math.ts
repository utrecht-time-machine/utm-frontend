export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Transform extends Point {
  scale: number;
}

export interface PinchStart {
  distance: number;
  mid: Point;
  transform: Transform;
}

export const MAX_SCALE = 6;
export const MIN_PINCH_SCALE = 0.8;

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

export const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export const clampScale = (scale: number, min = MIN_PINCH_SCALE): number =>
  Math.min(Math.max(scale, min), MAX_SCALE);

export const fitSize = (box: Size, natural: Size): Size => {
  const fit = Math.min(box.width / natural.width, box.height / natural.height);
  return { width: natural.width * fit, height: natural.height * fit };
};

export const zoomAround = (current: Transform, point: Point, scale: number): Transform => {
  const ratio = scale / current.scale;
  return {
    scale,
    x: point.x - (point.x - current.x) * ratio,
    y: point.y - (point.y - current.y) * ratio,
  };
};

export const pinch = (start: PinchStart, a: Point, b: Point): Transform => {
  const scale = clampScale((start.transform.scale * distance(a, b)) / start.distance);
  const ratio = scale / start.transform.scale;
  const mid = midpoint(a, b);
  return {
    scale,
    x: mid.x - (start.mid.x - start.transform.x) * ratio,
    y: mid.y - (start.mid.y - start.transform.y) * ratio,
  };
};

const clampAxis = (scale: number, position: number, box: number, content: number): number => {
  if (scale <= 1 || content * scale <= box) {
    return (box * (1 - scale)) / 2;
  }
  const offset = (box - content) / 2;
  return Math.min(0 - offset * scale, Math.max(box - (offset + content) * scale, position));
};

export const clampTransform = (transform: Transform, box: Size, content: Size): Transform => ({
  scale: transform.scale,
  x: clampAxis(transform.scale, transform.x, box.width, content.width),
  y: clampAxis(transform.scale, transform.y, box.height, content.height),
});
