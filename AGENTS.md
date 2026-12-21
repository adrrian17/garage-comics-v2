# Garage Comics

A limited-time store for digital comics by Mexican authors: one TanStack Start app on Cloudflare Workers, Drizzle on D1.

- Done means `pnpm verify` passes, the command CI runs. `pnpm fix` formats and autofixes lint.
- Use the `GLOSSARY.md` terms in code, UI copy and docs, never the synonyms it lists. UI copy is Mexican Spanish.

## Never

- Read, print or commit values from `.env` or `.env.production`. Read `.env.schema` instead.
- Run `pnpm deploy`, `pnpm destroy`, `alchemy` or `db:migrate:deploy` unless asked. They change real Cloudflare resources.

## Read when relevant

- [Code style](docs/agents/code-style.md): error handling and comments.
- [Frontend](docs/agents/frontend.md): `apps/web` routes and components, `packages/ui`.
- [Server and API](docs/agents/server-and-api.md): server functions, webhooks, `packages/auth`.
- [Database](docs/agents/database.md): schema changes and migrations.
- [Environment](docs/agents/environment.md): env vars and Varlock.
- Product scope: `docs/specs/`. Decisions: `docs/adr/`.
