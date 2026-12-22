import { buildCommit, diffTrees, hashBlob, headCommit, type Run, shortHash } from '../core';
import { mergeBlockers, mergeTrees, writeWork } from '../merge-trees';
import { getStatus } from '../status';
import type { ExecResult, GitRepo, StashEntry, TreeMap } from '../types';
import { fileDiff } from './git-diff';
import { statLines } from './git-merge';
import { checkoutFiles } from './git-pick';
import { longStatus } from './git-status';

const stashes = (repo: GitRepo): StashEntry[] => repo.stash ?? [];

/** `stash@{n}`, or a bare `n`; `null` when the name is not a stash reference at all. */
function parseRef(name: string): number | null {
  const match = /^(?:stash@\{(\d+)\}|(\d+))$/.exec(name);
  if (!match) return null;
  return Number(match[1] ?? match[2]);
}

/** Saves the blob for a working-directory file and returns its hash. */
function storeFile(repo: GitRepo, content: string): string {
  const hash = hashBlob(content);
  repo.blobs[hash] = content;
  return hash;
}

function conflictBlock(run: Run, repo: GitRepo): ExecResult | null {
  const conflicted = Object.keys(repo.merge?.conflicts ?? {}).sort();
  if (conflicted.length === 0) return null;
  for (const path of conflicted) run.err(`${path}: needs merge`);
  return run
    .tip({
      en: 'Some files still have conflicts. Fix them and git add them first.',
      ka: 'ზოგ ფაილში კონფლიქტი ისევ დარჩა. ჯერ გაასწორე და git add-ით მოამზადე.',
    })
    .fail(1);
}

function push(
  run: Run,
  repo: GitRepo,
  message: string | undefined,
  untracked: boolean,
  quiet: boolean,
): ExecResult {
  const head = headCommit(repo);
  if (!head) {
    return run
      .err('You do not have the initial commit yet')
      .tip({
        en: 'git stash saves changes on top of a commit. Make your first commit first.',
        ka: 'git stash ცვლილებებს კომიტის თავზე ინახავს. ჯერ პირველი კომიტი გააკეთე.',
      })
      .fail(1);
  }
  const blocked = conflictBlock(run, repo);
  if (blocked) return blocked;

  const status = getStatus(run.state)!;
  const tracked = status.staged.length > 0 || status.unstaged.length > 0;
  const savedUntracked = untracked ? status.untracked : [];
  if (!tracked && savedUntracked.length === 0) {
    run.out('No local changes to save');
    if (status.untracked.length > 0) {
      run.tip({
        en: 'git stash leaves new, untracked files alone. Add -u to put them away too: git stash -u',
        ka: 'git stash ახალ, თვალყურდაუდევნელ (untracked) ფაილებს არ ეხება. მათ გადასადებად -u დაამატე: git stash -u',
      });
    }
    return run.done();
  }

  const branch = repo.head.kind === 'branch' ? repo.head.name : '(no branch)';
  const subject = head.message.split('\n')[0];
  const text = message
    ? `On ${branch}: ${message}`
    : `WIP on ${branch}: ${shortHash(head.hash)} ${subject}`;

  const worktree: TreeMap = {};
  for (const path of Object.keys(repo.index)) {
    const content = run.state.worktree[path];
    if (content !== undefined) worktree[path] = storeFile(repo, content);
  }
  const untrackedFiles: TreeMap = {};
  for (const path of savedUntracked) {
    untrackedFiles[path] = storeFile(repo, run.state.worktree[path]!);
  }

  // Real Git saves the stash as commits; HEADstart keeps the snapshots and Git's id for it.
  const now = run.state.clock;
  run.state.clock += 60;
  const who = { author: run.state.user, authoredAt: now, committedAt: now };
  const indexCommit = buildCommit({
    files: { ...repo.index },
    parents: [head.hash],
    message: `index on ${branch}: ${shortHash(head.hash)} ${subject}`,
    ...who,
  });
  const parents = [head.hash, indexCommit.hash];
  if (savedUntracked.length > 0) {
    parents.push(
      buildCommit({
        files: untrackedFiles,
        parents: [],
        message: `untracked files on ${branch}: ${shortHash(head.hash)} ${subject}`,
        ...who,
      }).hash,
    );
  }
  const stashCommit = buildCommit({ files: worktree, parents, message: text, ...who });

  const entry: StashEntry = {
    hash: stashCommit.hash,
    message: text,
    base: head.hash,
    index: { ...repo.index },
    worktree,
    untracked: untrackedFiles,
  };
  repo.stash = [entry, ...stashes(repo)];

  const paths = [
    ...new Set([
      ...status.staged.map((c) => c.path),
      ...status.unstaged.map((c) => c.path),
      ...savedUntracked,
    ]),
  ].sort();
  checkoutFiles(run, repo, head.files);
  for (const path of savedUntracked) writeWork(run, path, undefined);
  run.emit({ type: 'stash-saved', message: text, paths });
  if (!quiet) run.out(`Saved working directory and index state ${text}`);
  run.tip({
    en: 'Your changes are saved in the stash and the working directory is clean again. Bring them back later with git stash pop.',
    ka: 'შენი ცვლილებები გადანახვაშია (stash) შენახული, სამუშაო საქაღალდე კი ისევ სუფთაა. მოგვიანებით git stash pop-ით დააბრუნე.',
  });
  return run.done();
}

