import {
  diffTrees,
  hashBlob,
  headCommit,
  headFiles,
  type Run,
  resolveRevision,
  shortHash,
} from '../core';
import { waitingOperation, waitingTip } from '../operation';
import { getStatus } from '../status';
import type { ExecResult, FileMap, GitRepo, Hash, TreeMap } from '../types';
import { isValidBranchName } from './git-branch';
import { reachableCommits } from './git-log';

type Verb = 'switch' | 'checkout';

/** Where HEAD goes: onto a branch, or straight onto a commit ("detached HEAD"). */
type Target =
  | { kind: 'branch'; name: string; created: boolean }
  /** `typed` is the name the learner used; `advice` asks for Git's long detached-HEAD note. */
  | { kind: 'detached'; hash: Hash; typed: string; advice: boolean };

const DETACHED_ADVICE = [
  "You are in 'detached HEAD' state. You can look around, make experimental",
  'changes and commit them, and you can discard any commits you make in this',
  'state without impacting any branches by switching back to a branch.',
  '',
  'If you want to create a new branch to retain commits you create, you may',
  'do so (now or later) by using -c with the switch command. Example:',
  '',
  '  git switch -c <new-branch-name>',
  '',
  'Or undo this operation with:',
  '',
  '  git switch -',
  '',
  'Turn off this advice by setting config variable advice.detachedHead to false',
  '',
];

const describe = (repo: GitRepo, hash: Hash) =>
  `${shortHash(hash)} ${repo.commits[hash]!.message.split('\n')[0]}`;

/** Commits only the old detached HEAD could reach: leaving them makes them hard to find again. */
function orphanedCommits(repo: GitRepo, from: Hash, to: Hash | null) {
  const kept = new Set(
    reachableCommits(repo, [...Object.values(repo.branches), ...(to ? [to] : [])]).map(
      (c) => c.hash,
    ),
  );
  return reachableCommits(repo, [from]).filter((c) => !kept.has(c.hash));
}

/** Real Git's warning when HEAD leaves commits that no branch points to. */
function warnOrphans(run: Run, repo: GitRepo, from: Hash, to: Hash | null): boolean {
  const lost = orphanedCommits(repo, from, to);
  if (lost.length === 0) return false;
  const one = lost.length === 1;
  run.out(
    `Warning: you are leaving ${lost.length} commit${one ? '' : 's'} behind, not connected to`,
  );
  run.out('any of your branches:');
  run.out('');
  // Git lists up to five commits, or four and a count.
  const shown = lost.length > 5 ? lost.slice(0, 4) : lost;
  for (const c of shown) run.out(`  ${describe(repo, c.hash)}`);
  if (lost.length > 5) run.out(` ... and ${lost.length - 4} more.`);
  run.out('');
  run.out(
    `If you want to keep ${one ? 'it' : 'them'} by creating a new branch, this may be a good time`,
  );
  run.out('to do so with:');
  run.out('');
  run.out(` git branch <new-branch-name> ${shortHash(lost[0]!.hash)}`);
  run.out('');
  run.tip({
    en: `Those commits are on no branch now, so they are easy to lose. Keep them with git branch <name> ${shortHash(lost[0]!.hash)}.`,
    ka: `ეს კომიტები ახლა არცერთ ბრანჩზე არ არის, ამიტომ ადვილად დაიკარგება. შეინახე ასე: git branch <სახელი> ${shortHash(lost[0]!.hash)}.`,
  });
  return true;
}

/**
 * Paths whose local changes would be lost by replacing `current` with `wanted`: tracked files
 * with staged or unstaged changes, and untracked files in the way. A local version that already
 * equals the wanted one is fine. Used by `git switch`, `git checkout` and `git merge`.
 */
export function overwriteBlockers(
  worktree: FileMap,
  repo: GitRepo,
  current: TreeMap,
  wanted: TreeMap,
  paths: string[],
): { blocked: string[]; untracked: string[] } {
  const blocked: string[] = [];
  const untracked: string[] = [];
  for (const path of paths) {
    const inWork = worktree[path];
    const workHash = inWork === undefined ? undefined : hashBlob(inWork);
    const tracked = current[path] !== undefined || repo.index[path] !== undefined;
    if (!tracked) {
      if (workHash !== undefined && workHash !== wanted[path]) untracked.push(path);
    } else if (repo.index[path] !== current[path] || workHash !== repo.index[path]) {
      // Fine only when the local version already equals the target version.
      if (repo.index[path] !== wanted[path] || workHash !== wanted[path]) blocked.push(path);
    }
  }
  return { blocked, untracked };
}

