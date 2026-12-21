# Proposal form

Anyone, with no account, asks to take part in the active Edition at `/propuesta`. Sending costs nothing; an Admin reviews it ([review](review.md)). Not driven when this skill was written; the locators below come from an earlier run on the live page.

## Sub-features

- `proposal-closed`: with no active Edition or outside the proposal window, `Las propuestas están cerradas` and a link home.
- `proposal-form`: with proposals open, a form with `Nombre`, `Correo`, `Portafolio (opcional)`, `Cuéntanos de ti y de tu cómic`, a Turnstile widget and a send button that stays disabled until the widget verifies.
- `proposal-sent`: a confirmation after sending, and the email `Recibimos tu propuesta para <Edition>`.

## How to get to it (user POV)

Nav link `Participa`, the home page button, or `/propuesta`. No account.

## Driving it with agent-browser

Preconditions:

- An Edition is active with proposals open ([editions](editions.md): create, then activate).
- For `proposal-closed`, no Edition is active (a fresh database).

- **Closed.** `$V ab open https://garage-comics.localhost/propuesta` and `$V ab wait --text "Las propuestas están cerradas"`. Run `$V shot proposal closed`.
- **Open.** After activating an Edition, reload `/propuesta`, wait for hydration, and confirm `$V ab find label Nombre`, `Correo`, `Portafolio (opcional)` and `Cuéntanos de ti y de tu cómic` exist with `$V ab snapshot -i`. Run `$V shot proposal open`.
- **Send.** Fill the four fields with `Verify <run id>` values, wait for the widget to verify, click the send button and wait for the confirmation. This needs network access for Turnstile. Then `$V sql "select name, email, status from proposal"` shows the row and a `.txt` with `Recibimos tu propuesta para` appears in the email directory.

## Gotchas

- The form is public; the Admin session sees the same form.
- The Turnstile keys in development are Cloudflare's test keys: the widget always passes, but it fetches its script from `challenges.cloudflare.com`. Offline, it reads as unavailable and the button stays disabled; report the send as unverified.
- Do not report `Las propuestas están cerradas` on a fresh database as a bug: there is no active Edition.
