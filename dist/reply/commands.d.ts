/**
 * Reply-mode command checks: P9 long commands and P20 hook bypass in commands.
 */
import type { Finding, TurnInput } from "../types.js";
/**
 * Flag commands that skip git hooks.
 *
 * @param turn Parsed turn.
 */
export declare function checkCommandHookBypass(turn: TurnInput): Finding[];
/**
 * Flag commands longer than the configured character cap.
 *
 * @param turn Parsed turn.
 * @param maxCommandChars Maximum allowed command length.
 */
export declare function checkCommandLength(turn: TurnInput, maxCommandChars: number): Finding[];
