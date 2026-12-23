import { cropOrigin, turnMatrix, type Crop } from "./crop";

/**
 * Draws an image over a rectangle of a canvas, in the canvas's pixels: all of
 * it, or with a crop the part it leaves, turned.
 */
export function drawPart(
  ctx: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  crop: Crop | undefined,
  at: { left: number; top: number; width: number; height: number },
) {
  if (!crop) {
    ctx.drawImage(bitmap, at.left, at.top, at.width, at.height);
    return;
  }
  // Read from the last line up: a point of the image goes to where the turns
  // take it, then to its place in the part, then to the rectangle.
  ctx.save();
  ctx.translate(at.left, at.top);
  ctx.scale(at.width / crop.width, at.height / crop.height);
  ctx.translate(-crop.x, -crop.y);
  ctx.transform(...turnMatrix(crop, bitmap));
  const { x, y, width, height } = cropOrigin(crop, bitmap);
  ctx.drawImage(bitmap, x, y, width, height, x, y, width, height);
  ctx.restore();
}
