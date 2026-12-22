# Remaining work

What Garage Cómics v1 still needs, compared against `docs/specs/0001-garage-comics-v1.md` on 2026-12-21. The items are in the order we plan to do them. Delete an item in the PR that finishes it.

## Features

1. **Author profile photo.** Story 15 asks for a photo on the Author's public page. `author_profile` has no column for one, so the page shows initials.
2. **Edit an Edition.** `/admin/ediciones` can create and activate an Edition, but not change one. A wrong date can only be fixed in the database. The spec does not ask for this, but we need it before a real Edition opens. `registerPayment` in `apps/web/src/server/registrations.ts` records the Edition's current price as the amount paid, so a price change must not affect Registrations that are already being paid.
3. **See past Editions.** Story 3 is partly done. The data is kept and `/admin/compras` lists Orders from every Edition, but `/admin/propuestas` shows only the active Edition and `/admin/comics` reviews one Edition at a time.
4. **Resolve a stuck Transfer.** `/admin/envios` is read-only. An Admin cannot retry a Transfer or mark one as sent by hand, so a Transfer sent by hand in Stripe stays on the list.
5. **Resend the acceptance email.** When the email with the Registration payment link fails, the Admin sees a warning but has no button to send it again.

## Smaller improvements

- Email an Author when Stripe asks for new account details. Garage Cómics is responsible for collecting them.
- Delete replaced covers and PDFs from the `comics` bucket. A file may still belong to an older Edition, so check every `edition_comic` row first.
- Add a sitemap, and Open Graph tags so that shared comic links show a cover.

## Before the first real sale

- Pay an OXXO voucher and let another one expire. PR #6 lists both as untested.
- Open the Balances and Payouts list components with real Stripe test keys. PR #10 lists them as untested, because the local emulator has no Account Sessions.
- Publish a privacy notice. The site has none, and it stores Customer emails and Author details. Ask someone with legal knowledge to review it.
