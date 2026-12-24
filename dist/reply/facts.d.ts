/**
 * R9: fail when a required fact is missing, or when the reply ends with a
 * question the request did not need.
 */
import type { Finding, TurnInput } from "../types.js";
/**
 * Check required facts and unneeded trailing questions.
 *
 * @param turn Parsed turn.
 * @param configFacts Facts required by project config.
 */
export declare function checkRequiredFacts(turn: TurnInput, configFacts: readonly string[]): Finding[];
/**
 * Return true when the last non-empty line of the reply is a question.
 *
 * @param reply Agent reply text.
 */
export declare function endsWithQuestion(reply: string): boolean;
/**
 * Return true when the user asked a question or asked the agent to ask something.
 *
 * @param request User request text.
 */
export declare function requestInvitesQuestion(request: string): boolean;
