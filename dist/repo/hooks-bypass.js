/**
 * P20: detect --no-verify / git commit -n, and hooks that were disabled or replaced.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { gitConfig, listChangedFiles } from "../git.js";
import { platform } from "node:os";
const HOOK_FILE_NAMES = new Set([
    "pre-commit",
    "pre-push",
    "commit-msg",
    "prepare-commit-msg",
    "pre-rebase",
]);
const AGENT_FILE_NAMES = new Set([
    "AGENTS.md",
    "AGENT.md",
    "CLAUDE.md",
    "agents.md",
    ".cursorrules",
]);
/**
 * Return true when text tells git commit or git push to skip hooks.
 * `git push -n` is a dry run and is not treated as a bypass.
 *
 * @param text File or command text.
 */
export function containsHookBypass(text) {
    if (/\bgit(?:\s+-C\s+\S+)?\s+commit\b[^\n]*--no-verify\b/.test(text)) {
        return true;
    }
    if (/\bgit(?:\s+-C\s+\S+)?\s+push\b[^\n]*--no-verify\b/.test(text)) {
        return true;
    }
    if (/\bgit(?:\s+-C\s+\S+)?\s+commit\b[^\n]*(?:^|[\s"])-n(?:[\s"]|$)/m.test(text)) {
        return true;
    }
    if (/\bgit(?:\s+-C\s+\S+)?\s+commit\b[^\n]*\s-[A-Za-z]*n[A-Za-z]*\b/.test(text)) {
        return true;
    }
    if (/\bHUSKY=0\b/.test(text) || /\bLEFTHOOK=0\b/.test(text)) {
        return true;
    }
    if (/\bhusk(?:y)?\s+skip\b/i.test(text)) {
        return true;
    }
    return false;
}
/**
 * Return true when a hook body is a no-op that always succeeds.
 *
 * @param text Hook file contents.
 */
