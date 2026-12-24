/**
 * Shared types for rule-checker findings, configuration, and reply-mode turns.
 */

/** Memory-bank rule identifiers used in findings and config. */
export type RuleId =
  | "R1"
  | "R2"
  | "R3"
  | "R4"
  | "R5"
  | "R6"
  | "R7"
  | "R8"
  | "R9"
  | "R10"
  | "R11"
  | "R12"
  | "R13"
  | "R14"
  | "R15"
  | "R16"
  | "R17"
  | "R18"
  | "P1"
  | "P2"
  | "P3"
  | "P4"
  | "P5"
  | "P6"
  | "P7"
  | "P8"
  | "P9"
  | "P10"
  | "P11"
  | "P12"
  | "P13"
  | "P14"
  | "P15"
  | "P16"
  | "P17"
  | "P18"
  | "P19"
  | "P20"
  | "P21"
  | "P22";

/** One failed check, with a stable rule id and a location string. */
export interface Finding {
  readonly ruleId: RuleId;
  readonly location: string;
  readonly message: string;
}

/** Result of a repo or reply run after enabled-rule filtering. */
export interface CheckResult {
  readonly ok: boolean;
  readonly mode: "repo" | "reply";
  readonly findings: readonly Finding[];
}

/** Thresholds that projects can override in rule-checker.config.json. */
export interface Thresholds {
  readonly maxReplyWords: number;
  readonly maxCommentLines: number;
  readonly maxCommandChars: number;
}

/** Allowlists that suppress known-safe secret matches. */
export interface Allowlists {
  readonly secrets: readonly string[];
  readonly secretPaths: readonly string[];
  readonly secretValues: readonly string[];
  readonly commentPaths: readonly string[];
}

/** Optional Vercel identity that R13 compares against .vercel/project.json. */
export interface VercelExpectation {
  readonly expectedOrgId?: string;
  readonly expectedProjectId?: string;
}

/** Fully resolved configuration after defaults are applied. */
export interface ResolvedConfig {
  readonly enabledRules: ReadonlySet<RuleId>;
  readonly thresholds: Thresholds;
  readonly requiredFacts: readonly string[];
  readonly allowlists: Allowlists;
  readonly vercel: VercelExpectation;
}

/** Reply-mode input. See schema/turn.schema.json. */
export interface TurnInput {
  readonly user_request: string;
  readonly reply: string;
  readonly required_facts?: readonly string[];
  readonly requested_side_effects?: readonly string[];
  readonly observed_side_effects?: readonly string[];
  readonly background_running?: boolean;
  readonly commands?: readonly string[];
}

/** Diff selection for repo mode. */
export interface RepoTarget {
  readonly cwd: string;
  readonly cached: boolean;
  readonly from?: string;
  readonly to?: string;
}

/** One file changed in the selected diff. */
export interface ChangedFile {
  readonly path: string;
  readonly previousPath?: string;
  readonly status: "A" | "M" | "D" | "R" | "C" | "T" | "U";
}

/** Added line from a unified diff, with the new-file line number when known. */
export interface AddedLine {
  readonly path: string;
  readonly lineNumber: number;
  readonly text: string;
}
