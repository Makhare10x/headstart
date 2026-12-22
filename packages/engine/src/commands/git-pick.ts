import {
  buildCommit,
  diffTrees,
  formatGitDate,
  headCommit,
  headFiles,
  type Run,
  resolveRevision,
  shortHash,
} from '../core';
import { indexDirty, mergeBlockers, mergeTrees, writeWork } from '../merge-trees';
import { changeReport, changesWithRenames } from '../renames';
import { getStatus } from '../status';
import type { Commit, ExecResult, GitRepo, Hash, Localized, TreeMap } from '../types';
import { gitCommit, unmergedError } from './git-commit';
import { reachableCommits } from './git-log';
import { longStatus } from './git-status';

export type PickKind = 'cherry-pick' | 'revert' | 'rebase';

const subjectOf = (commit: Commit) => commit.message.split('\n')[0]!;

/** `Revert "x"` for a commit, or `Reapply "x"` when it already was a revert, like Git 2.43+. */
export function revertMessage(commit: Commit, mainline?: number): string {
  const subject = subjectOf(commit);
  const inner = /^Revert "(.*)"$/.exec(subject);
  const title = inner ? `Reapply "${inner[1]}"` : `Revert "${subject}"`;
  let body = `This reverts commit ${commit.hash}`;
  if (mainline !== undefined && commit.parents.length > 1) {
    body += `, reversing\nchanges made to ${commit.parents[mainline - 1]}`;
  }
  return `${title}\n\n${body}.`;
}

/** Moves the current branch (or detached HEAD) to `to` and logs it. */
export function advanceHead(run: Run, repo: GitRepo, to: Hash, reflog: string): void {
  const from = headCommit(repo)?.hash ?? null;
  const ref = repo.head.kind === 'branch' ? `refs/heads/${repo.head.name}` : 'HEAD';
  if (repo.head.kind === 'branch') repo.branches[repo.head.name] = to;
  else repo.head = { kind: 'detached', hash: to };
  repo.reflog.push({ from, to, message: reflog });
  run.emit({ type: 'ref-moved', ref, from, to });
}

/** Makes the staging area and tracked files match `files`, keeping untracked files. */
export function checkoutFiles(run: Run, repo: GitRepo, files: TreeMap): void {
  const paths = new Set([...Object.keys(repo.index), ...Object.keys(headFiles(repo))]);
  for (const path of Object.keys(files)) paths.add(path);
  for (const path of [...paths].sort()) {
    const blob = files[path];
    writeWork(run, path, blob === undefined ? undefined : repo.blobs[blob]);
  }
  repo.index = { ...files };
}

/** The `[main 1a2b3c4] Subject` block Git prints after a commit, with the change summary. */
function printSummary(run: Run, repo: GitRepo, commit: Commit, before: TreeMap, date: boolean) {
  const where = repo.head.kind === 'branch' ? repo.head.name : 'detached HEAD';
  run.out(`[${where} ${shortHash(commit.hash)}] ${subjectOf(commit)}`);
  if (date) run.out(` Date: ${formatGitDate(commit.authoredAt)}`);
  const read = (hash: string) => repo.blobs[hash]!;
  const report = changeReport(
    changesWithRenames(before, commit.files, read),
    before,
    commit.files,
    read,
  );
  run.out(report.summary);
  for (const line of report.modes) run.out(line);
}

const CONFLICT_HINTS: Record<PickKind, string[]> = {
  'cherry-pick': [
    'hint: After resolving the conflicts, mark them with',
    'hint: "git add/rm <pathspec>", then run',
    'hint: "git cherry-pick --continue".',
    'hint: You can instead skip this commit with "git cherry-pick --skip".',
    'hint: To abort and get back to the state before "git cherry-pick",',
    'hint: run "git cherry-pick --abort".',
    'hint: Disable this message with "git config set advice.mergeConflict false"',
  ],
  revert: [
    'hint: After resolving the conflicts, mark them with',
    'hint: "git add/rm <pathspec>", then run',
    'hint: "git revert --continue".',
    'hint: You can instead skip this commit with "git revert --skip".',
    'hint: To abort and get back to the state before "git revert",',
    'hint: run "git revert --abort".',
    'hint: Disable this message with "git config set advice.mergeConflict false"',
  ],
  rebase: [
    'hint: Resolve all conflicts manually, mark them as resolved with',
    'hint: "git add/rm <conflicted_files>", then run "git rebase --continue".',
    'hint: You can instead skip this commit: run "git rebase --skip".',
    'hint: To abort and get back to the state before "git rebase", run "git rebase --abort".',
    'hint: Disable this message with "git config set advice.mergeConflict false"',
  ],
};