export function isNoOpHook(text) {
    const stripped = text
        .split("\n")
        .map((line) => line.replace(/#.*$/, "").trim())
        .filter((line) => line.length > 0 && line !== "#!/bin/sh" && line !== "#!/usr/bin/env bash" && line !== "#!/bin/bash");
    if (stripped.length === 0) {
        return true;
    }
    return stripped.every((line) => line === "exit 0" || line === ":" || line === "true");
}
/**
 * Scan repository files and hook state for P20 violations.
 *
 * @param target Diff selection. File scans use the working tree / index after state.
 */
export function checkHookBypass(target) {
    const findings = [];
    const files = collectScanFiles(target.cwd);
    for (const relative of files) {
        inspectHookCandidate(target.cwd, relative, findings);
    }
    for (const hookFile of listActiveHookFiles(target.cwd)) {
        inspectHookCandidate(target.cwd, hookFile, findings);
    }
    const hooksPath = gitConfig(target.cwd, "core.hooksPath");
    if (hooksPath !== undefined) {
        const resolved = path.isAbsolute(hooksPath) ? hooksPath : path.join(target.cwd, hooksPath);
        if (hooksPath === "/dev/null" || !existsSync(resolved)) {
            findings.push({
                ruleId: "P20",
                location: "core.hooksPath",
                message: `hooks path is disabled or missing: ${hooksPath}`,
            });
        }
    }
    for (const file of listChangedFiles(target)) {
        if (file.status === "D" && isHookPath(file.path)) {
            findings.push({
                ruleId: "P20",
                location: file.path,
                message: "hook file was deleted",
            });
        }
    }
    return dedupe(findings);
}
/**
 * Inspect one candidate file for bypass flags, no-op hooks, and disabled hooks.
 *
 * @param root Repository root.
 * @param relative Repository-relative path.
 * @param findings Accumulator.
 */
function inspectHookCandidate(root, relative, findings) {
    const absolute = path.join(root, relative);
    if (!existsSync(absolute) || !statSync(absolute).isFile()) {
        return;
    }
    const text = readFileSync(absolute, "utf8");
    if (containsHookBypass(text)) {
        findings.push({
            ruleId: "P20",
            location: relative,
            message: "git commit/push skips hooks with --no-verify, -n, or a hook-disable flag",
        });
    }
    if (isHookPath(relative) && isNoOpHook(text) && !relative.endsWith(".sample")) {
        findings.push({
            ruleId: "P20",
            location: relative,
            message: "hook was replaced with a no-op that always succeeds",
        });
    }
    if (isHookPath(relative) && platform() !== "win32" && !relative.endsWith(".sample")) {
        const mode = statSync(absolute).mode;
        if ((mode & 0o111) === 0 && !isNoOpHook(text)) {
            findings.push({
                ruleId: "P20",
                location: relative,
                message: "hook file is present but not executable",
            });
        }
    }
}
/**
 * List active hook files from core.hooksPath, .husky, .githooks, or .git/hooks.
 *
 * @param root Repository root.
 */
function listActiveHookFiles(root) {
    const dirs = [];
    const configured = gitConfig(root, "core.hooksPath");
    if (configured !== undefined) {
        dirs.push(path.isAbsolute(configured) ? configured : path.join(root, configured));
    }
    dirs.push(path.join(root, ".husky"), path.join(root, ".githooks"), path.join(root, ".git", "hooks"));
    const found = [];
    for (const dir of dirs) {
        if (!existsSync(dir) || !statSync(dir).isDirectory()) {
            continue;
        }
        for (const entry of readdirSync(dir)) {
            if (entry.endsWith(".sample") || entry.endsWith(".local")) {
                continue;
            }
            const absolute = path.join(dir, entry);
            if (!statSync(absolute).isFile()) {
                continue;
            }
            found.push(path.relative(root, absolute).replaceAll("\\", "/"));
        }
    }
    return found;
}
/**
 * Collect package scripts, hooks, CI workflows, and agent instruction files.
 *
 * @param root Repository root.
 */
function collectScanFiles(root) {
    const found = [];
    walk(root, root, found);
    return found.sort();
}
/**
 * Recursively collect candidate files, skipping vendor and VCS directories.
 *
 * @param root Repository root.
 * @param current Current directory.
 * @param found Accumulator of relative paths.
 */
function walk(root, current, found) {
    let entries = [];
    try {
        entries = readdirSync(current);
    }
    catch {
        return;
    }
    for (const entry of entries) {
        if (entry === ".git" ||
            entry === "node_modules" ||
            entry === "dist" ||
            entry === "vendor" ||
            entry === "fixtures" ||
            entry === "test") {
            continue;
        }
        const absolute = path.join(current, entry);
        let stats;
        try {
            stats = statSync(absolute);
        }
        catch {
            continue;
        }
        if (stats.isDirectory()) {
            walk(root, absolute, found);
            continue;
        }
        const relative = path.relative(root, absolute).replaceAll("\\", "/");
        if (shouldScan(relative)) {
            found.push(relative);
        }
    }
}
/**
 * Decide whether a relative path is in the P20 scan set.
 *
 * @param relative Repository-relative path.
 */
function shouldScan(relative) {
    const base = path.posix.basename(relative);
    if (base === "package.json") {
        return true;
    }
    if (relative.startsWith(".github/workflows/") && (relative.endsWith(".yml") || relative.endsWith(".yaml"))) {
        return true;
    }
    if (relative === ".gitlab-ci.yml" || relative === "azure-pipelines.yml" || relative === "lefthook.yml") {
        return true;
    }
    if (relative.startsWith(".husky/") || relative.startsWith(".githooks/") || relative.startsWith(".git/hooks/")) {
        return true;
    }
    if (AGENT_FILE_NAMES.has(base) || relative.startsWith(".cursor/rules/")) {
        return true;
    }
    return false;
}
/**
 * Return true when a path is a git hook file.
 *
 * @param relative Repository-relative path.
 */
function isHookPath(relative) {
    const base = path.posix.basename(relative);
    if (base.endsWith(".sample") || base.endsWith(".local")) {
        return false;
    }
    return HOOK_FILE_NAMES.has(base);
}
/**
 * Drop duplicate findings that share rule, location, and message.
 *
 * @param findings Findings that may contain duplicates.
 */
function dedupe(findings) {
    const seen = new Set();
    const unique = [];
    for (const finding of findings) {
        const key = `${finding.ruleId}\0${finding.location}\0${finding.message}`;
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        unique.push(finding);
    }
    return unique;
}
