import type { TransferReviewReason } from "@garage-comics/db/schema/orders";
import { Badge } from "@garage-comics/ui/components/badge";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@garage-comics/ui/components/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@garage-comics/ui/components/table";
import { createFileRoute } from "@tanstack/react-router";

import { getUnsentTransfers } from "@/functions/transfers";
import { formatCentavos, formatShortDateTime } from "@/lib/format";
import type { TransferState } from "@/lib/transfers";

type UnsentTransfer = Awaited<ReturnType<typeof getUnsentTransfers>>[number];

const stateLabels = {
  sent: "Enviado",
  needs_review: "Necesita revisión",
  retrying: "Reintentando",
} as const satisfies Record<TransferState, string>;

const stateBadges = {
  sent: "default",
  needs_review: "destructive",
  retrying: "secondary",
} as const satisfies Record<TransferState, string>;

const reasonDetails = {
  no_payment_intent:
    "El pago llegó sin intención de pago de Stripe, así que no sabemos de qué cargo salen los fondos. Revisa la Compra en el Dashboard de Stripe.",
  author_without_stripe_account:
    "El Autor no tenía cuenta de Stripe cuando se pagó la Compra. Cuando la tenga, revisa en el Dashboard de Stripe que el envío no haya salido y envíalo a mano.",
  unknown_outcome_after_key_expiry:
    "No sabemos si el envío ya salió. Antes de enviar algo a mano, revisa los Envíos de fondos de la Compra en el Dashboard de Stripe.",
} as const satisfies Record<TransferReviewReason, string>;

const retriesOverDetail =
  "Stripe dejó de reintentar este envío. Revisa los Envíos de fondos de la Compra en el Dashboard de Stripe y, si no está, envíalo a mano.";

const detail = (transfer: UnsentTransfer) => {
  if (transfer.needsReviewReason !== null) {
    return reasonDetails[transfer.needsReviewReason];
  }

  if (transfer.state === "needs_review") {
    return transfer.lastError === null
      ? retriesOverDetail
      : `${retriesOverDetail} Último error: ${transfer.lastError}`;
  }

  return transfer.lastError ?? "Aún no se ha intentado.";
};

const UnsentTransfersPage = () => {
  const transfers = Route.useLoaderData();

  if (transfers.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No hay Envíos de fondos pendientes</EmptyTitle>
          <EmptyDescription>
            Todos los Envíos de fondos de las Compras pagadas ya se enviaron.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  // Most Transfers share the same advice, so each piece of advice is shown once above the Transfers it applies to.
  const byDetail = Map.groupBy(transfers, detail);

  return [...byDetail].map(([advice, group]) => (
    <section key={advice} className="flex flex-col gap-4">
      <p className="text-muted-foreground max-w-3xl text-lg text-pretty">
        {advice}
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Compra</TableHead>
            <TableHead>Cómic</TableHead>
            <TableHead>Autor</TableHead>
            <TableHead className="text-right">Monto</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Desde</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {group.map((transfer) => (
            <TableRow key={transfer.orderItemId}>
              <TableCell>{transfer.orderNumber}</TableCell>
              <TableCell>{transfer.comicTitle}</TableCell>
              <TableCell>{transfer.authorName}</TableCell>
              <TableCell className="text-right">
                {formatCentavos(transfer.authorShareCentavos)}
              </TableCell>
              <TableCell>
                <Badge variant={stateBadges[transfer.state]}>
                  {stateLabels[transfer.state]}
                </Badge>
              </TableCell>
              <TableCell>{formatShortDateTime(transfer.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  ));
};

export const Route = createFileRoute("/admin/envios")({
  loader: async () => await getUnsentTransfers(),
  head: () => ({ meta: [{ title: "Envíos de fondos · Garage Cómics" }] }),
  component: UnsentTransfersPage,
});
