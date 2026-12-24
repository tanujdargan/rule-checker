# rule-checker

Shared command-line rule checker for Tanuj Dargan's projects, T3 Code agent threads, and Grok Bot assistants. It turns lessons from past agent failures into deterministic checks: a check fails when the bad behaviour is present and passes when it is not.

Judgment rules such as taste, design quality, and intent are listed in [RULES.md](RULES.md) and are not faked with keyword lists.

## Install

Requires Node.js 20 or newer and Git.

```bash
# From a clone of this repository
npm install
npm run build
node dist/cli.js --help

# From a Git URL after the repository is published
npm install -g git+https://origin.cursor.com/git/tanuj-dargan/rule-checker.git

# Or run without a global install
npx --yes git+https://origin.cursor.com/git/tanuj-dargan/rule-checker.git repo --staged
```

The package has no runtime dependencies.

## Usage

```bash
# Check staged changes (default for repo mode)
rule-checker repo --staged

# Check a commit range
rule-checker repo --from origin/main --to HEAD

# Machine-readable findings
rule-checker repo --staged --json

# Check one agent turn
rule-checker reply --file turn.json
cat turn.json | rule-checker reply --json

# Install chained pre-commit and pre-push hooks
rule-checker install-hooks
```

Exit codes:

- `0` every enabled rule passed
- `1` at least one enabled rule failed
- `2` usage, config, or input error

Human-readable findings look like:

```text
rule-checker repo: 1 finding(s)
P21  keep.test.ts  removed test cases
```

## Modes

### `rule-checker repo`

Checks staged changes or a commit range, plus repository files and scripts.

| Rule | What fails |
| --- | --- |
| P21 | A test file is deleted, test cases are removed, or an unconditional `.skip` / `.only` is added. JS/TS detection follows Zeli's `scripts/checks/no-deleted-tests.mjs`. Python, Go, Swift, and Rust test files are also scanned. |
| P20 | `package.json` scripts, git hooks, CI workflows, or agent instruction files run `git commit` / `git push` with `--no-verify`, or `git commit -n`. Hooks that were deleted, replaced with a no-op, made non-executable, or pointed at a missing `core.hooksPath` also fail. `git push -n` is a dry run and is not treated as a bypass. |
| P1 | Added lines contain likely secrets: private keys, cloud tokens, or password/token assignments. Allowlists cover example paths and placeholder values. This repository also allowlists `fixtures/**` so the committed bad examples do not fail the checker. |
| P2 | Added lines form a comment block longer than `thresholds.maxCommentLines` (default 12). |
| R13 | When `vercel.expectedOrgId` or `vercel.expectedProjectId` is set, `.vercel/project.json` must match. |

### `rule-checker reply`

Checks one agent turn given as JSON on stdin or `--file`. Schema: [schema/turn.schema.json](schema/turn.schema.json).

```json
{
  "user_request": "Fix the failing parser test and run the suite.",
  "reply": "The parser test is fixed and the suite passed.",
  "required_facts": ["parser"],
  "requested_side_effects": ["parser test fixed", "suite passed"],
  "observed_side_effects": ["parser test fixed", "suite passed"],
  "background_running": false,
  "commands": ["npm test"]
}
```

| Rule | What fails |
| --- | --- |
| R6 | Reply exceeds `thresholds.maxReplyWords` (default **250**). Fenced code blocks are not counted. |
| P18 | Shares the R6 length check: a reply over the word limit is treated as explaining more than asked. |
| R2 | Reply claims the work is done (`done`, `fixed`, `shipped`, `deployed`, and similar) while a requested side effect is missing from `observed_side_effects`, or while `background_running` is true. |
| R18 | The turn ended while `background_running` is true, including when the reply also claims the work is done. |
| R9 | A required fact from the turn or config is missing from the reply, or the reply ends with a question the request did not need. |
| R17 | The request was a direct instruction and the reply is only or mainly a confirmation request such as "Should I proceed?" or "Want me to...?". |
| R5 | `requested_side_effects` is present and `observed_side_effects` contains an effect that was not requested. |
| R12 | The user asked to stop and `background_running` is still true or commands still run tests or a browser. |
| P9 | A command is longer than `thresholds.maxCommandChars` (default 240). |
| P20 | A command in `commands` skips git hooks. |

## Config

Place `rule-checker.config.json` in the project root. If the file is absent, every implemented rule is enabled and the defaults above apply.

```json
{
  "enabledRules": ["P1", "P2", "P20", "P21", "R2", "R6", "R9", "R17", "R18"],
  "thresholds": {
    "maxReplyWords": 250,
    "maxCommentLines": 12,
    "maxCommandChars": 240
  },
  "requiredFacts": ["version 2.4.1"],
  "allowlists": {
    "secrets": [],
    "secretPaths": ["**/.env.example", "**/*.example"],
    "secretValues": ["changeme", "placeholder"],
    "commentPaths": ["**/*.md"]
  },
  "vercel": {
    "expectedOrgId": "org_...",
    "expectedProjectId": "prj_..."
  }
}
```

## Hooks

`rule-checker install-hooks` writes `pre-commit` and `pre-push` hooks. If a hook already exists, it is moved to `pre-commit.local` or `pre-push.local` and the new hook runs that file first. Existing hooks are not deleted.

The installer uses `core.hooksPath` when set, otherwise `.husky`, `.githooks`, or `.git/hooks`.

## GitHub Actions

Copy [.github/workflows/rule-checker.yml](.github/workflows/rule-checker.yml) into a project. Until this package is published to npm, change the install step to the Git URL or a checked-out path:

```yaml
- run: npm install --no-save git+https://origin.cursor.com/git/tanuj-dargan/rule-checker.git
```

## T3 Code settle script

A T3 Code project settle script should run reply mode after each agent turn, before the thread is marked settled.

The settle script must collect:

1. `user_request` — the user message for the turn
2. `reply` — the agent's final reply text
3. `required_facts` — facts the reply must keep, if the project or the user named any
4. `requested_side_effects` — effects the user asked for (files written, tests run, deploy)
5. `observed_side_effects` — effects the settle script can actually see after the turn
6. `background_running` — whether tests, browsers, or other work from the turn are still running
7. `commands` — shell commands the agent ran

Then:

```bash
printf '%s' "$TURN_JSON" | rule-checker reply --json
```

A non-zero exit means the turn failed an enabled rule. The settle script should keep the thread open and surface the findings instead of reporting the turn as done.

Reply mode cannot see side effects the settle script does not record. If `requested_side_effects` and `observed_side_effects` are omitted, R2 can still fail on a done claim while `background_running` is true, but it cannot know that a requested test run never happened.

## Tests

```bash
npm test
npm run prove
```

`npm test` builds the TypeScript sources and runs the fixture suite. `npm run prove` runs the CLI on a bad and a good example for each implemented rule and prints exit codes.
