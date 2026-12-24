/**
 * P1: detect likely secrets in added lines, with path and value allowlists.
 */
import type { Allowlists, Finding, RepoTarget } from "../types.js";
/**
 * Scan added lines for likely secrets.
 *
 * @param target Diff selection.
 * @param allowlists Configured allowlists.
 */
export declare function checkSecrets(target: RepoTarget, allowlists: Allowlists): Finding[];
/**
 * Return a secret label when the line looks like a credential, otherwise undefined.
 *
 * @param line Added source line.
 * @param allowlists Configured allowlists.
 */
export declare function findSecret(line: string, allowlists: Allowlists): string | undefined;
