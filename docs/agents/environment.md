# Environment

- Declare each env var once in the root `.env.schema`. Apps and packages pick what they use with `@import(../../, pick=[...])` in their own `.env.schema`. Run `pnpm env:generate` after a schema change.
- Development needs no `.env`: the schema has defaults when `APP_ENV=development`.
