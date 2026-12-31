# Plan: AI-native SDLC (from intent.md and spec.md)

- Status: Accepted
- Slicing: three pull requests. Each starts from `main` after the previous merge.

## Files that change

### PR 1: checks before the merge (branch `feat/pull-request-checks`)

- `intent/ai-native-sdlc/`: this record
- `mise.toml` (new): Node 24 (R9)
- `package.json`: script `check` (R7)
- `.github/workflows/checks.yml` (new): runs `pnpm check` on each pull request
- `.github/rulesets/main.json` (new): the ruleset for `main` (R8). The owner applies
  it. GitHub does not read this file.
- `scripts/checks-workflow.test.mjs` (new): pins the three files above
- `.github/workflows/commit-scopes.yml`, its test, and
  `docs/agents/commit-scopes.md`: the push trigger runs only on `main`. Before, each
  pull request commit had two `validate` results, and a failed push result could
  block a valid pull request
- `apps/mcp/vitest.config.ts`: a test limit of 30 seconds. The first request in
  `index.spec.ts` loads the whole Worker, and that load took more than 5 seconds in
  the first `checks` run. This file is in `apps/mcp`, so the merge also starts
  `Deploy backend`, with no change to the Workers
- `scripts/github-io-release-recovery.test.mjs`: the fixture sets `DATA_API_URL`.
  Before, the test passed only in a shell that already had this variable

`pnpm check` runs all projects, not only affected ones. The full run takes about
50 seconds, and it needs no comparison base.

Two checks fail on `main` before this change, so `pnpm check` does not include them:

- `github.io:typecheck` has 36 errors. Most come from one missing compiler option
  for the `.ts` imports of `packages/schema`. Some are real, for example two style
  tokens in `devops-roadmap-node.tsx` that do not exist. A later change corrects
  them and adds `typecheck` to `pnpm check`.
- `scripts/github-io-bootstrap.test.mjs` needs a commit that the commit-scope
  history repair replaced. The bootstrap is complete, so the test has no more use.

### PR 2: replace the old harness (branch `chore/replace-agent-harness`)

Remove:

- OpenWiki: `openwiki/`, `.openwikiignore`, `.codex/`, `.agents/skills/openwiki/`,
  `docs/agents/openwiki.md`, `scripts/setup-openwiki*.mjs`, the `openwiki:*` scripts,
  the `openwiki` dependency, and its `better-sqlite3` build permission
- The skills `code-review`, `implement`, `triage`, `to-spec`, `to-tickets`,
  `wayfinder`, `grill-with-docs`, `improve-codebase-architecture`, `prototype`,
  `research`, and `setup-matt-pocock-skills`, with `skills-lock.json` and
  `docs/agents/{domain,issue-tracker,triage-labels}.md`
- The tracked reports in `.superpowers/`, which `.gitignore` already lists

Replace or add:

- `.claude/skills/`: `tdd`, `diagnosing-bugs`, `domain-modeling`,
  `codebase-design`, and `grilling` move here (R11). They come from
  `mattpocock/skills`. Their `openai.yaml` files go away, because only Codex reads
  them
- `CLAUDE.md`: the root rules (R1 to R6, R10). `AGENTS.md` becomes a symlink to it
- `apps/github.io/CLAUDE.md` (new): imports `AGENTS.md` of that directory, which
  the Astryx tool writes
- `.claude/skills/change/` (new): the skill and three templates (R12)
- `REVIEW.md` (new, R14) and `.github/pull_request_template.md` (new, R15)

`docs/superpowers/`, `docs/solutions/`, and `docs/research/` stay as records. The
scopes `openwiki` and `codex` stay approved, because old commits use them.

### PR 3: verification and gates (branch `feat/agent-verification`)

- `.cursor/skills/verify-github-io/` moves to `.claude/skills/verify/`. The script
  finds `google-chrome` or `chromium`. The feature files describe the data API and
  get a new `data-loading.md` (R13). `scripts/data-api.mjs` (new) serves the
  synthetic data set for that journey. The browser window is 1280 × 900, because the
  default width is near the layout limit of 768 px. `.gitignore` gets `.wrangler/`
  and `.dev.vars*`,
  the local state of a Worker test. The temporary `/verify` notes in
  `CLAUDE.md` and `/change` go away
- `.claude/settings.json` (new): the `ask` rules, a `deny` rule for direct edits of
  `pnpm-lock.yaml`, and the hook (R16, R17)
- `.claude/hooks/verification-gate.mjs` and its test (new). `pnpm check` runs the test

## Order of work

1. PR 1, with the failing workflow test first. After the merge, the owner applies the
   ruleset.
2. PR 2. Record what a new session loads before and after the change.
3. PR 3, with the failing hook test first.
4. The first change through `/change`: repair `verify-mobile-layout-browser`, which
   fails with Firefox 162 and is out of date at 768 px.
5. After about ten merged changes, read the hook log. Decide on enforce mode, and
   write the intent for evals and the metric loop.

## Risks

- **Rules load for the first time.** Old or contradictory lines then have an effect.
  PR 2 rewrites the root rules in the same change.
- **Each merge to `main` starts `Release github.io`.** Run the release calculation
  before each push, and tell the owner if the merge creates a version.
- **Limits of the gates.** See the areas of concern in [spec.md](spec.md).

## Proof

- PR 1: `pnpm check` passes in a clean clone. The `checks` run is green on the pull
  request. After the owner applies the ruleset,
  `gh api repos/{owner}/{repo}/rules/branches/main` lists both checks. A pull request
  with a failing test cannot merge.
- PR 2: a new session lists the root `CLAUDE.md`, `/change`, and the five moved
  skills. It loads the app rules after a read in `apps/github.io`. `/code-review` is
  the built-in command.
- PR 3: each recipe of `/verify` passes with `chromium` and gives screenshots. The
  hook test covers observe, enforce, and an unreadable record. `git push --dry-run`
  causes a permission prompt and one log line.