/** Finds the entry a command names; prints Git's error when there is none. */
function pickEntry(run: Run, repo: GitRepo, name: string | undefined): number | null {
  const list = stashes(repo);
  if (list.length === 0) {
    run.err('No stash entries found.');
    run.tip({
      en: 'The stash is empty. Save changes into it with git stash first.',
      ka: 'გადანახვა (stash) ცარიელია. ჯერ ცვლილებები git stash-ით შეინახე.',
    });
    return null;
  }
  if (name === undefined) return 0;
  const index = parseRef(name);
  if (index === null || index >= list.length) {
    run.err(`error: ${index === null ? name : `stash@{${index}}`} is not a valid reference`);
    run.tip({
      en: 'See the saved entries with git stash list. The newest one is stash@{0}.',
      ka: 'შენახული ჩანაწერები git stash list-ით ნახე. უახლესია stash@{0}.',
    });
    return null;
  }
  return index;
}

function drop(
  run: Run,
  repo: GitRepo,
  index: number,
  typed: boolean,
  quiet: boolean,
  popped = false,
): void {
  const list = stashes(repo);
  const [entry] = list.splice(index, 1);
  if (list.length === 0) delete repo.stash;
  if (!quiet) run.out(`Dropped ${typed ? '' : 'refs/'}stash@{${index}} (${entry!.hash})`);
  // A pop already reported the drop in its `stash-applied` event.
  if (!popped) run.emit({ type: 'stash-dropped', index });
}

