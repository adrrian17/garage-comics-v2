import { describe, expect, it } from "vite-plus/test";

import { ruleReports } from "../test/harness.ts";

describe("no-silent-catch-fallback", () => {
  it("allows a catch that logs before falling back", () => {
    expect(
      ruleReports(
        "no-silent-catch-fallback",
        "export const read = (load: () => string, warn: (e: unknown) => void) => {\n  try {\n    return load();\n  } catch (error) {\n    warn(error);\n\n    return null;\n  }\n};\n",
        "apps/web/src/example.ts"
      )
    ).toBeFalsy();
  });

  it("allows a catch that returns a typed result", () => {
    expect(
      ruleReports(
        "no-silent-catch-fallback",
        'export const read = (load: () => string) => {\n  try {\n    return load();\n  } catch {\n    return { status: "failed" };\n  }\n};\n',
        "apps/web/src/example.ts"
      )
    ).toBeFalsy();
  });

  it("reports a catch that returns null", () => {
    expect(
      ruleReports(
        "no-silent-catch-fallback",
        "export const read = (load: () => string) => {\n  try {\n    return load();\n  } catch {\n    return null;\n  }\n};\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });

  it("reports a catch that returns an empty array", () => {
    expect(
      ruleReports(
        "no-silent-catch-fallback",
        "export const read = (load: () => string[]) => {\n  try {\n    return load();\n  } catch {\n    return [];\n  }\n};\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });
});
