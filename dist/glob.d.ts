/**
 * Tiny glob matcher for allowlist paths. Supports `*` and `**` only.
 */
/**
 * Convert a glob into a regular expression anchored to the full path.
 *
 * @param pattern Glob using `/` separators, `*` within a segment, and `**` across segments.
 * @returns Anchored regular expression.
 */
export declare function globToRegExp(pattern: string): RegExp;
/**
 * Return true when `filePath` matches any glob in `patterns`.
 *
 * @param filePath Repository-relative path.
 * @param patterns Allowlist globs.
 */
export declare function matchesAnyGlob(filePath: string, patterns: readonly string[]): boolean;
