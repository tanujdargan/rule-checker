/**
 * Load and validate rule-checker.config.json, applying documented defaults.
 */

import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import type {
  Allowlists,
  ResolvedConfig,
  RuleId,
  Thresholds,
  VercelExpectation,
} from "./types.js";

/** Rules this tool can enforce. Judgment-only ids are omitted on purpose. */
export const IMPLEMENTED_RULES: readonly RuleId[] = [
  "R2",
  "R5",
  "R6",
  "R9",
  "R12",
  "R13",
  "R17",
  "R18",
  "P1",
  "P2",
  "P9",
  "P18",
  "P20",
  "P21",
];

const ALL_RULE_IDS: readonly RuleId[] = [
  "R1",
  "R2",
  "R3",
  "R4",
  "R5",
  "R6",
  "R7",
  "R8",
  "R9",
  "R10",
  "R11",
  "R12",
  "R13",
  "R14",
  "R15",
  "R16",
  "R17",
  "R18",
  "P1",
  "P2",
  "P3",
  "P4",
  "P5",
  "P6",
  "P7",
  "P8",
  "P9",
  "P10",
  "P11",
  "P12",
  "P13",
  "P14",
  "P15",
  "P16",
  "P17",
  "P18",
  "P19",
  "P20",
  "P21",
  "P22",
];

/** Default reply word cap, excluding fenced code blocks. */
export const DEFAULT_MAX_REPLY_WORDS = 250;

/** Default maximum consecutive comment lines in added code. */
export const DEFAULT_MAX_COMMENT_LINES = 12;

/** Default maximum length of a single agent command string. */
export const DEFAULT_MAX_COMMAND_CHARS = 240;

const DEFAULT_THRESHOLDS: Thresholds = {
  maxReplyWords: DEFAULT_MAX_REPLY_WORDS,
  maxCommentLines: DEFAULT_MAX_COMMENT_LINES,
  maxCommandChars: DEFAULT_MAX_COMMAND_CHARS,
};

const DEFAULT_ALLOWLISTS: Allowlists = {
  secrets: [],
  secretPaths: ["**/.env.example", "**/*.example", "**/*.example.*"],
  secretValues: [
    "changeme",
    "placeholder",
    "example",
    "dummy",
    "fake",
    "sample",
    "redacted",
    "todo",
    "replace-me",
    "your-api-key",
    "your_api_key",
  ],
  commentPaths: [],
};

/**
 * Type guard for a memory-bank rule id.
 *
 * @param value Candidate string.
 */
export function isRuleId(value: string): value is RuleId {
  return (ALL_RULE_IDS as readonly string[]).includes(value);
}

/**
 * Read a JSON object from disk. Throws a descriptive error on invalid JSON.
 *
 * @param filePath Absolute path to the JSON file.
 */
