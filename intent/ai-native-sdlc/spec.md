# Spec: AI-native SDLC

- From: [intent.md](intent.md) (Accepted)
- Status: Accepted

## Requirements

### Workflow

- R1. The change sets the tier. The highest matching tier applies.

  | Tier   | Examples                                                                                                                                                                                                                   | Files in `intent/<change>/`          | Before the pull request                                     |
  | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------- |
  | Small  | Text, docs, tests, a bug fix with no design choice, patch updates                                                                                                                                                          | None. The pull request is the record | `pnpm check`, `/code-review`                                |
  | Normal | New or changed visitor behavior, a new page or component                                                                                                                                                                   | `intent.md`, `plan.md`               | The same, and `/verify` with evidence                       |
  | High   | `packages/schema` records or migrations, `apps/auth`, `apps/mcp` writes, new dependencies, and the control files: workflows, hooks, `CLAUDE.md`, `REVIEW.md`, the `/change` skill, `.github/rulesets/`, the `check` script | `intent.md`, `spec.md`, `plan.md`    | The same, `/code-review high`, and the owner reads the diff |

- R2. The owner accepts each file before the next one starts. An accepted file has
  `Status: Accepted` and a commit.
- R3. When the build departs from `plan.md`, the same commit updates `plan.md`.
- R4. A bug fix starts with a failing test. The fix does not change that test.
- R5. After three failed attempts on one check, Claude stops and asks the owner.
- R6. GitHub Issues is an inbox. An accepted idea moves to `intent/`.

### Checks

- R7. `pnpm check` is the one command for lint, tests, and builds. CI runs the same
  command on each pull request.
- R8. `main` accepts changes only through a pull request with green `checks` and
  `validate` runs. Force push and deletion are not possible.
- R9. The repository selects Node 24, the version that CI uses.

### Instructions and skills

- R10. The root `CLAUDE.md` holds the rules in about one page. Claude Code also loads
  `apps/github.io/AGENTS.md` when it works in that directory.
- R11. All project skills are in `.claude/skills`. No project skill replaces the
  built-in `/code-review`.
- R12. `/change` selects the tier, asks questions, and writes the next file.

### Verification and review

- R13. `/verify` starts the built app, drives it as a visitor, and saves
  screenshots. It works with the browsers on the owner's computer.
- R14. `REVIEW.md` defines the review passes, Important and Nit, and what to skip.
- R15. The pull request text has Testing, Review, Risk, and How to revert.

### Gates

- R16. Claude Code asks the owner before a push, a pull request, a merge, a
  workflow start, a deploy, a remote D1 command, or a production data write.
- R17. A hook records whether review and verification ran before a push. It starts in
  observe mode and blocks nothing.

## Areas of concern

1. **Permission rules match command text.** A different form of a command can pass
   them. The ruleset (R8) and the `production` environment approval are the hard
   limits.
2. **A pull request can change its own checks.** The workflow and `REVIEW.md` are in
   the High tier, so the owner reads those diffs. The local review reads
   `REVIEW.md` from the default branch.
3. **Hooks come from the main checkout** when a session enters a worktree later. A
   branch cannot weaken its own hook, but the main checkout must be up to date.
4. **The hook reads the session record,** whose format is not a stable interface.
   When it cannot read the record, it records `unknown` and does not block.
