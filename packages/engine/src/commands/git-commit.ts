import { buildCommit, diffTrees, formatGitDate, headCommit, type Run, shortHash } from '../core';
import { changeSummary, countLineChanges } from '../diff';
import { getStatus } from '../status';
import type { ExecResult, GitRepo, Localized } from '../types';
import { stagePaths } from './git-add';
import { longStatus } from './git-status';

interface CommitOptions {
  messages: string[];
  all: boolean;
  amend: boolean;
  allowEmpty: boolean;
  quiet: boolean;
  noEdit: boolean;
}

type ParseResult =
  | { ok: true; options: CommitOptions }
  | { ok: false; error: string; tip?: Localized };

function parseCommitArgs(args: string[]): ParseResult {
  const options: CommitOptions = {
    messages: [],
    all: false,
    amend: false,
    allowEmpty: false,
    quiet: false,
    noEdit: false,
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--all') options.all = true;
    else if (arg === '--amend') options.amend = true;
    else if (arg === '--allow-empty') options.allowEmpty = true;
    else if (arg === '--quiet') options.quiet = true;
    else if (arg === '--no-edit') options.noEdit = true;
    else if (arg === '--message') {
      const value = args[++i];
      if (value === undefined)
        return { ok: false, error: "error: option `message' requires a value" };
      options.messages.push(value);
    } else if (arg.startsWith('--message=')) options.messages.push(arg.slice('--message='.length));
    else if (arg.startsWith('--'))
      return { ok: false, error: `error: unknown option \`${arg.slice(2)}'` };
    else if (arg.startsWith('-') && arg.length > 1) {
      // A cluster of short flags, like -am "message" or -m"message".
      for (let j = 1; j < arg.length; j++) {
        const flag = arg[j]!;
        if (flag === 'a') options.all = true;
        else if (flag === 'q') options.quiet = true;
        else if (flag === 'm') {
          const rest = arg.slice(j + 1);
          const value = rest !== '' ? rest : args[++i];
          if (value === undefined) {
            return {
              ok: false,
              error: "error: switch `m' requires a value",
              tip: {
                en: 'Put your message in quotes after -m, for example: git commit -m "Add homepage"',
                ka: 'შეტყობინება -m-ის შემდეგ ბრჭყალებში ჩაწერე, მაგალითად: git commit -m "Add homepage"',
              },
            };
          }
          options.messages.push(value);
          break;
        } else return { ok: false, error: `error: unknown switch \`${flag}'` };
      }
    } else {
      return {
        ok: false,
        error: `error: pathspec '${arg}' did not match any file(s) known to git`,
        tip: {
          en: 'Wrap the message in quotes so Git reads it as one piece: git commit -m "Fix the title"',
          ka: 'შეტყობინება ბრჭყალებში ჩასვი, რომ Git-მა ის ერთიანად წაიკითხოს: git commit -m "Fix the title"',
        },
      };
    }
  }
  return { ok: true, options };
}