function readJsonObject(filePath: string): Record<string, unknown> {
  const raw = readFileSync(filePath, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "invalid JSON";
    throw new Error(`Could not parse ${filePath}: ${detail}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${filePath} must contain a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

/**
 * Read an optional string array field.
 *
 * @param value Unknown JSON value.
 * @param field Field name for error messages.
 */
function readStringArray(value: unknown, field: string): string[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`${field} must be an array of strings`);
  }
  return value;
}

/**
 * Read an optional positive integer field.
 *
 * @param value Unknown JSON value.
 * @param field Field name for error messages.
 */
function readPositiveInt(value: unknown, field: string): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new Error(`${field} must be a positive integer`);
  }
  return value;
}

/**
 * Resolve configuration from an optional explicit path or the project root.
 *
 * @param projectRoot Directory that may contain rule-checker.config.json.
 * @param explicitPath Optional --config path.
 */
export function loadConfig(projectRoot: string, explicitPath?: string): ResolvedConfig {
  const configPath = explicitPath
    ? path.resolve(explicitPath)
    : path.join(projectRoot, "rule-checker.config.json");

  if (!existsSync(configPath)) {
    if (explicitPath) {
      throw new Error(`Config file not found: ${configPath}`);
    }
    return {
      enabledRules: new Set(IMPLEMENTED_RULES),
      thresholds: DEFAULT_THRESHOLDS,
      requiredFacts: [],
      allowlists: DEFAULT_ALLOWLISTS,
      vercel: {},
    };
  }

  const raw = readJsonObject(configPath);
  const enabledRaw = readStringArray(raw["enabledRules"], "enabledRules");
  const enabledRules = new Set<RuleId>();
  if (enabledRaw === undefined) {
    for (const ruleId of IMPLEMENTED_RULES) {
      enabledRules.add(ruleId);
    }
  } else {
    for (const item of enabledRaw) {
      if (!isRuleId(item)) {
        throw new Error(`Unknown rule id in enabledRules: ${item}`);
      }
      enabledRules.add(item);
    }
  }

  const thresholdsRaw = raw["thresholds"];
  let maxReplyWords = DEFAULT_MAX_REPLY_WORDS;
  let maxCommentLines = DEFAULT_MAX_COMMENT_LINES;
  let maxCommandChars = DEFAULT_MAX_COMMAND_CHARS;
  if (thresholdsRaw !== undefined) {
    if (thresholdsRaw === null || typeof thresholdsRaw !== "object" || Array.isArray(thresholdsRaw)) {
      throw new Error("thresholds must be an object");
    }
    const thresholds = thresholdsRaw as Record<string, unknown>;
    maxReplyWords = readPositiveInt(thresholds["maxReplyWords"], "thresholds.maxReplyWords") ?? maxReplyWords;
    maxCommentLines =
      readPositiveInt(thresholds["maxCommentLines"], "thresholds.maxCommentLines") ?? maxCommentLines;
    maxCommandChars =
      readPositiveInt(thresholds["maxCommandChars"], "thresholds.maxCommandChars") ?? maxCommandChars;
  }

  const requiredFacts = readStringArray(raw["requiredFacts"], "requiredFacts") ?? [];

  const allowlistsRaw = raw["allowlists"];
  let secrets = [...DEFAULT_ALLOWLISTS.secrets];
  let secretPaths = [...DEFAULT_ALLOWLISTS.secretPaths];
  let secretValues = [...DEFAULT_ALLOWLISTS.secretValues];
  let commentPaths = [...DEFAULT_ALLOWLISTS.commentPaths];
  if (allowlistsRaw !== undefined) {
    if (allowlistsRaw === null || typeof allowlistsRaw !== "object" || Array.isArray(allowlistsRaw)) {
      throw new Error("allowlists must be an object");
    }
    const allowlists = allowlistsRaw as Record<string, unknown>;
    secrets = readStringArray(allowlists["secrets"], "allowlists.secrets") ?? secrets;
    secretPaths = readStringArray(allowlists["secretPaths"], "allowlists.secretPaths") ?? secretPaths;
    secretValues =
      readStringArray(allowlists["secretValues"], "allowlists.secretValues") ?? secretValues;
    commentPaths =
      readStringArray(allowlists["commentPaths"], "allowlists.commentPaths") ?? commentPaths;
  }

  const vercel: { expectedOrgId?: string; expectedProjectId?: string } = {};
  const vercelRaw = raw["vercel"];
  if (vercelRaw !== undefined) {
    if (vercelRaw === null || typeof vercelRaw !== "object" || Array.isArray(vercelRaw)) {
      throw new Error("vercel must be an object");
    }
    const vercelObject = vercelRaw as Record<string, unknown>;
    if (vercelObject["expectedOrgId"] !== undefined) {
      if (typeof vercelObject["expectedOrgId"] !== "string") {
        throw new Error("vercel.expectedOrgId must be a string");
      }
      vercel.expectedOrgId = vercelObject["expectedOrgId"];
    }
    if (vercelObject["expectedProjectId"] !== undefined) {
      if (typeof vercelObject["expectedProjectId"] !== "string") {
        throw new Error("vercel.expectedProjectId must be a string");
      }
      vercel.expectedProjectId = vercelObject["expectedProjectId"];
    }
  }

  const resolvedVercel: VercelExpectation = vercel;
  return {
    enabledRules,
    thresholds: { maxReplyWords, maxCommentLines, maxCommandChars },
    requiredFacts,
    allowlists: { secrets, secretPaths, secretValues, commentPaths },
    vercel: resolvedVercel,
  };
}

/**
 * Keep only findings whose rule id is enabled.
 *
 * @param findings Unfiltered findings.
 * @param enabledRules Enabled rule ids.
 */
export function filterEnabled<T extends { readonly ruleId: RuleId }>(
  findings: readonly T[],
  enabledRules: ReadonlySet<RuleId>,
): T[] {
  return findings.filter((finding) => enabledRules.has(finding.ruleId));
}
