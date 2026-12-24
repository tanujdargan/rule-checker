/**
 * R5: when the caller lists requested side effects, any observed side effect
 * that was not requested is treated as unrequested work.
 */
import type { Finding, TurnInput } from "../types.js";
/**
 * Flag observed side effects that were not in the requested list.
 * The check is skipped when requested_side_effects is omitted.
 *
 * @param turn Parsed turn.
 */
export declare function checkUnrequestedSideEffects(turn: TurnInput): Finding[];
