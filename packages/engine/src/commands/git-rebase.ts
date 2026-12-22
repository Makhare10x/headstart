import {
  diffTrees,
  headCommit,
  headFiles,
  type Run,
  resolveRevision,
  shortHash,
  worktreeTree,
} from '../core';
import type { ExecResult, GitRepo, Hash } from '../types';
import { gitCommit } from './git-commit';
import { reachableCommits } from './git-log';
import { mergeBase } from './git-merge';
import { checkoutFiles, pickStep } from './git-pick';

const ALREADY_REBASING = [
  'fatal: It seems that there is already a rebase-merge directory, and',
  'I wonder if you are in the middle of another rebase.  If that is the',
  'case, please try',
  '\tgit rebase (--continue | --abort | --skip)',
  'If that is not the case, please',
  '\trm -fr ".git/rebase-merge"',
  'and run me again.  I am stopping in case you still have something',
  'valuable there.',
];

/** Commits on `tip` that `upstream` lacks, oldest first, without merge commits (as Git drops them). */
function commitsToReplay(repo: GitRepo, tip: Hash, upstream: Hash): Hash[] {
  const exclude = new Set(reachableCommits(repo, [upstream]).map((c) => c.hash));
  return reachableCommits(repo, [tip])
    .filter((c) => !exclude.has(c.hash) && c.parents.length < 2)
    .reverse()
    .map((c) => c.hash);
}

/** True when the commits from `onto` to `tip` are a straight line that `tip` already sits on. */
function upToDate(repo: GitRepo, tip: Hash, onto: Hash, upstream: Hash): boolean {
  if (mergeBase(repo, tip, onto) !== onto) return false;
  const exclude = new Set(reachableCommits(repo, [upstream]).map((c) => c.hash));
  // Every commit since `onto` must be a plain commit (no merges for rebase to flatten).
  const since = reachableCommits(repo, [tip]).filter((c) => !exclude.has(c.hash));
  if (since.some((c) => c.parents.length > 1)) return false;
  return mergeBase(repo, tip, upstream) === onto || onto === upstream;
}

/** Puts the branch on the replayed commits and HEAD back on the branch. */
function finish(run: Run, repo: GitRepo): ExecResult {
  const seq = repo.sequence!;
  const head = headCommit(repo)!.hash;
  const branch = seq.branch ?? null;
  if (branch) {
    repo.branches[branch] = head;
    repo.head = { kind: 'branch', name: branch };
    run.emit({ type: 'ref-moved', ref: `refs/heads/${branch}`, from: seq.origHead, to: head });
  }
  repo.reflog.push({
    from: head,
    to: head,
    message: `rebase (finish): ${branch ? `returning to refs/heads/${branch}` : 'returning to HEAD'}`,
  });
  run.emit({ type: 'rebase-finished', branch, from: seq.origHead, to: head, onto: seq.onto! });
  delete repo.sequence;
  run.err(`Successfully rebased and updated ${branch ? `refs/heads/${branch}` : 'detached HEAD'}.`);
  const count = commitsToReplay(repo, head, seq.onto!).length;
  if (count === 0) {
    run.tip({
      en: `Your branch had no commits of its own, so it simply moved forward to ${shortHash(head)}.`,
      ka: `შენს ბრანჩს საკუთარი კომიტები არ ჰქონდა, ამიტომ ის უბრალოდ წინ, ${shortHash(head)}-მდე გადავიდა.`,
    });
    return run.done();
  }
  run.tip({
    en: `Your ${count === 1 ? 'commit now sits' : `${count} commits now sit`} on top of ${shortHash(seq.onto!)} as new copies, so the history is one straight line. The old commits are no longer on any branch.`,
    ka: `შენი ${count === 1 ? 'კომიტი' : `${count} კომიტი`} ახლა ${shortHash(seq.onto!)}-ის თავზეა, როგორც ახალი ასლები ახალი ჰეშებით (hash), ამიტომ ისტორია ერთი სწორი ხაზია. ძველი კომიტები არცერთ ბრანჩზე აღარ არის.`,
  });
  return run.done();
}

/** Replays what is left of the rebase; stops at the next conflict. */
function replay(run: Run, repo: GitRepo): ExecResult {
  const seq = repo.sequence!;
  while (seq.todo.length > 0) {
    const hash = seq.todo.shift()!;
    seq.done.push(hash);
    const result = pickStep(run, repo, 'rebase', hash, { origHead: seq.origHead });
    if (result === 'conflict') return run.fail(1);
    if (result === 'failed') return run.fail(1);
    // 'empty': the change is already on the new base, so Git drops the commit.
  }
  return finish(run, repo);
}