/**
 * Moves HEAD to `target`, updating the index and working directory like real Git.
 * Local changes to files that are the same in both commits are carried over;
 * changes that would be overwritten stop the switch.
 */
function moveTo(run: Run, repo: GitRepo, target: Target): ExecResult {
  const oldHead = repo.head;
  const before = headCommit(repo)?.hash ?? null;
  const fromName = oldHead.kind === 'branch' ? oldHead.name : oldHead.hash;
  const after = target.kind === 'branch' ? (repo.branches[target.name] ?? null) : target.hash;
  const current = headFiles(repo);
  const wanted: TreeMap = after ? repo.commits[after]!.files : current;
  const changed = diffTrees(current, wanted).map((c) => c.path);

  const { blocked, untracked: untrackedBlocked } = overwriteBlockers(
    run.state.worktree,
    repo,
    current,
    wanted,
    changed,
  );
  if (blocked.length > 0) {
    run.err('error: Your local changes to the following files would be overwritten by checkout:');
    for (const path of blocked) run.err(`\t${path}`);
    run.err('Please commit your changes or stash them before you switch branches.');
    run.err('Aborting');
    run.tip({
      en: 'Commit your changes first (git add, then git commit), or throw them away with git restore, then switch again.',
      ka: 'ჯერ დაკომიტე ცვლილებები (git add, შემდეგ git commit) ან git restore-ით გააუქმე და მერე ისევ სცადე გადასვლა.',
    });
    return run.fail(1);
  }
  if (untrackedBlocked.length > 0) {
    run.err('error: The following untracked working tree files would be overwritten by checkout:');
    for (const path of untrackedBlocked) run.err(`\t${path}`);
    run.err('Please move or remove them before you switch branches.');
    run.err('Aborting');
    run.tip({
      en: 'The commit you are moving to has a file with the same name. Rename or delete yours first.',
      ka: 'კომიტში, რომელზეც გადადიხარ, ამავე სახელის ფაილია. ჯერ შენს ფაილს სახელი გადაარქვი ან წაშალე.',
    });
    return run.fail(1);
  }

  for (const path of changed) {
    const blob = wanted[path];
    if (blob === undefined) {
      delete repo.index[path];
      if (run.state.worktree[path] !== undefined) {
        delete run.state.worktree[path];
        run.emit({ type: 'file-deleted', path });
      }
    } else {
      const isNew = run.state.worktree[path] === undefined;
      repo.index[path] = blob;
      run.state.worktree[path] = repo.blobs[blob]!;
      run.emit({ type: 'file-written', path, created: isNew });
    }
  }

  // Like Git, moving HEAD forgets a merge whose conflicts were all resolved.
  delete repo.merge;
  const toName = target.kind === 'branch' ? target.name : target.typed;
  repo.head =
    target.kind === 'branch'
      ? { kind: 'branch', name: target.name }
      : { kind: 'detached', hash: target.hash };
  if (after) {
    repo.reflog.push({
      from: before,
      to: after,
      message: `checkout: moving from ${fromName} to ${toName}`,
    });
  }
  run.emit({
    type: 'head-moved',
    from: oldHead.kind === 'branch' ? oldHead.name : shortHash(oldHead.hash),
    to: target.kind === 'branch' ? target.name : shortHash(target.hash),
    hash: after,
    ...(target.kind === 'detached' ? { detached: true } : {}),
  });

  // Real Git lists local changes it carried over, like "M\ta.txt".
  const status = getStatus(run.state)!;
  const letter = { added: 'A', modified: 'M', deleted: 'D' } as const;
  const carried = new Map<string, string>();
  for (const c of [...status.staged, ...status.unstaged]) carried.set(c.path, letter[c.change]);
  for (const [path, l] of [...carried].sort()) run.out(`${l}\t${path}`);

  if (oldHead.kind === 'detached' && before && before !== after) {
    if (!warnOrphans(run, repo, before, after)) {
      run.out(`Previous HEAD position was ${describe(repo, before)}`);
    }
  }

  if (target.kind === 'detached') {
    if (target.advice && oldHead.kind === 'branch') {
      run.out(`Note: switching to '${target.typed}'.`);
      run.out('');
      run.out(DETACHED_ADVICE.join('\n'));
      run.tip({
        en: 'HEAD now points at a commit, not at a branch. Look around freely. To keep new commits, give them a branch with git switch -c <name>.',
        ka: 'HEAD ახლა კომიტზე მიუთითებს და არა ბრანჩზე. თავისუფლად დაათვალიერე. ახალი კომიტების შესანარჩუნებლად მათ ბრანჩი შეუქმენი: git switch -c <სახელი>.',
      });
    }
    run.out(`HEAD is now at ${describe(repo, target.hash)}`);
  } else {
    run.out(
      target.created
        ? `Switched to a new branch '${target.name}'`
        : `Switched to branch '${target.name}'`,
    );
  }
  return run.done();
}

