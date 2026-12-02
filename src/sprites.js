import { SPRITES } from "./sprite-data.js?v=3.1.0";
export { SPRITES };

// Clipping one original sprite atlas keeps transparent pixels intact in both UI and world.
export function spriteMarkup(kind, id, name, className = "") {
  const sheet = SPRITES[kind],
    frame = sheet.frames[id];
  const label = name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"';
  return `<svg class="${kind === "fairy" ? "fairy-sprite" : "flower-art"} ${className}" viewBox="0 0 ${frame.w} ${frame.h}" ${label}><svg width="${frame.w}" height="${frame.h}" overflow="hidden"><image href="${sheet.src}" width="${sheet.width}" height="${sheet.height}" x="${-frame.x}" y="${-frame.y}"/></svg></svg>`;
}

const images = {};
export function preloadSprites() {
  for (const [kind, sheet] of Object.entries(SPRITES)) {
    const image = new Image();
    image.src = sheet.src;
    images[kind] = image;
  }
}

export function drawSprite(ctx, kind, id, x, y, width, height) {
  const image = images[kind],
    frame = SPRITES[kind].frames[id];
  if (!image?.complete || !image.naturalWidth) return;
  const scale = Math.min(width / frame.w, height / frame.h);
  const w = Math.round(frame.w * scale),
    h = Math.round(frame.h * scale);
  ctx.drawImage(
    image,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    Math.round(x + (width - w) / 2),
    Math.round(y + height - h),
    w,
    h,
  );
}
