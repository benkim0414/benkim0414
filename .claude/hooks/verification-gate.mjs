#!/usr/bin/env node
// Records if /code-review and /verify ran on the branch before a push or a new pull
// request. The mode is the first argument:
//   off      does nothing
//   observe  writes one log line and never blocks
//   enforce  also blocks when this session has no /code-review on the branch
//
// The log is verification-gate.jsonl in the shared Git directory, so it stays when a
// worktree goes away. "yes" means that the skill started. It does not mean that it
// passed. The hook reads only the record of the current session. The format of that
// record is not a stable interface: if the hook cannot read it, the result is
// "unknown", and "unknown" does not block.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Words that can come before a command in the same segment.
const PREFIX =
  /^(?:(?:if|then|else|elif|do|while|until|!|\{|env|command|time|nohup|timeout\s+\S+|\w+=\S*)\s+)+/;

/**
 * Finds a push or a new pull request in a shell command, and the directory where it
 * runs. The directory is null when only the shell can know it.
 */
function gatedAction(command, cwd) {
  const quoted = [];
  const segments = command
    .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, '$3')
    .replace(/"([^"]*)"|'([^']*)'/g, (_, double, single) => {
      quoted.push(double ?? single);
      return `\0${quoted.length - 1}\0`;
    })
    .split(/[;&|\n()]+/)
    .map((segment) => segment.trim().replace(PREFIX, ''));
  const unquote = (word) =>
    word.replace(/\0(\d+)\0/g, (_, index) => quoted[Number(index)]);
  const move = (from, path) => {
    const target = unquote(path);
    return from === null || /[$`*~]/.test(target)
      ? null
      : resolve(from, target);
  };

  let directory = cwd;
  for (const segment of segments) {
    const [program, ...words] = segment.split(/\s+/);
    if (program === 'cd') directory = move(directory, words[0] ?? '~');
    if (program === 'gh' && /^pr (?:create|new)\b/.test(words.join(' ')))
      return { action: 'pull request', directory };
    if (program !== 'git') continue;
    let target = directory;
    while (words[0]?.startsWith('-')) {
      const option = words.shift();
      if (option === '-C') target = move(target, words.shift() ?? '');
      else if (option === '-c') words.shift();
    }
    if (words[0] === 'push') return { action: 'push', directory: target };
  }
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
    if (lastRun[skill] === undefined) return 'not in this session';
    return lastRun[skill] < commitTime ? 'before last commit' : 'yes';
  };
  return { review: result('code-review'), verify: result('verify') };
}

function main(mode) {
  if (mode !== 'observe' && mode !== 'enforce') return 0;
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const gated = gatedAction(input.tool_input?.command ?? '', input.cwd);
  if (!gated) return 0;

  const { action, directory } = gated;
  const git = (cwd, ...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  let branch = null;
  let head = null;
  let evidence = { review: 'unknown', verify: 'unknown' };
  try {
    if (directory !== null) {
      // The session record also uses "HEAD" for a detached HEAD.
      const name = git(directory, 'rev-parse', '--abbrev-ref', 'HEAD');
      const commit = git(directory, 'log', '-1', '--format=%H %cI').split(' ');
      evidence = readEvidence(
        input.transcript_path,
        name,
        Date.parse(commit[1]),
      );
      [branch, head] = [name, commit[0]];
    }
  } catch {
    // The directory is not a repository, so the result stays unknown.
  }
  appendFileSync(
    join(
      git(input.cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir'),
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
  if (mode === 'enforce' && evidence.review === 'not in this session') {
    process.stderr.write(
      `This session has no /code-review on the branch ${branch}. Run it before this ${action}.\n`,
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
