#!/usr/bin/env node
// Records if /code-review and /verify ran on the branch before a push or a new pull
// request. The mode is the first argument:
//   off      does nothing
//   observe  writes one log line and never blocks
//   enforce  also blocks when the session record shows no /code-review
//
// The log is verification-gate.jsonl in the shared Git directory, so it stays when a
// worktree goes away. "yes" means that the skill started. It does not mean that it
// passed. The format of the session record is not a stable interface: if the hook
// cannot read it, the result is "unknown", and "unknown" does not block.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const GIT_OPTIONS = String.raw`(?:\s+-[Cc]\s+\S+|\s+-\S+)*`;
const ACTIONS = [
  ['push', new RegExp(String.raw`^git${GIT_OPTIONS}\s+push(?:\s|$)`)],
  ['pull request', /^gh\s+pr\s+create(?:\s|$)/],
];

function gatedAction(command) {
  const segments = command
    .replace(/"[^"]*"|'[^']*'/g, 'quoted')
    .split(/[;&|\n()]+/)
    .map((segment) => segment.trim().replace(/^(?:\w+=\S*\s+)+/, ''));
  for (const segment of segments)
    for (const [action, pattern] of ACTIONS)
      if (pattern.test(segment)) return action;
  return null;
}

/** Gives the name of each skill that the entry starts. */
function startedSkills({ message }) {
  const content = message?.content;
  if (typeof content === 'string')
    return [
      ...content.matchAll(/<command-name>\/([\w:-]+)<\/command-name>/g),
    ].map(([, name]) => name);
  if (!Array.isArray(content)) return [];
  return content.flatMap((part) => {
    if (part?.type === 'tool_use' && part.name === 'Skill')
      return [part.input?.skill];
    if (part?.type === 'text' && typeof part.text === 'string')
      return startedSkills({ message: { content: part.text } });
    return [];
  });
}

function readEvidence(transcriptPath, branch, commitTime) {
  const lastRun = {};
  let known = false;
  try {
    for (const line of readFileSync(transcriptPath, 'utf8').split('\n')) {
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      if (!entry?.gitBranch || !entry.timestamp || !entry.message) continue;
      known = true;
      if (entry.gitBranch !== branch) continue;
      for (const skill of startedSkills(entry))
        lastRun[skill] = Date.parse(entry.timestamp);
    }
  } catch {
    known = false;
  }
  const result = (skill) => {
    if (!known) return 'unknown';
    if (lastRun[skill] === undefined) return 'no';
    return lastRun[skill] < commitTime ? 'before last commit' : 'yes';
  };
  return { review: result('code-review'), verify: result('verify') };
}

function main(mode) {
  if (mode !== 'observe' && mode !== 'enforce') return 0;
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const action = gatedAction(input.tool_input?.command ?? '');
  if (!action) return 0;

  const git = (...args) =>
    execFileSync('git', args, { cwd: input.cwd, encoding: 'utf8' }).trim();
  const branch = git('branch', '--show-current');
  const [head, commitTime] = git('log', '-1', '--format=%H %cI').split(' ');
  const evidence = readEvidence(
    input.transcript_path,
    branch,
    Date.parse(commitTime),
  );
  appendFileSync(
    join(
      git('rev-parse', '--path-format=absolute', '--git-common-dir'),
      'verification-gate.jsonl',
    ),
    `${JSON.stringify({
      time: new Date().toISOString(),
      mode,
      action,
      branch,
      head,
      ...evidence,
      session: input.session_id,
    })}\n`,
  );
  if (mode === 'enforce' && evidence.review === 'no') {
    process.stderr.write(
      `Run /code-review on the branch ${branch} before this ${action}.\n`,
    );
    return 2;
  }
  return 0;
}

try {
  process.exitCode = main(process.argv[2]);
} catch (error) {
  // A fault in the hook must not stop the work.
  process.stderr.write(`verification-gate: ${error.message}\n`);
}
