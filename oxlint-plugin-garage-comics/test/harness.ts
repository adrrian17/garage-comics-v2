import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const pluginPath = path.join(import.meta.dirname, "..", "index.ts");

const oxlintBin = path.join(
  path.dirname(createRequire(import.meta.url).resolve("oxlint/package.json")),
  "bin",
  "oxlint"
);

/** Runs real oxlint with only `ruleName` on `source`, so a rule is tested the way lint runs it. */
const lint = (ruleName: string, source: string, filename: string) => {
  const dir = mkdtempSync(path.join(tmpdir(), "garage-comics-oxlint-"));

  try {
    const sourcePath = path.join(dir, filename);

    mkdirSync(path.dirname(sourcePath), { recursive: true });
    writeFileSync(sourcePath, source);
    writeFileSync(
      path.join(dir, ".oxlintrc.json"),
      JSON.stringify({
        jsPlugins: [pluginPath],
        rules: { [`garage-comics/${ruleName}`]: "error" },
      })
    );

    const run = spawnSync(
      process.execPath,
      [oxlintBin, "--config", path.join(dir, ".oxlintrc.json"), sourcePath],
      { encoding: "utf-8" }
    );

    return { failed: run.status !== 0, output: `${run.stdout}${run.stderr}` };
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
};

/** Whether `ruleName` reports on `source`. A run that fails for any other reason throws, so a broken setup never passes. */
export const ruleReports = (
  ruleName: string,
  source: string,
  filename = "apps/web/src/example.tsx"
) => {
  const { failed, output } = lint(ruleName, source, filename);
  const reported = output.includes(`garage-comics(${ruleName})`);

  if (failed && !reported) {
    throw new Error(output);
  }

  return reported;
};
