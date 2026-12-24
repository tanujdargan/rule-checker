/**
 * Install rule-checker into pre-commit and pre-push without destroying existing hooks.
 * Existing hook bodies are preserved as sibling `.local` files and chained.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { findGitRoot, gitConfig } from "./git.js";
const MARKER = "rule-checker-managed-hook";
/**
 * Install chained pre-commit and pre-push hooks in the given repository.
 *
 * @param startDir Directory inside the target repository.
 * @returns Paths of hooks that were written.
 */
export function installHooks(startDir) {
    const root = findGitRoot(startDir);
    const hooksDir = resolveHooksDir(root);
    mkdirSync(hooksDir, { recursive: true });
    const written = [];
    written.push(installOneHook(hooksDir, "pre-commit", "repo --staged"));
    written.push(installOneHook(hooksDir, "pre-push", "repo --staged"));
    return written;
}
/**
 * Resolve the hooks directory from core.hooksPath or .git/hooks.
 *
 * @param root Repository root.
 */
function resolveHooksDir(root) {
    const configured = gitConfig(root, "core.hooksPath");
    if (configured !== undefined) {
        return path.isAbsolute(configured) ? configured : path.join(root, configured);
    }
    const husky = path.join(root, ".husky");
    if (existsSync(husky)) {
        return husky;
    }
    const githooks = path.join(root, ".githooks");
    if (existsSync(githooks)) {
        return githooks;
    }
    return path.join(root, ".git", "hooks");
}
/**
 * Install one hook, chaining any existing non-sample hook.
 *
 * @param hooksDir Directory that holds hook files.
 * @param hookName Hook file name.
 * @param checkerArgs Arguments passed to rule-checker.
 */
function installOneHook(hooksDir, hookName, checkerArgs) {
    const hookPath = path.join(hooksDir, hookName);
    const localPath = path.join(hooksDir, `${hookName}.local`);
    if (existsSync(hookPath)) {
        const existing = readFileSync(hookPath, "utf8");
        if (!existing.includes(MARKER) && !isSampleHook(existing)) {
            if (!existsSync(localPath)) {
                renameSync(hookPath, localPath);
                makeExecutable(localPath);
            }
        }
    }
    const body = [
        "#!/bin/sh",
        `# ${MARKER}`,
        "set -e",
        'HOOK_DIR=$(dirname "$0")',
        `if [ -x "$HOOK_DIR/${hookName}.local" ]; then`,
        `  "$HOOK_DIR/${hookName}.local" "$@"`,
        "fi",
        "if command -v rule-checker >/dev/null 2>&1; then",
        `  rule-checker ${checkerArgs}`,
        "elif [ -f ./dist/cli.js ]; then",
        `  node ./dist/cli.js ${checkerArgs}`,
        "elif [ -f ./node_modules/rule-checker/dist/cli.js ]; then",
        `  node ./node_modules/rule-checker/dist/cli.js ${checkerArgs}`,
        "else",
        `  npx --no-install rule-checker ${checkerArgs}`,
        "fi",
        "",
    ].join("\n");
    writeFileSync(hookPath, body, "utf8");
    makeExecutable(hookPath);
    return hookPath;
}
/**
 * Return true when the file is Git's default sample hook.
 *
 * @param text Hook contents.
 */
function isSampleHook(text) {
    return text.includes("sample") && text.includes("hook");
}
/**
 * Mark a hook executable when the platform supports chmod.
 *
 * @param filePath Hook path.
 */
function makeExecutable(filePath) {
    try {
        chmodSync(filePath, 0o755);
    }
    catch {
        // Windows checkouts may ignore POSIX modes; Git for Windows still runs the hook via sh.
    }
}