export type StepResult = 'picked' | 'empty' | 'conflict' | 'failed';

export interface StepOptions {
  /** Revert only: the parent to diff a merge commit against (`-m`). */
  mainline?: number;
  /** Apply the change without committing (`-n`). */
  noCommit?: boolean;
  /** Cherry-pick only: add a `(cherry picked from commit …)` line (`-x`). */
  recordOrigin?: boolean;
  /** Where HEAD was before the whole operation, for `--abort`. */
  origHead: Hash;
}

/**
 * Replays one commit on top of HEAD: its change (cherry-pick, rebase) or the opposite of its
 * change (revert). Commits the result, or stops with conflicts in `repo.merge`.
 */
export function pickStep(
  run: Run,
  repo: GitRepo,
  kind: PickKind,
  hash: Hash,
  options: StepOptions,
): StepResult {
  const commit = repo.commits[hash]!;
  const command = kind === 'rebase' ? 'rebase' : kind;
  if (commit.parents.length > 1 && options.mainline === undefined) {
    run.err(`error: commit ${commit.hash} is a merge but no -m option was given.`);
    run.err(`fatal: ${command} failed`);
    run.tip({
      en: `${shortHash(hash)} is a merge commit with two parents. Tell Git which parent counts as "before" with -m 1 (usually your branch).`,
      ka: `${shortHash(hash)} გაერთიანების კომიტია ორი მშობლით. -m 1-ით უთხარი Git-ს, რომელი მშობელი ითვლება „მანამდე“ ვერსიად (ჩვეულებრივ შენი ბრანჩი).`,
    });
    return 'failed';
  }
  const parent = commit.parents[(options.mainline ?? 1) - 1];
  if (options.mainline !== undefined && parent === undefined) {
    run.err(`error: commit ${commit.hash} does not have parent ${options.mainline}`);
    run.err(`fatal: ${command} failed`);
    return 'failed';
  }
  const parentFiles = parent ? repo.commits[parent]!.files : {};
  const ours = headFiles(repo);
  const label = `${shortHash(hash)} (${subjectOf(commit)})`;
  const [base, theirs, theirsLabel] =
    kind === 'revert'
      ? [commit.files, parentFiles, `parent of ${label}`]
      : [parentFiles, commit.files, label];

  if (kind !== 'rebase' && indexDirty(repo, ours)) {
    run.err(`error: your local changes would be overwritten by ${kind}.`);
    run.err('hint: commit your changes or stash them to proceed.');
    run.err(`fatal: ${kind} failed`);
    run.tip({
      en: `You have staged changes. Commit them first, or unstage them with git restore --staged, then ${kind} again.`,
      ka: `მომზადებული ცვლილებები გაქვს. ჯერ დაკომიტე ან git restore --staged-ით მოხსენი და მერე ისევ სცადე git ${kind}.`,
    });
    return 'failed';
  }

  const merged = mergeTrees(repo, base, ours, theirs, { ours: 'HEAD', theirs: theirsLabel });
  const { blocked, untracked } = mergeBlockers(run.state.worktree, ours, merged.work);
  if (blocked.length > 0 || untracked.length > 0) {
    if (blocked.length > 0) {
      run.err('error: Your local changes to the following files would be overwritten by merge:');
      for (const path of blocked) run.err(`\t${path}`);
      run.err('Please commit your changes or stash them before you merge.');
    } else {
      run.err('error: The following untracked working tree files would be overwritten by merge:');
      for (const path of untracked) run.err(`\t${path}`);
      run.err('Please move or remove them before you merge.');
    }
    run.err('Aborting');
    run.err(`fatal: ${command} failed`);
    run.tip({
      en: 'You changed a file this commit also changes. Commit your change first, or throw it away with git restore (or put it aside with git stash).',
      ka: 'ფაილი, რომელსაც ეს კომიტი ცვლის, შენც შეცვლილი გაქვს. ჯერ შენი ცვლილება დაკომიტე ან git restore-ით გააუქმე (ან git stash-ით გადადე).',
    });
    return 'failed';
  }

  repo.index = merged.index;
  for (const path of Object.keys(merged.work).sort()) writeWork(run, path, merged.work[path]);
  if (merged.notes.length > 0) run.out(merged.notes.join('\n'));

  let message = kind === 'revert' ? revertMessage(commit, options.mainline) : commit.message;
  if (kind === 'cherry-pick' && options.recordOrigin) {
    message += `\n\n(cherry picked from commit ${commit.hash})`;
  }

  const conflicted = Object.keys(merged.conflicts);
  if (conflicted.length > 0) {
    repo.merge = {
      kind,
      head: hash,
      origHead: options.origHead,
      message,
      conflicts: merged.conflicts,
      ...(kind === 'revert' ? { theirs } : {}),
    };
    const verb = kind === 'revert' ? 'revert' : 'apply';
    run.err(`error: could not ${verb} ${shortHash(hash)}... ${subjectOf(commit)}`);
    run.err(CONFLICT_HINTS[kind].join('\n'));
    if (kind === 'rebase') run.out(`Could not apply ${shortHash(hash)}... # ${subjectOf(commit)}`);
    run.emit({ type: 'pick-conflict', operation: kind, paths: conflicted, hash });
    const finish = `git ${command} --continue`;
    run.tip({
      en: `Your branch and ${shortHash(hash)} changed the same lines of ${conflicted[0]}. Fix the file (delete the <<<<<<<, ======= and >>>>>>> lines), git add it, then run ${finish}. Or undo everything with git ${command} --abort.`,
      ka: `შენმა ბრანჩმა და ${shortHash(hash)}-მა ${conflicted[0]}-ის ერთი და იგივე ხაზები შეცვალეს. გაასწორე ფაილი (წაშალე <<<<<<<, ======= და >>>>>>> ხაზები), მოამზადე git add-ით და გაუშვი ${finish}. ან ყველაფერი გააუქმე git ${command} --abort-ით.`,
    });
    return 'conflict';
  }

  if (options.noCommit) return 'picked';

  if (diffTrees(ours, repo.index).length === 0) return 'empty';

  const now = run.state.clock;
  run.state.clock += 60;
  const keepAuthor = kind !== 'revert';
  const created = buildCommit({
    files: { ...repo.index },
    parents: headCommit(repo) ? [headCommit(repo)!.hash] : [],
    message,
    author: keepAuthor ? commit.author : run.state.user,
    authoredAt: keepAuthor ? commit.authoredAt : now,
    committedAt: now,
  });
  repo.commits[created.hash] = created;
  run.emit({
    type: 'commit-created',
    hash: created.hash,
    parents: created.parents,
    message,
    changes: diffTrees(ours, created.files),
    ...(kind === 'revert' ? { reverts: hash } : { copies: hash }),
  });
  const reflog =
    kind === 'rebase' ? `rebase (pick): ${subjectOf(commit)}` : `${kind}: ${subjectOf(created)}`;
  advanceHead(run, repo, created.hash, reflog);
  if (kind !== 'rebase') printSummary(run, repo, created, ours, true);
  return 'picked';
}

