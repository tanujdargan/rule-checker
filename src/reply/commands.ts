/**
 * Reply-mode command checks: P9 long commands and P20 hook bypass in commands.
 */

import { containsHookBypass } from "../repo/hooks-bypass.js";
import type { Finding, TurnInput } from "../types.js";

/**
 * Flag commands that skip git hooks.
 *
 * @param turn Parsed turn.
 */
export function checkCommandHookBypass(turn: TurnInput): Finding[] {
  const findings: Finding[] = [];
  const commands = turn.commands ?? [];
  commands.forEach((command, index) => {
    if (containsHookBypass(command)) {
      findings.push({
        ruleId: "P20",
        location: `commands[${String(index)}]`,
        message: "command skips git hooks with --no-verify, commit -n, or a hook-disable flag",
      });
    }
  });
  return findings;
}

/**
 * Flag commands longer than the configured character cap.
 *
 * @param turn Parsed turn.
 * @param maxCommandChars Maximum allowed command length.
 */
export function checkCommandLength(turn: TurnInput, maxCommandChars: number): Finding[] {
  const findings: Finding[] = [];
  const commands = turn.commands ?? [];
  commands.forEach((command, index) => {
    if (command.length > maxCommandChars) {
      findings.push({
        ruleId: "P9",
        location: `commands[${String(index)}]`,
        message: `command is ${String(command.length)} characters; limit is ${String(maxCommandChars)}`,
      });
    }
  });
  return findings;
}
