import { Alert, AlertDescription } from "@garage-comics/ui/components/alert";
import { Button, buttonVariants } from "@garage-comics/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@garage-comics/ui/components/field";
import { Input } from "@garage-comics/ui/components/input";
import { Textarea } from "@garage-comics/ui/components/textarea";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarClock, PartyPopper } from "lucide-react";
import { useCallback, useState } from "react";
import type { SubmitEvent } from "react";

import { inlineLinkClass } from "@/components/help-page";
import {
  PageIcon,
  SinglePage,
  pageHeadingClass,
  pageLeadClass,
} from "@/components/page-intro";
import { Turnstile, turnstileScript } from "@/components/turnstile";
import type { TurnstileStatus } from "@/components/turnstile";
import { getActiveEdition } from "@/functions/editions";
import { getTurnstileSiteKey, submitProposal } from "@/functions/proposals";
import { formatDateTime } from "@/lib/format";
import {
  ABOUT_MAX_LENGTH,
  ABOUT_MIN_LENGTH,
  NAME_MAX_LENGTH,
} from "@/lib/proposal";

// Moves focus to the success heading so screen readers announce it.
const focusOnMount = (element: HTMLElement | null) => {
  element?.focus();
};

// A thrown request (offline, server down) becomes a result so the form can say so.
const failed = { status: "error" } as const;

type SubmitResult = Awaited<ReturnType<typeof submitProposal>> | typeof failed;

const failureMessage = (result: SubmitResult, editionName: string) => {
  switch (result.status) {
    case "invalid": {
      return result.message ?? "Revisa los datos e intenta de nuevo.";
    }

    case "duplicate": {
      return `Ya tienes una propuesta abierta para ${editionName} con este correo. Te escribiremos en cuanto la revisemos.`;
    }

    case "challenge": {
      return "No pudimos confirmar que no eres un bot. Completa la verificación e intenta de nuevo.";
    }

    case "closed": {
      return "Las propuestas para esta Edición ya cerraron.";
    }

    case "error": {
      return "No pudimos mandar tu propuesta. Intenta de nuevo en un momento.";
    }

    case "sent": {
      return null;
    }

    default: {
      return result satisfies never;
    }
  }
};

