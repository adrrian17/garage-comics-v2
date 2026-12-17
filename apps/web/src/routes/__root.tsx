import { Toaster } from "@garage-comics/ui/components/sonner";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import type { ReactNode } from "react";

import { CountdownBar } from "@/components/countdown-bar";
import Footer from "@/components/footer";
import SiteHeader from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { getCountdownEdition } from "@/functions/editions";
import { getSession } from "@/functions/session";
import { useDashboardHome } from "@/lib/use-dashboard-home";

import appCss from "../index.css?url";

const EDITION_STALE_MS = 60_000;

const RootDocument = ({ children }: { children: ReactNode }) => (
  <html lang="es-MX" suppressHydrationWarning>
    <head>
      <HeadContent />
    </head>
    <body className="storefront">
      {children}
      <Scripts />
    </body>
  </html>
);

const RootComponent = () => {
  // The Admin and Author areas bring their own sidebar layout instead of the public chrome.
  const isDashboard = useDashboardHome() !== undefined;
  const edition = Route.useLoaderData();

  return (
    <>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        disableTransitionOnChange
        storageKey="vite-ui-theme"
      >
        {isDashboard ? (
          <Outlet />
        ) : (
          <div className="grid min-h-svh grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr_auto]">
            <SiteHeader />
            <div>
              <CountdownBar edition={edition} />
            </div>
            <Outlet />
            <Footer />
          </div>
        )}
        <Toaster richColors />
      </ThemeProvider>
      {/* Bottom right, so it does not cover the account menu at the foot of the dashboard sidebar. */}
      <TanStackRouterDevtools position="bottom-right" />
    </>
  );
};

export const Route = createRootRoute({
  shellComponent: RootDocument,
  component: RootComponent,
  beforeLoad: async () => ({ session: await getSession() }),
  // The countdown on every public page needs the active Edition; a minute-old phase is close enough between navigations.
  // The server logs a failed read; a failed request (offline, a 5xx) also just hides the bar instead of the page.
  loader: async () => await getCountdownEdition().catch(() => null),
  staleTime: EDITION_STALE_MS,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Garage Cómics" },
      {
        name: "description",
        content:
          "Tienda de cómics digitales de autores mexicanos, abierta por tiempo limitado.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico" },
    ],
  }),
});
