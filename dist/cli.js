#!/usr/bin/env node
/**
 * rule-checker command-line interface.
 *
 * Modes:
 *   rule-checker repo     Check a git repository.
 *   rule-checker reply    Check one agent turn from JSON.
 *   rule-checker install-hooks
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { loadConfig } from "./config.js";
import { findGitRoot } from "./git.js";
import { installHooks } from "./install-hooks.js";
import { formatHuman, formatJson } from "./output.js";
import { checkReply } from "./reply/index.js";
import { parseTurn } from "./reply/parse.js";
import { checkRepo } from "./repo/index.js";
/**
 * Program entry point. Sets process.exitCode rather than calling process.exit
 * so stdio can flush.
 *
 * @param argv Arguments after the node executable and script path.
 */
export function main(argv) {
    try {
        const options = parseArgs(argv);
        if (options.command === "help") {
            process.stdout.write(`${helpText()}\n`);
            return 0;
        }
        if (options.command === "install-hooks") {
            const written = installHooks(options.cwd);
            process.stdout.write(`Installed chained hooks:\n${written.join("\n")}\n`);
            return 0;
        }
        const result = options.command === "repo" ? runRepo(options) : runReply(options);
        const text = options.json ? formatJson(result) : `${formatHuman(result)}\n`;
        process.stdout.write(text);
        return result.ok ? 0 : 1;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "unknown error";
        process.stderr.write(`rule-checker: ${message}\n`);
        return 2;
    }
}
/**
 * Parse CLI arguments.
 *
 * @param argv Raw arguments.
 */
export function parseArgs(argv) {
    if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
        return { command: "help", json: false, cwd: process.cwd(), staged: true };
    }
    const commandToken = argv[0];
    if (commandToken !== "repo" && commandToken !== "reply" && commandToken !== "install-hooks") {
        throw new Error(`Unknown command: ${commandToken ?? ""}`);
    }
    let json = false;
    let cwd = process.cwd();
    let configPath;
    let staged = commandToken === "repo";
    let from;
    let to;
    let file;
    for (let index = 1; index < argv.length; index += 1) {
        const arg = argv[index];
        if (arg === undefined) {
            break;
        }
        if (arg === "--json") {
            json = true;
            continue;
        }
        if (arg === "--staged") {
            staged = true;
            continue;
        }
        if (arg === "--cwd") {
            cwd = requireValue(argv, index, "--cwd");
            index += 1;
            continue;
        }
        if (arg === "--config") {
            configPath = requireValue(argv, index, "--config");
            index += 1;
            continue;
        }
        if (arg === "--from") {
            from = requireValue(argv, index, "--from");
            staged = false;
            index += 1;
            continue;
        }
        if (arg === "--to") {
            to = requireValue(argv, index, "--to");
            staged = false;
            index += 1;
            continue;
        }
        if (arg === "--file") {
            file = requireValue(argv, index, "--file");
            index += 1;
            continue;
        }
        throw new Error(`Unknown argument: ${arg}`);
    }
    const options = {
        command: commandToken,
        json,
        cwd: path.resolve(cwd),
        staged,
        ...(configPath !== undefined ? { configPath } : {}),
        ...(from !== undefined ? { from } : {}),
        ...(to !== undefined ? { to } : {}),
        ...(file !== undefined ? { file } : {}),
    };
    return options;
}
/**
 * Run repo mode.
 *
 * @param options Parsed CLI options.
 */
function runRepo(options) {
    const root = findGitRoot(options.cwd);
    const config = loadConfig(root, options.configPath);
    if ((options.from === undefined) !== (options.to === undefined)) {
        throw new Error("Both --from and --to are required for a commit range");
    }
    const target = options.from !== undefined && options.to !== undefined
        ? { cwd: root, cached: false, from: options.from, to: options.to }
        : { cwd: root, cached: true };
    return checkRepo(target, config);
}
/**
 * Run reply mode from --file or stdin.
 *
 * @param options Parsed CLI options.
 */
function runReply(options) {
    const raw = options.file !== undefined ? readFileSync(path.resolve(options.file), "utf8") : readStdin();
    const turn = parseTurn(raw);
    let root = options.cwd;
    try {
        root = findGitRoot(options.cwd);
    }
    catch {
        root = options.cwd;
    }
    const config = loadConfig(root, options.configPath);
    return checkReply(turn, config);
}
/**
 * Read all of stdin as UTF-8.
 */
function readStdin() {
    return readFileSync(0, "utf8");
}
/**
 * Read the value that follows a flag.
 *
 * @param argv Argument list.
 * @param index Index of the flag.
 * @param flag Flag name.
 */
function requireValue(argv, index, flag) {
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) {
        throw new Error(`${flag} requires a value`);
    }
    return value;
}
/**
 * CLI help text, including documented defaults.
 */
function helpText() {
    return [
        "rule-checker - shared coding-agent rule checker",
        "",
        "Usage:",
        "  rule-checker repo [--staged] [--from SHA --to SHA] [--cwd DIR] [--config FILE] [--json]",
        "  rule-checker reply [--file FILE] [--cwd DIR] [--config FILE] [--json]",
        "  rule-checker install-hooks [--cwd DIR]",
        "",
        "repo defaults to staged changes. Exit 0 on pass, 1 on rule failure, 2 on usage error.",
        "Default max reply words: 250 (code blocks excluded). Default max comment lines: 12.",
        "See README.md and RULES.md for the full rule list.",
    ].join("\n");
}
const exitCode = main(process.argv.slice(2));
process.exitCode = exitCode;
