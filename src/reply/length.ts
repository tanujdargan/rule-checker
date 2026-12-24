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
export function countReplyWords(reply: string): number {
  const withoutFences = reply.replace(/```[\s\S]*?```/g, " ");
  const words = withoutFences
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  return words.length;
}

/**
 * Emit R6 and P18 findings when the reply is over the word limit.
 *
 * @param turn Parsed turn.
 * @param maxReplyWords Configured cap.
 */
export function checkReplyLength(turn: TurnInput, maxReplyWords: number): Finding[] {
  const words = countReplyWords(turn.reply);
  if (words <= maxReplyWords) {
    return [];
  }
  const message = `reply is ${String(words)} words excluding code blocks; limit is ${String(maxReplyWords)}`;
  return [
    { ruleId: "R6", location: "reply", message },
    { ruleId: "P18", location: "reply", message: `explained more than asked: ${message}` },
  ];
}
