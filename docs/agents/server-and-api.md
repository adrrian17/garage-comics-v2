# Server and API

- Gate Admin and Author server functions with `adminMiddleware` or `authorMiddleware` (`apps/web/src/functions/`). Enforce every rule on the server, not only in the form.
- Shared packages take config or initialized clients from the app.
- Stripe webhooks must stay safe to replay. Answer 500 when a step needs a retry, so Stripe delivers the event again. Never create endpoints by hand in the Dashboard; each stage's come from `packages/infra/alchemy.run.ts`.
- Skills: `better-auth-best-practices`, `better-auth-security-best-practices` and `email-and-password-best-practices` for auth; `review-logging-patterns` and `build-audit-logs` for logging and audit trails.
