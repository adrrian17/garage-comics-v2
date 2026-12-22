import type { edition } from "@garage-comics/db/schema/editions";
import { z } from "zod";

type Edition = typeof edition.$inferSelect;

export type EditionWindows = Pick<
  Edition,
  "proposalsOpenAt" | "proposalsCloseAt" | "salesOpenAt" | "salesCloseAt"
>;

export type EditionPhase =
  | "upcoming"
  | "proposals"
  | "preparation"
  | "sales"
  | "closed";

// Each phase starts at one boundary and lasts until the next; before the first one the Edition is upcoming.
const phaseStarts = [
  ["proposals", "proposalsOpenAt"],
  ["preparation", "proposalsCloseAt"],
  ["sales", "salesOpenAt"],
  ["closed", "salesCloseAt"],
] as const satisfies readonly (readonly [EditionPhase, keyof EditionWindows])[];

export const editionPhase = (
  windows: EditionWindows,
  now: Date
): EditionPhase =>
  phaseStarts.findLast(([, boundary]) => now >= windows[boundary])?.[0] ??
  "upcoming";

export const editionPhaseLabels = {
  upcoming: "Próxima",
  proposals: "Propuestas abiertas",
  preparation: "Preparación",
  sales: "A la venta",
  closed: "Cerrada",
} as const satisfies Record<EditionPhase, string>;

const editionDatesInOrder = (windows: EditionWindows) =>
  windows.proposalsOpenAt < windows.proposalsCloseAt &&
  windows.proposalsCloseAt <= windows.salesOpenAt &&
  windows.salesOpenAt < windows.salesCloseAt;

// shortcut: Mexico City has used a fixed UTC-06:00 since it dropped DST in 2022; switch to Temporal once Workers ship it.
// `new Date` rolls an impossible day such as February 30 into March, so check the parts round-trip.
const isRealDateTime = (value: string) => {
  const [year, month, day, hour, minute] = value.split(/[-T:]/u).map(Number);

  const date = new Date(Date.UTC(year, month - 1, day, hour, minute));

  // Zod still runs this refine after the regex fails, so a malformed value can reach it.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const MEXICO_CITY_OFFSET_MS = 6 * 60 * 60 * 1000;

const mexicoCityDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/u, "Falta una fecha.")
  .refine(isRealDateTime, "Esa fecha no existe.")
  .transform((value) => new Date(`${value}:00-06:00`));

/** A stored date as the `YYYY-MM-DDTHH:mm` form value, the inverse of the transform above and on the same fixed offset. */
export const toMexicoCityDateTime = (date: Date) =>
  new Date(date.getTime() - MEXICO_CITY_OFFSET_MS).toISOString().slice(0, 16);

export const EDITION_NAME_MAX_LENGTH = 80;

/** The smallest charge Stripe accepts in MXN. A lower price would lock on the first acceptance with no way to pay it. */
export const REGISTRATION_MIN_PRICE_MXN = 10;

export const editionInput = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Ponle nombre a la Edición.")
      .max(EDITION_NAME_MAX_LENGTH, "El nombre es demasiado largo."),
    proposalsOpenAt: mexicoCityDateTime,
    proposalsCloseAt: mexicoCityDateTime,
    salesOpenAt: mexicoCityDateTime,
    salesCloseAt: mexicoCityDateTime,
    registrationPriceMxn: z.coerce
      .number()
      .int("La Inscripción va en pesos enteros.")
      .min(
        REGISTRATION_MIN_PRICE_MXN,
        `La Inscripción debe costar al menos $${REGISTRATION_MIN_PRICE_MXN}.`
      ),
  })
  .refine(editionDatesInOrder, {
    message:
      "Las fechas deben ir en orden: abren propuestas, cierran propuestas, abre la venta, cierra la venta.",
  });
