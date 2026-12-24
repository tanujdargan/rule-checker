/**
 * Shared helpers for rule-checker tests: temp git repos and CLI spawning.
 */

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const cliPath = path.join(repoRoot, "dist", "cli.js");

/**
 * Create a temporary git repository with a local identity.
 *
 * @returns Absolute path of the new repository.
 */
export function createRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), "rule-checker-"));
  git(dir, ["init", "-q", "-b", "main"]);
  git(dir, ["config", "user.email", "checks@example.test"]);
  git(dir, ["config", "user.name", "Checks"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
  return dir;
}

/**
 * Run git in a repository and throw on failure.
 *
 * @param {string} cwd Repository path.
 * @param {string[]} args Git arguments.
 */
export function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || `git ${args.join(" ")} failed`);
  }
  return result.stdout;
}

/**
 * Write a file, creating parent directories.
 *
 * @param {string} dir Repository path.
 * @param {string} relative Relative file path.
 * @param {string} text File contents.
 */
export function write(dir, relative, text) {
  const absolute = path.join(dir, relative);
  mkdirSync(path.dirname(absolute), { recursive: true });
  writeFileSync(absolute, text);
}

/**
 * Read a fixture file from the project.
 *
 * @param {string} relative Path under the project root.
 */
export function readFixture(relative) {
  return readFileSync(path.join(repoRoot, relative), "utf8");
}

/**
 * Spawn the built CLI.
 *
 * @param {string[]} args CLI arguments.
 * @param {{ cwd?: string, input?: string }} [options] Spawn options.
 */
export function runCli(args, options = {}) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd: options.cwd ?? repoRoot,
    encoding: "utf8",
    input: options.input,
  });
}

/**
 * Stage every change in a repository.
 *
 * @param {string} dir Repository path.
 */
export function stageAll(dir) {
  git(dir, ["add", "-A"]);
}
