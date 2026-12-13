import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@garage-comics/ui/components/card";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  FileText,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { inlineLinkClass } from "@/components/help-page";
import { pageLeadClass } from "@/components/page-intro";
import { listAdmins } from "@/functions/admins";
import { getComicsInReviewCount } from "@/functions/comics-review";
import { getActiveEdition } from "@/functions/editions";
import { countPendingProposals } from "@/functions/proposals";
import { getUnsentTransfers } from "@/functions/transfers";
import { editionPhaseLabels } from "@/lib/edition";
import { formatDate } from "@/lib/format";

const StatCard = ({
  label,
  icon: Icon,
  value,
  to,
}: {
  label: string;
  icon: LucideIcon;
  value: string | number;
  to?: "/admin/envios";
}) => (
  <Card className="[--card-spacing:--spacing(4)]">
    <CardHeader>
      <div className="text-muted-foreground flex items-center justify-between gap-2 text-sm">
        <CardTitle>
          <span className="font-normal">
            {to === undefined ? (
              label
            ) : (
              <Link to={to} className={inlineLinkClass}>
                {label}
              </Link>
            )}
          </span>
        </CardTitle>
        <div
          aria-hidden
          className="bg-paper-deep text-print grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4"
        >
          <Icon />
        </div>
      </div>
    </CardHeader>
    <CardContent>
      <p className="font-display text-3xl leading-tight font-semibold tracking-tight break-words">
        {value}
      </p>
    </CardContent>
  </Card>
);

const AdminHome = () => {
  const { edition, pendingProposals, comicsInReview, unsentTransfers, admins } =
    Route.useLoaderData();

  const { session } = Route.useRouteContext();

  return (
    <>
      <p className={pageLeadClass}>Hola {session?.user.name}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Edición activa"
          icon={CalendarDays}
          value={edition?.name ?? "Ninguna"}
        />
        <StatCard
          label="Fase"
          icon={CalendarClock}
          value={
            edition === null ? "Sin Edición" : editionPhaseLabels[edition.phase]
          }
        />
        <StatCard
          label="Propuestas pendientes"
          icon={FileText}
          value={pendingProposals}
        />
        <StatCard
          label="Envíos de fondos pendientes"
          icon={Send}
          value={unsentTransfers}
          to="/admin/envios"
        />
        <StatCard
          label="Cómics por revisar"
          icon={BookOpen}
          value={comicsInReview}
        />
        <StatCard label="Administradores" icon={ShieldCheck} value={admins} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Fechas de la Edición</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {edition === null ? (
            <p className="text-muted-foreground">
              Aún no hay una Edición activa.{" "}
              <Link to="/admin/ediciones" className={inlineLinkClass}>
                Ir a Ediciones
              </Link>
            </p>
          ) : (
            <dl className="text-muted-foreground grid gap-1">
              <div className="flex flex-wrap gap-x-2">
                <dt>Propuestas:</dt>
                <dd className="text-foreground">
                  {formatDate(edition.proposalsOpenAt)} al{" "}
                  {formatDate(edition.proposalsCloseAt)}
                </dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt>Venta:</dt>
                <dd className="text-foreground">
                  {formatDate(edition.salesOpenAt)} al{" "}
                  {formatDate(edition.salesCloseAt)}
                </dd>
              </div>
            </dl>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export const Route = createFileRoute("/admin/")({
  loader: async () => {
    const [edition, pendingProposals, comicsInReview, unsent, admins] =
      await Promise.all([
        getActiveEdition(),
        countPendingProposals(),
        getComicsInReviewCount(),
        getUnsentTransfers(),
        listAdmins(),
      ]);

    return {
      edition,
      pendingProposals,
      comicsInReview,
      unsentTransfers: unsent.length,
      admins: admins.length,
    };
  },
  head: () => ({ meta: [{ title: "Inicio · Garage Cómics" }] }),
  component: AdminHome,
});
