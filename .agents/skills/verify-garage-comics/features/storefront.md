# Storefront

What a Customer sees with no account: the home page, the catalog, the Authors and the cart. All of it follows the active Edition and its dates, so a fresh database shows only the empty states. Not driven when this skill was written; the states below come from an earlier run on the live page.

## Sub-features

- `home`: `/` before an Edition reads `Entre ediciones` and `La próxima Edición viene en camino`; with an active one, its phase and the buttons to `/propuesta` and `/catalogo`. The main navigation (`Principal`) links `Catálogo`, `Autores`, `Participa`, `Reglas`, `Preguntas frecuentes`, and the cart link reads `Carrito, vacío` or the count.
- `catalog`: `/catalogo` outside the sales window reads `El catálogo no está abierto` with `Volver al inicio`. In the window, a grid of approved comics with a `Buscar en el catálogo` search and a `Filtrar por género: <genre>` menu.
- `authors`: `/autores` outside the window reads `Los autores llegan con la venta`; in it, the Authors with a comic on sale, each at `/autores/<slug>`.
- `cart`: `/carrito` has lines with `Quitar <title> del carrito`, a total, and the checkout form ([checkout-downloads](checkout-downloads.md)).

## How to get to it (user POV)

`/` and the navigation bar. No account.

## Driving it with agent-browser

Preconditions:

- `$V up` is ready. For the open-sale states, an Edition whose sales window contains today with approved comics; the UI cannot seed those locally ([review](review.md)), so report them unverified.

- **Home.** `$V ab open https://garage-comics.localhost/` and `$V ab wait --text "La próxima Edición viene en camino"` on a fresh database. Run `$V shot storefront home`.
- **Navigation.** `$V ab find role link click --name "Catálogo"` can match the footer too; scope it with `$V ab snapshot -i` and a ref under `navigation "Principal"`. Then `$V ab wait --text "El catálogo no está abierto"`.
- **Authors and cart.** Open `/autores` and expect `Los autores llegan con la venta`. Open `/carrito`, wait for the link `Carrito, vacío` or a line, then judge the page.
- **State from dates.** `$V sql "select name, is_active, sales_open_at, sales_close_at from edition"` decides which state the pages should show.

## Gotchas

- `/carrito` can render an empty `main` when opened directly: the cart waits for client state. Wait for the `Carrito, vacío` link or a line before judging it.
- `El catálogo no está abierto` reads `La venta de esta Edición ya cerró` even when there is no Edition at all; that wording is not a finding on its own.
- A `TanStack Router Devtools` button shows in development only.
