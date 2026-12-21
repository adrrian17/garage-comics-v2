import { describe, expect, it } from "vite-plus/test";

import { ruleReports } from "../test/harness.ts";

describe("no-em-dash-copy", () => {
  it("allows em dashes in comments", () => {
    expect(
      ruleReports(
        "no-em-dash-copy",
        "// Edición — ventana\nexport const a = 1;\n"
      )
    ).toBeFalsy();
  });

  it("allows hyphens and en dashes", () => {
    expect(
      ruleReports(
        "no-em-dash-copy",
        'export const label = "1–2 días - Inscripción";\n'
      )
    ).toBeFalsy();
  });

  it("reports a string literal", () => {
    expect(
      ruleReports(
        "no-em-dash-copy",
        'export const label = "Edición — abierta";\n'
      )
    ).toBeTruthy();
  });

  it("reports a template literal", () => {
    expect(
      ruleReports(
        "no-em-dash-copy",
        "export const label = `Autor — sin nombre`;\n"
      )
    ).toBeTruthy();
  });

  it("reports JSX text", () => {
    expect(
      ruleReports(
        "no-em-dash-copy",
        "export const Label = () => <p>Venta — abierta</p>;\n"
      )
    ).toBeTruthy();
  });
});
