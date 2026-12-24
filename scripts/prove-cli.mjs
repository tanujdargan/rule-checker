/**
 * Run the CLI on a bad and a good example for every implemented rule and print exit codes.
 */

import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "dist", "cli.js");

/**
 * @param {string[]} args
 * @param {{ cwd?: string }} [options]
 */
function run(args, options = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: options.cwd ?? root,
    encoding: "utf8",
  });
}

function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || `git ${args.join(" ")} failed`);
  }
}

function write(dir, relative, text) {
  const absolute = path.join(dir, relative);
  mkdirSync(path.dirname(absolute), { recursive: true });
  writeFileSync(absolute, text);
}

function createRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), "rule-checker-prove-"));
  git(dir, ["init", "-q", "-b", "main"]);
  git(dir, ["config", "user.email", "checks@example.test"]);
  git(dir, ["config", "user.name", "Checks"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
  write(dir, "README.md", "base\n");
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", "base"]);
  return dir;
}

const rows = [];

function record(ruleId, kind, status) {
  rows.push({ ruleId, kind, status });
}

const replyRules = ["R6", "P18", "R2", "R18", "R9", "R17", "R5", "R12", "P9", "P20"];
for (const ruleId of replyRules) {
  const bad = run(["reply", "--file", `fixtures/reply/${ruleId}-bad.json`]);
  const good = run(["reply", "--file", `fixtures/reply/${ruleId}-good.json`]);
  record(ruleId, "bad", bad.status);
  record(ruleId, "good", good.status);
}

{
  const dir = createRepo();
  write(dir, "keep.test.ts", 'it("one", () => {});\nit("two", () => {});\n');
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", "tests"]);
  write(dir, "keep.test.ts", 'it("one", () => {});\n');
  git(dir, ["add", "-A"]);
  record("P21", "bad", run(["repo", "--staged", "--cwd", dir]).status);
}
{
  const dir = createRepo();
  write(dir, "keep.test.ts", 'it("one", () => {});\nit("two", () => {});\n');
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", "tests"]);
  write(dir, "keep.test.ts", 'it("one", () => {});\nit("two", () => {});\nit("three", () => {});\n');
  git(dir, ["add", "-A"]);
  record("P21", "good", run(["repo", "--staged", "--cwd", dir]).status);
}

{
  const dir = createRepo();
  write(dir, "package.json", JSON.stringify({ scripts: { commit: "git commit --no-verify -m skip" } }, null, 2));
  git(dir, ["add", "-A"]);
  record("P20-repo", "bad", run(["repo", "--staged", "--cwd", dir]).status);
}
{
  const dir = createRepo();
  write(dir, "package.json", JSON.stringify({ scripts: { commit: 'git commit -m keep' } }, null, 2));
  git(dir, ["add", "-A"]);
  record("P20-repo", "good", run(["repo", "--staged", "--cwd", dir]).status);
}

{
  const dir = createRepo();
  write(dir, "src/keys.ts", readFileSync(path.join(root, "fixtures/repo/P1/secret.ts"), "utf8"));
  git(dir, ["add", "-A"]);
  record("P1", "bad", run(["repo", "--staged", "--cwd", dir]).status);
}
{
  const dir = createRepo();
  write(dir, "src/keys.ts", readFileSync(path.join(root, "fixtures/repo/P1/clean.ts"), "utf8"));
  git(dir, ["add", "-A"]);
  record("P1", "good", run(["repo", "--staged", "--cwd", dir]).status);
}

{
  const dir = createRepo();
  const lines = Array.from({ length: 13 }, (_, index) => `// long comment line ${String(index + 1)}`).join("\n");
  write(dir, "src/value.ts", `${lines}\nexport const value = 1;\n`);
  git(dir, ["add", "-A"]);
  record("P2", "bad", run(["repo", "--staged", "--cwd", dir]).status);
}
{
  const dir = createRepo();
  write(dir, "src/value.ts", "// short comment\nexport const value = 1;\n");
  git(dir, ["add", "-A"]);
  record("P2", "good", run(["repo", "--staged", "--cwd", dir]).status);
}

{
  const dir = createRepo();
  write(
    dir,
    "rule-checker.config.json",
    JSON.stringify({
      enabledRules: ["R13"],
      vercel: { expectedOrgId: "org_expected", expectedProjectId: "prj_expected" },
    }),
  );
  write(dir, ".vercel/project.json", JSON.stringify({ orgId: "org_wrong", projectId: "prj_expected" }));
  git(dir, ["add", "-A"]);
  record("R13", "bad", run(["repo", "--staged", "--cwd", dir]).status);
}
{
  const dir = createRepo();
  write(
    dir,
    "rule-checker.config.json",
    JSON.stringify({
      enabledRules: ["R13"],
      vercel: { expectedOrgId: "org_expected", expectedProjectId: "prj_expected" },
    }),
  );
  write(dir, ".vercel/project.json", JSON.stringify({ orgId: "org_expected", projectId: "prj_expected" }));
  git(dir, ["add", "-A"]);
  record("R13", "good", run(["repo", "--staged", "--cwd", dir]).status);
}

process.stdout.write("rule\tkind\texit\n");
for (const row of rows) {
  process.stdout.write(`${row.ruleId}\t${row.kind}\t${String(row.status)}\n`);
}

const failed = rows.filter((row) => (row.kind === "bad" ? row.status === 0 : row.status !== 0));
if (failed.length > 0) {
  process.stderr.write(`CLI proof mismatches: ${JSON.stringify(failed)}\n`);
  process.exitCode = 1;
}
