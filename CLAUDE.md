# benkim0414

An Nx monorepo with pnpm. It holds the portfolio site `github.io` and its
Cloudflare backend. This repository is public.

## Commands

| Command                                 | Healthy output                                             |
| --------------------------------------- | ---------------------------------------------------------- |
| `pnpm check`                            | Exit code 0, in about one minute. CI runs the same command |
| `pnpm nx <lint\|test\|build> <project>` | `Successfully ran target ... for project ...`              |
| `pnpm nx serve github.io`               | A local address. The page shows synthetic data             |
| `pnpm nx storybook github.io`           | A local address                                            |

Projects: `github.io`, `api`, `mcp`, `auth`, `schema`.

## Workflow

Use `/change` for each change. The change sets the tier, not the author. The
highest matching tier applies.

| Tier   | Examples                                                                                                                                                                                                                   | Files in `intent/<change>/`       | Before the pull request                                     |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------- |
| Small  | Text, docs, tests, a bug fix with no design choice, patch updates                                                                                                                                                          | None                              | `pnpm check`, `/code-review`                                |
| Normal | New or changed visitor behavior, a new page or component                                                                                                                                                                   | `intent.md`, `plan.md`            | The same, and `/verify` with evidence                       |
| High   | `packages/schema` records or migrations, `apps/auth`, `apps/mcp` writes, new dependencies, and the control files: workflows, hooks, `CLAUDE.md`, `REVIEW.md`, the `/change` skill, `.github/rulesets/`, the `check` script | `intent.md`, `spec.md`, `plan.md` | The same, `/code-review high`, and the owner reads the diff |

1. The owner accepts each file before you write the next one. An accepted file has
   `Status: Accepted` and a commit.
2. If the build departs from `plan.md`, update `plan.md` in the same commit.
3. Start a bug fix with a failing test. Do not change that test in the fix.
4. After three failed attempts on one check, stop and ask the owner.
5. Report each check that you did not run, and the reason.
6. Until `.claude/skills/verify/` exists, `/verify` means the steps in
   `.cursor/skills/verify-github-io/SKILL.md`.

GitHub Issues is only an inbox. An accepted idea moves to `intent/`.

## Approval

Do not push, open a pull request, merge, start a workflow, deploy, or write
production data without explicit approval from the owner. An approval covers only
the action that it names.

One exception: `.github/workflows/deploy-backend.yml` deploys `auth`, `mcp`, and
`api` after a merge to `main` that changes `apps/api`, `apps/mcp`, `apps/auth`, or
`packages/schema`. It waits for the `production` approval. The exception does not
let you push or merge.

## Conventions

- Use Conventional Commits with one approved scope:
  [docs/agents/commit-scopes.md](docs/agents/commit-scopes.md). Do not use
  `--no-verify`.
- `main` accepts only a pull request with green `checks` and `validate` runs. Use
  the sections of `.github/pull_request_template.md`.
- Use the terms in `CONCEPTS.md`. Add a new term there.
- `docs/solutions/` has solved problems, and `docs/runbooks/` has operations.
  `docs/superpowers/` and `docs/research/` are history. New specs go only to
  `intent/`.
- `apps/github.io/AGENTS.md` has the UI rules. Read it before a UI change.

## Architecture

- `packages/schema` owns the Zod schemas, the validation rules, the D1 access, and
  the synthetic fixtures. The Workers and the app use it.
- `apps/mcp` is the only writer of portfolio data. `apps/auth` controls access to
  it. `apps/api` is public and read-only.
- `apps/github.io` requests `/v1/snapshot` first. If that fails, it shows the
  fallback snapshot, which each release downloads and bundles.
- After a merge, `feat` and `fix` commits with the scope `github.io` create a site
  release. A breaking change of any type with that scope creates a major release.

## Things Claude gets wrong

- **Node version.** The app tests need Node 24. If `node --version` shows another
  version, run `mise trust` one time in the worktree and use `mise x -- <command>`.
- **Real data in tests.** Tests and stories use only the fixtures of
  `packages/schema`. Never copy real portfolio data into them.
- **Validation rules.** Do not weaken a rule or change portfolio data to make a
  check pass.
- **D1 statement size.** No SQL statement can be larger than 100,000 bytes. The
  snapshot is written in chunks for this reason.
- **Shell variables.** A test that passes here can fail in CI because your shell
  sets a variable. Set each variable that a test needs in the test.
- **Staging.** Stage explicit paths. Check `git diff --cached --name-only` before
  each commit.
- **Secrets.** `infra/cloudflare/github-io/terraform.tfstate` contains secrets. Do
  not print or commit it.