/** Removes trailing spaces on each line and blank lines at both ends, like Git's message cleanup. */
function cleanMessage(raw: string): string {
  const lines = raw.split('\n').map((line) => line.replace(/\s+$/, ''));
  while (lines.length > 0 && lines[0] === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

const UNMERGED_HINTS = [
  "hint: Fix them up in the work tree, and then use 'git add/rm <file>'",
  'hint: as appropriate to mark resolution and make a commit.',
  'fatal: Exiting because of an unresolved conflict.',
];

/** Real Git's refusal when a command needs every conflict resolved first. */
export function unmergedError(run: Run, repo: GitRepo, verb: 'Committing' | 'Merging'): void {
  run.err(`error: ${verb} is not possible because you have unmerged files.`);
  run.err(UNMERGED_HINTS.join('\n'));
  if (verb === 'Committing') {
    for (const path of Object.keys(repo.merge?.conflicts ?? {}).sort()) run.out(`U\t${path}`);
  }
}

export function gitCommit(run: Run, repo: GitRepo, args: string[]): ExecResult {
  const parsed = parseCommitArgs(args);
  if (!parsed.ok) {
    run.err(parsed.error);
    if (parsed.tip) run.tip(parsed.tip);
    return run.fail(parsed.error.startsWith('error: pathspec') ? 1 : 129);
  }
  const options = parsed.options;
  const previous = headCommit(repo);

  if (options.amend && !previous) {
    return run
      .err('fatal: You have nothing to amend.')
      .tip({
        en: '--amend changes the latest commit, but this branch has no commits yet.',
        ka: '--amend ბოლო კომიტს ცვლის, მაგრამ ამ ბრანჩზე კომიტები ჯერ არ არის.',
      })
      .fail(128);
  }

  const merge = repo.merge;
  if (merge && options.amend) {
    return run
      .err('fatal: You are in the middle of a merge -- cannot amend.')
      .tip({
        en: 'Finish the merge with git commit first, or undo it with git merge --abort.',
        ka: 'ჯერ გაერთიანება git commit-ით დაასრულე ან git merge --abort-ით გააუქმე.',
      })
      .fail(128);
  }

  if (options.all) {
    const tracked = new Set([...Object.keys(repo.index), ...Object.keys(merge?.conflicts ?? {})]);
    stagePaths(run, repo, [...tracked].sort());
  }

  if (merge && Object.keys(merge.conflicts).length > 0) {
    unmergedError(run, repo, 'Committing');
    run.tip({
      en: 'Some files still have conflicts. Fix each one, mark it with git add, then commit.',
      ka: 'ზოგ ფაილში კონფლიქტი ისევ დარჩა. თითოეული გაასწორე, git add-ით მონიშნე და მერე დაკომიტე.',
    });
    return run.fail(128);
  }

  const parents = options.amend
    ? previous!.parents
    : merge
      ? [previous!.hash, merge.head]
      : previous
        ? [previous.hash]
        : [];
  const parentFiles = parents[0] ? repo.commits[parents[0]]!.files : {};
  const changes = diffTrees(parentFiles, repo.index);

  if (
    !merge &&
    !options.amend &&
    !options.allowEmpty &&
    previous &&
    diffTrees(previous.files, repo.index).length === 0
  ) {
    run.lines(longStatus(repo, getStatus(run.state)!));
    run.tip({
      en: 'There is nothing staged. Use git add to choose the changes for your next commit.',
      ka: 'არაფერია მომზადებული. შემდეგი კომიტის ცვლილებები git add-ით აირჩიე.',
    });
    return run.fail(1);
  }
  if (!options.amend && !options.allowEmpty && !previous && Object.keys(repo.index).length === 0) {
    run.lines(longStatus(repo, getStatus(run.state)!));
    run.tip({
      en: 'There is nothing staged. Use git add to choose the files for your first commit.',
      ka: 'არაფერია მომზადებული. პირველი კომიტის ფაილები git add-ით აირჩიე.',
    });
    return run.fail(1);
  }

  const raw =
    options.messages.length > 0
      ? options.messages.join('\n\n')
      : options.amend
        ? previous!.message
        : // HEADstart has no editor, so a merge takes Git's prepared message as it is.
          (merge?.message ?? '');
  const message = cleanMessage(raw);
  if (message === '') {
    run.err('Aborting commit due to empty commit message.');
    run.tip({
      en: 'HEADstart has no text editor for messages. Add one with -m, for example: git commit -m "Add homepage"',
      ka: 'HEADstart-ში შეტყობინებისთვის ტექსტური რედაქტორი არ არის. შეტყობინება -m-ით დაამატე, მაგალითად: git commit -m "Add homepage"',
    });
    return run.fail(1);
  }

  const now = run.state.clock;
  run.state.clock += 60;
  const commit = buildCommit({
    files: { ...repo.index },
    parents,
    message,
    author: options.amend ? previous!.author : run.state.user,
    authoredAt: options.amend ? previous!.authoredAt : now,
    committedAt: now,
  });
  repo.commits[commit.hash] = commit;

  const from = previous?.hash ?? null;
  const ref = repo.head.kind === 'branch' ? `refs/heads/${repo.head.name}` : 'HEAD';
  if (repo.head.kind === 'branch') repo.branches[repo.head.name] = commit.hash;
  else repo.head = { kind: 'detached', hash: commit.hash };
  const subject = message.split('\n')[0]!;
  const kind = options.amend
    ? 'commit (amend)'
    : merge
      ? 'commit (merge)'
      : parents.length === 0
        ? 'commit (initial)'
        : 'commit';
  repo.reflog.push({ from, to: commit.hash, message: `${kind}: ${subject}` });

  run.emit({
    type: 'commit-created',
    hash: commit.hash,
    parents,
    message,
    changes,
    ...(options.amend ? { replaces: previous!.hash } : {}),
  });
  run.emit({ type: 'ref-moved', ref, from, to: commit.hash });
  delete repo.merge;

  if (!options.quiet) {
    const where = repo.head.kind === 'branch' ? repo.head.name : 'detached HEAD';
    const root = parents.length === 0 ? ' (root-commit)' : '';
    run.out(`[${where}${root} ${shortHash(commit.hash)}] ${subject}`);
    if (options.amend) run.out(` Date: ${formatGitDate(commit.authoredAt)}`);
    if (merge) {
      run.tip({
        en: `Merge finished: commit ${shortHash(commit.hash)} has two parents and joins both branches.`,
        ka: `გაერთიანება დასრულდა: კომიტს ${shortHash(commit.hash)} ორი მშობელი ჰყავს და ორივე ბრანჩს აერთებს.`,
      });
      return run.done();
    }
    let insertions = 0;
    let deletions = 0;
    for (const c of changes) {
      const before = c.change === 'added' ? '' : repo.blobs[parentFiles[c.path]!]!;
      const after = c.change === 'deleted' ? '' : repo.blobs[repo.index[c.path]!]!;
      const counts = countLineChanges(before, after);
      insertions += counts.insertions;
      deletions += counts.deletions;
    }
    const summary = changeSummary(changes.length, { insertions, deletions });
    run.out(summary);
    for (const c of changes) {
      if (c.change === 'added') run.out(` create mode 100644 ${c.path}`);
      if (c.change === 'deleted') run.out(` delete mode 100644 ${c.path}`);
    }
  }
  return run.done();
}
