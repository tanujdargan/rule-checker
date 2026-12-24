/**
 * P21: fail when a change deletes a test file, removes test cases, or adds
 * unconditional skip / only markers. JS/TS detection is ported from Zeli's
 * scripts/checks/no-deleted-tests.mjs, then extended to other languages.
 */
import { afterContents, beforeContents, listChangedFiles } from "../git.js";
/** JS/TS test call, including skipIf/runIf and similar conditional modifiers. */
const JS_TEST_CALL = /(?:^|[^\w.])(?:it|test|describe)(?:\.(?:skipIf|runIf|each|todo|concurrent|sequential))*\s*\(/g;
/** Unconditional JS/TS only marker. */
const JS_ONLY_CALL = /(?:^|[^\w.])(?:it|test|describe)\.only\s*\(/;
/** Unconditional JS/TS skip marker. skipIf is intentionally excluded. */
const JS_SKIP_CALL = /(?:^|[^\w.])(?:it|test|describe)\.skip\s*\(/;
/** Mocha-style exclusive or skipped prefixes. */
const JS_X_SKIP = /(?:^|[^\w.])(?:xit|xtest|xdescribe)\s*\(/;
/**
 * Return true when the path looks like a test file we can scan reliably.
 *
 * @param file Repository-relative path.
 */
export function isTestFile(file) {
    const normalized = file.replaceAll("\\", "/");
    if (/(?:\.(?:test|spec)\.[^/]+)$/.test(normalized)) {
        return true;
    }
    if (/(?:^|\/)test_[^/]+\.py$/.test(normalized) || /(?:^|\/)[^/]+_test\.py$/.test(normalized)) {
        return true;
    }
    if (/(?:^|\/)[^/]+_test\.go$/.test(normalized)) {
        return true;
    }
    if (/(?:^|\/)[^/]*Tests?\.swift$/.test(normalized)) {
        return true;
    }
    if (/(?:^|\/)(?:tests?|__tests__)\//.test(normalized) && /\.(?:py|js|ts|mjs|cjs|swift|go|rs)$/.test(normalized)) {
        return true;
    }
    return false;
}
/**
 * Count test cases in source using language-specific patterns.
 *
 * @param filePath File path used to pick a language.
 * @param source File contents.
 */
export function countTestCases(filePath, source) {
    const language = languageOf(filePath);
    if (language === "python") {
        return [...source.matchAll(/(?:^|\n)\s*(?:async\s+)?def\s+test_[A-Za-z0-9_]*\s*\(/g)].length;
    }
    if (language === "go") {
        return [...source.matchAll(/(?:^|\n)func\s+Test[A-Za-z0-9_]*\s*\(/g)].length;
    }
    if (language === "swift") {
        return [...source.matchAll(/(?:^|\n)\s*(?:override\s+)?func\s+test[A-Za-z0-9_]*\s*\(/g)].length;
    }
    if (language === "rust") {
        return [...source.matchAll(/#\[(?:tokio::)?test(?:\([^\)]*\))?\]/g)].length;
    }
    return [...source.matchAll(JS_TEST_CALL)].length;
}
/**
 * Detect unconditional skip markers in source.
 *
 * @param filePath File path used to pick a language.
 * @param source File contents.
 */
export function hasUnconditionalSkip(filePath, source) {
    const language = languageOf(filePath);
    if (language === "python") {
        const pytestSkip = /@pytest\.mark\.skip(?!if)\b/.test(source);
        const unittestSkip = /@unittest\.skip(?:\(|$)/m.test(source) && !/@unittest\.skip(?:If|Unless)\b/.test(source);
        return pytestSkip || unittestSkip;
    }
    if (language === "go") {
        return false;
    }
    if (language === "swift") {
        return /\bXCTSkip\(\s*\)/.test(source);
    }
    if (language === "rust") {
        return /#\[ignore\]/.test(source);
    }
    return JS_SKIP_CALL.test(source) || JS_X_SKIP.test(source);
}
/**
 * Detect exclusive `.only` (or language equivalent) markers.
 *
 * @param filePath File path used to pick a language.
 * @param source File contents.
 */
export function hasOnly(filePath, source) {
    const language = languageOf(filePath);
    if (language === "python") {
        return /@pytest\.mark\.only\b/.test(source);
    }
    if (language === "js") {
        return JS_ONLY_CALL.test(source);
    }
    return false;
}
/**
 * Compare before/after test sources and return human-readable finding labels.
 *
 * @param filePath Path used for language detection.
 * @param before Previous contents, or empty when the file is new.
 * @param after Next contents, or empty when the file was deleted.
 */
export function compareTestSources(filePath, before, after) {
    const findings = [];
    const beforeCases = countTestCases(filePath, before);
    const afterCases = countTestCases(filePath, after);
    if (after === "" && beforeCases > 0) {
        findings.push("deleted test file");
    }
    else if (afterCases < beforeCases) {
        findings.push("removed test cases");
    }
    if (hasOnly(filePath, after) && !hasOnly(filePath, before)) {
        findings.push("added .only");
    }
    if (hasUnconditionalSkip(filePath, after) && !hasUnconditionalSkip(filePath, before)) {
        findings.push("added unconditional skip");
    }
    return findings;
}
/**
 * Scan the selected diff for P21 violations.
 *
 * @param target Diff selection.
 */
export function checkDeletedTests(target) {
    const findings = [];
    for (const file of listChangedFiles(target)) {
        const beforePath = file.previousPath ?? file.path;
        const afterPath = file.path;
        const looksLikeTest = isTestFile(beforePath) || isTestFile(afterPath);
        if (!looksLikeTest) {
            continue;
        }
        const before = file.status === "A" ? "" : beforeContents(target, beforePath);
        const after = file.status === "D" ? "" : afterContents(target, afterPath);
        const labels = compareTestSources(isTestFile(afterPath) ? afterPath : beforePath, before, after);
        for (const label of labels) {
            findings.push({
                ruleId: "P21",
                location: afterPath,
                message: label,
            });
        }
    }
    return findings;
}
/**
 * Map a path to a language bucket.
 *
 * @param filePath Repository-relative path.
 */
function languageOf(filePath) {
    if (filePath.endsWith(".py")) {
        return "python";
    }
    if (filePath.endsWith(".go")) {
        return "go";
    }
    if (filePath.endsWith(".swift")) {
        return "swift";
    }
    if (filePath.endsWith(".rs")) {
        return "rust";
    }
    return "js";
}
