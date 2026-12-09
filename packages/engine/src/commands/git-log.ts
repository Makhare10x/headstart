import { formatGitDate, headCommit, shortHash, type Run } from '../core';
import type { Commit, ExecResult, GitRepo, Hash } from '../types';

/** Commits reachable from `starts`, newest commit date first (Git's default log order). */
export function reachableCommits(repo: GitRepo, starts: Hash[]): Commit[] {
  const seen = new Set<Hash>();
  const stack = [...starts];
  while (stack.length > 0) {
    const hash = stack.pop()!;
    if (seen.has(hash)) continue;
    seen.add(hash);
    stack.push(...repo.commits[hash]!.parents);
  }
  return [...seen].map((h) => repo.commits[h]!).sort((a, b) => b.committedAt - a.committedAt);
}

/** The `(HEAD -> main, feature)` part shown next to a commit. */
export function decorations(repo: GitRepo, hash: Hash): string[] {
  const names: string[] = [];
  const branches = Object.keys(repo.branches)
    .filter((name) => repo.branches[name] === hash)
    .sort();
  if (repo.head.kind === 'branch') {
    const current = repo.head.name;
    if (branches.includes(current)) {
      names.push(`HEAD -> ${current}`);
      branches.splice(branches.indexOf(current), 1);
    }
  } else if (repo.head.hash === hash) {
    names.push('HEAD');
  }
  return [...names, ...branches];
}

export function gitLog(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let oneline = false;
  let graph = false;
  let all = false;
  let limit = Infinity;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    let count: string | undefined;
    if (arg === '--oneline') oneline = true;
    else if (arg === '--graph') graph = true;
    else if (arg === '--all') all = true;
    else if (arg === '--decorate') continue;
    else if (arg === '-n') count = args[++i];
    else if (/^-n\d+$/.test(arg)) count = arg.slice(2);
    else if (/^-\d+$/.test(arg)) count = arg.slice(1);
    else if (arg.startsWith('--max-count=')) count = arg.slice('--max-count='.length);
    else if (arg.startsWith('-')) return run.err(`fatal: unrecognized argument: ${arg}`).fail(128);
    else {
      return run
        .err(
          `fatal: ambiguous argument '${arg}': unknown revision or path not in the working tree.`,
        )
        .tip('HEADstart supports git log with --oneline, --graph, --all and -n <number> for now.')
        .fail(128);
    }
    if (count !== undefined) {
      if (!/^\d+$/.test(count)) return run.err(`fatal: '${count}': not an integer`).fail(128);
      limit = Number(count);
    }
  }

  const head = headCommit(repo);
  if (!head && !all) {
    const branch = repo.head.kind === 'branch' ? repo.head.name : 'HEAD';
    return run
      .err(`fatal: your current branch '${branch}' does not have any commits yet`)
      .tip('Make your first commit with git add and git commit, then the history will appear here.')
      .fail(128);
  }

  const starts = all ? Object.values(repo.branches) : [];
  if (head) starts.push(head.hash);
  const commits = reachableCommits(repo, starts).slice(0, limit);
  const prefix = graph ? '* ' : '';
  const indent = graph ? '| ' : '';

  commits.forEach((commit, i) => {
    const decor = decorations(repo, commit.hash);
    const decorText = decor.length > 0 ? ` (${decor.join(', ')})` : '';
    if (oneline) {
      run.out(`${prefix}${shortHash(commit.hash)}${decorText} ${commit.message.split('\n')[0]}`);
      return;
    }
    if (i > 0) run.out(graph ? '|' : '');
    run.out(`${prefix}commit ${commit.hash}${decorText}`);
    run.out(`${indent}Author: ${commit.author.name} <${commit.author.email}>`);
    run.out(`${indent}Date:   ${formatGitDate(commit.authoredAt)}`);
    run.out(graph ? '|' : '');
    for (const line of commit.message.split('\n')) run.out(`${indent}    ${line}`.trimEnd());
  });
  run.emit({ type: 'history-shown', hashes: commits.map((c) => c.hash) });
  return run.done();
}
