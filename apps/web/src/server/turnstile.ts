import { env } from "cloudflare:workers";
import { z } from "zod";

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const siteverifyResult = z.object({ success: z.boolean() });

/** Asks Cloudflare whether a Turnstile token is genuine. A token is single-use, so the form renders a new widget after every attempt. */
export const verifyTurnstile = async (
  token: string,
  remoteIp: string | null
) => {
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET_KEY);
  body.append("response", token);

  if (remoteIp !== null) {
    body.append("remoteip", remoteIp);
  }

  const response = await fetch(SITEVERIFY_URL, { method: "POST", body });

  // An outage is not a bot: throwing lets the form ask the person to try again.
  if (!response.ok) {
    throw new Error(`Turnstile siteverify answered ${response.status}`);
  }

  return siteverifyResult.parse(await response.json()).success;
};
