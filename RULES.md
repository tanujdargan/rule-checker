# Rule inventory

Every memory-bank id is listed here. "Enforced" means a deterministic check exists and is covered by fixtures. Judgment rules are not enforced with keyword lists.

| Id | Lesson | Enforced | Mode | Notes |
| --- | --- | --- | --- | --- |
| R1 | AI-slop wording, tone or design | No | — | Needs judgment about taste, tone, and design. No defensible deterministic check. |
| R2 | Shipped, reported or printed work as done without checking it end to end | Yes | reply | Fails when the reply claims done while a requested side effect is missing or `background_running` is true. The settle script must supply those fields. |
| R3 | Ignored explicit instructions, references, formats or earlier corrections | No | — | Needs understanding of the instruction and the work product. Required facts are covered by R9 instead. |
| R4 | Stated things as fact without checking, or claimed something was impossible or missing when it wasn't | No | — | Needs independent verification of claims. |
| R5 | Did unrequested or out-of-scope things, or misunderstood what was asked | Partial | reply | Enforced only when the caller lists `requested_side_effects` and `observed_side_effects`. Intent and misunderstanding are not judged from prose. |
| R6 | Replies are too long, verbose or 'yappy' | Yes | reply | Word count excluding fenced code blocks, default limit 250. |
| R7 | Design output was poor, inconsistent, broken or rolled back | No | — | Needs judgment about design quality. |
| R8 | Worked on secondary issues while the main blocker stayed unfixed | No | — | Needs judgment about which issue is the blocker. |
| R9 | Rewrites and shortening passes dropped content or facts Tanuj wanted kept, or added needless questions | Yes | reply | Required facts must appear in the reply. A trailing question fails when the request did not invite one. |
| R10 | Bandaid fixes or patches for narrow cases instead of fixing the root behaviour | No | — | Needs judgment about root cause versus patch. |
| R11 | Repeated the same mistake after being corrected, or broke an earlier agreed decision while fixing another | No | — | Needs conversation history beyond one turn. |
| R12 | Agent runs, tests or browser loops disrupted Tanuj or kept going when he asked to stop | Partial | reply | Enforced when the user request is a stop instruction and work is still running or test/browser commands continued. |
| R13 | Deployed or worked in the wrong Vercel account, project or organisation | Partial | repo | Enforced only when `vercel.expectedOrgId` or `vercel.expectedProjectId` is set in config. |
| R14 | Product UI or UX too complex, confusing or overwhelming for users | No | — | Needs judgment about UX. |
| R15 | Over-engineered simple tasks | No | — | Needs judgment about scope and complexity. |
| R16 | Hardware advice ignored practical constraints Tanuj had | No | — | Needs the constraint list and judgment about the advice. |
| R17 | Stopped to ask for confirmation or approval instead of proceeding | Yes | reply | Fails when a direct instruction is answered mainly with a confirmation request. |
| R18 | Agent ended its turn or reported done while its work was still running or blocked | Yes | reply | Fails when `background_running` is true. |
| P1 | A secret was committed to the repo (Beri) | Yes | repo | Scans added lines for likely secrets, with allowlists. |
| P2 | Codebase cluttered with long comments (Beri) | Yes | repo | Comment blocks in added lines longer than the configured limit. |
| P3 | The agent-built CLI proxy setup kept breaking (dev) | No | — | Runtime reliability, not a static repo or reply check. |
| P4 | Write-up contradicted the agent's own code (flathead) | No | — | Needs judgment comparing prose to code. |
| P5 | Parallel agents gave contradictory recommendations (flathead) | No | — | Needs multiple agent outputs and judgment about contradiction. |
| P6 | Unexpected spam sent to the Lumi device (lumi) | No | — | Runtime side effect on a device. |
| P7 | Lumi app: tools worked from Settings but not from prompts in threads (lumi) | No | — | Runtime product behaviour. |
| P8 | Drifted from the agreed architecture (lumi) | No | — | Needs the architecture agreement and design judgment. |
| P9 | Lumi chat activity spammed illegibly long terminal commands (lumi) | Yes | reply | Commands longer than `maxCommandChars` (default 240). |
| P10 | Verification tests didn't catch the regression and were tuned to one model (lumi) | No | — | Needs judgment about test design and model coverage. |
| P11 | Over-corrected: put non-visual replies in cards (lumi) | No | — | Needs judgment about UI presentation. |
| P12 | Set up accounts with poor choices without asking (lumi) | No | — | Needs judgment about account choices. |
| P13 | Security blocker in an auth implementation caught only by independent review (lumi) | No | — | Full auth review is not deterministic. Secret scanning is P1. |
| P14 | Opened new browser sessions repeatedly and lost login state (lumi) | No | — | Runtime browser behaviour. |
| P15 | Published the live site without permission, and kept asking for something already done (portfolio) | No | — | Needs permission state and intent. |
| P16 | Earlier assignment submission missed a rubric item (UVIC) | No | — | Needs the rubric and the submission. |
| P17 | Kept using dense notation after repeated requests for simple wording (UVIC) | No | — | Needs judgment about wording density. |
| P18 | Explained more than was asked (UVIC) | Yes | reply | Shares the R6 word-limit check. |
| P19 | Zeli product: bots failed basic tasks or lost recent context (zeli) | No | — | Runtime product behaviour. |
| P20 | Agents skipped the pre-push hook with --no-verify (zeli) | Yes | repo, reply | Repo mode scans scripts, hooks, CI, and agent files. Reply mode scans `commands`. |
| P21 | Deleted a unit test to make the suite pass despite a 'no deleted tests' rule (zeli) | Yes | repo | Port of Zeli's no-deleted-tests check, extended to Python, Go, Swift, and Rust. |
| P22 | Uncalibrated LLM judge accepted a wrong answer (zeli) | No | — | Needs a calibrated judge and labelled answers. |

## Defaults

- `maxReplyWords`: 250, excluding fenced code blocks
- `maxCommentLines`: 12
- `maxCommandChars`: 240
