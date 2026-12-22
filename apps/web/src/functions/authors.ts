import { authorProfile } from "@garage-comics/db/schema/authors";
import { edition, registration } from "@garage-comics/db/schema/editions";
import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { log } from "evlog";
import { z } from "zod";

import { authorMiddleware } from "@/functions/author-middleware";
import { authorProfileInput } from "@/lib/author";
import { authorPhotoUrl, photoProblem } from "@/lib/author-photo";
import { authorRoster } from "@/lib/author-roster";
import { deleteAuthorPhoto, storeAuthorPhoto } from "@/server/author-photo";
import { sellableComics } from "@/server/catalog";
import { createDatabase } from "@/server/services";

export const getAuthorHome = createServerFn({ method: "GET" })
  .middleware([authorMiddleware])
  .handler(async ({ context }) => {
    const db = createDatabase();
    const userId = context.session.user.id;

    const [profile, registrations] = await Promise.all([
      db
        .select({
          slug: authorProfile.slug,
          displayName: authorProfile.displayName,
        })
        .from(authorProfile)
        .where(eq(authorProfile.userId, userId))
        .get(),
      db
        .select({
          id: registration.id,
          editionName: edition.name,
          amountMxn: registration.amountMxn,
          registeredAt: registration.createdAt,
        })
        .from(registration)
        .innerJoin(edition, eq(edition.id, registration.editionId))
        .where(eq(registration.userId, userId))
        .orderBy(desc(registration.createdAt)),
    ]);

    return { profile: profile ?? null, registrations };
  });

export const getAuthorProfile = createServerFn({ method: "GET" })
  .middleware([authorMiddleware])
  .handler(async ({ context }) => {
    const profile = await createDatabase()
      .select({
        slug: authorProfile.slug,
        displayName: authorProfile.displayName,
        role: authorProfile.role,
        bio: authorProfile.bio,
        instagramUrl: authorProfile.instagramUrl,
        xUrl: authorProfile.xUrl,
        facebookUrl: authorProfile.facebookUrl,
        portfolioUrl: authorProfile.portfolioUrl,
        photoUpdatedAt: authorProfile.photoUpdatedAt,
      })
      .from(authorProfile)
      .where(eq(authorProfile.userId, context.session.user.id))
      .get();

    if (profile === undefined) {
      return null;
    }

    const { photoUpdatedAt, ...rest } = profile;

    return { ...rest, photoUrl: authorPhotoUrl(profile.slug, photoUpdatedAt) };
  });

export const saveAuthorProfile = createServerFn({ method: "POST" })
  .middleware([authorMiddleware])
  .validator((data: FormData) =>
    authorProfileInput.safeParse(Object.fromEntries(data))
  )
  .handler(async ({ data, context }) => {
    if (!data.success) {
      return {
        status: "invalid" as const,
        message: data.error.issues[0]?.message,
      };
    }

    // The slug stays as it was: it is the address of the public page.
    await createDatabase()
      .update(authorProfile)
      .set(data.data)
      .where(eq(authorProfile.userId, context.session.user.id));

    return { status: "saved" as const };
  });

export const saveAuthorPhoto = createServerFn({ method: "POST" })
  .middleware([authorMiddleware])
  .validator((data: FormData) => data)
  .handler(async ({ data, context }) => {
    const file = data.get("photo");

    // The browser already cropped and re-encoded it, but this endpoint takes whatever it is sent.
    const bytes =
      file instanceof File ? new Uint8Array(await file.arrayBuffer()) : null;

    const problem = bytes === null ? "Falta la foto." : photoProblem(bytes);

    if (bytes === null || problem !== null) {
      return { status: "invalid" as const, message: problem ?? undefined };
    }

    const userId = context.session.user.id;

    await storeAuthorPhoto(userId, bytes);

    const updated = await createDatabase()
      .update(authorProfile)
      .set({ photoUpdatedAt: new Date() })
      .where(eq(authorProfile.userId, userId))
      .returning({ userId: authorProfile.userId });

    if (updated.length === 0) {
      await deleteAuthorPhoto(userId);

      return { status: "no-profile" as const };
    }

    return { status: "saved" as const };
  });

export const removeAuthorPhoto = createServerFn({ method: "POST" })
  .middleware([authorMiddleware])
  .handler(async ({ context }) => {
    const userId = context.session.user.id;

    // The column goes first: once it is null no reader can reach the photo, so the removal is done even if the delete fails.
    await createDatabase()
      .update(authorProfile)
      .set({ photoUpdatedAt: null })
      .where(eq(authorProfile.userId, userId));

    try {
      await deleteAuthorPhoto(userId);
    } catch (error) {
      log.error({
        action: "delete_author_photo",
        userId,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return { status: "removed" as const };
  });

export const getAuthorPage = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const db = createDatabase();

    const [profile, sellable] = await Promise.all([
      db
        // The user id stays out: this page is public.
        .select({
          displayName: authorProfile.displayName,
          role: authorProfile.role,
          bio: authorProfile.bio,
          instagramUrl: authorProfile.instagramUrl,
          xUrl: authorProfile.xUrl,
          facebookUrl: authorProfile.facebookUrl,
          portfolioUrl: authorProfile.portfolioUrl,
          photoUpdatedAt: authorProfile.photoUpdatedAt,
        })
        .from(authorProfile)
        .where(eq(authorProfile.slug, data.slug))
        .get(),
      sellableComics(db, new Date(), { authorSlug: data.slug }),
    ]);

    if (profile === undefined) {
      return null;
    }

    const { photoUpdatedAt, ...rest } = profile;

    return {
      profile: { ...rest, photoUrl: authorPhotoUrl(data.slug, photoUpdatedAt) },
      comics: sellable.status === "open" ? sellable.comics : [],
    };
  });

/** The Authors with comics on sale, by name, each with their role and the covers a list card shows. */
export const getAuthorsPage = createServerFn({ method: "GET" }).handler(
  async () => {
    const sellable = await sellableComics(createDatabase(), new Date());

    if (sellable.status === "closed") {
      return sellable;
    }

    return {
      status: "open" as const,
      edition: sellable.edition,
      authors: authorRoster(
        sellable.comics.map(({ id, title, hasCover, author }) => ({
          id,
          title,
          hasCover,
          author,
        }))
      ),
    };
  }
);