/** The name `-` stands for: where the last checkout or switch came from. */
function previousName(repo: GitRepo): string | null {
  for (let i = repo.reflog.length - 1; i >= 0; i--) {
    const match = /^checkout: moving from (\S+) to /.exec(repo.reflog[i]!.message);
    if (match) return match[1]!;
  }
  return null;
}

function switchTo(
  run: Run,
  repo: GitRepo,
  verb: Verb,
  typed: string | undefined,
  detach: boolean,
): ExecResult {
  let name = typed ?? 'HEAD';
  if (name === '-') {
    const previous = previousName(repo);
    if (!previous) {
      if (verb === 'checkout') {
        return run.err("error: pathspec '-' did not match any file(s) known to git").fail(1);
      }
      return run.err('fatal: invalid reference: @{-1}').fail(128);
    }
    name = previous;
  }

  if (!detach && repo.branches[name] !== undefined) {
    if (repo.head.kind === 'branch' && repo.head.name === name) {
      run.out(`Already on '${name}'`);
      return run.done();
    }
    return moveTo(run, repo, { kind: 'branch', name, created: false });
  }

  // HEAD (or @) on its own means "where you are": checkout stays on the branch, like Git.
  if (!detach && (name === 'HEAD' || name === '@') && repo.head.kind === 'branch') {
    if (verb === 'checkout') return run.done();
    return run
      .err(`fatal: a branch is expected, got 'refs/heads/${repo.head.name}'`)
      .err('hint: If you want to detach HEAD at the commit, try again with the --detach option.')
      .fail(128);
  }

  const hash = resolveRevision(repo, name);
  if (!hash) {
    if (verb === 'checkout') {
      run.err(`error: pathspec '${name}' did not match any file(s) known to git`);
    } else {
      run.err(`fatal: invalid reference: ${name}`);
    }
    if (/[~^]/.test(name) || /^[0-9a-f]{4,40}$/.test(name)) {
      run.tip({
        en: `There is no commit called ${name}. Find the right one with git log --oneline.`,
        ka: `კომიტი ${name} არ არსებობს. სწორი კომიტი git log --oneline-ით იპოვე.`,
      });
    } else {
      run.tip({
        en: `There is no branch called ${name}. Create it with git ${verb} ${verb === 'switch' ? '-c' : '-b'} ${name}.`,
        ka: `ბრანჩი ${name} არ არსებობს. შექმენი ასე: git ${verb} ${verb === 'switch' ? '-c' : '-b'} ${name}.`,
      });
    }
    return run.fail(verb === 'checkout' ? 1 : 128);
  }
  if (verb === 'switch' && !detach) {
    return run
      .err(`fatal: a branch is expected, got commit '${name}'`)
      .err('hint: If you want to detach HEAD at the commit, try again with the --detach option.')
      .tip({
        en: `git switch moves between branches. To visit a commit, use git switch --detach ${name}.`,
        ka: `git switch ბრანჩებს შორის გადაადგილდება. კომიტის სანახავად გამოიყენე git switch --detach ${name}.`,
      })
      .fail(128);
  }
  // Already there: Git does nothing at all.
  if (repo.head.kind === 'detached' && repo.head.hash === hash) return run.done();
  return moveTo(run, repo, { kind: 'detached', hash, typed: name, advice: !detach });
}