/** Git's report for a cherry-pick that changes nothing; leaves the cherry-pick waiting. */
function emptyCherryPick(run: Run, repo: GitRepo, hash: Hash, origHead: Hash): void {
  repo.merge = {
    kind: 'cherry-pick',
    head: hash,
    origHead,
    message: repo.commits[hash]!.message,
    conflicts: {},
  };
  run.err(
    [
      'The previous cherry-pick is now empty, possibly due to conflict resolution.',
      'If you wish to commit it anyway, use:',
      '',
      '    git commit --allow-empty',
      '',
      "Otherwise, please use 'git cherry-pick --skip'",
    ].join('\n'),
  );
  run.lines(longStatus(repo, getStatus(run.state)!));
  run.tip({
    en: `Your branch already has every change of ${shortHash(hash)}, so there is nothing to copy. Run git cherry-pick --skip to move on.`,
    ka: `შენს ბრანჩს ${shortHash(hash)}-ის ყველა ცვლილება უკვე აქვს, ამიტომ გადასატანი არაფერია. გასაგრძელებლად გაუშვი git cherry-pick --skip.`,
  });
}

/** Replays `todo` one by one; stops at the first conflict and saves the rest. */
export function runSequence(
  run: Run,
  repo: GitRepo,
  kind: 'cherry-pick' | 'revert',
  todo: Hash[],
  done: Hash[],
  origHead: Hash,
  options: Omit<StepOptions, 'origHead'>,
): ExecResult {
  const queue = [...todo];
  while (queue.length > 0) {
    const hash = queue.shift()!;
    done.push(hash);
    const result = pickStep(run, repo, kind, hash, { ...options, origHead });
    if (result === 'failed') {
      delete repo.sequence;
      return run.fail(128);
    }
    if (result === 'conflict' || result === 'empty') {
      if (queue.length > 0) {
        repo.sequence = { kind, todo: queue, done, origHead, mainline: options.mainline };
      } else delete repo.sequence;
      if (result === 'empty') {
        if (kind === 'cherry-pick') emptyCherryPick(run, repo, hash, origHead);
        else {
          run.lines(longStatus(repo, getStatus(run.state)!));
          run.tip({
            en: `Reverting ${shortHash(hash)} changes nothing: its change is already undone.`,
            ka: `${shortHash(hash)}-ის გაუქმება არაფერს ცვლის: მისი ცვლილება უკვე გაუქმებულია.`,
          });
        }
      }
      return run.fail(1);
    }
  }
  delete repo.sequence;
  return run.done();
}

