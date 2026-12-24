/**
 * P2: fail when added lines form a comment block longer than the configured limit.
 */
import type { Allowlists, Finding, RepoTarget } from "../types.js";
type CommentKind = "line" | "block-start" | "block-cont" | "block-end" | "none";
/**
 * Scan added lines for oversized comment blocks.
 *
 * @param target Diff selection.
 * @param maxCommentLines Maximum consecutive comment lines allowed.
 * @param allowlists Paths excluded from the comment check.
 */
export declare function checkComments(target: RepoTarget, maxCommentLines: number, allowlists: Allowlists): Finding[];
/**
 * Classify a source line as a comment, using the previous block state.
 *
 * @param filePath File path for comment syntax.
 * @param text Line text without the diff `+` prefix.
 * @param inBlock Whether a block comment is already open.
 */
export declare function classifyComment(filePath: string, text: string, inBlock: boolean): CommentKind;
export {};
