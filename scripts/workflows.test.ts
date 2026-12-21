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

const ci = read("ci.yml");
const cleanup = read("preview-cleanup.yml");

describe("ci.yml", () => {
  it("never gives the job that runs the PR's code a secret", () => {
    expect(jobOf(ci, "check")).not.toContain("secrets.");
  });

  it("gives secrets to the deploy step only", () => {
    const deploy = jobOf(ci, "deploy");

    expect(beforeSteps(deploy)).not.toContain("secrets.");
    expect(stepsReadingSecrets(deploy)).toHaveLength(1);
    expect(stepsReadingSecrets(deploy)[0]).toMatch(
      /^name: Deploy or destroy\n/u
    );
  });

  it("never deploys a fork's PR, which gets no secrets", () => {
    expect(beforeSteps(jobOf(ci, "deploy"))).toContain(
      "github.event.pull_request.head.repo.full_name == github.repository"
    );
  });

  it("checks out the deploy without keeping the token in git config", () => {
    const checkout = stepsOf(jobOf(ci, "deploy")).find((step) =>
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
