import { describe, expect, it } from "vite-plus/test";

import { ruleReports } from "../test/harness.ts";

describe("require-suppression-reason", () => {
  it("allows a reason after --", () => {
    expect(
      ruleReports(
        "require-suppression-reason",
        "// oxlint-disable-next-line no-console -- printed by the CLI.\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeFalsy();
  });

  it("allows a reason on the line above", () => {
    expect(
      ruleReports(
        "require-suppression-reason",
        "// The CLI prints this.\n// oxlint-disable-next-line no-console\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeFalsy();
  });

  it("reports a bare directive", () => {
    expect(
      ruleReports(
        "require-suppression-reason",
        "// oxlint-disable-next-line no-console\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });
});
