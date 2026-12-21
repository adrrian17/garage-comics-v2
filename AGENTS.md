# Garage Comics

A limited-time store for digital comics by Mexican authors: one TanStack Start app on Cloudflare Workers, Drizzle on D1.

- Done means `pnpm verify` passes, the command CI runs. `pnpm fix` formats and autofixes lint.

## Never

- Read, print or commit values from `.env` or `.env.production`. Read `.env.schema` instead.
- Run `pnpm deploy`, `pnpm destroy` or `alchemy` unless asked. They change real Cloudflare resources.
