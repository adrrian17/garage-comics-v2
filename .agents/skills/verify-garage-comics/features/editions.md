# Editions (Admin)

An Edition is one run of Garage Cómics, with a Proposal window and a sales window. The Admin creates Editions and activates one; the home page, the proposals and the catalog follow the active Edition. Proven in the run that wrote this skill (create).

## Sub-features

- `editions-list`: a table of Editions with name, phase (`Propuestas abiertas`, ...), the two windows, the Registration price, and `Activar` or an `Activa` badge. With none, the page reads `Todavía no hay Ediciones`.
- `editions-create`: the `Nueva Edición` form with `Nombre`, four date-and-time pickers (`Abren propuestas`, `Cierran propuestas`, `Abre la venta`, `Cierra la venta`; Mexico City time) and `Precio de la Inscripción (MXN)` in whole pesos. A new Edition is inactive; the toast `Edición creada.` confirms it.
- `editions-activate`: `Activar` opens a confirmation (`¿Activar <name>?`); only one Edition is active, and activating another moves the badge.

## How to get to it (user POV)

Sign in as the Admin, then `Ediciones` in the Administración menu, or `/admin/ediciones`.

## Driving it with agent-browser

Preconditions:

- Signed in with `$V login`.
- `N="Edición Verify $(cat /tmp/verify-garage-comics/state/run_id)"` matches no Edition.

- **Open.** `$V ab open https://garage-comics.localhost/admin/ediciones`, wait for hydration (SKILL.md, Drive) and `$V ab wait --text "Nueva Edición"`. Run `$V shot editions before`.
- **Fill.** `$V ab find label Nombre fill "$N"`, then `$V pick "Abren propuestas" 0`, `$V pick "Cierran propuestas" 7`, `$V pick "Abre la venta" 14`, `$V pick "Cierra la venta" 21`, then `$V ab find label "Precio de la Inscripción (MXN)" fill 500`. Run `$V shot editions filled`.
- **Create.** `$V ab find role button click --name "Crear Edición"` and `$V ab wait --text "Edición creada."`. Run `$V settle`, `$V ab wait --text "$N"` and `$V shot editions after`. The row shows the name, `$500` and `Activar`.
- **Stored row.** `$V sql "select name, is_active, registration_price_mxn from edition where name = '$N'"` returns one row with `is_active` 0 and `500`.
- **Activate.** In the row of `$N`, click `Activar` (`$V ab snapshot -i` for its ref), then confirm with the `Activar` button of the dialog `¿Activar $N?`. The row shows `Activa` and every other row shows `Activar`. `$V sql "select name from edition where is_active = 1"` returns exactly `$N`. Not driven when this skill was written.
- **Public effect.** After activating, `/propuesta` shows the form ([proposal](proposal.md)).

## Gotchas

- The phase is computed from today's date. An Edition created as above opens proposals today, so its phase reads `Propuestas abiertas` and the sale is closed: `/catalogo` still reads `El catálogo no está abierto`.
- Editions accumulate in the local database; never count rows. Activating one deactivates the user's previous active Edition in this local database only.
- The pickers do not take typed dates. A day cell is only named in full Spanish, and today's starts with `Hoy, `; `$V pick` handles both and steps to the next month when needed.
- A click on `Crear Edición` before hydration reloads the page and clears the form with no error.
