import { isJpeg } from "./comic";

/** The photo is cropped to a square no larger than this, so a phone picture does not become a megabyte of avatar. */
const PHOTO_MAX_PIXELS = 640;

export const PHOTO_MAX_BYTES = 1_000_000;

/** The centred square of an image, and the size to draw it at. A small image is never scaled up. */
export const squareCrop = (width: number, height: number) => {
  const side = Math.min(width, height);

  return {
    left: Math.floor((width - side) / 2),
    top: Math.floor((height - side) / 2),
    side,
    size: Math.min(side, PHOTO_MAX_PIXELS),
  };
};

/** The address of an Author's photo, or null without one. The timestamp makes a new photo a new URL, so the browser cache cannot hide it. */
export const authorPhotoUrl = (slug: string, photoUpdatedAt: Date | null) =>
  photoUpdatedAt === null
    ? null
    : `/fotos/${slug}?v=${photoUpdatedAt.getTime()}`;

/** The server's own check of an upload: the browser's resizing proves nothing. */
export const photoProblem = (bytes: Uint8Array) => {
  if (bytes.byteLength === 0) {
    return "La foto está vacía.";
  }

  if (bytes.byteLength > PHOTO_MAX_BYTES) {
    return "La foto pesa demasiado.";
  }

  return isJpeg(bytes) ? null : "La foto no es una imagen válida.";
};
