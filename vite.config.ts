import ultraciteFmt from "ultracite/oxfmt";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import drizzle from "ultracite/oxlint/drizzle";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import playwright from "ultracite/oxlint/playwright";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import tanstack from "ultracite/oxlint/tanstack";
import tanstackJsPlugins from "ultracite/oxlint/tanstack/js-plugins";
import vitest from "ultracite/oxlint/vitest";
import { defineConfig } from "vite-plus";

const jsPlugins = selectJsPlugins([
  "github",
  "sonarjs",
  "tsdoc",
  "react-doctor",
]);

// Not covered by Ultracite's shared ignores.
const extraIgnores = ["apps/web/.tanstack/**", ".claude/**", "packages/ui/**"];

export default defineConfig({
  lint: {
    env: core.env ?? {},
    extends: [
      core,
      react,
      tanstack,
      drizzle,
      playwright,
      vitest,
      tanstackJsPlugins,
      shadcn,
      antiSlop,
      jsPlugins,
    ],
    ignorePatterns: [...(core.ignorePatterns ?? []), ...extraIgnores],
    jsPlugins: [
      ...jsPlugins.jsPlugins,
      ...shadcn.jsPlugins,
      "./oxlint-plugin-garage-comics/index.ts",
    ],
    options: {
      reportUnusedDisableDirectives: "error",
      typeAware: true,
      typeCheck: true,
    },
    rules: {
      "garage-comics/no-em-dash-copy": "error",
      "garage-comics/no-forward-ref": "error",
      "garage-comics/no-low-value-comments": "error",
      "garage-comics/no-silent-catch-fallback": "error",
      "garage-comics/no-unreasoned-state-sync": "error",
      "garage-comics/require-suppression-reason": "error",
      // Server code logs with evlog, so its wide events reach the drains.
      "no-console": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@radix-ui/*", "radix-ui"],
              message:
                "packages/ui uses shadcn/ui on Base UI; use @base-ui/react or a @garage-comics/ui component.",
            },
          ],
        },
      ],
    },
    overrides: [
      {
        // Only deploy and dev tooling reads process.env. The Worker reads bindings from `cloudflare:workers`, and shared
        // packages take their config from the app.
        files: ["apps/web/**", "packages/auth/**", "packages/db/src/**"],
        rules: { "node/no-process-env": "error" },
      },
      {
        // The rules' own fixtures and constants hold the text they forbid.
        files: ["oxlint-plugin-garage-comics/**"],
        rules: { "garage-comics/no-em-dash-copy": "off" },
      },
      {
        // pnpm loads this CommonJS file by name, so it has no types to check against.
        files: [".pnpmfile.cjs"],
        rules: {
          "github/filenames-match-regex": "off",
          "typescript/no-unsafe-argument": "off",
          "typescript/no-unsafe-assignment": "off",
          "typescript/no-unsafe-call": "off",
          "typescript/no-unsafe-member-access": "off",
          "typescript/no-unsafe-return": "off",
          "typescript/strict-boolean-expressions": "off",
        },
      },
      {
        // CodeRabbit loads this file by name.
        files: [".coderabbit.config.ts"],
        rules: { "github/filenames-match-regex": "off" },
      },
    ],
    settings: jsPluginSettings,
  },
  fmt: {
    ...ultraciteFmt,
    ignorePatterns: [...(ultraciteFmt.ignorePatterns ?? []), ...extraIgnores],
  },
  staged: {
    "*.{js,ts,jsx,tsx,vue,svelte,json,jsonc,css,md}": "vp check --fix",
    // knip checks the whole repo, so it takes no file list.
    "{*.{js,jsx,ts,tsx,mjs,cjs,mts,cts},package.json,knip.jsonc}": () => "knip",
  },
});
