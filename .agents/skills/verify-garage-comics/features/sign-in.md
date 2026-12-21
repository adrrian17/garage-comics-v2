# Sign in with a magic link

Admins and Authors have no password: they ask for a link at `/entrar`, open it from their email, and land on their panel. Customers have no account. `$V login` is this journey for the Admin and was proven in the run that wrote this skill.

## Sub-features

- `signin-request`: `/entrar` takes a `Correo` and sends the link; the page then reads `Revisa tu correo` with the address, and `Usar otro correo` goes back.
- `signin-link`: the link works once and expires in 5 minutes. A failed one returns to `/entrar?error=...` with an alert (`Ese link ya venció o ya se usó. Pide uno nuevo.`, or `Ese correo no tiene cuenta en Garage Cómics.` for an unknown address that may not sign up).
- `signin-landing`: the Admin's account is created with the Admin role on its first request; the Admin lands on `/admin` and an Author on `/autor`.
- `signin-guard`: `/admin` redirects a signed-out visitor to `/entrar`.

## How to get to it (user POV)

Footer link `Entrar`, or `/entrar`. Account: the Admin, `admin@example.com`. There is no Author account locally: Authors are created by a paid Registration, which needs Stripe Connect (see [checkout-downloads](checkout-downloads.md)).

## Driving it with agent-browser

Preconditions:

- `$V up` is ready and no `verify-garage-comics` browser session is signed in (`$V down` clears it).

- **Request.** `$V ab open https://garage-comics.localhost/entrar`, wait for hydration, `$V ab find label Correo fill admin@example.com`, then `$V ab find role button click --name "Mandarme el link"` and `$V ab wait --text "Revisa tu correo"`. Run `$V shot sign-in requested`.
- **Open the link.** Read the newest file in `packages/infra/.alchemy/local/email/text/` written after the click; its first line reads `Entra a Garage Cómics con este link:`. `$V ab open <url>` and `$V ab wait --url "**/admin"`. Or run `$V login`, which does all of this.
- **Landing.** The URL is `/admin` and the page greets `Hola admin`. Run `$V shot sign-in admin`.
- **Stored.** `$V sql "select email, role from user where email = 'admin@example.com'"` returns role `admin`, and `select count(*) from session` is at least 1.
- **Guard.** After `$V down` and a new browser session, `$V ab open https://garage-comics.localhost/admin` ends on `/entrar`. Not driven when this skill was written.
- **Errors.** Open the same link twice and expect `/entrar?error=...` with the alert above. Not driven when this skill was written.

## Gotchas

- Every `alchemy dev` email goes to a file, never out, and carries no recipient. Old links stay in the directory; take the newest after the request, and sign in one account at a time.
- A click on `Mandarme el link` before hydration reloads `/entrar?` and clears the field, with no error shown.
- An address with no account and sign-up closed gets no email; `$V login` then fails after 30 s.
