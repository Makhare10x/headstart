import { diffTrees, hashBlob, headCommit, headFiles, type Run } from '../core';
import { getStatus } from '../status';
import type { ExecResult, GitRepo, TreeMap } from '../types';
import { isValidBranchName } from './git-branch';

type Verb = 'switch' | 'checkout';

/**
 * Moves HEAD to `name`, updating the index and working directory like real Git.
 * Local changes to files that are the same in both commits are carried over;
 * changes that would be overwritten stop the switch.
 */
function moveTo(run: Run, repo: GitRepo, name: string, created: boolean): ExecResult {
  const from = repo.head.kind === 'branch' ? repo.head.name : 'HEAD';
  const current = headFiles(repo);
  const target: TreeMap = repo.branches[name] ? repo.commits[repo.branches[name]]!.files : current;
  const changed = diffTrees(current, target).map((c) => c.path);

  const blocked: string[] = [];
  const untrackedBlocked: string[] = [];
  for (const path of changed) {
    const inWork = run.state.worktree[path];
    const workHash = inWork === undefined ? undefined : hashBlob(inWork);
    const tracked = current[path] !== undefined || repo.index[path] !== undefined;
    if (!tracked) {
      if (workHash !== undefined && workHash !== target[path]) untrackedBlocked.push(path);
    } else if (repo.index[path] !== current[path] || workHash !== repo.index[path]) {
      // Fine only when the local version already equals the target version.
      if (repo.index[path] !== target[path] || workHash !== target[path]) blocked.push(path);
    }
  }
  if (blocked.length > 0) {
    run.err('error: Your local changes to the following files would be overwritten by checkout:');
    for (const path of blocked) run.err(`\t${path}`);
    run.err('Please commit your changes or stash them before you switch branches.');
    run.err('Aborting');
    run.tip({
      en: 'Commit your changes first (git add, then git commit), then switch again.',
      ka: 'ჯერ დაკომიტე ცვლილებები (git add, შემდეგ git commit) და მერე ისევ სცადე გადასვლა.',
    });
    return run.fail(1);
  }
  if (untrackedBlocked.length > 0) {
    run.err('error: The following untracked working tree files would be overwritten by checkout:');
    for (const path of untrackedBlocked) run.err(`\t${path}`);
    run.err('Please move or remove them before you switch branches.');
    run.err('Aborting');
    run.tip({
      en: 'The other branch has a file with the same name. Rename or delete yours first.',
      ka: 'მეორე ბრანჩში ამავე სახელის ფაილია. ჯერ შენს ფაილს სახელი გადაარქვი ან წაშალე.',
    });
    return run.fail(1);
  }

  for (const path of changed) {
    const blob = target[path];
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

  const before = headCommit(repo)?.hash ?? null;
  repo.head = { kind: 'branch', name };
  const after = repo.branches[name] ?? null;
  if (after)
    repo.reflog.push({
      from: before,
      to: after,
      message: `checkout: moving from ${from} to ${name}`,
    });
  run.emit({ type: 'head-moved', from, to: name, hash: after });

  // Real Git lists local changes it carried over, like "M\ta.txt".
  const status = getStatus(run.state)!;
  const letter = { added: 'A', modified: 'M', deleted: 'D' } as const;
  const carried = new Map<string, string>();
  for (const c of [...status.staged, ...status.unstaged]) carried.set(c.path, letter[c.change]);
  for (const [path, l] of [...carried].sort()) run.out(`${l}\t${path}`);

  run.out(created ? `Switched to a new branch '${name}'` : `Switched to branch '${name}'`);
  return run.done();
}

function switchTo(run: Run, repo: GitRepo, verb: Verb, name: string): ExecResult {
  if (repo.head.kind === 'branch' && repo.head.name === name) {
    run.out(`Already on '${name}'`);
    return run.done();
  }
  if (repo.branches[name] === undefined) {
    if (verb === 'checkout') {
      run.err(`error: pathspec '${name}' did not match any file(s) known to git`);
    } else {
      run.err(`fatal: invalid reference: ${name}`);
    }
    run.tip({
      en: `There is no branch called ${name}. Create it with git ${verb} ${verb === 'switch' ? '-c' : '-b'} ${name}.`,
      ka: `ბრანჩი ${name} არ არსებობს. შექმენი ასე: git ${verb} ${verb === 'switch' ? '-c' : '-b'} ${name}.`,
    });
    return run.fail(verb === 'checkout' ? 1 : 128);
  }
  return moveTo(run, repo, name, false);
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
  return moveTo(run, repo, name, true);
}

function gitSwitchLike(verb: Verb, run: Run, repo: GitRepo, args: string[]): ExecResult {
  const createFlags = verb === 'switch' ? ['-c', '--create'] : ['-b'];
  let create: string | undefined;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (createFlags.includes(arg)) {
      create = args[++i];
      if (create === undefined) {
        return run.err(`error: option \`${arg.replace(/^-+/, '')}' requires a value`).fail(129);
      }
    } else if (arg === '--') {
      return run
        .err(`fatal: HEADstart does not support git ${verb} with file paths yet`)
        .tip({
          en: 'Use it with a branch name, like git switch main.',
          ka: 'ეს ბრძანება ბრანჩის სახელთან ერთად გამოიყენე, მაგალითად: git switch main.',
        })
        .fail(128);
    } else if (arg.startsWith('-') && arg !== '-') {
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    } else rest.push(arg);
  }
  if (create !== undefined) {
    if (rest.length > 0) {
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
  if (rest.length === 0) {
    if (verb === 'checkout') return run.done();
    return run
      .err('fatal: missing branch or commit argument')
      .tip({
        en: 'Name the branch to move to, like git switch main.',
        ka: 'მიუთითე ბრანჩი, რომელზეც გინდა გადასვლა, მაგალითად: git switch main.',
      })
      .fail(128);
  }
  if (rest.length > 1) {
    return run.err(`fatal: only one reference expected, ${rest.length} given.`).fail(128);
  }
  return switchTo(run, repo, verb, rest[0]!);
}

export const gitSwitch = (run: Run, repo: GitRepo, args: string[]) =>
  gitSwitchLike('switch', run, repo, args);

export const gitCheckout = (run: Run, repo: GitRepo, args: string[]) =>
  gitSwitchLike('checkout', run, repo, args);
