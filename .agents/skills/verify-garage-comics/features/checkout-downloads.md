# Checkout and downloads

A Customer pays for the comics in the cart with Stripe Checkout, waits for the payment to confirm, and receives a Download Link by email for the watermarked PDFs. Not drivable from the UI locally.

## Sub-features

- `checkout-form`: `/carrito` has `Tu correo` and a pay button; it creates a Stripe Checkout Session and sends the browser to it.
- `checkout-confirm`: `/compra/lista` reads `Estamos confirmando tu pago` until the `checkout.session.completed` webhook (`/api/stripe/webhook`) marks the Order paid and emails the link.
- `downloads`: `/descargas/$downloadLinkId` reads `Tus cómics` with a `Descargar PDF` per comic. The Watermarker container (Docker) prepares a watermarked copy of each comic; a link works for 24 hours.

## How to get to it (user POV)

Add a comic from `/catalogo` or an Author page, open `/carrito`, enter an email. Then follow the link in the email. No account.

## Driving it with agent-browser

Preconditions:

- A comic on sale: an approved comic from an Author, in an Edition whose sales window contains today. Authors need Stripe Connect onboarding, which the local emulator (`http://localhost:4009`, no `/v1/accounts`) lacks, so this precondition cannot be met and every journey below is unverified. Do not insert rows to get past it.
- Docker running, for `downloads`.

- **Cart.** `$V ab open https://garage-comics.localhost/carrito`, wait for a line, `$V ab find label "Tu correo" fill <email>`, click the pay button.
- **Pay.** The emulator serves a Checkout page and posts the webhook to the app. Then `/compra/lista` reads `Estamos confirmando tu pago` and changes when the Order is paid.
- **Download.** Open the link from the newest email `.txt` and click `Descargar PDF`.
- **Stored.** `$V sql "select * from \"order\""` shows an Order with a paid status; `order_item`, `download_link`, `download_copy` and `transfer` rows follow.

## Gotchas

- Authors cannot be onboarded locally, so Transfers (`Envíos de fondos`) never complete here.
- Never use real Stripe keys to get around this; the development defaults point at the emulator on purpose.
- The Download Link expires after 24 hours in the database; R2 deletes the copy up to a day later.
