import { describe, expect, it } from "vite-plus/test";

import { ruleReports } from "../test/harness.ts";

describe("no-unreasoned-state-sync", () => {
  it("allows a component without effects", () => {
    expect(
      ruleReports(
        "no-unreasoned-state-sync",
        "export const A = ({ n }: { n: number }) => <p>{n * 2}</p>;\n"
      )
    ).toBeFalsy();
  });

  it("reports an effect", () => {
    expect(
      ruleReports(
        "no-unreasoned-state-sync",
        'import { useEffect } from "react";\n\nexport const A = () => {\n  useEffect(() => {}, []);\n\n  return null;\n};\n'
      )
    ).toBeTruthy();
  });

  it("reports a layout effect through the namespace", () => {
    expect(
      ruleReports(
        "no-unreasoned-state-sync",
        'import React from "react";\n\nexport const A = () => {\n  React.useLayoutEffect(() => {}, []);\n\n  return null;\n};\n'
      )
    ).toBeTruthy();
  });
});
