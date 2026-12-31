import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const hook = resolve('.claude/hooks/verification-gate.mjs');
const settings = JSON.parse(readFileSync('.claude/settings.json', 'utf8'));

const skillRun = (skill, timestamp, gitBranch = 'feat/example') => ({
  type: 'assistant',
  timestamp,
  gitBranch,
  message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill } }] },
});
const typedCommand = (name, timestamp, gitBranch = 'feat/example') => ({
  type: 'user',
  timestamp,
  gitBranch,
  message: { content: `<command-name>/${name}</command-name>` },
});
const message = {
  type: 'user',
  timestamp: '2026-01-01T00:00:00Z',
  gitBranch: 'feat/example',
  message: { content: 'Please push.' },
};
const BEFORE = '2026-01-01T00:00:00Z';
const COMMIT = '2026-01-02T00:00:00Z';
const AFTER = '2026-01-03T00:00:00Z';

function fixture(t, entries = []) {
  const root = mkdtempSync(join(tmpdir(), 'verification-gate-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
  );
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      env: { ...env, GIT_COMMITTER_DATE: COMMIT, GIT_AUTHOR_DATE: COMMIT },
    });
  git('init', '-q', '-b', 'feat/example');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.com');
  git('config', 'core.hooksPath', '/dev/null');
  git('commit', '-q', '--allow-empty', '-m', 'chore: fixture');
  const transcript = join(root, 'session.jsonl');
  writeFileSync(
    transcript,
    [message, ...entries].map((entry) => JSON.stringify(entry)).join('\n'),
  );
  const log = join(root, '.git', 'verification-gate.jsonl');
  return {
    root,
    git,
    transcript,
    run: (command, mode = 'observe', input = {}) =>
      spawnSync(process.execPath, [hook, mode], {
        cwd: root,
        encoding: 'utf8',
        env,
        input: JSON.stringify({
          session_id: 'session',
          transcript_path: transcript,
          cwd: root,
          tool_name: 'Bash',
          tool_input: { command },
          ...input,
        }),
      }),
    lines: () =>
      existsSync(log)
        ? readFileSync(log, 'utf8')
            .trim()
            .split('\n')
            .map((line) => JSON.parse(line))
        : [],
  };
}

test('records a push and a pull request, in each usual form', (t) => {
  const { run, lines } = fixture(t);
  const commands = {
    'git push': 'push',
    'git push -u origin feat/example': 'push',
    'cd /tmp && git push origin main': 'push',
    'git -C "some directory" push --dry-run': 'push',
    'git --no-pager push': 'push',
    'CI=true git push': 'push',
    'gh pr create --base main': 'pull request',
    'gh pr new --fill': 'pull request',
    'git -c push.default=current push': 'push',
    'if pnpm check; then git push; fi': 'push',
    'env CI=true timeout 60 git push': 'push',
    '{ git push; }': 'push',
    [`git commit -F - <<'EOF'\ndon't stop\nEOF\ngit push origin 'feat/x'`]:
      'push',
  };
  for (const command of Object.keys(commands))
    assert.equal(run(command).status, 0, command);
  assert.deepEqual(
    lines().map(({ action }) => action),
    Object.values(commands),
  );
});

test('ignores other commands', (t) => {
  const { run, lines } = fixture(t);
  for (const command of [
    'git status',
    'git stash push -m work',
    'git log --grep push',
    'grep -rn "git push" docs',
    'gh pr view 1',
    'echo git pushes',
    `git commit -F - <<'EOF'\ngit push origin main\nEOF`,
  ])
    assert.equal(run(command).status, 0, command);
  assert.deepEqual(lines(), []);
});

test('records whether the review and the verification ran on this branch', (t) => {
  const { run, lines, git } = fixture(t, [
    skillRun('code-review', BEFORE),
    skillRun('verify', AFTER),
    skillRun('verify', BEFORE, 'feat/other'),
  ]);
  run('git push');
  const [line] = lines();
  assert.equal(line.review, 'before last commit');
  assert.equal(line.verify, 'yes');
  assert.equal(line.branch, 'feat/example');
  assert.equal(line.head, git('rev-parse', 'HEAD').trim());
  assert.equal(line.mode, 'observe');
});

test('counts a command that the user typed, but not a run on another branch', (t) => {
  const { run, lines } = fixture(t, [
    typedCommand('code-review', AFTER),
    skillRun('verify', AFTER, 'feat/other'),
  ]);
  run('git push');
  assert.equal(lines()[0].review, 'yes');
  assert.equal(lines()[0].verify, 'not in this session');
});

