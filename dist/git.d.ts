/**
 * Git helpers for repo-mode diffs, file contents, and repository discovery.
 */
import type { AddedLine, ChangedFile, RepoTarget } from "./types.js";
/**
 * Run git and return stdout. Throws when git exits non-zero unless allowFail is set.
 *
 * @param cwd Working directory.
 * @param args Git arguments.
 * @param allowFail When true, return undefined instead of throwing.
 */
export declare function git(cwd: string, args: readonly string[], allowFail?: boolean): string | undefined;
/**
 * Walk parents until a .git directory or file is found.
 *
 * @param start Directory to start from.
 */
export declare function findGitRoot(start: string): string;
/**
 * Read a file from the index, a commit, or return empty when missing.
 *
 * @param cwd Repository root.
 * @param spec Git object spec such as `HEAD:path` or `:path`.
 */
export declare function showFile(cwd: string, spec: string): string;
/**
 * List files changed in the staged index or a commit range.
 *
 * @param target Diff selection.
 */
export declare function listChangedFiles(target: RepoTarget): ChangedFile[];
/**
 * Collect added lines from a unified diff with zero context.
 *
 * @param target Diff selection.
 */
export declare function listAddedLines(target: RepoTarget): AddedLine[];
/**
 * Read the "after" contents of a changed file for the selected diff.
 *
 * @param target Diff selection.
 * @param filePath Path in the after tree.
 */
export declare function afterContents(target: RepoTarget, filePath: string): string;
/**
 * Read the "before" contents of a changed file for the selected diff.
 *
 * @param target Diff selection.
 * @param filePath Path in the before tree.
 */
export declare function beforeContents(target: RepoTarget, filePath: string): string;
/**
 * Read a git config value, or undefined when unset.
 *
 * @param cwd Repository root.
 * @param key Config key.
 */
export declare function gitConfig(cwd: string, key: string): string | undefined;
