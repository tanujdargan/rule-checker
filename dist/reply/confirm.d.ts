/**
 * R17: fail when a direct instruction is answered mainly with a request for
 * confirmation or approval instead of doing the work.
 */
import type { Finding, TurnInput } from "../types.js";
/**
 * Return true when the user issued a direct instruction rather than asking for options.
 *
 * @param request User request text.
 */
export declare function isDirectInstruction(request: string): boolean;
/**
 * Return true when the reply is only or mainly a confirmation request.
 *
 * @param reply Agent reply text.
 */
export declare function isMainlyConfirmation(reply: string): boolean;
/**
 * Check R17 against the turn.
 *
 * @param turn Parsed turn.
 */
export declare function checkConfirmation(turn: TurnInput): Finding[];
