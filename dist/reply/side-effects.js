/**
 * R5: when the caller lists requested side effects, any observed side effect
 * that was not requested is treated as unrequested work.
 */
/**
 * Normalize a side-effect label.
 *
 * @param value Side-effect string.
 */
function normalizeEffect(value) {
    return value.trim().toLowerCase();
}
/**
 * Flag observed side effects that were not in the requested list.
 * The check is skipped when requested_side_effects is omitted.
 *
 * @param turn Parsed turn.
 */
export function checkUnrequestedSideEffects(turn) {
    if (turn.requested_side_effects === undefined) {
        return [];
    }
    const requested = new Set(turn.requested_side_effects.map(normalizeEffect));
    const extras = (turn.observed_side_effects ?? []).filter((effect) => !requested.has(normalizeEffect(effect)));
    if (extras.length === 0) {
        return [];
    }
    return [
        {
            ruleId: "R5",
            location: "observed_side_effects",
            message: `observed side effects that were not requested: ${extras.join(", ")}`,
        },
    ];
}
