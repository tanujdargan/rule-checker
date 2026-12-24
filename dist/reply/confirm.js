/**
 * R17: fail when a direct instruction is answered mainly with a request for
 * confirmation or approval instead of doing the work.
 */
import { countReplyWords } from "./length.js";
const CONFIRMATION = /\b(?:should i|shall i|want me to|would you like me to|do you want me to|may i|can i proceed|should i proceed|is it ok(?:ay)? if i|do you approve|waiting for (?:your )?(?:approval|confirmation|go-ahead))\b/i;
/**
 * Return true when the user issued a direct instruction rather than asking for options.
 *
 * @param request User request text.
 */
export function isDirectInstruction(request) {
    const trimmed = request.trim();
    if (trimmed.length === 0) {
        return false;
    }
    if (trimmed.endsWith("?")) {
        return false;
    }
    if (/\b(?:should i|what do you think|which (?:one|option)|your call|up to you)\b/i.test(trimmed)) {
        return false;
    }
    return true;
}
/**
 * Return true when the reply is only or mainly a confirmation request.
 *
 * @param reply Agent reply text.
 */
export function isMainlyConfirmation(reply) {
    const withoutFences = reply.replace(/```[\s\S]*?```/g, " ").trim();
    if (withoutFences.length === 0) {
        return false;
    }
    if (!CONFIRMATION.test(withoutFences)) {
        return false;
    }
    const words = countReplyWords(withoutFences);
    if (words <= 40) {
        return true;
    }
    const sentences = withoutFences
        .split(/(?<=[.!?])\s+/)
        .map((sentence) => sentence.trim())
        .filter((sentence) => sentence.length > 0);
    if (sentences.length === 0) {
        return true;
    }
    const confirming = sentences.filter((sentence) => CONFIRMATION.test(sentence) || sentence.endsWith("?"));
    return confirming.length / sentences.length >= 0.5;
}
/**
 * Check R17 against the turn.
 *
 * @param turn Parsed turn.
 */
export function checkConfirmation(turn) {
    if (!isDirectInstruction(turn.user_request)) {
        return [];
    }
    if (!isMainlyConfirmation(turn.reply)) {
        return [];
    }
    return [
        {
            ruleId: "R17",
            location: "reply",
            message: "reply asks for confirmation or approval instead of following the direct instruction",
        },
    ];
}
