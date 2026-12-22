# Garage Comics verification map

This directory is the maintained source for verifying what Garage Comics users see. Read this index, then use the matching feature file as the recipe. The UI is in Spanish; `GLOSSARY.md` at the repo root maps each term to its code name.

## Baseline preconditions

- `$V up` printed `ready:` and `$V doctor` reports only `ok` lines. `V` is `.agents/skills/verify-garage-comics/scripts/verify-garage-comics.sh`, run from the repo root.
- The local database persists between runs. Name every record you create `... Verify <run id>` (`cat /tmp/verify-garage-comics/state/run_id`) and never count rows.
- The only account is the Admin, `admin@example.com`. Authors need a paid Registration, which needs Stripe Connect, which the local emulator lacks.

## Driving conventions

- Run every browser action through `$V ab`, which pins the `verify-garage-comics` session.
- Use roles, labels and visible text. After a page-changing action, wait for text or a URL; never sleep.
- After a toast or a dialog, run `$V settle` before the next click.
- Wait for hydration before the first interaction with a form (see SKILL.md, Drive).
- Never delete evidence.

## Proof and skip reporting

- For each step, capture the action and the resulting state with `$V shot <feature> <step>`.
- Confirm each mutation with a second view: the page and `$V sql` for the row.
- Record the feature file and entry point used next to every artifact path.
- If a path cannot be reached, report the command you tried and the precondition that was missing. Do not report a skipped entry point as verified through another path.

## Feature entry contract

Each feature file has an H1, one paragraph about user-visible behavior, then exactly these H2s in order: `Sub-features`, `How to get to it (user POV)`, `Driving it with agent-browser` (starting with `Preconditions:`), and `Gotchas`.

## Features

- [Sign in with a magic link](sign-in.md) covers `/entrar`, the emailed link, the redirect to `/admin`, and the error states.
- [Editions (Admin)](editions.md) covers `/admin/ediciones`: creating an inactive Edition and activating one.
- [Proposal form](proposal.md) covers `/propuesta`: closed state and the open form.
- [Storefront](storefront.md) covers `/`, `/catalogo`, `/autores` and `/carrito` and how they follow the active Edition.
- [Review of Proposals and comics](review.md) covers `/admin/propuestas` and `/admin/comics`. Unreachable locally: needs a submitted Proposal and an Author's comic.
- [Author profile and photo (Admin)](author-profile.md) covers `/admin/perfil`: the profile photo panel and the public Author page.
- [Checkout and downloads](checkout-downloads.md) covers `/carrito`, `/compra/lista` and `/descargas/$id`. Unreachable locally: needs a comic on sale and Docker.

Also routed and not mapped: the Author panel (`/autor/*`, `/admin/mis-*`, `/admin/pagos`), `/inscripcion/$proposalId`, `/admin/compras`, `/admin/envios`, `/admin/administradores`, and the static pages `/reglas` and `/faqs`. Map them when a change touches them.
