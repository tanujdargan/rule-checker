/**
 * P20: detect --no-verify / git commit -n, and hooks that were disabled or replaced.
 */
import type { Finding, RepoTarget } from "../types.js";
/**
 * Return true when text tells git commit or git push to skip hooks.
 * `git push -n` is a dry run and is not treated as a bypass.
 *
 * @param text File or command text.
 */
export declare function containsHookBypass(text: string): boolean;
/**
 * Return true when a hook body is a no-op that always succeeds.
 *
 * @param text Hook file contents.
 */
export declare function isNoOpHook(text: string): boolean;
/**
 * Scan repository files and hook state for P20 violations.
 *
 * @param target Diff selection. File scans use the working tree / index after state.
 */
export declare function checkHookBypass(target: RepoTarget): Finding[];
