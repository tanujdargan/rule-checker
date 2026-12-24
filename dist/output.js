/**
 * Human-readable and JSON printers for check results.
 */
/**
 * Format findings for a terminal. Passing runs print a single OK line.
 *
 * @param result Check result to print.
 */
export function formatHuman(result) {
    if (result.ok) {
        return `rule-checker ${result.mode}: OK`;
    }
    const lines = result.findings.map((finding) => {
        return `${finding.ruleId}  ${finding.location}  ${finding.message}`;
    });
    const header = `rule-checker ${result.mode}: ${String(result.findings.length)} finding(s)`;
    return [header, ...lines].join("\n");
}
/**
 * Serialize a check result as pretty JSON.
 *
 * @param result Check result to print.
 */
export function formatJson(result) {
    return `${JSON.stringify(result, null, 2)}\n`;
}