function noRebase(run: Run): ExecResult {
  return run
    .err('fatal: no rebase in progress')
    .tip({
      en: 'No rebase is waiting, so there is nothing to continue, skip or abort.',
      ka: 'დაუსრულებელი ბაზის შეცვლა (rebase) არ არის, ამიტომ გასაგრძელებელი, გამოსატოვებელი ან გასაუქმებელი არაფერია.',
    })
    .fail(128);
}

function abort(run: Run, repo: GitRepo): ExecResult {
  const seq = repo.sequence;
  if (seq?.kind !== 'rebase') return noRebase(run);
  checkoutFiles(run, repo, repo.commits[seq.origHead]!.files);
  const from = headCommit(repo)?.hash ?? null;
  repo.head = seq.branch
    ? { kind: 'branch', name: seq.branch }
    : { kind: 'detached', hash: seq.origHead };
  repo.reflog.push({
    from,
    to: seq.origHead,
    message: `rebase (abort): returning to ${seq.branch ? `refs/heads/${seq.branch}` : seq.origHead}`,
  });
  delete repo.merge;
  delete repo.sequence;
  run.emit({ type: 'operation-aborted', operation: 'rebase', hash: seq.origHead });
  return run.done();
}

function continueRebase(run: Run, repo: GitRepo, skip: boolean): ExecResult {
  const seq = repo.sequence;
  if (seq?.kind !== 'rebase') return noRebase(run);
  const waiting = repo.merge?.kind === 'rebase' ? repo.merge : undefined;
  if (skip) {
    checkoutFiles(run, repo, headFiles(repo));
    delete repo.merge;
    return replay(run, repo);
  }
  if (waiting) {
    const conflicted = Object.keys(waiting.conflicts).sort();
    if (conflicted.length > 0) {
      for (const path of conflicted) run.err(`${path}: needs merge`);
      run.err('You must edit all merge conflicts and then');
      run.err('mark them as resolved using git add');
      run.tip({
        en: `Fix ${conflicted[0]} first: keep the lines you want, delete the <<<<<<<, ======= and >>>>>>> lines, then git add it.`,
        ka: `ჯერ ${conflicted[0]} გაასწორე: დატოვე სასურველი ხაზები, წაშალე <<<<<<<, ======= და >>>>>>> ხაზები და მერე git add გაუშვი.`,
      });
      return run.fail(1);
    }
    // A step whose change vanished in the resolution is dropped, like in Git.
    if (diffTrees(headFiles(repo), repo.index).length === 0) delete repo.merge;
    else {
      const committed = gitCommit(run, repo, []);
      if (committed.exitCode !== 0) return committed;
    }
  } else {
    const dirty = diffTrees(headFiles(repo), repo.index).length > 0;
    if (dirty) {
      run.err('error: you have staged changes in your working tree');
      run.err('If these changes are meant to be squashed into the previous commit, run:');
      run.err('');
      run.err('  git commit --amend');
      run.err('');
      run.err('If they are meant to go into a new commit, run:');
      run.err('');
      run.err('  git commit');
      run.err('');
      run.err("In both cases, once you're done, continue with:");
      run.err('');
      run.err('  git rebase --continue');
      run.err('');
      return run.fail(1);
    }
  }
  return replay(run, repo);
}

