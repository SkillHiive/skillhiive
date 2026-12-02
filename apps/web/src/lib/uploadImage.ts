/**
 * Getting a picture down to a sensible size before it is sent.
 *
 * A photo off a phone is commonly 4,000 px wide and several megabytes. Nobody ever sees it at more
 * than about 1,600, the feed caps it at 460 px tall, and sending the original costs the person
 * posting their upload and everyone reading their download. It was also failing outright: the
 * gateway refuses a body over 1 MB, and the refusal arrives without CORS headers, so the browser
 * reports it as a CORS error and the real reason never reaches anyone.
 */

/** The longest edge we send. */
export const MAX_UPLOAD_EDGE = 1600;
/** JPEG quality. High enough that the difference is not visible at the size a feed shows. */
export const UPLOAD_QUALITY = 0.82;
/** What the gateway accepts in one body. */
export const MAX_UPLOAD_BYTES = 1_000_000;

/** The size a picture becomes, keeping its shape, with neither edge over `maxEdge`. */
export function fitWithin(
  width: number,
  height: number,
  maxEdge = MAX_UPLOAD_EDGE,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width: Math.round(width), height: Math.round(height) };
  const scale = maxEdge / longest;
  // At least one pixel each way, so a very long thin image never collapses to nothing.
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * The same picture, no larger than `MAX_UPLOAD_EDGE` and re-encoded as JPEG.
 *
 * Returns the original file if the browser cannot read it, which happens with formats it does not
 * decode. A post should never be lost because its picture could not be shrunk.
 */
export async function shrinkForUpload(file: File, maxEdge = MAX_UPLOAD_EDGE): Promise<File> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, maxEdge);
    if (width === 0 || height === 0) return file;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", UPLOAD_QUALITY),
    );
    // Keep whichever is smaller: re-encoding a small PNG can make it bigger.
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  } finally {
    bitmap.close?.();
  }
}
