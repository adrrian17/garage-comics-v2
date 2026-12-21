---
name: verify-garage-comics
description: Drive the real Garage Comics web app (TanStack Start on a local Cloudflare Worker, https://garage-comics.localhost) in a browser to prove a change works. Use after changing routes, UI, server functions, auth or emails, when lint and tests are not enough. Launches `pnpm dev`, signs in as the Admin with the magic link `alchemy dev` writes to a file, drives features with agent-browser, and keeps screenshots and ARIA snapshots as evidence.
---

# Verify Garage Comics

Every command runs from the repo root through one helper:

```bash
V=.agents/skills/verify-garage-comics/scripts/verify-garage-comics.sh
```

`$V` with no arguments prints its usage. State lives in `/tmp/verify-garage-comics/state`, evidence in `/tmp/verify-garage-comics/evidence/<run id>`. Set `VERIFY_GARAGE_COMICS_DIR` to move both. The UI is in Spanish.

## Launch

```bash
$V up
```

It runs `pnpm dev` in the background (the Worker, a local D1 database, R2, the Watermarker container and a Stripe emulator, behind portless at `https://garage-comics.localhost`) and waits until `GET /api/auth/ok` answers 200. Portless answers 404 until the Worker registers, so 200 is the ready signal. Then it applies the committed migrations in `packages/db/src/migrations` to the local D1 file, only when that file has no `edition` table (a fresh checkout reuses Alchemy state that says migrations ran). Ready means `$V up` printed `ready:`. The dev log is `/tmp/verify-garage-comics/state/dev.log`.

- Local only. Never run `pnpm deploy`, `pnpm destroy` or `alchemy`, and never read `.env` or `.env.production`. `.env.schema` has development defaults, so no `.env` is needed.
- **Docker must be running.** `alchemy dev` builds the Watermarker container. Without Docker, `$V up` stops and says so; report downloads as unverified. Never start Docker yourself.
- One instance per checkout. `$V up` refuses when `https://garage-comics.localhost` already answers and this run did not start it. Never drive someone else's stack.
- The local database starts empty: no Edition, no Authors, no comics. The storefront reads `La próxima Edición viene en camino` until the Admin creates and activates an Edition ([editions](features/editions.md)). The database persists in `packages/infra/.alchemy/local/` (gitignored), so name every record with the run id and never count rows.

## Doctor

```bash
$V doctor
```

Read-only. It confirms the `pnpm dev` this run started is alive, the portless route is served by its process tree, `/api/auth/ok` answers 200, the local D1 has the `edition` table, Docker is running and `agent-browser` is installed. Every line must say `ok`. Run it first whenever anything looks off.

`agent-browser` missing: `npm i -g agent-browser && agent-browser install`.

## Drive

Sign in first:

```bash
$V login            # the Admin, admin@example.com (ADMIN_EMAIL's development default)
$V login <email>    # an account that already exists
```

It opens `/entrar`, waits for React to hydrate the form, fills `Correo`, clicks `Mandarme el link`, and waits for `Revisa tu correo`. `alchemy dev` writes each email body to `packages/infra/.alchemy/local/email/text/<id>.txt` with no recipient, so the helper takes the newest link written after the click. Sign in one account at a time. It opens the link and waits for `/admin`. The browser session is named `verify-garage-comics` and keeps its cookies until `$V down`.

Then drive with agent-browser through the helper, so every command hits the same session:

```bash
$V ab open https://garage-comics.localhost/admin/ediciones
$V ab snapshot -i                                    # interactive elements with @eN refs
$V ab find role button click --name "Crear Edición"
$V ab find label "Nombre" fill "Edición Verify 123"
$V ab wait --text "Edición creada."
$V pick "Abren propuestas" 7                         # date field button, days from today
$V settle                                            # after a toast or dialog, before the next click
```

- **Hydration.** The server renders forms without `preventDefault`. A click before React attaches submits natively (a GET back to the same page that clears the fields, with no error). After `$V ab open` on a page whose first act is a form, wait with `$V ab wait --fn 'Object.keys(document.querySelector("form")||{}).some(k=>k.startsWith("__reactProps$"))'`. `$V login` already does.
- **Dates.** The date fields are buttons that open a Spanish calendar and do not take typed dates. `$V pick <field> <days>` opens one, steps months if needed, picks the day and closes it.
- Run `agent-browser skills get core` once for the full command set. Prefer `find role`, `find label` and `wait --text` over refs; refs change after every navigation.
- A `TanStack Router Devtools` button on screen is dev-only noise.

Each feature's recipe is in [features/README.md](features/README.md). Drive every entry point the map lists for the feature you changed.

## Evidence

```bash
$V shot <feature> <step>   # full-page PNG plus URL and ARIA snapshot
$V sql "<query>"           # read-only query on the local D1 file
$V evidence                # prints this run's evidence directory
```

`shot` writes `<evidence>/<feature>/<step>.png` and `<step>.aria.txt`. Report those paths.

Proof standards:

- Go through the real user path: links, labelled controls and buttons. Do not call server functions directly or write to the database to set up the state under test.
- Capture the action and the result: the filled form before submitting, then the resulting page.
- Check side effects next to the screen: `$V sql` for rows (tables: `edition`, `proposal`, `registration`, `comic`, `order`, `order_item`, `transfer`, `download_link`, `user`, `session`) and the email `.txt` files for messages.
- The Stripe emulator (`http://localhost:4009`) has no Connect, so no Author can be onboarded locally. Journeys that need one (review of comics, checkout, downloads) report that precondition; never fake the state to pass.
- The Turnstile widget always passes locally (Cloudflare test keys) but loads its script from `challenges.cloudflare.com`, so it needs network access.

## Cleanup

```bash
$V down
```

It closes the `verify-garage-comics` browser session and stops exactly the process tree `$V up` started (pnpm, vp, portless, Alchemy, the emulator). Evidence stays in `/tmp/verify-garage-comics/evidence/`. Never kill by process name.

Records you created stay in the local database on purpose. Delete `packages/infra/.alchemy/` while nothing runs for a clean slate; the next `$V up` rebuilds it. Say in the report which rows remain.

## Helpers

`scripts/verify-garage-comics.sh` is the only helper. Its subcommands are `up`, `doctor`, `login [email]`, `ab <agent-browser args>`, `shot <feature> <step>`, `settle`, `pick <field> <days>`, `sql <query>`, `url`, `evidence` and `down`. It needs `pnpm`, `docker`, `sqlite3`, `curl`, `node` and `agent-browser`.
