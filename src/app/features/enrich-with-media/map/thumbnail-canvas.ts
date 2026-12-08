import { THUMBNAIL_HEIGHT, THUMBNAIL_WIDTH } from './thumbnail-placement';

export const THUMBNAIL_PIXEL_RATIO = 2;

const BORDER = 2;
const OUTER_RADIUS = 6;
const INNER_RADIUS = 4;
const BADGE_HEIGHT = 14;
const BADGE_MARGIN = 4;

const roundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
};

const drawCountBadge = (ctx: CanvasRenderingContext2D, count: number): void => {
  const text = `${count}`;
  ctx.font = '500 10px Inter, Arial, Helvetica, sans-serif';
  const width = Math.max(BADGE_HEIGHT, ctx.measureText(text).width + 8);
  const x = THUMBNAIL_WIDTH - BADGE_MARGIN - width;
  const y = THUMBNAIL_HEIGHT - BADGE_MARGIN - BADGE_HEIGHT;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  roundedRect(ctx, x, y, width, BADGE_HEIGHT, BADGE_HEIGHT / 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + BADGE_HEIGHT / 2 + 0.5);
};

export const drawThumbnail = (image: HTMLImageElement, count: number): ImageData => {
  const canvas = document.createElement('canvas');
  canvas.width = THUMBNAIL_WIDTH * THUMBNAIL_PIXEL_RATIO;
  canvas.height = THUMBNAIL_HEIGHT * THUMBNAIL_PIXEL_RATIO;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.scale(THUMBNAIL_PIXEL_RATIO, THUMBNAIL_PIXEL_RATIO);

  ctx.fillStyle = '#fff';
  roundedRect(ctx, 0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT, OUTER_RADIUS);
  ctx.fill();

  const innerWidth = THUMBNAIL_WIDTH - BORDER * 2;
  const innerHeight = THUMBNAIL_HEIGHT - BORDER * 2;
  ctx.save();
  roundedRect(ctx, BORDER, BORDER, innerWidth, innerHeight, INNER_RADIUS);
  ctx.clip();
  ctx.fillStyle = '#ccc';
  ctx.fillRect(BORDER, BORDER, innerWidth, innerHeight);
  const scale = Math.max(innerWidth / image.naturalWidth, innerHeight / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.drawImage(
    image,
    BORDER + (innerWidth - width) / 2,
    BORDER + (innerHeight - height) / 2,
    width,
    height,
  );
  ctx.restore();

  if (count > 1) {
    drawCountBadge(ctx, count);
  }
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
};
