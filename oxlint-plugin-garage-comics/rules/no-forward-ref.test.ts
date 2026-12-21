import { describe, expect, it } from "vite-plus/test";

import { ruleReports } from "../test/harness.ts";

describe("no-forward-ref", () => {
  it("allows a ref taken as a prop", () => {
    expect(
      ruleReports(
        "no-forward-ref",
        'import type { Ref } from "react";\n\nexport const Box = ({ ref }: { ref?: Ref<HTMLDivElement> }) => <div ref={ref} />;\n'
      )
    ).toBeFalsy();
  });

  it("reports a named import", () => {
    expect(
      ruleReports(
        "no-forward-ref",
        'import { forwardRef } from "react";\n\nexport const wrap = forwardRef;\n'
      )
    ).toBeTruthy();
  });

  it("reports a member access", () => {
    expect(
      ruleReports(
        "no-forward-ref",
        'import React from "react";\n\nexport const wrap = React.forwardRef;\n'
      )
    ).toBeTruthy();
  });
});
