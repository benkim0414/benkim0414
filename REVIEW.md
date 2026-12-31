# Review rules

Review the diff in three passes. Read the code around the diff before you report a
finding.

1. **Bugs.** Wrong results, unhandled errors, race conditions, and lost data. Look for
   behavior that no test covers.
2. **Security and public safety.** Secrets, access control in `apps/auth` and
   `apps/mcp`, workflow permissions, and private data in a public place. Real
   portfolio data must not appear in tests, stories, or fixtures.
3. **Agreement with the documents.** Compare the diff with the files in
   `intent/<change>/`. Report a requirement with no implementation, a change that the
   plan does not list, and a rule of `CLAUDE.md` or `apps/github.io/AGENTS.md` that
   the diff breaks.

## Severity

- **Important:** a visitor, the owner, or the data gets a wrong result, or the diff
  breaks a requirement or a security rule. Correct it before the pull request.
- **Nit:** all other findings. Report five at most.

## Evidence

Each finding needs the file, the line, and the input or the state that causes the
failure. Do not report a possible problem that you did not trace in the code.

## Always check

- A weaker validation rule, a deleted assertion, or a skipped test.
- A new migration in `packages/schema/migrations/`: it runs before the Workers deploy,
  so the old Workers must operate with the new tables.
- A test that depends on a shell variable, the network, or the current date.
- A change to a workflow, a hook, or this file that makes a check weaker.

## Do not report

- Problems that `pnpm check` finds, such as lint errors and test failures.
- Formatting.
- Normal changes in `pnpm-lock.yaml`. Do report a new direct source, such as a tarball
  or a different registry, and a change that has no reason in a `package.json` file.
- The managed Astryx block in `apps/github.io/AGENTS.md`.
- Old problems in lines that the diff does not change.
