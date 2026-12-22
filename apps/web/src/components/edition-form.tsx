import { Alert, AlertDescription } from "@garage-comics/ui/components/alert";
import { Button } from "@garage-comics/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@garage-comics/ui/components/field";
import { Input } from "@garage-comics/ui/components/input";
import { useState } from "react";
import type { SubmitEvent } from "react";

import { DateTimePicker } from "@/components/date-time-picker";
import type { listEditions } from "@/functions/editions";
import {
  EDITION_NAME_MAX_LENGTH,
  REGISTRATION_MIN_PRICE_MXN,
  toMexicoCityDateTime,
} from "@/lib/edition";

type Edition = Awaited<ReturnType<typeof listEditions>>[number];

type EditionResult =
  | { status: "invalid"; message?: string }
  | { status: "locked" }
  | { status: "created" | "updated" };

// The default times match how Editions are usually scheduled: a phase closes at the end of its last day.
const dateFields = [
  ["proposalsOpenAt", "Abren propuestas", "00:00", true],
  ["proposalsCloseAt", "Cierran propuestas", "23:59", true],
  ["salesOpenAt", "Abre la venta", "10:00", true],
  ["salesCloseAt", "Cierra la venta", "23:59", false],
] as const;

/** The fields of an Edition, to create one or, with `edition`, to fix one. Every field is always submitted, locked ones included. */
export const EditionForm = ({
  idPrefix,
  edition,
  submitLabel,
  pendingLabel,
  failureMessage,
  submit,
  onSaved,
}: {
  /** Both forms can be on screen at once, so each one prefixes its field ids. */
  idPrefix: string;
  edition?: Edition;
  submitLabel: string;
  pendingLabel: string;
  failureMessage: string;
  submit: (data: FormData) => Promise<EditionResult>;
  onSaved: (form: HTMLFormElement) => Promise<void>;
}) => {
  const [failure, setFailure] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setIsPending(true);
    setFailure(undefined);

    const result = await submit(new FormData(form)).catch(() => null);

    setIsPending(false);

    if (result === null) {
      setFailure(failureMessage);

      return;
    }

    if (result.status === "invalid") {
      setFailure(result.message ?? "Revisa los datos e intenta de nuevo.");

      return;
    }

    if (result.status === "locked") {
      setFailure(
        "Esta Edición cambió mientras la editabas. Recarga la página y vuelve a intentarlo."
      );

      return;
    }

    await onSaved(form);
  };

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <FieldGroup>
        {edition === undefined ? null : (
          <input type="hidden" name="id" value={edition.id} />
        )}
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-name`}>Nombre</FieldLabel>
          <Input
            id={`${idPrefix}-name`}
            name="name"
            placeholder="Edición 2027"
            maxLength={EDITION_NAME_MAX_LENGTH}
            defaultValue={edition?.name}
            required
          />
        </Field>
        <div className="grid gap-4 @md/field-group:grid-cols-2">
          {dateFields.map(([name, label, defaultTime, lockable]) => (
            <Field key={name}>
              <FieldLabel htmlFor={`${idPrefix}-${name}`}>{label}</FieldLabel>
              <DateTimePicker
                id={`${idPrefix}-${name}`}
                name={name}
                defaultTime={defaultTime}
                defaultValue={
                  edition === undefined
                    ? undefined
                    : toMexicoCityDateTime(edition[name])
                }
                disabled={lockable && edition?.locks.dates === true}
              />
            </Field>
          ))}
        </div>
        {edition?.locks.dates === true ? (
          <FieldDescription>
            Las fechas de las propuestas y de apertura de la venta no se pueden
            cambiar porque la Edición ya tiene Compras.
          </FieldDescription>
        ) : null}
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-registrationPriceMxn`}>
            Precio de la Inscripción (MXN)
          </FieldLabel>
          <Input
            id={`${idPrefix}-registrationPriceMxn`}
            name="registrationPriceMxn"
            type="number"
            inputMode="numeric"
            min={REGISTRATION_MIN_PRICE_MXN}
            step={1}
            defaultValue={edition?.registrationPriceMxn}
            readOnly={edition?.locks.price === true}
            required
          />
          <FieldDescription>
            {edition?.locks.price === true
              ? "El precio no se puede cambiar porque ya se aceptó una Propuesta con ese precio."
              : `En pesos enteros, de $${REGISTRATION_MIN_PRICE_MXN} en adelante. Debe cubrir los costos de Stripe Connect por Autor.`}
          </FieldDescription>
        </Field>
        {failure === undefined ? null : (
          <Alert variant="destructive">
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" disabled={isPending} className="w-fit">
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
};