/** Commits named on the command line, with `A..B` ranges, oldest first like Git. */
function collectCommits(run: Run, repo: GitRepo, names: string[]): Hash[] | null {
  const hashes: Hash[] = [];
  for (const name of names) {
    const range = /^(.*)\.\.(.*)$/.exec(name);
    if (range) {
      const from = resolveRevision(repo, range[1] || 'HEAD');
      const to = resolveRevision(repo, range[2] || 'HEAD');
      if (!from || !to) {
        run.err(`fatal: bad revision '${name}'`);
        return null;
      }
      const exclude = new Set(reachableCommits(repo, [from]).map((c) => c.hash));
      const picked = reachableCommits(repo, [to])
        .filter((c) => !exclude.has(c.hash))
        .reverse();
      hashes.push(...picked.map((c) => c.hash));
      continue;
    }
    const hash = resolveRevision(repo, name);
    if (!hash) {
      run.err(`fatal: bad revision '${name}'`);
      return null;
    }
    hashes.push(hash);
  }
  return hashes;
}

/** Throws away the half-done step: the staging area and files go back to HEAD. */
function dropStep(run: Run, repo: GitRepo): void {
  checkoutFiles(run, repo, headFiles(repo));
  delete repo.merge;
}

const NOTHING: Record<'cherry-pick' | 'revert', Localized> = {
  'cherry-pick': {
    en: 'No cherry-pick is waiting, so there is nothing to continue, skip or abort.',
    ka: 'დაუსრულებელი ამორჩევა (cherry-pick) არ არის, ამიტომ გასაგრძელებელი, გამოსატოვებელი ან გასაუქმებელი არაფერია.',
  },
  revert: {
    en: 'No revert is waiting, so there is nothing to continue, skip or abort.',
    ka: 'დაუსრულებელი გაუქმება (revert) არ არის, ამიტომ გასაგრძელებელი, გამოსატოვებელი ან გასაუქმებელი არაფერია.',
  },
};

function usage(run: Run, kind: 'cherry-pick' | 'revert'): ExecResult {
  run.err(
    kind === 'cherry-pick'
      ? 'usage: git cherry-pick [--edit] [-n] [-m <parent-number>] [-s] [-x] [--ff]\n                       [-S[<keyid>]] <commit>...\n   or: git cherry-pick (--continue | --skip | --abort | --quit)'
      : 'usage: git revert [--[no-]edit] [-n] [-m <parent-number>] [-s] [-S[<keyid>]] <commit>...\n   or: git revert (--continue | --skip | --abort | --quit)',
  );
  run.tip(
    kind === 'cherry-pick'
      ? {
          en: 'Name the commit to copy onto your branch, like git cherry-pick 1a2b3c4 or git cherry-pick feature.',
          ka: 'მიუთითე კომიტი, რომელიც შენს ბრანჩზე უნდა გადმოიტანო, მაგალითად: git cherry-pick 1a2b3c4 ან git cherry-pick feature.',
        }
      : {
          en: 'Name the commit to undo, like git revert HEAD or git revert 1a2b3c4.',
          ka: 'მიუთითე კომიტი, რომელიც უნდა გააუქმო, მაგალითად: git revert HEAD ან git revert 1a2b3c4.',
        },
  );
  return run.fail(129);
}

