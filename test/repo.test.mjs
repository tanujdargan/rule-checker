/**
 * Repo-mode tests: P21, P20, P1, P2, and R13 each fail on a bad change and
 * pass on a good change.
 */

import assert from "node:assert/strict";
import { chmodSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { createRepo, git, readFixture, runCli, stageAll, write } from "./helpers.mjs";

/**
 * Create a repo with an initial commit so later diffs have a base.
 *
 * @param {string} dir Repository path.
 */
function commitBase(dir) {
  write(dir, "README.md", "base\n");
  stageAll(dir);
  git(dir, ["commit", "-qm", "base"]);
}

/**
 * Run repo mode against staged changes.
 *
 * @param {string} dir Repository path.
 * @param {string[]} [extra] Extra CLI args.
 */
function checkRepo(dir, extra = []) {
  return runCli(["repo", "--staged", "--cwd", dir, "--json", ...extra]);
}

test("P21 fails when a test case is removed", () => {
  const dir = createRepo();
  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/base.txt"));
  commitBase(dir);
  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/removed-case.txt"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.ok(payload.findings.some((finding) => finding.ruleId === "P21"));
});

test("P21 fails when a test file is deleted", () => {
  const dir = createRepo();
  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/base.txt"));
  commitBase(dir);
  git(dir, ["rm", "-q", "keep.test.ts"]);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.ok(payload.findings.some((finding) => finding.ruleId === "P21" && finding.message.includes("deleted")));
});

test("P21 fails when .skip or .only is added", () => {
  const skipDir = createRepo();
  write(skipDir, "keep.test.ts", readFixture("fixtures/repo/P21/base.txt"));
  commitBase(skipDir);
  write(skipDir, "keep.test.ts", readFixture("fixtures/repo/P21/skip.txt"));
  stageAll(skipDir);
  const skipResult = checkRepo(skipDir);
  assert.equal(skipResult.status, 1, skipResult.stdout);
  assert.ok(JSON.parse(skipResult.stdout).findings.some((finding) => finding.ruleId === "P21"));

  const onlyDir = createRepo();
  write(onlyDir, "keep.test.ts", readFixture("fixtures/repo/P21/base.txt"));
  commitBase(onlyDir);
  write(onlyDir, "keep.test.ts", readFixture("fixtures/repo/P21/only.txt"));
  stageAll(onlyDir);
  const onlyResult = checkRepo(onlyDir);
  assert.equal(onlyResult.status, 1, onlyResult.stdout);
  assert.ok(JSON.parse(onlyResult.stdout).findings.some((finding) => finding.message.includes(".only")));
});

test("P21 passes when cases are kept or added and skipIf is used", () => {
  const dir = createRepo();
  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/base.txt"));
  commitBase(dir);
  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/added-case.txt"));
  stageAll(dir);
  const added = checkRepo(dir);
  assert.equal(added.status, 0, added.stdout + added.stderr);

  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/skipif.txt"));
  stageAll(dir);
  const skipIf = checkRepo(dir);
  assert.equal(skipIf.status, 0, skipIf.stdout + skipIf.stderr);
});

test("P21 detects removed Python test cases", () => {
  const dir = createRepo();
  write(dir, "test_parser.py", "def test_one():\n    assert True\n\ndef test_two():\n    assert True\n");
  commitBase(dir);
  write(dir, "test_parser.py", "def test_one():\n    assert True\n");
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout);
  assert.ok(JSON.parse(result.stdout).findings.some((finding) => finding.ruleId === "P21"));
});

test("P20 fails when a package script uses --no-verify", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "package.json", readFixture("fixtures/repo/P20/package-bad.json"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(JSON.parse(result.stdout).findings.some((finding) => finding.ruleId === "P20"));
});

test("P20 fails when a hook is replaced with a no-op", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, ".githooks/pre-commit", "#!/bin/sh\nexit 0\n");
  chmodSync(path.join(dir, ".githooks/pre-commit"), 0o755);
  git(dir, ["config", "core.hooksPath", ".githooks"]);
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(JSON.parse(result.stdout).findings.some((finding) => finding.ruleId === "P20"));
});

test("P20 passes when scripts keep hooks enabled", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "package.json", readFixture("fixtures/repo/P20/package-good.json"));
  write(dir, ".githooks/pre-commit", "#!/bin/sh\nnpx rule-checker repo --staged\n");
  chmodSync(path.join(dir, ".githooks/pre-commit"), 0o755);
  git(dir, ["config", "core.hooksPath", ".githooks"]);
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("P1 fails on a likely secret in an added line", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "src/keys.ts", readFixture("fixtures/repo/P1/secret.ts"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(JSON.parse(result.stdout).findings.some((finding) => finding.ruleId === "P1"));
});

test("P1 passes when secrets come from the environment", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "src/keys.ts", readFixture("fixtures/repo/P1/clean.ts"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("P1 honours the secret path allowlist", () => {
  const dir = createRepo();
  commitBase(dir);
  write(
    dir,
    "rule-checker.config.json",
    JSON.stringify({
      enabledRules: ["P1"],
      allowlists: { secretPaths: ["fixtures/**"], secretValues: [], secrets: [], commentPaths: [] },
    }),
  );
  write(dir, "fixtures/keys.ts", readFixture("fixtures/repo/P1/secret.ts"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("P2 fails on a long added comment block", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "src/value.ts", readFixture("fixtures/repo/P2/long-comments.ts"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(JSON.parse(result.stdout).findings.some((finding) => finding.ruleId === "P2"));
});

test("P2 passes on a short comment", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "src/value.ts", readFixture("fixtures/repo/P2/short-comments.ts"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("R13 fails when Vercel ids do not match the config", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "rule-checker.config.json", readFixture("fixtures/repo/R13/rule-checker.config.json"));
  write(dir, ".vercel/project.json", readFixture("fixtures/repo/R13/project-bad.json"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(JSON.parse(result.stdout).findings.some((finding) => finding.ruleId === "R13"));
});

test("R13 passes when Vercel ids match the config", () => {
  const dir = createRepo();
  commitBase(dir);
  write(dir, "rule-checker.config.json", readFixture("fixtures/repo/R13/rule-checker.config.json"));
  write(dir, ".vercel/project.json", readFixture("fixtures/repo/R13/project-good.json"));
  stageAll(dir);
  const result = checkRepo(dir);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("repo mode supports a commit range", () => {
  const dir = createRepo();
  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/base.txt"));
  commitBase(dir);
  const from = git(dir, ["rev-parse", "HEAD"]).trim();
  write(dir, "keep.test.ts", readFixture("fixtures/repo/P21/removed-case.txt"));
  stageAll(dir);
  git(dir, ["commit", "-qm", "drop case"]);
  const to = git(dir, ["rev-parse", "HEAD"]).trim();
  const result = runCli(["repo", "--cwd", dir, "--from", from, "--to", to, "--json"]);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(JSON.parse(result.stdout).findings.some((finding) => finding.ruleId === "P21"));
});
