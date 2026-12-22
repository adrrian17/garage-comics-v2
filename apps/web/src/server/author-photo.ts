import { env } from "cloudflare:workers";

/** One object per Author, overwritten in place, so a replaced photo leaves nothing behind. The key holds the private user id and never leaves the server. */
export const authorPhotoKey = (userId: string) => `authors/${userId}/photo`;

export const storeAuthorPhoto = async (userId: string, bytes: Uint8Array) => {
  await env.COMICS.put(authorPhotoKey(userId), bytes, {
    httpMetadata: { contentType: "image/jpeg" },
  });
};

export const deleteAuthorPhoto = async (userId: string) => {
  await env.COMICS.delete(authorPhotoKey(userId));
};
