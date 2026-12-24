/**
 * Reply-mode orchestrator: run every enabled turn check.
 */

import { filterEnabled } from "../config.js";
import type { CheckResult, Finding, ResolvedConfig, TurnInput } from "../types.js";
import { checkCommandHookBypass, checkCommandLength } from "./commands.js";
import { checkConfirmation } from "./confirm.js";
import { checkDoneClaims } from "./done.js";
import { checkRequiredFacts } from "./facts.js";
import { checkReplyLength } from "./length.js";
import { checkUnrequestedSideEffects } from "./side-effects.js";
import { checkStopIgnored } from "./stop.js";

/**
 * Run reply-mode checks against one agent turn.
 *
 * @param turn Parsed turn input.
 * @param config Resolved project config.
 */
export function checkReply(turn: TurnInput, config: ResolvedConfig): CheckResult {
  const findings: Finding[] = [
    ...checkReplyLength(turn, config.thresholds.maxReplyWords),
    ...checkDoneClaims(turn),
    ...checkRequiredFacts(turn, config.requiredFacts),
    ...checkConfirmation(turn),
    ...checkUnrequestedSideEffects(turn),
    ...checkStopIgnored(turn),
    ...checkCommandHookBypass(turn),
    ...checkCommandLength(turn, config.thresholds.maxCommandChars),
  ];
  const enabled = filterEnabled(findings, config.enabledRules);
  return {
    ok: enabled.length === 0,
    mode: "reply",
    findings: enabled,
  };
}
