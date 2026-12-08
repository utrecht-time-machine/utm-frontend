export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Placeable<T> {
  item: T;
  x: number;
  y: number;
}

export const THUMBNAIL_WIDTH = 56;
export const THUMBNAIL_HEIGHT = 42;
export const THUMBNAIL_GAP = 10;
export const THUMBNAIL_SPACING = 4;
export const MAX_THUMBNAILS = 60;

const BORDER = 2;
const ANCHOR_PADDING = 8;

export const thumbnailBox = (x: number, y: number): Box => ({
  left: x - THUMBNAIL_WIDTH / 2 - BORDER,
  right: x + THUMBNAIL_WIDTH / 2 + BORDER,
  top: y - THUMBNAIL_HEIGHT - THUMBNAIL_GAP - ANCHOR_PADDING,
  bottom: y + ANCHOR_PADDING,
});

export const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const grow = (box: Box, amount: number): Box => ({
  left: box.left - amount,
  right: box.right + amount,
  top: box.top - amount,
  bottom: box.bottom + amount,
});

export const placeThumbnails = <T>(
  candidates: Iterable<Placeable<T>>,
  isBlocked: (box: Box) => boolean,
  max = MAX_THUMBNAILS,
): T[] => {
  const placed: Box[] = [];
  const visible: T[] = [];
  for (const { item, x, y } of candidates) {
    if (visible.length >= max) {
      break;
    }
    const box = thumbnailBox(x, y);
    if (!placed.some(other => overlaps(box, other)) && !isBlocked(box)) {
      placed.push(grow(box, THUMBNAIL_SPACING));
      visible.push(item);
    }
  }
  return visible;
};
