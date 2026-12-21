// Adapted from t3code's .github/scripts/workflow-credentials.test.cjs: the workflows are read as text, job by job and
// step by step, so a change that widens where a secret reaches fails here before it merges.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

// Comments are dropped so a note such as "Fork PRs get no secrets" never reads as a secret.
const read = (name: string) =>
  readFileSync(
    path.join(import.meta.dirname, "..", ".github", "workflows", name),
    "utf-8"
  ).replaceAll(/^ *#[^\n]*\n/gmu, "");

const jobsOf = (workflow: string) => {
  const body = workflow.split(/^jobs:\n/mu)[1] ?? "";

  return new Map(
    body.split(/^(?= {2}[\w-]+:\n)/mu).flatMap((block): [string, string][] => {
      const name = /^ {2}(?<name>[\w-]+):\n/u.exec(block)?.groups?.name;

      return name === undefined ? [] : [[name, block]];
    })
  );
};

const jobOf = (workflow: string, name: string) => {
  const job = jobsOf(workflow).get(name);

  if (job === undefined) {
    throw new Error(`No job named ${name}.`);
  }

  return job;
};

const beforeSteps = (job: string) => job.split(/^ {4}steps:\n/mu)[0] ?? "";
const stepsOf = (job: string) => job.split(/^ {6}- /mu).slice(1);

const stepsReadingSecrets = (job: string) =>
  stepsOf(job).filter((step) => step.includes("secrets."));

const check = read("check.yml");
const deployWorkflow = read("deploy.yml");

const cleanup = read("preview-cleanup.yml");

const verifySteps =
  /"verify": "(?<command>[^"]+)"/u
    .exec(
      readFileSync(
        path.join(import.meta.dirname, "..", "package.json"),
        "utf-8"
      )
    )
    ?.groups?.command?.split(" && ") ?? [];

describe("check.yml", () => {
  const jobs = jobsOf(check);

  it("never gives a job that runs the PR's code a secret", () => {
    const withSecrets = [...jobs].flatMap(([name, job]) =>
      job.includes("secrets.") ? [name] : []
    );

    expect(withSecrets).toStrictEqual([]);
  });

  it("runs every step of pnpm verify, so CI and a local run agree", () => {
    expect(verifySteps.length).toBeGreaterThan(0);

    for (const step of verifySteps) {
      expect(check).toContain(`run: ${step}\n`);
    }
  });

  it("gives each check its own concurrency group, so they never cancel each other", () => {
    const groups = [...jobs.values()].flatMap((job) => {
      const group = /^ {6}group: (?<group>.+)$/mu.exec(job)?.groups?.group;

      return group === undefined ? [] : [group];
    });

    expect(groups.length).toBeGreaterThan(1);
    expect(new Set(groups).size).toBe(groups.length);
    // `github.job` is empty in job-level concurrency, which put every check in one group.
    expect(groups.join("\n")).not.toContain("github.job");
  });

  it("makes the required Check job wait on every other check", () => {
    const needs = /^ {4}needs: \[(?<list>[^\]]+)\]$/mu
      .exec(jobOf(check, "check"))
      ?.groups?.list?.split(", ");

    const checks = [...jobs.keys()].filter(
      (name) => name !== "check" && name !== "deploy"
    );

    expect(new Set(needs)).toStrictEqual(new Set(checks));
  });

  it("deploys only after Check, and never a fork's PR", () => {
    const deploy = jobOf(check, "deploy");

    expect(deploy).toContain("needs: check\n");
    expect(deploy).toContain(
      "github.event.pull_request.head.repo.full_name == github.repository"
    );
  });
});

describe("deploy.yml", () => {
  const deploy = jobOf(deployWorkflow, "deploy");

  it("runs only when check.yml calls it", () => {
    expect(deployWorkflow).toMatch(/^on:\n {2}workflow_call:\n/mu);
  });

  it("gives secrets to the deploy step only", () => {
    expect(beforeSteps(deploy)).not.toContain("secrets.");
    expect(stepsReadingSecrets(deploy)).toHaveLength(1);
    expect(stepsReadingSecrets(deploy)[0]).toMatch(
      /^name: Deploy or destroy\n/u
    );
  });

  it("checks out without keeping the token in git config", () => {
    const checkout = stepsOf(deploy).find((step) =>
      step.includes("actions/checkout")
    );

    expect(checkout).toContain("persist-credentials: false");
  });
});

describe("preview-cleanup.yml", () => {
  const job = jobOf(cleanup, "cleanup");

  it("checks out the base branch, never the PR's code, since pull_request_target holds secrets", () => {
    expect(cleanup).toContain("pull_request_target:");
    expect(job).not.toMatch(/^ +ref: /mu);
    expect(job).not.toContain("pull_request.head.sha");
  });

  it("gives secrets to the destroy step only", () => {
    expect(beforeSteps(job)).not.toContain("secrets.");
    expect(stepsReadingSecrets(job)).toHaveLength(1);
    expect(stepsReadingSecrets(job)[0]).toMatch(/^name: Destroy preview\n/u);
  });

  it("refuses to destroy before any step that holds secrets", () => {
    const names = stepsOf(job).map((step) => step.split("\n")[0]);

    expect(
      names.indexOf("name: Refuse to destroy anything but this PR's preview")
    ).toBeLessThan(names.indexOf("name: Destroy preview"));
  });
});
