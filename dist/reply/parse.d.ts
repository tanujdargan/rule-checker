/**
 * Parse and validate reply-mode JSON against the turn schema.
 */
import type { TurnInput } from "../types.js";
/**
 * Parse a JSON string into a TurnInput. Throws when required fields are missing or mistyped.
 *
 * @param raw JSON text from stdin or a file.
 */
export declare function parseTurn(raw: string): TurnInput;