function apply(
  run: Run,
  repo: GitRepo,
  name: string | undefined,
  pop: boolean,
  restoreIndex: boolean,
  quiet: boolean,
): ExecResult {
  const index = pickEntry(run, repo, name);
  if (index === null) return run.fail(1);
  const blocked = conflictBlock(run, repo);
  if (blocked) return blocked;
  const entry = stashes(repo)[index]!;
  const head = headCommit(repo)!;
  const ours = head.files;
  const base = repo.commits[entry.base]!.files;

  for (const path of Object.keys(entry.untracked).sort()) {
    if (run.state.worktree[path] !== undefined) {
      run.err(`${path} already exists, no checkout`);
      run.err('error: could not restore untracked files from stash');
      run.tip({
        en: `A file called ${path} is in the way. Move or delete it, then try again.`,
        ka: `${path} ფაილი ხელს უშლის. გადაიტანე ან წაშალე და მერე ისევ სცადე.`,
      });
      return run.fail(1);
    }
  }

  const merged = mergeTrees(repo, base, ours, entry.worktree, {
    ours: 'Updated upstream',
    theirs: 'Stashed changes',
  });
  const { blocked: dirty, untracked } = mergeBlockers(run.state.worktree, ours, merged.work);
  if (dirty.length > 0 || untracked.length > 0) {
    run.err(
      dirty.length > 0
        ? 'error: Your local changes to the following files would be overwritten by merge:'
        : 'error: The following untracked working tree files would be overwritten by merge:',
    );
    for (const path of dirty.length > 0 ? dirty : untracked) run.err(`\t${path}`);
    run.err(
      dirty.length > 0
        ? 'Please commit your changes or stash them before you merge.'
        : 'Please move or remove them before you merge.',
    );
    run.err('Aborting');
    run.lines(longStatus(repo, getStatus(run.state)!));
    if (pop) run.out('The stash entry is kept in case you need it again.');
    run.tip({
      en: 'You changed the same files the stash holds. Commit or restore your changes first, then try again.',
      ka: 'შენ იგივე ფაილები შეცვალე, რომლებიც გადანახვაშია (stash). ჯერ ცვლილებები დაკომიტე ან გააუქმე და მერე ისევ სცადე.',
    });
    return run.fail(1);
  }

  // New files come back staged, changed and deleted files come back unstaged, like in Git.
  const conflicted = Object.keys(merged.conflicts);
  for (const path of Object.keys(merged.work).sort()) {
    const content = merged.work[path];
    writeWork(run, path, content);
    if (merged.conflicts[path] !== undefined) continue;
    if (ours[path] === undefined && content !== undefined) repo.index[path] = merged.index[path]!;
  }
  if (restoreIndex && conflicted.length === 0) {
    for (const change of diffTrees(base, entry.index)) {
      const blob = entry.index[change.path];
      if (blob === undefined) delete repo.index[change.path];
      else repo.index[change.path] = blob;
    }
  }
  for (const [path, blob] of Object.entries(entry.untracked)) {
    writeWork(run, path, repo.blobs[blob]);
  }

  const paths = [...new Set([...Object.keys(merged.work), ...Object.keys(entry.untracked)])].sort();
  if (merged.notes.length > 0) run.out(merged.notes.join('\n'));
  if (conflicted.length > 0) {
    repo.merge = {
      kind: 'stash',
      head: entry.base,
      origHead: head.hash,
      message: '',
      conflicts: merged.conflicts,
      theirs: entry.worktree,
    };
  } else if (Object.keys(merged.work).length === 0) {
    run.out('Already up to date.');
  }
  if (!quiet || conflicted.length > 0) run.lines(longStatus(repo, getStatus(run.state)!));
  run.emit({
    type: 'stash-applied',
    index,
    dropped: pop && conflicted.length === 0,
    paths,
    conflicts: conflicted,
  });
  if (conflicted.length > 0) {
    if (pop) run.out('The stash entry is kept in case you need it again.');
    run.tip({
      en: `The stash and your commits changed the same lines of ${conflicted[0]}. Fix the file, git add it, then remove the entry with git stash drop.`,
      ka: `გადანახულმა ცვლილებებმა (stash) და შენმა კომიტებმა ${conflicted[0]}-ის ერთი და იგივე ხაზები შეცვალეს. გაასწორე ფაილი, მოამზადე git add-ით და მერე ჩანაწერი git stash drop-ით წაშალე.`,
    });
    return run.fail(1);
  }
  if (pop) drop(run, repo, index, name !== undefined, quiet, true);
  return run.done();
}

function show(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let patch = false;
  let name: string | undefined;
  for (const arg of args) {
    if (arg === '-p' || arg === '--patch') patch = true;
    else if (arg === '--stat') patch = false;
    else if (arg.startsWith('-')) {
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    } else name = arg;
  }
  const index = pickEntry(run, repo, name);
  if (index === null) return run.fail(1);
  const entry = stashes(repo)[index]!;
  const before = repo.commits[entry.base]!.files;
  const after = entry.worktree;
  if (!patch) {
    run.lines(statLines(repo, before, after));
    return run.done();
  }
  for (const change of diffTrees(before, after)) {
    const a = before[change.path];
    const b = after[change.path];
    run.lines(
      fileDiff(
        change.path,
        a ? { hash: a, text: repo.blobs[a]! } : null,
        b ? { hash: b, text: repo.blobs[b]! } : null,
      ),
    );
  }
  return run.done();
}

