/**
 * Load and validate rule-checker.config.json, applying documented defaults.
 */
import type { ResolvedConfig, RuleId } from "./types.js";
/** Rules this tool can enforce. Judgment-only ids are omitted on purpose. */
export declare const IMPLEMENTED_RULES: readonly RuleId[];
/** Default reply word cap, excluding fenced code blocks. */
export declare const DEFAULT_MAX_REPLY_WORDS = 250;
/** Default maximum consecutive comment lines in added code. */
export declare const DEFAULT_MAX_COMMENT_LINES = 12;
/** Default maximum length of a single agent command string. */
export declare const DEFAULT_MAX_COMMAND_CHARS = 240;
/**
 * Type guard for a memory-bank rule id.
 *
 * @param value Candidate string.
 */
export declare function isRuleId(value: string): value is RuleId;
/**
 * Resolve configuration from an optional explicit path or the project root.
 *
 * @param projectRoot Directory that may contain rule-checker.config.json.
 * @param explicitPath Optional --config path.
 */
export declare function loadConfig(projectRoot: string, explicitPath?: string): ResolvedConfig;
/**
 * Keep only findings whose rule id is enabled.
 *
 * @param findings Unfiltered findings.
 * @param enabledRules Enabled rule ids.
 */
export declare function filterEnabled<T extends {
    readonly ruleId: RuleId;
}>(findings: readonly T[], enabledRules: ReadonlySet<RuleId>): T[];
