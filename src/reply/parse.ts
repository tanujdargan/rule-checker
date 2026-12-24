/**
 * Parse and validate reply-mode JSON against the turn schema.
 */

import type { TurnInput } from "../types.js";

/**
 * Parse a JSON string into a TurnInput. Throws when required fields are missing or mistyped.
 *
 * @param raw JSON text from stdin or a file.
 */
export function parseTurn(raw: string): TurnInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "invalid JSON";
    throw new Error(`Reply input is not valid JSON: ${detail}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Reply input must be a JSON object");
  }
  const record = parsed as Record<string, unknown>;
  const userRequest = record["user_request"];
  const reply = record["reply"];
  if (typeof userRequest !== "string") {
    throw new Error("user_request must be a string");
  }
  if (typeof reply !== "string") {
    throw new Error("reply must be a string");
  }
  const turn: {
    user_request: string;
    reply: string;
    required_facts?: string[];
    requested_side_effects?: string[];
    observed_side_effects?: string[];
    background_running?: boolean;
    commands?: string[];
  } = {
    user_request: userRequest,
    reply,
  };
  const requiredFacts = optionalStringArray(record["required_facts"], "required_facts");
  if (requiredFacts !== undefined) {
    turn.required_facts = requiredFacts;
  }
  const requested = optionalStringArray(record["requested_side_effects"], "requested_side_effects");
  if (requested !== undefined) {
    turn.requested_side_effects = requested;
  }
  const observed = optionalStringArray(record["observed_side_effects"], "observed_side_effects");
  if (observed !== undefined) {
    turn.observed_side_effects = observed;
  }
  if (record["background_running"] !== undefined) {
    if (typeof record["background_running"] !== "boolean") {
      throw new Error("background_running must be a boolean");
    }
    turn.background_running = record["background_running"];
  }
  const commands = optionalStringArray(record["commands"], "commands");
  if (commands !== undefined) {
    turn.commands = commands;
  }
  return turn;
}

/**
 * Read an optional string array field.
 *
 * @param value Unknown JSON value.
 * @param field Field name for errors.
 */
function optionalStringArray(value: unknown, field: string): string[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`${field} must be an array of strings`);
  }
  return value;
}
