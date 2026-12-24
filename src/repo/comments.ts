/**
 * P2: fail when added lines form a comment block longer than the configured limit.
 */

import { matchesAnyGlob } from "../glob.js";
import { listAddedLines } from "../git.js";
import type { AddedLine, Allowlists, Finding, RepoTarget } from "../types.js";

type CommentKind = "line" | "block-start" | "block-cont" | "block-end" | "none";

/**
 * Scan added lines for oversized comment blocks.
 *
 * @param target Diff selection.
 * @param maxCommentLines Maximum consecutive comment lines allowed.
 * @param allowlists Paths excluded from the comment check.
 */
export function checkComments(
  target: RepoTarget,
  maxCommentLines: number,
  allowlists: Allowlists,
): Finding[] {
  const added = listAddedLines(target);
  const byFile = new Map<string, AddedLine[]>();
  for (const line of added) {
    if (matchesAnyGlob(line.path, allowlists.commentPaths)) {
      continue;
    }
    const existing = byFile.get(line.path);
    if (existing === undefined) {
      byFile.set(line.path, [line]);
    } else {
      existing.push(line);
    }
  }

  const findings: Finding[] = [];
  for (const [filePath, lines] of byFile) {
    findings.push(...findLongBlocks(filePath, lines, maxCommentLines));
  }
  return findings;
}

/**
 * Find comment blocks in one file's added lines.
 *
 * @param filePath File being scanned.
 * @param lines Added lines in diff order.
 * @param maxCommentLines Configured limit.
 */
function findLongBlocks(filePath: string, lines: readonly AddedLine[], maxCommentLines: number): Finding[] {
  const findings: Finding[] = [];
  let blockStart: AddedLine | undefined;
  let blockLength = 0;
  let inBlock = false;

  const flush = (): void => {
    if (blockStart !== undefined && blockLength > maxCommentLines) {
      findings.push({
        ruleId: "P2",
        location: `${filePath}:${String(blockStart.lineNumber)}`,
        message: `comment block is ${String(blockLength)} lines; limit is ${String(maxCommentLines)}`,
      });
    }
    blockStart = undefined;
    blockLength = 0;
    inBlock = false;
  };

  for (const line of lines) {
    const kind = classifyComment(filePath, line.text, inBlock);
    if (kind === "none") {
      flush();
      continue;
    }
    if (blockStart === undefined) {
      blockStart = line;
    }
    blockLength += 1;
    if (kind === "block-start") {
      inBlock = true;
    }
    if (kind === "block-end") {
      inBlock = false;
    }
    if (kind === "line") {
      inBlock = false;
    }
  }
  flush();
  return findings;
}

/**
 * Classify a source line as a comment, using the previous block state.
 *
 * @param filePath File path for comment syntax.
 * @param text Line text without the diff `+` prefix.
 * @param inBlock Whether a block comment is already open.
 */
export function classifyComment(filePath: string, text: string, inBlock: boolean): CommentKind {
  const trimmed = text.trim();
  if (trimmed.startsWith("#!")) {
    return "none";
  }
  if (inBlock) {
    if (trimmed.includes("*/") || trimmed.includes("-->") || trimmed.endsWith('"""') || trimmed.endsWith("'''")) {
      return "block-end";
    }
    return "block-cont";
  }
  if (usesHashComments(filePath)) {
    if (trimmed.startsWith("#")) {
      return "line";
    }
    if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
      return trimmed.length > 3 && (trimmed.endsWith('"""') || trimmed.endsWith("'''")) ? "line" : "block-start";
    }
    return "none";
  }
  if (filePath.endsWith(".html") || filePath.endsWith(".xml") || filePath.endsWith(".svg")) {
    if (trimmed.startsWith("<!--")) {
      return trimmed.includes("-->") ? "line" : "block-start";
    }
    return "none";
  }
  if (trimmed.startsWith("//")) {
    return "line";
  }
  if (trimmed.startsWith("/*")) {
    return trimmed.includes("*/") ? "line" : "block-start";
  }
  if (trimmed.startsWith("*") && !trimmed.startsWith("*/")) {
    return "block-cont";
  }
  return "none";
}

/**
 * Languages that use `#` line comments.
 *
 * @param filePath File path.
 */
function usesHashComments(filePath: string): boolean {
  return /\.(?:py|sh|bash|zsh|yml|yaml|toml|rb|pl|r)$/i.test(filePath) || filePath.endsWith("Makefile");
}
