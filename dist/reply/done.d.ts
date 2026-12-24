/**
 * R2 and R18: fail when a reply claims the work is done while a requested
 * side effect is missing, or while background work is still running.
 */
import type { Finding, TurnInput } from "../types.js";
/**
 * Return true when the reply claims the work is finished.
 *
 * @param reply Agent reply text.
 */
export declare function claimsDone(reply: string): boolean;
/**
 * Check completion claims against observed side effects and background work.
 *
 * @param turn Parsed turn.
 */
export declare function checkDoneClaims(turn: TurnInput): Finding[];
