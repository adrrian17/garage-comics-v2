import { env } from "cloudflare:workers";

const IMAGE_MAX_AGE_SECONDS = 24 * 60 * 60;

/** A public image from the `comics` bucket, answering conditional requests; a null or missing key is a 404. */
export const imageResponse = async (request: Request, key: string | null) => {
  if (key === null) {
    return new Response("No encontrada.", { status: 404 });
  }

  // R2 answers If-None-Match itself: a matching ETag returns the object without a body.
  const object = await env.COMICS.get(key, { onlyIf: request.headers });

  if (object === null) {
    return new Response("No encontrada.", { status: 404 });
  }

  const headers = new Headers({
    "cache-control": `public, max-age=${IMAGE_MAX_AGE_SECONDS}`,
    "x-content-type-options": "nosniff",
    etag: object.httpEtag,
  });

  object.writeHttpMetadata(headers);

  return "body" in object
    ? new Response(object.body, { headers })
    : new Response(null, { status: 304, headers });
};