test('writes one log for all worktrees, outside the work tree', (t) => {
  const { root, git, run, lines } = fixture(t);
  const worktree = join(root, 'linked');
  git('worktree', 'add', '-q', '-b', 'feat/linked', worktree);
  run('git push', 'observe', { cwd: worktree });
  assert.equal(lines()[0].branch, 'feat/linked');
});

test('uses the directory of the push, not the directory of the session', (t) => {
  const { root, git, run, lines } = fixture(t, [
    skillRun('code-review', AFTER, 'feat/linked'),
  ]);
  const worktree = join(root, 'linked');
  git('worktree', 'add', '-q', '-b', 'feat/linked', worktree);
  run('git -C linked push');
  run(`cd "${worktree}" && git push`);
  for (const line of lines()) {
    assert.equal(line.branch, 'feat/linked');
    assert.equal(line.review, 'yes');
  }
  assert.equal(lines().length, 2);
});

test('records unknown when it cannot find the directory of the push', (t) => {
  const { run, lines } = fixture(t);
  assert.equal(run('cd "$DIR" && git push', 'enforce').status, 0);
  assert.equal(run('git -C missing push', 'enforce').status, 0);
  for (const line of lines()) {
    assert.equal(line.branch, null);
    assert.equal(line.review, 'unknown');
  }
  assert.equal(lines().length, 2);
});

test('finds a review on a detached HEAD', (t) => {
  const { git, run, lines } = fixture(t, [
    skillRun('code-review', AFTER, 'HEAD'),
  ]);
  git('checkout', '-q', '--detach');
  assert.equal(run('git push origin HEAD:feat/x', 'enforce').status, 0);
  assert.equal(lines()[0].review, 'yes');
});

test('observe mode never blocks', (t) => {
  const { run } = fixture(t);
  const result = run('git push');
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
});

test('enforce mode blocks a push without a review', (t) => {
  const { run, lines } = fixture(t);
  const result = run('git push', 'enforce');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /\/code-review/);
  assert.equal(lines()[0].review, 'not in this session');
});

test('enforce mode permits a push after a review', (t) => {
  const { run } = fixture(t, [skillRun('code-review', AFTER)]);
  assert.equal(run('git push', 'enforce').status, 0);
});

test('records unknown and does not block when it cannot read the record', (t) => {
  const { root, run, lines, transcript } = fixture(t);
  const missing = { transcript_path: join(root, 'missing.jsonl') };
  assert.equal(run('git push', 'enforce', missing).status, 0);
  writeFileSync(transcript, 'not json: "code-review"\n{"type":"new format"}');
  assert.equal(run('git push', 'enforce').status, 0);
  for (const line of lines()) {
    assert.equal(line.review, 'unknown');
    assert.equal(line.verify, 'unknown');
  }
  assert.equal(lines().length, 2);
});

test('off mode records nothing, and bad input does not block', (t) => {
  const { root, run, lines } = fixture(t);
  assert.equal(run('git push', 'off').status, 0);
  assert.deepEqual(lines(), []);
  const bad = spawnSync(process.execPath, [hook, 'enforce'], {
    cwd: root,
    input: 'not json',
  });
  assert.equal(bad.status, 0);
});

test('settings run the hook in observe mode', () => {
  const [entry] = settings.hooks.PreToolUse;
  assert.equal(entry.matcher, 'Bash');
  assert.deepEqual(entry.hooks[0].args, [
    '${CLAUDE_PROJECT_DIR}/.claude/hooks/verification-gate.mjs',
    'observe',
  ]);
});

test('settings ask before each action that leaves this computer (R16)', () => {
  for (const rule of [
    'Bash(git push *)',
    'Bash(git -C * push*)',
    'Bash(git -c * push*)',
    'Bash(git --no-pager push*)',
    'Bash(gh pr new *)',
    'Bash(*wrangler d1 time-travel restore*)',
    'Bash(*wrangler secret *)',
    'Bash(gh pr create *)',
    'Bash(gh pr merge *)',
    'Bash(gh workflow run *)',
    'Bash(*wrangler deploy*)',
    'Bash(*wrangler d1 *--remote*)',
    'mcp__*__upsert_record',
    'mcp__*__delete_record',
    'mcp__*__reorder_records',
    'Edit(**/packages/schema/migrations/**)',
  ])
    assert.ok(settings.permissions.ask.includes(rule), rule);
  assert.deepEqual(settings.permissions.deny, ['Edit(**/pnpm-lock.yaml)']);
  assert.equal(settings.permissions.allow, undefined);
});
