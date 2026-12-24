/**
 * Install rule-checker into pre-commit and pre-push without destroying existing hooks.
 * Existing hook bodies are preserved as sibling `.local` files and chained.
 */
/**
 * Install chained pre-commit and pre-push hooks in the given repository.
 *
 * @param startDir Directory inside the target repository.
 * @returns Paths of hooks that were written.
 */
export declare function installHooks(startDir: string): string[];
