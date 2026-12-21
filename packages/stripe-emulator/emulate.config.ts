import { execFileSync } from "node:child_process";

import "varlock/auto-load";

// The emulator listens where the app's STRIPE_API_URL points, and its checkout page links back to that address.
const api = new URL(process.env.STRIPE_API_URL ?? "");

// The emulator keeps state in memory, rejects inline `price_data`, ignores `expires_at` and lacks `/v1/accounts` and
// `/v1/account_sessions` (emulate@0.13.1). Connect onboarding needs real Stripe test keys and STRIPE_API_URL=https://api.stripe.com
// in .env; then nothing is emulated and webhooks miss the local app, so test payouts as ADMIN_EMAIL at /admin/pagos.
// Forward Connect events with `stripe listen --forward-connect-to <url>/api/stripe/connect-webhook`; its secret goes in STRIPE_WEBHOOK_SECRET.
if (api.hostname !== "localhost") {
  process.stdout.write(
    `STRIPE_API_URL is ${api.origin}, not the local emulator; the emulator stays off.\n`
  );
  process.exit(0);
}

// portless picks the app's address, which depends on the checkout (a worktree gets its own prefix).
// oxlint-disable-next-line sonarjs/no-os-command-from-path -- dev-only script; portless is a pinned devDependency that pnpm puts first on PATH.
const appUrl = execFileSync("portless", ["get", "garage-comics"], {
  encoding: "utf-8",
}).trim();

export default {
  stripe: {
    port: Number(api.port),
    baseUrl: api.origin,
    webhooks: [
      {
        url: `${appUrl}/api/stripe/webhook`,
        events: ["checkout.session.completed", "checkout.session.expired"],
        secret: process.env.STRIPE_WEBHOOK_SECRET,
      },
    ],
  },
};