function createAndSwitch(run: Run, repo: GitRepo, name: string): ExecResult {
  if (!isValidBranchName(name)) {
    return run
      .err(`fatal: '${name}' is not a valid branch name`)
      .tip({
        en: 'Use letters, numbers, - and /, like feature/login. Spaces are not allowed.',
        ka: 'გამოიყენე ასოები, ციფრები, - და /, მაგალითად: feature/login. სახელში ჰარი (space) არ უნდა იყოს.',
      })
      .fail(128);
  }
  if (repo.branches[name] !== undefined) {
    return run.err(`fatal: a branch named '${name}' already exists`).fail(128);
  }
  const head = headCommit(repo);
  if (head) {
    repo.branches[name] = head.hash;
    run.emit({ type: 'branch-created', name, hash: head.hash });
  }
  // With no commits yet, Git just renames the unborn branch HEAD points at.
  return moveTo(run, repo, { kind: 'branch', name, created: true });
}

/**
 * Moving HEAD while an operation waits: `switch` refuses, `checkout` refuses only with conflicts.
 * Leftover conflicts from `git stash pop` block both until they are resolved.
 */
function blockedByMerge(verb: Verb, run: Run, repo: GitRepo): ExecResult | null {
  const operation = waitingOperation(repo);
  if (!operation) return null;
  const conflicted = Object.keys(repo.merge?.conflicts ?? {}).sort();
  const tip =
    operation === 'merge'
      ? {
          en: 'A merge is waiting. Finish it with git commit, or undo it with git merge --abort, then move.',
          ka: 'გაერთიანება დაუსრულებელია. ჯერ git commit-ით დაასრულე ან git merge --abort-ით გააუქმე და მერე გადადი.',
        }
      : waitingTip(operation);
  if (verb === 'switch' && operation !== 'stash') {
    const doing = {
      merge: 'merging',
      'cherry-pick': 'cherry-picking',
      revert: 'reverting',
      rebase: 'rebasing',
    };
    return run
      .err(`fatal: cannot switch branch while ${doing[operation]}`)
      .err(`Consider "git ${operation} --quit" or "git worktree add".`)
      .tip(tip)
      .fail(128);
  }
  if (conflicted.length > 0) {
    run.err('error: you need to resolve your current index first');
    for (const path of conflicted) run.err(`${path}: needs merge`);
    return run.tip(tip).fail(1);
  }
  return null;
}

function gitSwitchLike(verb: Verb, run: Run, repo: GitRepo, args: string[]): ExecResult {
  const createFlags = verb === 'switch' ? ['-c', '--create'] : ['-b'];
  let create: string | undefined;
  let detach = false;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (createFlags.includes(arg)) {
      create = args[++i];
      if (create === undefined) {
        return run.err(`error: option \`${arg.replace(/^-+/, '')}' requires a value`).fail(129);
      }
    } else if (arg === '--detach' || (verb === 'switch' && arg === '-d')) {
      detach = true;
    } else if (arg === '--') {
      return run
        .err(`fatal: HEADstart does not support git ${verb} with file paths yet`)
        .tip({
          en: 'To throw away changes to a file, use git restore <file>.',
          ka: 'ფაილის ცვლილებების გასაუქმებლად გამოიყენე git restore <ფაილი>.',
        })
        .fail(128);
    } else if (arg.startsWith('-') && arg !== '-') {
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    } else rest.push(arg);
  }
  const blocked = blockedByMerge(verb, run, repo);
  if (blocked) return blocked;
  if (create !== undefined) {
    if (rest.length > 0 || detach) {
      return run
        .err(`fatal: HEADstart can only start a new branch from where you are`)
        .tip({
          en: `Run git ${verb} ${createFlags[0]} ${create} with no other name.`,
          ka: `გაუშვი git ${verb} ${createFlags[0]} ${create} სხვა სახელის გარეშე.`,
        })
        .fail(128);
    }
    return createAndSwitch(run, repo, create);
  }
  if (rest.length > 1) {
    return run.err(`fatal: only one reference expected, ${rest.length} given.`).fail(128);
  }
  if (rest.length === 0 && !detach) {
    if (verb === 'checkout') return run.done();
    return run
      .err('fatal: missing branch or commit argument')
      .tip({
        en: 'Name the branch to move to, like git switch main.',
        ka: 'მიუთითე ბრანჩი, რომელზეც გინდა გადასვლა, მაგალითად: git switch main.',
      })
      .fail(128);
  }
  return switchTo(run, repo, verb, rest[0], detach);
}

export const gitSwitch = (run: Run, repo: GitRepo, args: string[]) =>
  gitSwitchLike('switch', run, repo, args);

export const gitCheckout = (run: Run, repo: GitRepo, args: string[]) =>
  gitSwitchLike('checkout', run, repo, args);
