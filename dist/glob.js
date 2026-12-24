/**
 * Tiny glob matcher for allowlist paths. Supports `*` and `**` only.
 */
/**
 * Convert a glob into a regular expression anchored to the full path.
 *
 * @param pattern Glob using `/` separators, `*` within a segment, and `**` across segments.
 * @returns Anchored regular expression.
 */
export function globToRegExp(pattern) {
    const normalized = pattern.replaceAll("\\", "/");
    let source = "^";
    for (let index = 0; index < normalized.length; index += 1) {
        const char = normalized[index];
        if (char === undefined) {
            break;
        }
        if (char === "*") {
            const next = normalized[index + 1];
            if (next === "*") {
                const after = normalized[index + 2];
                if (after === "/") {
                    source += "(?:.*/)?";
                    index += 2;
                }
                else {
                    source += ".*";
                    index += 1;
                }
            }
            else {
                source += "[^/]*";
            }
            continue;
        }
        if ("+.^${}()|[]\\".includes(char)) {
            source += `\\${char}`;
            continue;
        }
        source += char;
    }
    source += "$";
    return new RegExp(source);
}
/**
 * Return true when `filePath` matches any glob in `patterns`.
 *
 * @param filePath Repository-relative path.
 * @param patterns Allowlist globs.
 */
export function matchesAnyGlob(filePath, patterns) {
    const normalized = filePath.replaceAll("\\", "/");
    return patterns.some((pattern) => globToRegExp(pattern).test(normalized));
}
