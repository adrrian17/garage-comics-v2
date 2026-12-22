import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@garage-comics/ui/components/alert-dialog";
import { Badge } from "@garage-comics/ui/components/badge";
import { Button } from "@garage-comics/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@garage-comics/ui/components/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@garage-comics/ui/components/empty";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@garage-comics/ui/components/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@garage-comics/ui/components/table";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { EditionForm } from "@/components/edition-form";
import {
  activateEdition,
  createEdition,
  listEditions,
  updateEdition,
} from "@/functions/editions";
import { editionPhaseLabels } from "@/lib/edition";
import { formatMxn, formatShortDateTime } from "@/lib/format";

type Edition = Awaited<ReturnType<typeof listEditions>>[number];

const CreateEditionForm = () => {
  const router = useRouter();

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Nueva Edición</h2>
        </CardTitle>
        <CardDescription>
          Horas de la Ciudad de México. Se crea inactiva.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <EditionForm
          idPrefix="create"
          submitLabel="Crear Edición"
          pendingLabel="Creando…"
          failureMessage="No pudimos crear la Edición. Intenta de nuevo."
          submit={async (data) => await createEdition({ data })}
          onSaved={async (form) => {
            form.reset();
            toast.success("Edición creada.");
            await router.invalidate();
          }}
        />
      </CardContent>
    </Card>
  );
};

const EditEdition = ({ edition }: { edition: Edition }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            aria-label={`Editar ${edition.name}`}
          />
        }
      >
        Editar
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Editar {edition.name}</SheetTitle>
          <SheetDescription>Horas de la Ciudad de México.</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-4">
          <EditionForm
            idPrefix="edit"
            edition={edition}
            submitLabel="Guardar cambios"
            pendingLabel="Guardando…"
            failureMessage="No pudimos guardar los cambios. Intenta de nuevo."
            submit={async (data) => await updateEdition({ data })}
            onSaved={async () => {
              setOpen(false);
              toast.success("Guardamos los cambios.");
              await router.invalidate();
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
};

const ActivateEdition = ({ edition }: { edition: Edition }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const confirm = async () => {
    setIsPending(true);

    const activated = await activateEdition({ data: { id: edition.id } })
      .then(() => true)
      .catch(() => false);

    setIsPending(false);
    setOpen(false);

    if (!activated) {
      toast.error("No pudimos activar la Edición. Intenta de nuevo.");

      return;
    }

    toast.success(`${edition.name} es la Edición activa.`);
    await router.invalidate();
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" />}>
        Activar
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Activar {edition.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Solo una Edición puede estar activa. La página de inicio y las
            propuestas pasarán a usar esta.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() => {
              void confirm();
            }}
          >
            {isPending ? "Activando…" : "Activar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

const EditionsTable = ({ editions }: { editions: Edition[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Edición</TableHead>
        <TableHead>Fase</TableHead>
        <TableHead>Propuestas</TableHead>
        <TableHead>Venta</TableHead>
        <TableHead className="text-right">Inscripción</TableHead>
        <TableHead>
          <span className="sr-only">Activa</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {editions.map((edition) => (
        <TableRow key={edition.id}>
          <TableCell>{edition.name}</TableCell>
          <TableCell>{editionPhaseLabels[edition.phase]}</TableCell>
          <TableCell className="whitespace-nowrap">
            {formatShortDateTime(edition.proposalsOpenAt)} –
            <br />
            {formatShortDateTime(edition.proposalsCloseAt)}
          </TableCell>
          <TableCell className="whitespace-nowrap">
            {formatShortDateTime(edition.salesOpenAt)} –
            <br />
            {formatShortDateTime(edition.salesCloseAt)}
          </TableCell>
          <TableCell className="text-right">
            {formatMxn(edition.registrationPriceMxn)}
          </TableCell>
          <TableCell>
            <div className="flex items-center justify-end gap-2">
              <EditEdition edition={edition} />
              {edition.isActive ? (
                <Badge>Activa</Badge>
              ) : (
                <ActivateEdition edition={edition} />
              )}
            </div>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

const EditionsPage = () => {
  const editions = Route.useLoaderData();

  return (
    <section className="flex flex-col gap-6">
      {editions.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Todavía no hay Ediciones</EmptyTitle>
            <EmptyDescription>
              Crea la primera con el formulario de abajo y luego actívala.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <EditionsTable editions={editions} />
      )}
      <CreateEditionForm />
    </section>
  );
};

export const Route = createFileRoute("/admin/ediciones")({
  loader: async () => await listEditions(),
  head: () => ({ meta: [{ title: "Ediciones · Garage Cómics" }] }),
  component: EditionsPage,
});
