/**
 * Repo-mode orchestrator: run every enabled repository check.
 */

import { filterEnabled } from "../config.js";
import type { CheckResult, Finding, RepoTarget, ResolvedConfig } from "../types.js";
import { checkComments } from "./comments.js";
import { checkDeletedTests } from "./deleted-tests.js";
import { checkHookBypass } from "./hooks-bypass.js";
import { checkSecrets } from "./secrets.js";
import { checkVercelTarget } from "./vercel.js";

/**
 * Run repo-mode checks against staged changes or a commit range.
 *
 * @param target Diff selection.
 * @param config Resolved project config.
 */
export function checkRepo(target: RepoTarget, config: ResolvedConfig): CheckResult {
  const findings: Finding[] = [
    ...checkDeletedTests(target),
    ...checkHookBypass(target),
    ...checkSecrets(target, config.allowlists),
    ...checkComments(target, config.thresholds.maxCommentLines, config.allowlists),
    ...checkVercelTarget(target.cwd, config.vercel),
  ];
  const enabled = filterEnabled(findings, config.enabledRules);
  return {
    ok: enabled.length === 0,
    mode: "repo",
    findings: enabled,
  };
}
