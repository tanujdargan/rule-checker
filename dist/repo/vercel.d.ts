/**
 * R13: when the project config names the expected Vercel org or project,
 * fail if .vercel/project.json points somewhere else.
 */
import type { Finding, VercelExpectation } from "../types.js";
/**
 * Compare .vercel/project.json with configured Vercel ids.
 * The check is a no-op when no expectation is configured.
 *
 * @param cwd Repository root.
 * @param expected Configured org and project ids.
 */
export declare function checkVercelTarget(cwd: string, expected: VercelExpectation): Finding[];
