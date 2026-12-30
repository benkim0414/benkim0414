# Intent: AI-native SDLC

- Status: Accepted
- Product: `github.io` app and its backend

## Problem

The data backend used `intent.md`, `spec.md`, and `plan.md` with good results. The
rest of the workflow does not support an agent:

- Claude Code does not read the repository rules. `CLAUDE.md` only links to
  `AGENTS.md`, and Claude Code does not follow a link.
- Claude Code does not find the project skills. They are in `.agents/skills` and
  `.cursor/skills`.
- Pull requests check only commit scopes. Lint, tests, and builds run after the
  merge, in the release and deploy workflows.
- `main` has no protection.
- The written workflow (Hermes profiles and GitHub Issues) is not the one in use.

## Proposed outcome

1. One workflow for each change: intent, spec, plan, build, verify, review, merge.
   The risk of the change sets how many of these steps are necessary.
2. A new Claude Code session follows the workflow without a handoff prompt.
3. Checks run before the merge, and a red check stops the merge.
4. Claude shows evidence from the running app before it asks for a push.

## Non-goals

- Evals in CI and a scheduled metric loop. They get their own intent after about
  ten changes give real data.
- AI review in GitHub Actions. Review is local, so no Claude token is in GitHub.
- A change to the site or to the backend.

## Affected users and systems

- Owner: accepts each file, reads high-risk diffs, and approves each push, merge,
  and deploy.
- Claude Code: reads `CLAUDE.md`, `.claude/`, and `REVIEW.md`.
- Other agents: read the root rules through `AGENTS.md`. They lose the project
  skills.
- GitHub: a new pull request workflow and a ruleset for `main`.

## Constraints

- No push, merge, or deploy without the owner's approval. The backend
  deploy-on-merge exception stays.
- This is a public repository. The pull request workflow has no secrets.
- GitHub does not let an author approve their own pull request. The ruleset cannot
  require an approval.
- Commit scopes stay as `docs/agents/commit-scopes.md` defines them.

## Success criteria

After ten merged changes:

- The first CI run is green on most pull requests.
- No lint, test, or build failure appears first on `main`.
- Each Normal or High change has its files in `intent/`.

## Sources

- https://claude.com/resources/articles/the-ai-native-sdlc-playbook
- https://academy.claude.com/courses/ai-native-sdlc-playbook
- https://claude.dev/blog/solving-code-review-at-anthropic/
- https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/
