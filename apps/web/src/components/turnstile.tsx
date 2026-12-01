import { useCallback } from "react";

// Turnstile calls this global once its API is ready.
const ONLOAD_CALLBACK = "onTurnstileLoad";

/** Add to the `head` scripts of a route that renders `<Turnstile>`. */
export const turnstileScript = {
  src: `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=${ONLOAD_CALLBACK}`,
  async: true,
  defer: true,
};

// A blocked or failed script never defines the API, so the form stops waiting and says so.
const LOAD_TIMEOUT_MS = 10_000;

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      language: string;
      callback: () => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    }
  ) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    [ONLOAD_CALLBACK]?: () => void;
  }
}

/** `unavailable`: the script did not load, so no widget shows and the form must say so. */
export type TurnstileStatus = "unverified" | "verified" | "unavailable";

let loaded: PromiseWithResolvers<TurnstileApi> | null = null;

// The async script can finish before or after the first widget mounts; both paths resolve the same promise.
const turnstileLoaded = async () => {
  if (loaded === null) {
    loaded = Promise.withResolvers();
    const { resolve } = loaded;

    const resolveIfReady = () => {
      if (window.turnstile !== undefined) {
        resolve(window.turnstile);
      }
    };

    window[ONLOAD_CALLBACK] = resolveIfReady;
    resolveIfReady();
  }

  return await loaded.promise;
};

const waitForTurnstile = async () => {
  const timeout = Promise.withResolvers<never>();

  const timer = setTimeout(() => {
    timeout.reject(new Error("Turnstile did not load"));
  }, LOAD_TIMEOUT_MS);

  try {
    return await Promise.race([turnstileLoaded(), timeout.promise]);
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Cloudflare Turnstile inside a form. Turnstile adds a hidden `cf-turnstile-response` field to the form, which the
 * server verifies. A token works once: remount the widget (change its `key`) after each attempt.
 */
export const Turnstile = ({
  siteKey,
  onStatusChange,
}: {
  siteKey: string;
  onStatusChange: (status: TurnstileStatus) => void;
}) => {
  const mount = useCallback(
    (container: HTMLDivElement) => {
      let widgetId: string | null = null;
      let isMounted = true;

      const render = (turnstile: TurnstileApi) => {
        if (!isMounted) {
          return;
        }

        widgetId = turnstile.render(container, {
          sitekey: siteKey,
          language: "es",
          callback: () => {
            onStatusChange("verified");
          },
          // Turnstile shows its own message for these and retries by itself.
          "expired-callback": () => {
            onStatusChange("unverified");
          },
          "error-callback": () => {
            onStatusChange("unverified");
          },
        });
      };

      const loadedOrLate = async () => {
        try {
          return await waitForTurnstile();
        } catch {
          if (isMounted) {
            onStatusChange("unavailable");
          }

          // A slow network can finish after the timeout; the widget still appears then.
          const late = await turnstileLoaded();

          if (isMounted) {
            onStatusChange("unverified");
          }

          return late;
        }
      };

      const renderWhenLoaded = async () => {
        render(await loadedOrLate());
      };

      void renderWhenLoaded();

      return () => {
        isMounted = false;

        if (widgetId !== null) {
          window.turnstile?.remove(widgetId);
        }
      };
    },
    [siteKey, onStatusChange]
  );

  return <div ref={mount} className="min-h-[65px]" />;
};
