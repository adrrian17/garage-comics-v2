import type { Collaborator } from "@garage-comics/db/schema/comics";

import { normalizeCredit } from "./comic";

const listFormat = new Intl.ListFormat("es-MX", {
  style: "long",
  type: "conjunction",
});

/**
 * The Collaborators' names as one phrase, such as "Luis y Sofía"; past `max` names the rest become "y 2 más".
 * A person credited in several roles is named once, as first written.
 */
export const collaboratorNames = (
  collaborators: Pick<Collaborator, "name">[],
  max = Number.POSITIVE_INFINITY
) => {
  const firstSpellings = new Map<string, string>();

  for (const { name } of collaborators) {
    const identity = normalizeCredit(name);

    if (!firstSpellings.has(identity)) {
      firstSpellings.set(identity, name);
    }
  }

  const names = [...firstSpellings.values()];

  if (names.length <= max) {
    return listFormat.format(names);
  }

  return listFormat.format([
    ...names.slice(0, max),
    `${names.length - max} más`,
  ]);
};

/** A short label for a link: its site, such as "instagram.com". */
export const linkLabel = (href: string) => {
  try {
    return new URL(href).hostname.replace(/^www\./u, "");
  } catch {
    return href;
  }
};

/** Pairs each Collaborator with a key that stays unique even when the same name and role are stored twice. */
export const keyedCollaborators = <
  T extends Pick<Collaborator, "name" | "role">,
>(
  collaborators: T[]
) => {
  const seen = new Map<string, number>();

  return collaborators.map((collaborator) => {
    const pair = JSON.stringify([collaborator.name, collaborator.role]);
    const previous = seen.get(pair) ?? 0;

    seen.set(pair, previous + 1);

    return { key: `${pair}#${previous}`, collaborator };
  });
};