function pickCommand(
  kind: 'cherry-pick' | 'revert',
  run: Run,
  repo: GitRepo,
  args: string[],
): ExecResult {
  let action: 'pick' | 'continue' | 'skip' | 'abort' = 'pick';
  let mainline: number | undefined;
  let noCommit = false;
  let recordOrigin = false;
  const names: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--continue') action = 'continue';
    else if (arg === '--skip') action = 'skip';
    else if (arg === '--abort') action = 'abort';
    else if (arg === '--no-edit' || arg === '--edit' || arg === '-e') {
      // HEADstart has no editor: the prepared message is always used.
    } else if (arg === '-n' || arg === '--no-commit') noCommit = true;
    else if (arg === '-x' && kind === 'cherry-pick') recordOrigin = true;
    else if (arg === '-m' || arg === '--mainline') {
      const value = args[++i];
      if (value === undefined || !/^\d+$/.test(value) || Number(value) < 1) {
        return run.err("error: option `mainline' expects a number greater than zero").fail(129);
      }
      mainline = Number(value);
    } else if (arg.startsWith('-')) {
      run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`);
      return usage(run, kind);
    } else names.push(arg);
  }

  const waiting = repo.merge?.kind === kind ? repo.merge : undefined;
  const sequence = repo.sequence?.kind === kind ? repo.sequence : undefined;

  if (action !== 'pick') {
    if (!waiting && !sequence) {
      run.err(
        action === 'skip'
          ? `error: no ${kind} in progress`
          : 'error: no cherry-pick or revert in progress',
      );
      run.err(`fatal: ${kind} failed`);
      return run.tip(NOTHING[kind]).fail(128);
    }
    const origHead = sequence?.origHead ?? waiting!.origHead;
    if (action === 'abort') {
      checkoutFiles(run, repo, repo.commits[origHead]!.files);
      const head = headCommit(repo)!.hash;
      if (head !== origHead) advanceHead(run, repo, origHead, `${kind}: abort`);
      delete repo.merge;
      delete repo.sequence;
      run.emit({ type: 'operation-aborted', operation: kind, hash: origHead });
      return run.done();
    }
    const rest = sequence?.todo ?? [];
    const done = sequence?.done ?? [];
    if (action === 'skip') {
      dropStep(run, repo);
      return runSequence(run, repo, kind, rest, done, origHead, { mainline: sequence?.mainline });
    }
    // --continue: commit the resolved step, then go on.
    if (waiting) {
      if (Object.keys(waiting.conflicts).length > 0) {
        unmergedError(run, repo, 'Committing');
        run.tip({
          en: 'Some files still have conflicts. Fix each one and mark it with git add first.',
          ka: 'ზოგ ფაილში კონფლიქტი ისევ დარჩა. ჯერ თითოეული გაასწორე და git add-ით მონიშნე.',
        });
        return run.fail(128);
      }
      const committed = gitCommit(run, repo, []);
      if (committed.exitCode !== 0) return committed;
    }
    return runSequence(run, repo, kind, rest, done, origHead, { mainline: sequence?.mainline });
  }

  if (names.length === 0) return usage(run, kind);
  if (repo.merge || repo.sequence) {
    const what = repo.merge?.kind ?? repo.sequence?.kind ?? 'merge';
    if (what === 'merge' || what === 'stash') {
      unmergedError(run, repo, 'Committing');
      run.err(`fatal: ${kind} failed`);
    } else {
      run.err(`error: ${what === 'rebase' ? 'a rebase' : `a ${what}`} is already in progress`);
      run.err(`hint: try "git ${what} (--continue | --abort | --quit)"`);
      run.err(`fatal: ${kind} failed`);
    }
    run.tip({
      en: 'Finish or abort what you started before you begin something new.',
      ka: 'ახლის დაწყებამდე დაასრულე ან გააუქმე ის, რაც უკვე დაიწყე.',
    });
    return run.fail(128);
  }
  const head = headCommit(repo);
  const hashes = collectCommits(run, repo, names);
  if (!hashes) {
    run.tip({
      en: 'There is no such commit or branch. Find the commit you mean with git log --oneline --all.',
      ka: 'ასეთი კომიტი ან ბრანჩი არ არსებობს. საჭირო კომიტი git log --oneline --all-ით მოძებნე.',
    });
    return run.fail(128);
  }
  if (!head) {
    return run
      .err(`fatal: HEADstart needs a commit on this branch before it can ${kind}`)
      .tip({
        en: 'Make a first commit, then try again.',
        ka: 'ჯერ პირველი კომიტი გააკეთე და მერე ისევ სცადე.',
      })
      .fail(128);
  }
  if (hashes.length === 0)
    return run.err('error: empty commit set passed').err(`fatal: ${kind} failed`).fail(128);
  return runSequence(run, repo, kind, hashes, [], head.hash, { mainline, noCommit, recordOrigin });
}

export const gitCherryPick = (run: Run, repo: GitRepo, args: string[]) =>
  pickCommand('cherry-pick', run, repo, args);

export const gitRevert = (run: Run, repo: GitRepo, args: string[]) =>
  pickCommand('revert', run, repo, args);
