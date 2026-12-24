/**
 * install-hooks must chain an existing hook instead of replacing it.
 */

import assert from "node:assert/strict";
import { chmodSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { createRepo, git, runCli, write } from "./helpers.mjs";

test("install-hooks chains an existing pre-commit hook", () => {
  const dir = createRepo();
  write(dir, "README.md", "hooks\n");
  git(dir, ["add", "README.md"]);
  git(dir, ["commit", "-qm", "base"]);
  const hookPath = path.join(dir, ".git", "hooks", "pre-commit");
  write(dir, ".git/hooks/pre-commit", "#!/bin/sh\necho existing-hook\n");
  chmodSync(hookPath, 0o755);

  const result = runCli(["install-hooks", "--cwd", dir]);
  assert.equal(result.status, 0, result.stdout + result.stderr);

  const managed = readFileSync(hookPath, "utf8");
  const local = readFileSync(path.join(dir, ".git", "hooks", "pre-commit.local"), "utf8");
  assert.match(managed, /rule-checker-managed-hook/);
  assert.match(managed, /pre-commit\.local/);
  assert.match(local, /existing-hook/);
});
