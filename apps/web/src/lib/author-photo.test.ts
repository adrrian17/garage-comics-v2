import { describe, expect, it } from "vite-plus/test";

import {
  PHOTO_MAX_BYTES,
  authorPhotoUrl,
  photoProblem,
  squareCrop,
} from "./author-photo";

describe(squareCrop, () => {
  it("takes the centre of a landscape image", () => {
    expect(squareCrop(1600, 1000)).toStrictEqual({
      left: 300,
      top: 0,
      side: 1000,
      size: 640,
    });
  });

  it("takes the centre of a portrait image", () => {
    expect(squareCrop(1000, 1600)).toStrictEqual({
      left: 0,
      top: 300,
      side: 1000,
      size: 640,
    });
  });

  it("keeps a square image whole and shrinks it", () => {
    expect(squareCrop(2000, 2000)).toStrictEqual({
      left: 0,
      top: 0,
      side: 2000,
      size: 640,
    });
  });

  it("never scales up an image smaller than the limit", () => {
    expect(squareCrop(500, 300)).toStrictEqual({
      left: 100,
      top: 0,
      side: 300,
      size: 300,
    });
  });

  it("stays on whole pixels when the margin is odd", () => {
    expect(squareCrop(301, 300).left).toBe(0);
    expect(squareCrop(303, 300).left).toBe(1);
  });
});

describe(authorPhotoUrl, () => {
  it("has no address without a photo", () => {
    expect(authorPhotoUrl("ana-lopez", null)).toBeNull();
  });

  it("changes when the photo is replaced", () => {
    const first = authorPhotoUrl("ana-lopez", new Date(1000));
    const second = authorPhotoUrl("ana-lopez", new Date(2000));

    expect(first).toBe("/fotos/ana-lopez?v=1000");
    expect(second).not.toBe(first);
  });
});

const jpeg = (length: number) => {
  const bytes = new Uint8Array(length);

  bytes.set([0xff, 0xd8, 0xff, 0xe0]);

  return bytes;
};

describe(photoProblem, () => {
  it("accepts a JPEG within the limit", () => {
    expect(photoProblem(jpeg(50_000))).toBeNull();
    expect(photoProblem(jpeg(PHOTO_MAX_BYTES))).toBeNull();
  });

  it("refuses an empty file", () => {
    expect(photoProblem(new Uint8Array())).not.toBeNull();
  });

  it("refuses a file over the limit", () => {
    expect(photoProblem(jpeg(PHOTO_MAX_BYTES + 1))).not.toBeNull();
  });

  it.each([
    ["a PNG", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    ["a PDF", [0x25, 0x50, 0x44, 0x46, 0x2d]],
    ["text", [0x68, 0x6f, 0x6c, 0x61]],
  ])("refuses %s even when it claims to be a photo", (_name, head) => {
    expect(photoProblem(new Uint8Array(head))).not.toBeNull();
  });
});