const ProposalForm = ({
  editionName,
  turnstileSiteKey,
  onSent,
}: {
  editionName: string;
  turnstileSiteKey: string;
  onSent: (email: string) => void;
}) => {
  const [failure, setFailure] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const [turnstileStatus, setTurnstileStatus] =
    useState<TurnstileStatus>("unverified");

  // Each attempt spends the Turnstile token, so a failed one renders a fresh widget.
  const [attempt, setAttempt] = useState(0);

  const handleTurnstileStatus = useCallback((status: TurnstileStatus) => {
    setTurnstileStatus(status);
  }, []);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setIsPending(true);

    const result: SubmitResult = await submitProposal({ data }).catch(
      () => failed
    );

    setIsPending(false);

    if (result.status === "sent") {
      onSent(result.email);

      return;
    }

    setFailure(failureMessage(result, editionName));

    // `invalid` is refused before the token is checked, so the solved challenge still counts.
    if (result.status !== "invalid") {
      setTurnstileStatus("unverified");
      setAttempt((previous) => previous + 1);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Nombre</FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            maxLength={NAME_MAX_LENGTH}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="email">Correo</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <FieldDescription>
            Aquí te avisamos si tu propuesta fue aceptada.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="portfolioUrl">Portafolio (opcional)</FieldLabel>
          <Input
            id="portfolioUrl"
            name="portfolioUrl"
            type="url"
            inputMode="url"
            placeholder="https://"
          />
          <FieldDescription>
            Tu sitio, Instagram o cualquier link donde veamos tu trabajo.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="about">Cuéntanos de ti y de tu cómic</FieldLabel>
          <Textarea
            id="about"
            name="about"
            rows={6}
            minLength={ABOUT_MIN_LENGTH}
            maxLength={ABOUT_MAX_LENGTH}
            required
          />
          <FieldDescription>
            Qué haces, qué cómic quieres vender y cualquier cosa que debamos
            saber.
          </FieldDescription>
        </Field>
        <Turnstile
          key={attempt}
          siteKey={turnstileSiteKey}
          onStatusChange={handleTurnstileStatus}
        />
        {turnstileStatus === "unavailable" ? (
          <Alert variant="destructive">
            <AlertDescription>
              No pudimos cargar la verificación contra bots. Revisa tu conexión
              o desactiva el bloqueador de contenido y recarga la página.
            </AlertDescription>
          </Alert>
        ) : null}
        {failure === null ? null : (
          <Alert variant="destructive">
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={isPending || turnstileStatus !== "verified"}
        >
          {isPending ? "Mandando…" : "Mandar propuesta"}
        </Button>
      </FieldGroup>
    </form>
  );
};

const Sent = ({ email }: { email: string }) => (
  <>
    <PageIcon>
      <PartyPopper />
    </PageIcon>
    <h1
      ref={focusOnMount}
      tabIndex={-1}
      className={`${pageHeadingClass} outline-none`}
    >
      ¡Recibimos tu propuesta!
    </h1>
    <p className={pageLeadClass}>
      Cuando la revisemos te escribiremos a{" "}
      <strong className="text-foreground">{email}</strong>.
    </p>
  </>
);

const ClosedNotice = ({
  edition,
}: {
  edition: Awaited<ReturnType<typeof getActiveEdition>>;
}) => (
  <>
    <PageIcon>
      <CalendarClock />
    </PageIcon>
    <h1 className={pageHeadingClass}>Participa con tu cómic</h1>
    <p className={pageLeadClass}>No necesitas cuenta y no cuesta nada.</p>
    <div className="border-foreground/25 mt-10 flex flex-col items-start gap-6 rounded-2xl border border-dashed p-6 sm:p-8">
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-semibold tracking-tight">
          {edition?.phase === "upcoming"
            ? "Las propuestas todavía no abren"
            : "Las propuestas están cerradas"}
        </h2>
        <p className="text-muted-foreground">
          {edition?.phase === "upcoming"
            ? `Las propuestas para ${edition.name} abren el ${formatDateTime(edition.proposalsOpenAt)}.`
            : "Anunciaremos la próxima convocatoria en la página de inicio."}
        </p>
      </div>
      <Link to="/" className={buttonVariants({ variant: "outline" })}>
        Volver al inicio
      </Link>
    </div>
  </>
);

const ProposalPage = () => {
  const { edition, turnstileSiteKey } = Route.useLoaderData();
  const [sentTo, setSentTo] = useState<string>();

  const content = () => {
    if (edition?.phase !== "proposals") {
      return <ClosedNotice edition={edition} />;
    }

    if (sentTo !== undefined) {
      return <Sent email={sentTo} />;
    }

    return (
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-muted-foreground mb-4 font-medium">
            {edition.name}
          </p>
          <h1 className={pageHeadingClass}>Participa con tu cómic</h1>
          <p className={pageLeadClass}>
            Cuéntanos quién eres y qué cómic quieres vender. Si tu propuesta es
            aceptada, te escribimos para que pagues tu Inscripción.
          </p>
          <p className="text-muted-foreground mt-4 leading-relaxed">
            Antes de mandarla, lee las{" "}
            <Link to="/reglas" className={inlineLinkClass}>
              reglas para participar
            </Link>
            .
          </p>
          <dl className="mt-10 grid grid-cols-2 gap-3">
            <div className="panel p-4">
              <dt className="text-muted-foreground text-sm">Mandarla</dt>
              <dd className="font-display mt-1 text-lg font-semibold tracking-tight">
                No cuesta nada
              </dd>
            </div>
            <div className="panel p-4">
              <dt className="text-muted-foreground text-sm">Cuenta</dt>
              <dd className="font-display mt-1 text-lg font-semibold tracking-tight">
                No la necesitas
              </dd>
            </div>
            <div className="panel col-span-2 p-4">
              <dt className="text-muted-foreground text-sm">
                Recibimos propuestas hasta el
              </dt>
              <dd className="font-display text-print mt-1 text-lg font-semibold tracking-tight">
                {formatDateTime(edition.proposalsCloseAt)}
              </dd>
            </div>
          </dl>
        </div>
        <div className="panel p-6 sm:p-10">
          <ProposalForm
            editionName={edition.name}
            turnstileSiteKey={turnstileSiteKey}
            onSent={setSentTo}
          />
        </div>
      </div>
    );
  };

  if (edition?.phase === "proposals" && sentTo === undefined) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        {content()}
      </main>
    );
  }

  return <SinglePage>{content()}</SinglePage>;
};

export const Route = createFileRoute("/propuesta")({
  loader: async () => {
    const [edition, turnstileSiteKey] = await Promise.all([
      getActiveEdition(),
      getTurnstileSiteKey(),
    ]);

    return { edition, turnstileSiteKey };
  },
  head: () => ({
    meta: [
      { title: "Manda tu propuesta · Garage Cómics" },
      {
        name: "description",
        content:
          "Manda tu propuesta para vender tus cómics en la próxima Edición de Garage Cómics. No necesitas cuenta y no cuesta nada.",
      },
    ],
    scripts: [turnstileScript],
  }),
  component: ProposalPage,
});
