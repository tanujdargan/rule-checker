/**
 * Reply-mode orchestrator: run every enabled turn check.
 */
import type { CheckResult, ResolvedConfig, TurnInput } from "../types.js";
/**
 * Run reply-mode checks against one agent turn.
 *
 * @param turn Parsed turn input.
 * @param config Resolved project config.
 */
export declare function checkReply(turn: TurnInput, config: ResolvedConfig): CheckResult;
