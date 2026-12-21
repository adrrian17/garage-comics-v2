import { describe, expect, it } from "vite-plus/test";

import { ruleReports } from "../test/harness.ts";

describe("no-low-value-comments", () => {
  it("allows a comment that says why", () => {
    expect(
      ruleReports(
        "no-low-value-comments",
        "// D1 runs a batch as one transaction, so a failed switch keeps the previous Edition active.\nexport const batch = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeFalsy();
  });

  it("allows a suppression directive", () => {
    expect(
      ruleReports(
        "no-low-value-comments",
        "// oxlint-disable-next-line no-console -- dev only.\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeFalsy();
  });

  it("reports a section divider", () => {
    expect(
      ruleReports(
        "no-low-value-comments",
        "// ----- Helpers -----\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });

  it("reports commented-out code", () => {
    expect(
      ruleReports(
        "no-low-value-comments",
        "// const legacy = loadEdition();\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });

  it("reports a comment that repeats the name", () => {
    expect(
      ruleReports(
        "no-low-value-comments",
        "// Edition price\nexport const editionPrice = 70;\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });

  it("reports a TODO with no issue", () => {
    expect(
      ruleReports(
        "no-low-value-comments",
        "// TODO handle OXXO\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });

  it("reports a comment over four lines", () => {
    expect(
      ruleReports(
        "no-low-value-comments",
        "// one\n// two\n// three\n// four\n// five\nexport const a = 1;\n",
        "apps/web/src/example.ts"
      )
    ).toBeTruthy();
  });
});
