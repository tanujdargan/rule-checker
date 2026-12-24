/**
 * Repo-mode orchestrator: run every enabled repository check.
 */
import type { CheckResult, RepoTarget, ResolvedConfig } from "../types.js";
/**
 * Run repo-mode checks against staged changes or a commit range.
 *
 * @param target Diff selection.
 * @param config Resolved project config.
 */
export declare function checkRepo(target: RepoTarget, config: ResolvedConfig): CheckResult;
