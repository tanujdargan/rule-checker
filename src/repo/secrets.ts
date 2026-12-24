/**
 * P1: detect likely secrets in added lines, with path and value allowlists.
 */

import { matchesAnyGlob } from "../glob.js";
import { listAddedLines } from "../git.js";
import type { Allowlists, Finding, RepoTarget } from "../types.js";

interface SecretPattern {
  readonly name: string;
  readonly regex: RegExp;
}

const PATTERNS: readonly SecretPattern[] = [
  { name: "private key", regex: /-----BEGIN (?:RSA |OPENSSH |EC |DSA |ENCRYPTED )?PRIVATE KEY-----/ },
  { name: "AWS access key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub token", regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/ },
  { name: "GitHub fine-grained token", regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: "Slack token", regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: "Stripe live secret", regex: /\bsk_live_[A-Za-z0-9]{16,}\b/ },
  { name: "OpenAI-style secret", regex: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: "Google API key", regex: /\bAIza[0-9A-Za-z\-_]{20,}\b/ },
];

const ASSIGNMENT =
  /\b(?:api[_-]?key|secret(?:[_-]?key)?|password|passwd|pwd|token|auth[_-]?token|access[_-]?token|private[_-]?key)\b\s*[:=]\s*['"]([^'"]+)['"]/i;

/**
 * Scan added lines for likely secrets.
 *
 * @param target Diff selection.
 * @param allowlists Configured allowlists.
 */
export function checkSecrets(target: RepoTarget, allowlists: Allowlists): Finding[] {
  const findings: Finding[] = [];
  for (const added of listAddedLines(target)) {
    if (matchesAnyGlob(added.path, allowlists.secretPaths)) {
      continue;
    }
    if (isBinaryPath(added.path)) {
      continue;
    }
    const hit = findSecret(added.text, allowlists);
    if (hit !== undefined) {
      findings.push({
        ruleId: "P1",
        location: `${added.path}:${String(added.lineNumber)}`,
        message: `likely secret in added line (${hit})`,
      });
    }
  }
  return findings;
}

/**
 * Return a secret label when the line looks like a credential, otherwise undefined.
 *
 * @param line Added source line.
 * @param allowlists Configured allowlists.
 */
export function findSecret(line: string, allowlists: Allowlists): string | undefined {
  const trimmed = line.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  if (allowlists.secrets.some((allowed) => allowed.length > 0 && line.includes(allowed))) {
    return undefined;
  }
  for (const pattern of PATTERNS) {
    const match = pattern.regex.exec(line);
    if (match !== null && match[0] !== undefined && !isAllowedValue(match[0], allowlists)) {
      return pattern.name;
    }
  }
  const assignment = ASSIGNMENT.exec(line);
  if (assignment !== null && assignment[1] !== undefined) {
    const value = assignment[1];
    if (isAllowedValue(value, allowlists) || isEnvReference(value) || value.length < 8) {
      return undefined;
    }
    if (looksHighEntropy(value) || value.length >= 12) {
      return "credential assignment";
    }
  }
  return undefined;
}

/**
 * Return true when a value is allowlisted or an obvious placeholder.
 *
 * @param value Candidate secret value.
 * @param allowlists Configured allowlists.
 */
function isAllowedValue(value: string, allowlists: Allowlists): boolean {
  const lowered = value.trim().toLowerCase();
  if (allowlists.secretValues.some((allowed) => lowered === allowed.toLowerCase())) {
    return true;
  }
  if (/^(?:<.*>|\$\{.*\}|your[_-].*|x{3,}|\*{3,}|changeme|placeholder|example|dummy|fake|sample|redacted)$/i.test(value.trim())) {
    return true;
  }
  return false;
}

/**
 * Return true when the assigned value is an environment lookup rather than a literal secret.
 *
 * @param value Assigned value.
 */
function isEnvReference(value: string): boolean {
  return (
    value.includes("process.env") ||
    value.includes("os.environ") ||
    value.includes("os.getenv") ||
    /^\$[A-Z0-9_]+$/.test(value)
  );
}

/**
 * Rough entropy check: mixed classes and not a single repeated character.
 *
 * @param value Assigned credential value.
 */
function looksHighEntropy(value: string): boolean {
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((regex) => regex.test(value)).length;
  return classes >= 2;
}

/**
 * Skip obvious binary paths.
 *
 * @param filePath Repository-relative path.
 */
function isBinaryPath(filePath: string): boolean {
  return /\.(?:png|jpe?g|gif|webp|ico|pdf|zip|gz|woff2?|ttf|eot|mp4|mov|wasm)$/i.test(filePath);
}
