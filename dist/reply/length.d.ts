/**
 * R6 and P18: fail when a reply exceeds the configured word limit.
 * Fenced code blocks are excluded from the count. P18 shares this length check.
 */
import type { Finding, TurnInput } from "../types.js";
/**
 * Count words in a reply after removing fenced code blocks.
 *
 * @param reply Agent reply text.
 */
export declare function countReplyWords(reply: string): number;
/**
 * Emit R6 and P18 findings when the reply is over the word limit.
 *
 * @param turn Parsed turn.
 * @param maxReplyWords Configured cap.
 */
export declare function checkReplyLength(turn: TurnInput, maxReplyWords: number): Finding[];
