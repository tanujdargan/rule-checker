/**
 * Git helpers for repo-mode diffs, file contents, and repository discovery.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
/**
 * Run git and return stdout. Throws when git exits non-zero unless allowFail is set.
 *
 * @param cwd Working directory.
 * @param args Git arguments.
 * @param allowFail When true, return undefined instead of throwing.
 */
export function git(cwd, args, allowFail = false) {
    const result = spawnSync("git", [...args], { cwd, encoding: "utf8" });
    if (result.error) {
        throw new Error(`Failed to run git: ${result.error.message}`);
    }
    if (result.status !== 0) {
        if (allowFail) {
            return undefined;
        }
        const stderr = result.stderr.trim();
        throw new Error(stderr.length > 0 ? stderr : `git ${args.join(" ")} failed`);
    }
    return result.stdout;
}
/**
 * Walk parents until a .git directory or file is found.
 *
 * @param start Directory to start from.
 */
export function findGitRoot(start) {
    let current = path.resolve(start);
    while (true) {
        if (existsSync(path.join(current, ".git"))) {
            return current;
        }
        const parent = path.dirname(current);
        if (parent === current) {
            throw new Error(`Not a git repository: ${start}`);
        }
        current = parent;
    }
}
/**
 * Read a file from the index, a commit, or return empty when missing.
 *
 * @param cwd Repository root.
 * @param spec Git object spec such as `HEAD:path` or `:path`.
 */
export function showFile(cwd, spec) {
    return git(cwd, ["show", spec], true) ?? "";
}
/**
 * List files changed in the staged index or a commit range.
 *
 * @param target Diff selection.
 */
export function listChangedFiles(target) {
    const args = target.cached
        ? ["diff", "--cached", "--name-status", "-M", "-z"]
        : ["diff", "--name-status", "-M", "-z", requireRange(target).from, requireRange(target).to];
    const output = git(target.cwd, args) ?? "";
    const parts = output.split("\0").filter((part) => part.length > 0);
    const files = [];
    let index = 0;
    while (index < parts.length) {
        const statusToken = parts[index];
        if (statusToken === undefined) {
            break;
        }
        const statusChar = statusToken[0];
        if (statusChar !== "A" &&
            statusChar !== "M" &&
            statusChar !== "D" &&
            statusChar !== "R" &&
            statusChar !== "C" &&
            statusChar !== "T" &&
            statusChar !== "U") {
            throw new Error(`Unexpected git name-status token: ${statusToken}`);
        }
        if (statusChar === "R" || statusChar === "C") {
            const previousPath = parts[index + 1];
            const nextPath = parts[index + 2];
            if (previousPath === undefined || nextPath === undefined) {
                throw new Error("Truncated rename entry in git diff");
            }
            files.push({ path: nextPath, previousPath, status: statusChar });
            index += 3;
            continue;
        }
        const filePath = parts[index + 1];
        if (filePath === undefined) {
            throw new Error("Truncated path entry in git diff");
        }
        files.push({ path: filePath, status: statusChar });
        index += 2;
    }
    return files;
}
/**
 * Collect added lines from a unified diff with zero context.
 *
 * @param target Diff selection.
 */
export function listAddedLines(target) {
    const args = target.cached
        ? ["diff", "--cached", "-U0", "--no-color", "--no-ext-diff"]
        : ["diff", "-U0", "--no-color", "--no-ext-diff", requireRange(target).from, requireRange(target).to];
    const output = git(target.cwd, args) ?? "";
    const lines = output.split("\n");
    const added = [];
    let currentPath = "";
    let nextLine = 0;
    for (const line of lines) {
        if (line.startsWith("+++ ")) {
            const rawPath = line.slice(4);
            currentPath = rawPath === "/dev/null" ? "" : rawPath.replace(/^b\//, "");
            continue;
        }
        if (line.startsWith("@@")) {
            const match = /\+(\d+)(?:,(\d+))?/.exec(line);
            nextLine = match && match[1] !== undefined ? Number.parseInt(match[1], 10) : 0;
            continue;
        }
        if (line.startsWith("+") && !line.startsWith("+++")) {
            if (currentPath.length > 0) {
                added.push({ path: currentPath, lineNumber: nextLine, text: line.slice(1) });
            }
            nextLine += 1;
        }
    }
    return added;
}
/**
 * Read the "after" contents of a changed file for the selected diff.
 *
 * @param target Diff selection.
 * @param filePath Path in the after tree.
 */
export function afterContents(target, filePath) {
    if (target.cached) {
        return showFile(target.cwd, `:${filePath}`);
    }
    return showFile(target.cwd, `${requireRange(target).to}:${filePath}`);
}
/**
 * Read the "before" contents of a changed file for the selected diff.
 *
 * @param target Diff selection.
 * @param filePath Path in the before tree.
 */
export function beforeContents(target, filePath) {
    if (target.cached) {
        return showFile(target.cwd, `HEAD:${filePath}`);
    }
    return showFile(target.cwd, `${requireRange(target).from}:${filePath}`);
}
/**
 * Ensure a commit range is present.
 *
 * @param target Diff selection.
 */
function requireRange(target) {
    if (target.from === undefined || target.to === undefined) {
        throw new Error("Commit range requires both --from and --to");
    }
    return { from: target.from, to: target.to };
}
/**
 * Read a git config value, or undefined when unset.
 *
 * @param cwd Repository root.
 * @param key Config key.
 */
export function gitConfig(cwd, key) {
    const value = git(cwd, ["config", "--get", key], true);
    if (value === undefined) {
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}
