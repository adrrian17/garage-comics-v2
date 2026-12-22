import { authorProfile } from "@garage-comics/db/schema/authors";
import { createFileRoute } from "@tanstack/react-router";
import { eq } from "drizzle-orm";

import { authorPhotoKey } from "@/server/author-photo";
import { imageResponse } from "@/server/image-response";
import { createDatabase } from "@/server/services";

// The URL names a public slug, never a key, so it can only ever read an Author's photo.
const handlePhoto = async ({
  request,
  params,
}: {
  request: Request;
  params: { slug: string };
}) => {
  const row = await createDatabase()
    .select({
      userId: authorProfile.userId,
      photoUpdatedAt: authorProfile.photoUpdatedAt,
    })
    .from(authorProfile)
    .where(eq(authorProfile.slug, params.slug))
    .get();

  return await imageResponse(
    request,
    row === undefined || row.photoUpdatedAt === null
      ? null
      : authorPhotoKey(row.userId)
  );
};

export const Route = createFileRoute("/fotos/$slug")({
  server: { handlers: { GET: handlePhoto } },
});
