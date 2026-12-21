# Database

- Change `packages/db/src/schema/`, run `pnpm db:generate`, and read the generated SQL before you keep it.
- Keep third-party table names as the library defines them, such as Better Auth's `user`, even where `GLOSSARY.md` prefers another word.