export function gitRebase(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let action: 'start' | 'continue' | 'skip' | 'abort' = 'start';
  let ontoName: string | undefined;
  const names: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--continue') action = 'continue';
    else if (arg === '--skip') action = 'skip';
    else if (arg === '--abort') action = 'abort';
    else if (arg === '--onto') {
      ontoName = args[++i];
      if (ontoName === undefined) {
        return run.err("error: option `onto' requires a value").fail(129);
      }
    } else if (arg.startsWith('--onto=')) ontoName = arg.slice('--onto='.length);
    else if (arg === '-i' || arg === '--interactive') {
      return run
        .err('fatal: HEADstart does not support interactive rebase yet')
        .tip({
          en: 'Interactive rebase (git rebase -i) arrives in the Expert world. For now, rebase a whole branch with git rebase <branch>.',
          ka: 'ბაზის ინტერაქტიული შეცვლა (git rebase -i) ექსპერტების სამყაროში გამოჩნდება. ჯერჯერობით მთელი ბრანჩი git rebase <ბრანჩი>-ით გადაიტანე.',
        })
        .fail(128);
    } else if (arg.startsWith('-')) {
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    } else names.push(arg);
  }

  if (action === 'abort') return abort(run, repo);
  if (action === 'continue' || action === 'skip')
    return continueRebase(run, repo, action === 'skip');

  if (repo.sequence?.kind === 'rebase') {
    run.err(ALREADY_REBASING.join('\n'));
    run.tip({
      en: 'A rebase is already waiting. Go on with git rebase --continue, or undo it with git rebase --abort.',
      ka: 'ბაზის შეცვლა (rebase) უკვე დაწყებულია. გააგრძელე git rebase --continue-ით ან გააუქმე git rebase --abort-ით.',
    });
    return run.fail(128);
  }

  if (names.length === 0) {
    const branch = repo.head.kind === 'branch' ? repo.head.name : 'HEAD';
    run.err(
      [
        'There is no tracking information for the current branch.',
        'Please specify which branch you want to rebase against.',
        'See git-rebase(1) for details.',
        '',
        "    git rebase '<branch>'",
        '',
        'If you wish to set tracking information for this branch you can do so with:',
        '',
        `    git branch --set-upstream-to=<remote>/<branch> ${branch}`,
        '',
      ].join('\n'),
    );
    run.tip({
      en: 'Name the branch to rebase onto, like git rebase main.',
      ka: 'მიუთითე ბრანჩი, რომლის თავზეც უნდა გადაიტანო, მაგალითად: git rebase main.',
    });
    return run.fail(1);
  }
  if (names.length > 2) {
    return run.err('fatal: too many arguments').fail(128);
  }

  const upstream = resolveRevision(repo, names[0]!);
  if (!upstream) {
    return run
      .err(`fatal: invalid upstream '${names[0]}'`)
      .tip({
        en: `There is no branch or commit called ${names[0]}. See your branches with git branch.`,
        ka: `ბრანჩი ან კომიტი სახელით ${names[0]} არ არსებობს. ბრანჩები git branch-ით ნახე.`,
      })
      .fail(128);
  }
  const onto = ontoName === undefined ? upstream : resolveRevision(repo, ontoName);
  if (!onto) {
    return run.err(`fatal: Does not point to a valid commit '${ontoName}'`).fail(128);
  }

  // Git refuses to start with uncommitted changes to tracked files.
  const work = worktreeTree(run.state.worktree);
  const unstaged = diffTrees(repo.index, work).some((c) => c.change !== 'added');
  const staged = repo.merge !== undefined || diffTrees(headFiles(repo), repo.index).length > 0;
  if (unstaged || staged) {
    run.err(
      unstaged
        ? 'error: cannot rebase: You have unstaged changes.'
        : 'error: cannot rebase: Your index contains uncommitted changes.',
    );
    if (unstaged && staged)
      run.err('error: additionally, your index contains uncommitted changes.');
    run.err('error: Please commit or stash them.');
    run.tip({
      en: 'Rebase needs a clean working directory. Commit your changes, or put them aside with git stash, then rebase.',
      ka: 'ბაზის შეცვლას (rebase) სუფთა სამუშაო საქაღალდე სჭირდება. დაკომიტე ცვლილებები ან git stash-ით გადადე და მერე ისევ სცადე.',
    });
    return run.fail(1);
  }

  // `git rebase <upstream> <branch>` switches to the branch first.
  if (names[1] !== undefined) {
    const name = names[1];
    const target = repo.branches[name];
    if (!target) {
      return run.err(`fatal: no such branch/commit '${name}'`).fail(128);
    }
    const from = headCommit(repo)?.hash ?? null;
    checkoutFiles(run, repo, repo.commits[target]!.files);
    const fromName = repo.head.kind === 'branch' ? repo.head.name : (from ?? '');
    repo.head = { kind: 'branch', name };
    if (fromName !== name) {
      run.emit({ type: 'head-moved', from: fromName, to: name, hash: target });
    }
  }

  const head = headCommit(repo);
  if (!head) {
    return run.err('fatal: HEADstart needs a commit on this branch before it can rebase').fail(128);
  }
  const branch = repo.head.kind === 'branch' ? repo.head.name : null;

  if (upToDate(repo, head.hash, onto, upstream)) {
    run.out(`Current branch ${branch ?? 'HEAD'} is up to date.`);
    run.tip({
      en: `Your branch already starts from ${shortHash(onto)}, so there is nothing to move.`,
      ka: `შენი ბრანჩი უკვე ${shortHash(onto)}-დან იწყება, ამიტომ გადასატანი არაფერია.`,
    });
    return run.done();
  }

  const todo = commitsToReplay(repo, head.hash, upstream);
  repo.sequence = {
    kind: 'rebase',
    todo,
    done: [],
    origHead: head.hash,
    branch,
    onto,
  };
  // Start on the new base with a detached HEAD, like Git.
  checkoutFiles(run, repo, repo.commits[onto]!.files);
  repo.head = { kind: 'detached', hash: onto };
  repo.reflog.push({
    from: head.hash,
    to: onto,
    message: `rebase (start): checkout ${ontoName ?? names[0]}`,
  });
  run.emit({ type: 'ref-moved', ref: 'HEAD', from: head.hash, to: onto });
  return replay(run, repo);
}
