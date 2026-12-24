/**
 * R13: when the project config names the expected Vercel org or project,
 * fail if .vercel/project.json points somewhere else.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
/**
 * Compare .vercel/project.json with configured Vercel ids.
 * The check is a no-op when no expectation is configured.
 *
 * @param cwd Repository root.
 * @param expected Configured org and project ids.
 */
export function checkVercelTarget(cwd, expected) {
    if (expected.expectedOrgId === undefined && expected.expectedProjectId === undefined) {
        return [];
    }
    const projectFile = path.join(cwd, ".vercel", "project.json");
    if (!existsSync(projectFile)) {
        return [
            {
                ruleId: "R13",
                location: ".vercel/project.json",
                message: "Vercel project file is missing, so the linked org and project cannot be verified",
            },
        ];
    }
    let parsed;
    try {
        parsed = JSON.parse(readFileSync(projectFile, "utf8"));
    }
    catch {
        return [
            {
                ruleId: "R13",
                location: ".vercel/project.json",
                message: "Vercel project file is not valid JSON",
            },
        ];
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        return [
            {
                ruleId: "R13",
                location: ".vercel/project.json",
                message: "Vercel project file must be a JSON object",
            },
        ];
    }
    const record = parsed;
    const findings = [];
    if (expected.expectedOrgId !== undefined) {
        const orgId = typeof record["orgId"] === "string" ? record["orgId"] : "";
        if (orgId !== expected.expectedOrgId) {
            findings.push({
                ruleId: "R13",
                location: ".vercel/project.json",
                message: `orgId ${orgId.length > 0 ? orgId : "(missing)"} does not match expected ${expected.expectedOrgId}`,
            });
        }
    }
    if (expected.expectedProjectId !== undefined) {
        const projectId = typeof record["projectId"] === "string" ? record["projectId"] : "";
        if (projectId !== expected.expectedProjectId) {
            findings.push({
                ruleId: "R13",
                location: ".vercel/project.json",
                message: `projectId ${projectId.length > 0 ? projectId : "(missing)"} does not match expected ${expected.expectedProjectId}`,
            });
        }
    }
    return findings;
}
