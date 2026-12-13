import type { TransferReviewReason } from "@garage-comics/db/schema/orders";
import type { Stripe } from "stripe";

// Stripe remembers an idempotency key for 24 hours. Past 23, a retry can no longer trust the key to return the first attempt's result, so it looks for that Transfer instead.
const IDEMPOTENCY_KEY_SAFE_MS = 23 * 60 * 60 * 1000;

// Stripe delivers a failed webhook event again for up to three days; past that, nothing retries an unsent Transfer.
const WEBHOOK_RETRY_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * The same key for every retry of the Transfer of one comic sold, so a retry returns the first attempt's Transfer instead of paying twice.
 * `rejections` moves the key on only after Stripe refused outright, since Stripe keeps returning a refused request's error for its key.
 */
export const transferIdempotencyKey = (
  orderItemId: string,
  rejections: number
) => `transfer-${orderItemId}-${rejections}`;

export const canReuseIdempotencyKey = (
  firstAttemptAt: Date | null,
  now: Date
) =>
  firstAttemptAt === null ||
  now.getTime() - firstAttemptAt.getTime() < IDEMPOTENCY_KEY_SAFE_MS;

/** What the Author receives for one comic sold: the price minus the Commission snapshotted at checkout. */
export const authorShareCentavos = (item: {
  priceCentavos: number;
  commissionCentavos: number;
}) => item.priceCentavos - item.commissionCentavos;

export type TransferState = "sent" | "needs_review" | "retrying";

/** The one place that reads a Transfer's state off its columns. */
export const transferState = (
  row: {
    stripeTransferId: string | null;
    needsReviewReason: TransferReviewReason | null;
    createdAt: Date;
  },
  now: Date
): TransferState => {
  if (row.stripeTransferId !== null) {
    return "sent";
  }

  const retriesOver =
    now.getTime() - row.createdAt.getTime() >= WEBHOOK_RETRY_WINDOW_MS;

  return row.needsReviewReason === null && !retriesOver
    ? "retrying"
    : "needs_review";
};

/**
 * The Author's Transfer for one comic sold.
 * It draws on the Order's charge, so the money reaches the Author only once that charge's funds are available.
 */
export const transferParams = (
  item: {
    orderId: string;
    orderItemId: string;
    priceCentavos: number;
    commissionCentavos: number;
  },
  target: { destination: string; chargeId: string }
): Stripe.TransferCreateParams => ({
  amount: authorShareCentavos(item),
  currency: "mxn",
  destination: target.destination,
  source_transaction: target.chargeId,
  transfer_group: item.orderId,
  metadata: { orderId: item.orderId, orderItemId: item.orderItemId },
});

export const reconcileTransfer = (
  transfers: readonly Pick<Stripe.Transfer, "id" | "metadata">[],
  orderItemId: string
) => transfers.find((found) => found.metadata?.orderItemId === orderItemId);
