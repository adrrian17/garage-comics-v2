import type { Database } from "@garage-comics/db";
import { edition, proposal } from "@garage-comics/db/schema/editions";
import { order } from "@garage-comics/db/schema/orders";
import { and, eq, exists, isNotNull, lte, not, or, sql } from "drizzle-orm";
import type { z } from "zod";

import type { editionInput } from "@/lib/edition";
import { acceptanceCutoff, proposalTransitions } from "@/lib/proposal";

export const findActiveEdition = async (db: Database) =>
  await db.select().from(edition).where(eq(edition.isActive, true)).get();

// shortcut: lazy expiry on read, move to a Worker cron trigger when something must happen at expiry time, such as an email
export const expireStaleAcceptances = async (db: Database, now: Date) => {
  const { from, to } = proposalTransitions.expire;

  await db
    .update(proposal)
    .set({ status: to })
    .where(
      and(
        eq(proposal.status, from),
        lte(proposal.acceptedAt, acceptanceCutoff(now))
      )
    );
};

/** The Editions whose dates and whose Registration price can no longer change. */
export const findEditionLocks = async (db: Database) => {
  // Two plain queries: inside a single-table select, a column in sql`` loses its table prefix, so a correlated subquery would compare the wrong columns.
  const [ordered, accepted] = await Promise.all([
    db.selectDistinct({ id: order.editionId }).from(order),
    db
      .selectDistinct({ id: proposal.editionId })
      .from(proposal)
      .where(isNotNull(proposal.acceptedAt)),
  ]);

  return {
    withOrders: new Set(ordered.map((row) => row.id)),
    withAcceptedProposals: new Set(accepted.map((row) => row.id)),
  };
};

/**
 * Saves an Edition's fields in one UPDATE that also checks the locks, so a sale or an acceptance that lands
 * while the Admin is editing cannot slip past a read made before the write. Returns false when nothing was
 * updated: a lock applies (or the id does not exist).
 */
export const updateEditionUnlessLocked = async (
  db: Database,
  id: string,
  values: z.output<typeof editionInput>
) => {
  const hasOrder = exists(
    db
      .select({ one: sql`1` })
      .from(order)
      .where(eq(order.editionId, id))
  );

  const hasAcceptedProposal = exists(
    db
      .select({ one: sql`1` })
      .from(proposal)
      .where(and(eq(proposal.editionId, id), isNotNull(proposal.acceptedAt)))
  );

  const updated = await db
    .update(edition)
    .set(values)
    .where(
      and(
        eq(edition.id, id),
        or(
          and(
            eq(edition.proposalsOpenAt, values.proposalsOpenAt),
            eq(edition.proposalsCloseAt, values.proposalsCloseAt),
            eq(edition.salesOpenAt, values.salesOpenAt)
          ),
          not(hasOrder)
        ),
        or(
          eq(edition.registrationPriceMxn, values.registrationPriceMxn),
          not(hasAcceptedProposal)
        )
      )
    )
    .returning({ id: edition.id });

  return updated.length > 0;
};
