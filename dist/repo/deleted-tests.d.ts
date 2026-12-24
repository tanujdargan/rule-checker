/**
 * P21: fail when a change deletes a test file, removes test cases, or adds
 * unconditional skip / only markers. JS/TS detection is ported from Zeli's
 * scripts/checks/no-deleted-tests.mjs, then extended to other languages.
 */
import type { Finding, RepoTarget } from "../types.js";
/**
 * Return true when the path looks like a test file we can scan reliably.
 *
 * @param file Repository-relative path.
 */
export declare function isTestFile(file: string): boolean;
/**
 * Count test cases in source using language-specific patterns.
 *
 * @param filePath File path used to pick a language.
 * @param source File contents.
 */
export declare function countTestCases(filePath: string, source: string): number;
/**
 * Detect unconditional skip markers in source.
 *
 * @param filePath File path used to pick a language.
 * @param source File contents.
 */
export declare function hasUnconditionalSkip(filePath: string, source: string): boolean;
/**
 * Detect exclusive `.only` (or language equivalent) markers.
 *
 * @param filePath File path used to pick a language.
 * @param source File contents.
 */
export declare function hasOnly(filePath: string, source: string): boolean;
/**
 * Compare before/after test sources and return human-readable finding labels.
 *
 * @param filePath Path used for language detection.
 * @param before Previous contents, or empty when the file is new.
 * @param after Next contents, or empty when the file was deleted.
 */
export declare function compareTestSources(filePath: string, before: string, after: string): string[];
/**
 * Scan the selected diff for P21 violations.
 *
 * @param target Diff selection.
 */
export declare function checkDeletedTests(target: RepoTarget): Finding[];
