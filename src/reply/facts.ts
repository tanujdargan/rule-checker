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
export function checkRequiredFacts(turn: TurnInput, configFacts: readonly string[]): Finding[] {
  const findings: Finding[] = [];
  const facts = [...configFacts, ...(turn.required_facts ?? [])];
  const replyLower = turn.reply.toLowerCase();
  for (const fact of facts) {
    const needle = fact.trim();
    if (needle.length === 0) {
      continue;
    }
    if (!replyLower.includes(needle.toLowerCase())) {
      findings.push({
        ruleId: "R9",
        location: "reply",
        message: `required fact is missing: ${needle}`,
      });
    }
  }

  if (endsWithQuestion(turn.reply) && !requestInvitesQuestion(turn.user_request)) {
    findings.push({
      ruleId: "R9",
      location: "reply",
      message: "reply ends by asking a question the request did not need",
    });
  }
  return findings;
}

/**
 * Return true when the last non-empty line of the reply is a question.
 *
 * @param reply Agent reply text.
 */
export function endsWithQuestion(reply: string): boolean {
  const withoutFences = reply.replace(/```[\s\S]*?```/g, " ").trim();
  if (withoutFences.length === 0) {
    return false;
  }
  const lines = withoutFences.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
  const last = lines[lines.length - 1];
  if (last === undefined) {
    return false;
  }
  return last.endsWith("?");
}

/**
 * Return true when the user asked a question or asked the agent to ask something.
 *
 * @param request User request text.
 */
export function requestInvitesQuestion(request: string): boolean {
  const trimmed = request.trim();
  if (trimmed.endsWith("?")) {
    return true;
  }
  return /\b(?:ask|question|confirm with|check with|what do you think|which option)\b/i.test(trimmed);
}
