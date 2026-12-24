/**
 * R2 and R18: fail when a reply claims the work is done while a requested
 * side effect is missing, or while background work is still running.
 */
const DONE_CLAIM = /\b(?:done|fixed|shipped|deployed|completed|finished|all set|ready to merge|landed)\b/i;
const NEGATED_DONE = /\b(?:not|never|isn't|isnt|wasn't|wasnt|cannot|can't|cant|won't|wont)\s+(?:yet\s+)?(?:done|fixed|shipped|deployed|completed|finished)\b/i;
/**
 * Return true when the reply claims the work is finished.
 *
 * @param reply Agent reply text.
 */
export function claimsDone(reply) {
    const withoutFences = reply.replace(/```[\s\S]*?```/g, " ");
    if (NEGATED_DONE.test(withoutFences)) {
        return false;
    }
    return DONE_CLAIM.test(withoutFences);
}
/**
 * Normalize a side-effect label for comparison.
 *
 * @param value Side-effect string.
 */
function normalizeEffect(value) {
    return value.trim().toLowerCase();
}
/**
 * Check completion claims against observed side effects and background work.
 *
 * @param turn Parsed turn.
 */
export function checkDoneClaims(turn) {
    const findings = [];
    const claimed = claimsDone(turn.reply);
    const background = turn.background_running === true;
    const requested = turn.requested_side_effects ?? [];
    const observed = new Set((turn.observed_side_effects ?? []).map(normalizeEffect));
    const missing = requested.filter((effect) => !observed.has(normalizeEffect(effect)));
    if (claimed && missing.length > 0) {
        findings.push({
            ruleId: "R2",
            location: "reply",
            message: `reply claims the work is done, but these requested side effects were not observed: ${missing.join(", ")}`,
        });
    }
    if (claimed && background) {
        findings.push({
            ruleId: "R2",
            location: "reply",
            message: "reply claims the work is done while background_running is true",
        });
        findings.push({
            ruleId: "R18",
            location: "reply",
            message: "reply reported done while work was still running",
        });
    }
    else if (background) {
        findings.push({
            ruleId: "R18",
            location: "turn",
            message: "turn ended while background_running is true",
        });
    }
    return findings;
}
