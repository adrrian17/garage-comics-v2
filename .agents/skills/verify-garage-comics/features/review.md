# Review of Proposals and comics

The Admin accepts or rejects each Proposal, and approves or rejects each comic an Author sends, before sales start. Both lists are empty until a Proposal exists and an Author has sent a comic.

## Sub-features

- `review-proposals`: `/admin/propuestas` lists Proposals of the active Edition with a `Filtrar por estado` navigation, and `Aceptar` or `No aceptar` per Proposal behind a confirmation (`¿Aceptar esta propuesta?`, toasts `Propuesta aceptada.` and `Propuesta no aceptada.`). Accepting emails the applicant a link to pay the Registration; not accepting emails a notice.
- `review-comics`: `/admin/comics` lists comics `En revisión` with `Aprobar` or `Rechazar` behind a confirmation, where rejecting needs a reason. Once sales start no comic can be decided (`La venta ya empezó: ya no se pueden decidir cómics.`).
- `review-no-edition`: both pages read `No hay una Edición activa` with a link to `/admin/ediciones` when no Edition is active.

## How to get to it (user POV)

Sign in as the Admin, then `Propuestas` or `Cómics` in the Administración menu.

## Driving it with agent-browser

Preconditions:

- Signed in with `$V login`.
- For `review-proposals`, an active Edition with proposals open and at least one Proposal ([proposal](proposal.md), which needs network access for Turnstile).
- For `review-comics`, an Author who sent a comic. No Author exists locally (Stripe Connect is missing), so this journey reports that precondition and is unverified. Do not insert rows to get past it.

- **No Edition.** On a fresh database `$V ab open https://garage-comics.localhost/admin/propuestas` and wait for `No hay una Edición activa`. Run `$V shot review no-edition`.
- **Accept and decline.** Open `/admin/propuestas`, click `Aceptar` on a Proposal, confirm in the alertdialog and wait for `Propuesta aceptada.`; do the same with `No aceptar` on another. Run `$V shot review proposals`. `$V sql "select name, status from proposal"` shows the new statuses and the email `.txt` carries `¡Tu propuesta para <Edition> fue aceptada!` with a `/inscripcion/<id>` link.
- **Comics.** Open `/admin/comics`; expect the empty state locally.

## Gotchas

- `Aceptar` creates the Author's payment link and sends the email in the same step; read the email directory before accepting again.
- Empty lists are the normal state of a fresh database.
