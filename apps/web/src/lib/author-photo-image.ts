import { squareCrop } from "./author-photo";

const JPEG_QUALITY = 0.85;

const UNREADABLE =
  "No pudimos leer esa imagen. Prueba con un archivo PNG, JPG o WebP.";

/**
 * Crops the chosen file to a square and re-encodes it as JPEG in the browser, before it is uploaded.
 * Drawing on a canvas also drops EXIF, including the GPS position a phone saves in its pictures.
 */
export const prepareAuthorPhoto = async (file: File) => {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => null);

  if (bitmap === null) {
    return { status: "invalid" as const, message: UNREADABLE };
  }

  try {
    const { left, top, side, size } = squareCrop(bitmap.width, bitmap.height);
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext("2d");

    if (context === null) {
      return { status: "invalid" as const, message: UNREADABLE };
    }

    // JPEG has no transparency: a transparent PNG would turn black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, left, top, side, side, 0, 0, size, size);

    const photo = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: JPEG_QUALITY,
    });

    return { status: "ready" as const, photo };
  } finally {
    bitmap.close();
  }
};
