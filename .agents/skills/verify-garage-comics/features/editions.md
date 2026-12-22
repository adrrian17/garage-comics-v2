# Editions (Admin)

An Edition is one run of Garage Cómics, with a Proposal window and a sales window. The Admin creates Editions and activates one; the home page, the proposals and the catalog follow the active Edition. Proven in the run that wrote this skill (create).

## Sub-features

- `editions-list`: a table of Editions with name, phase (`Propuestas abiertas`, ...), the two windows, the Registration price, and `Editar` plus `Activar` or an `Activa` badge. With none, the page reads `Todavía no hay Ediciones`.
- `editions-create`: the `Nueva Edición` form with `Nombre`, four date-and-time pickers (`Abren propuestas`, `Cierran propuestas`, `Abre la venta`, `Cierra la venta`; Mexico City time) and `Precio de la Inscripción (MXN)` in whole pesos. A new Edition is inactive; the toast `Edición creada.` confirms it.
- `editions-edit`: `Editar` opens a sheet titled `Editar <name>` with the form prefilled; `Guardar cambios` saves and the toast `Guardamos los cambios.` confirms it. The name and the closing date of the sale always change. The three other dates lock once the Edition has an Order, and the Registration price locks once any Proposal was accepted; locked fields show their value, cannot be edited, and a line below says why.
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
- **Edit.** In the row of `$N`, click `Editar $N` (the button's accessible name; `$V ab snapshot -i` for its ref) and `$V ab wait --text "Guardar cambios"`. Run `$V shot editions edit-open`; the sheet shows `Editar $N` with the name, four dates and `500` filled. Fill `Nombre` with `$N edit`, set `Precio de la Inscripción (MXN)` to `600`, click `Guardar cambios` and `$V ab wait --text "Guardamos los cambios."`. `$V sql "select name, registration_price_mxn from edition where name = '$N edit'"` returns `600`. A new Edition has no Orders and no accepted Proposals, so nothing is locked; the lock notes show only after a Compra or an accepted Propuesta exists. Inside the sheet, `$V pick` always times out, because it ends by waiting for every dialog to close, so the timeout does not tell you whether the date was set. It only steps to later months: for an earlier one, open the date field, click `Ir al mes anterior` and then the day. Check the value with `$V ab eval 'document.querySelector("[role=dialog] input[name=salesOpenAt]").value'` before saving, and skip `$V settle` there too. After saving, run `N="$N edit"` so the next steps find the row.
- **Activate.** In the row of `$N`, click `Activar` (`$V ab snapshot -i` for its ref), then confirm with the `Activar` button of the dialog `¿Activar $N?`. The row shows `Activa` and every other row shows `Activar`. `$V sql "select name from edition where is_active = 1"` returns exactly `$N`. Not driven when this skill was written.
- **Public effect.** After activating, `/propuesta` shows the form ([proposal](proposal.md)).

## Gotchas

- The phase is computed from today's date. An Edition created as above opens proposals today, so its phase reads `Propuestas abiertas` and the sale is closed: `/catalogo` still reads `El catálogo no está abierto`.
- Editions accumulate in the local database; never count rows. Activating one deactivates the user's previous active Edition in this local database only.
- The pickers do not take typed dates. A day cell is only named in full Spanish, and today's starts with `Hoy, `; `$V pick` handles both and steps to the next month when needed.
- A click on `Crear Edición` before hydration reloads the page and clears the form with no error.
