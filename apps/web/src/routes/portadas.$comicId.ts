import { editionComic } from "@garage-comics/db/schema/comics";
import { createFileRoute } from "@tanstack/react-router";
import { and, eq } from "drizzle-orm";

import { imageResponse } from "@/server/image-response";
import { createDatabase } from "@/server/services";

// The URL names an approved edition comic, never a key, so it can only ever read a cover: a PDF key is not reachable from here.
const handleCover = async ({
  request,
  params,
}: {
  request: Request;
  params: { comicId: string };
}) => {
  const row = await createDatabase()
    .select({ coverKey: editionComic.coverKey })
    .from(editionComic)
    .where(
      and(
        eq(editionComic.id, params.comicId),
        eq(editionComic.status, "approved")
      )
    )
    .get();

  return await imageResponse(request, row?.coverKey ?? null);
};

export const Route = createFileRoute("/portadas/$comicId")({
  server: { handlers: { GET: handleCover } },
});
