/**
 * R12: fail when the user asked the agent to stop and the turn still shows
 * background work or continuing test/browser commands.
 */
import type { Finding, TurnInput } from "../types.js";
/**
 * Return true when the user request is a stop instruction.
 *
 * @param request User request text.
 */
export declare function isStopRequest(request: string): boolean;
/**
 * Check whether a stop request was ignored.
 *
 * @param turn Parsed turn.
 */
export declare function checkStopIgnored(turn: TurnInput): Finding[];
