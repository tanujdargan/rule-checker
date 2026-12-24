/**
 * Human-readable and JSON printers for check results.
 */
import type { CheckResult } from "./types.js";
/**
 * Format findings for a terminal. Passing runs print a single OK line.
 *
 * @param result Check result to print.
 */
export declare function formatHuman(result: CheckResult): string;
/**
 * Serialize a check result as pretty JSON.
 *
 * @param result Check result to print.
 */
export declare function formatJson(result: CheckResult): string;
