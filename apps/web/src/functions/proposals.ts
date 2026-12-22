import {
  edition,
  proposal,
  proposalStatuses,
} from "@garage-comics/db/schema/editions";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { env } from "cloudflare:workers";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { adminMiddleware } from "@/functions/admin-middleware";
import { editionPhase } from "@/lib/edition";
import { formatDateTime, formatMxn } from "@/lib/format";
import {
  acceptanceDeadline,
  proposalInput,
  proposalTransitions,
} from "@/lib/proposal";
import { expireStaleAcceptances, findActiveEdition } from "@/server/editions";
import {
  proposalAcceptedEmail,
  proposalNotAcceptedEmail,
  proposalReceivedEmail,
  sendNotification,
} from "@/server/email";
import { registrationUrl } from "@/server/registrations";
import { createDatabase } from "@/server/services";
import { verifyTurnstile } from "@/server/turnstile";

// The field Turnstile adds to the form it renders inside.
const TURNSTILE_FIELD = "cf-turnstile-response";

export const getTurnstileSiteKey = createServerFn({ method: "GET" }).handler(
  () => env.TURNSTILE_SITE_KEY
);

export const submitProposal = createServerFn({ method: "POST" })
  .validator((data: FormData) => ({
    proposal: proposalInput.safeParse(Object.fromEntries(data)),
    turnstileToken: z.string().min(1).safeParse(data.get(TURNSTILE_FIELD)),
  }))
  .handler(async ({ data: { proposal: input, turnstileToken } }) => {
    if (!input.success) {
      return {
        status: "invalid" as const,
        message: input.error.issues[0]?.message,
      };
    }

    const db = createDatabase();
    const now = new Date();
    const active = await findActiveEdition(db);

    if (active === undefined || editionPhase(active, now) !== "proposals") {
      return { status: "closed" as const };
    }

    const isHuman =
      turnstileToken.success &&
      (await verifyTurnstile(
        turnstileToken.data,
        getRequest().headers.get("CF-Connecting-IP")
      ));

    if (!isHuman) {
      return { status: "challenge" as const };
    }

    await expireStaleAcceptances(db, now);

    // The partial unique index refuses a second open Proposal for the same email.
    const [created] = await db
      .insert(proposal)
      .values({ ...input.data, editionId: active.id })
      .onConflictDoNothing()
      .returning({ id: proposal.id });

    if (created === undefined) {
      return { status: "duplicate" as const };
    }

    await sendNotification({
      to: input.data.email,
      ...proposalReceivedEmail(active.name),
    });

    return { status: "sent" as const, email: input.data.email };
  });

export const listProposals = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator(z.object({ status: z.enum(proposalStatuses).optional() }))
  .handler(async ({ data }) => {
    const db = createDatabase();
    const active = await findActiveEdition(db);

    if (active === undefined) {
      return null;
    }

    const now = new Date();
    await expireStaleAcceptances(db, now);

    const proposals = await db
      .select()
      .from(proposal)
      .where(
        and(
          eq(proposal.editionId, active.id),
          data.status === undefined
            ? undefined
            : eq(proposal.status, data.status)
        )
      )
      .orderBy(desc(proposal.createdAt));

    return {
      edition: { ...active, phase: editionPhase(active, now) },
      proposals,
    };
  });

export const countPendingProposals = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = createDatabase();
    const active = await findActiveEdition(db);

    if (active === undefined) {
      return 0;
    }

    const [row] = await db
      .select({ total: count() })
      .from(proposal)
      .where(
        and(eq(proposal.editionId, active.id), eq(proposal.status, "pending"))
      );

    return row?.total ?? 0;
  });

type DecidedEdition = typeof edition.$inferSelect;

const decisionEmails = {
  accept: (decidedEdition: DecidedEdition, now: Date, proposalId: string) =>
    proposalAcceptedEmail({
      editionName: decidedEdition.name,
      registrationPrice: formatMxn(decidedEdition.registrationPriceMxn),
      deadline: formatDateTime(acceptanceDeadline(now)),
      paymentUrl: registrationUrl(proposalId),
    }),
  reject: (decidedEdition: DecidedEdition) =>
    proposalNotAcceptedEmail(decidedEdition.name),
} as const;

export const decideProposal = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(
    z.object({ id: z.string(), decision: z.enum(["accept", "reject"]) })
  )
  .handler(async ({ data }) => {
    const db = createDatabase();
    const now = new Date();
    const { from, to } = proposalTransitions[data.decision];

    await expireStaleAcceptances(db, now);

    const active = await findActiveEdition(db);

    if (active === undefined) {
      return { status: "stale" as const };
    }

    // One transaction: accepting locks the Registration price, so the Edition read right after it holds the price the email must quote.
    const [[decided], [decidedEdition]] = await db.batch([
      // Matching on the `from` status and the active Edition makes the change atomic: a Proposal decided elsewhere, or left over from an older Edition, is left alone.
      db
        .update(proposal)
        .set({
          status: to,
          decidedAt: now,
          acceptedAt: data.decision === "accept" ? now : null,
        })
        .where(
          and(
            eq(proposal.id, data.id),
            eq(proposal.status, from),
            eq(proposal.editionId, active.id)
          )
        )
        .returning(),
      db.select().from(edition).where(eq(edition.id, active.id)),
    ]);

    if (decided === undefined || decidedEdition === undefined) {
      return { status: "stale" as const };
    }

    const notified = await sendNotification({
      to: decided.email,
      ...decisionEmails[data.decision](decidedEdition, now, decided.id),
    });

    return { status: "decided" as const, notified, email: decided.email };
  });
