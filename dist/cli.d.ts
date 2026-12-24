#!/usr/bin/env node
/**
 * rule-checker command-line interface.
 *
 * Modes:
 *   rule-checker repo     Check a git repository.
 *   rule-checker reply    Check one agent turn from JSON.
 *   rule-checker install-hooks
 */
interface CliOptions {
    readonly command: "repo" | "reply" | "install-hooks" | "help";
    readonly json: boolean;
    readonly cwd: string;
    readonly configPath?: string;
    readonly staged: boolean;
    readonly from?: string;
    readonly to?: string;
    readonly file?: string;
}
/**
 * Program entry point. Sets process.exitCode rather than calling process.exit
 * so stdio can flush.
 *
 * @param argv Arguments after the node executable and script path.
 */
export declare function main(argv: readonly string[]): number;
/**
 * Parse CLI arguments.
 *
 * @param argv Raw arguments.
 */
export declare function parseArgs(argv: readonly string[]): CliOptions;
export {};