const SUBCOMMANDS = ['push', 'save', 'list', 'show', 'pop', 'apply', 'drop', 'clear'];

export function gitStash(run: Run, repo: GitRepo, args: string[]): ExecResult {
  const [first, ...rest] = args;
  const sub = first === undefined || first.startsWith('-') ? 'push' : first;
  const options = first === undefined || first.startsWith('-') ? args : rest;

  if (!SUBCOMMANDS.includes(sub)) {
    if (sub === 'branch' || sub === 'create' || sub === 'store') {
      return run
        .err(`fatal: HEADstart does not support git stash ${sub} yet`)
        .tip({
          en: 'You can use git stash push, list, show, pop, apply, drop and clear.',
          ka: 'შეგიძლია გამოიყენო git stash push, list, show, pop, apply, drop და clear.',
        })
        .fail(128);
    }
    return run
      .err(
        `fatal: subcommand wasn't specified; 'push' can't be assumed due to unexpected token '${sub}'`,
      )
      .tip({
        en: 'To save your changes, type just git stash. To bring them back, git stash pop.',
        ka: 'ცვლილებების შესანახად უბრალოდ აკრიფე git stash. დასაბრუნებლად კი git stash pop.',
      })
      .fail(128);
  }

  if (sub === 'push' || sub === 'save') {
    let message: string | undefined;
    let untracked = false;
    let quiet = false;
    const words: string[] = [];
    for (let i = 0; i < options.length; i++) {
      const arg = options[i]!;
      if (arg === '-u' || arg === '--include-untracked') untracked = true;
      else if (arg === '-q' || arg === '--quiet') quiet = true;
      else if (sub === 'push' && (arg === '-m' || arg === '--message')) {
        message = options[++i];
        if (message === undefined) return run.err("error: switch `m' requires a value").fail(129);
      } else if (arg.startsWith('-')) {
        return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
      } else words.push(arg);
    }
    if (sub === 'save' && words.length > 0) message = words.join(' ');
    else if (words.length > 0) {
      return run
        .err('fatal: HEADstart stashes all your changes at once')
        .tip({
          en: 'Leave out the file names: git stash saves every change. Name it with -m "message".',
          ka: 'ფაილის სახელები არ მიუთითო: git stash ყველა ცვლილებას ინახავს. სახელი -m "message"-ით დაარქვი.',
        })
        .fail(128);
    }
    return push(run, repo, message, untracked, quiet);
  }

  if (sub === 'list') {
    stashes(repo).forEach((entry, i) => {
      run.out(`stash@{${i}}: ${entry.message}`);
    });
    return run.done();
  }
  if (sub === 'show') return show(run, repo, options);
  if (sub === 'clear') {
    delete repo.stash;
    run.emit({ type: 'stash-dropped', index: null });
    return run.done();
  }

  let restoreIndex = false;
  let quiet = false;
  const names: string[] = [];
  for (const arg of options) {
    if (arg === '--index' && sub !== 'drop') restoreIndex = true;
    else if (arg === '-q' || arg === '--quiet') quiet = true;
    else if (arg.startsWith('-')) {
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    } else names.push(arg);
  }
  if (names.length > 1) {
    return run.err(`error: Too many revisions specified: ${names.join(' ')}`).fail(1);
  }
  if (sub === 'drop') {
    const index = pickEntry(run, repo, names[0]);
    if (index === null) return run.fail(1);
    drop(run, repo, index, names[0] !== undefined, quiet);
    return run.done();
  }
  return apply(run, repo, names[0], sub === 'pop', restoreIndex, quiet);
}
