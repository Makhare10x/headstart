import {
  buildCommit,
  diffTrees,
  hashBlob,
  headCommit,
  paint,
  type Run,
  resolveRevision,
  shortHash,
} from '../core';
import { changeSummary, countLineChanges, diffStat } from '../diff';
import { merge3 } from '../merge3';
import type { ConflictKind, ExecResult, GitRepo, Hash, StyledLine, TreeMap } from '../types';
import { gitCommit, unmergedError } from './git-commit';
import { reachableCommits } from './git-log';
import { overwriteBlockers } from './git-switch';

/** Every commit `hash` can reach, itself included. */
function ancestors(repo: GitRepo, hash: Hash): Set<Hash> {
  return new Set(reachableCommits(repo, [hash]).map((c) => c.hash));
}

/**
 * The best common ancestor of two commits: one both can reach that is not an ancestor of
 * another such commit. With several (a criss-cross history) the newest wins; real Git merges
 * them first, which gives the same result in every history HEADstart's levels build.
 */
export function mergeBase(repo: GitRepo, a: Hash, b: Hash): Hash | null {
  const fromA = ancestors(repo, a);
  const common = [...ancestors(repo, b)].filter((h) => fromA.has(h));
  const best = common.filter(
    (h) => !common.some((other) => other !== h && ancestors(repo, other).has(h)),
  );
  best.sort((x, y) => repo.commits[y]!.committedAt - repo.commits[x]!.committedAt);
  return best[0] ?? null;
}

/** The `--stat` block and summary line Git prints after a merge, for changes `before` → `after`. */
function statLines(repo: GitRepo, before: TreeMap, after: TreeMap): StyledLine[] {
  const changes = diffTrees(before, after);
  const entries = changes.map((c) => ({
    path: c.path,
    ...countLineChanges(
      c.change === 'added' ? '' : repo.blobs[before[c.path]!]!,
      c.change === 'deleted' ? '' : repo.blobs[after[c.path]!]!,
    ),
  }));
  const lines: StyledLine[] = diffStat(entries).map((row) => [
    { text: row.text },
    paint(row.plus, 'green'),
    paint(row.minus, 'red'),
  ]);
  const total = entries.reduce(
    (sum, e) => ({
      insertions: sum.insertions + e.insertions,
      deletions: sum.deletions + e.deletions,
    }),
    { insertions: 0, deletions: 0 },
  );
  lines.push(changeSummary(changes.length, total));
  for (const c of changes) {
    if (c.change === 'added') lines.push(` create mode 100644 ${c.path}`);
    if (c.change === 'deleted') lines.push(` delete mode 100644 ${c.path}`);
  }
  // Empty spans would make a plain line look coloured, so drop them.
  return lines.map((line) =>
    typeof line === 'string' ? line : line.filter((span) => span.text !== ''),
  );
}

/** The default merge message, as Git writes it into `MERGE_MSG`. */
function mergeMessage(repo: GitRepo, name: string): string {
  const what = repo.branches[name] !== undefined ? `branch '${name}'` : `commit '${name}'`;
  const current = repo.head.kind === 'branch' ? repo.head.name : 'HEAD';
  const into = current === 'main' || current === 'master' ? '' : ` into ${current}`;
  return `Merge ${what}${into}`;
}

/** Writes a file into the working directory, or removes it, and reports it to the visualizer. */
function writeWork(run: Run, path: string, content: string | undefined): void {
  const current = run.state.worktree[path];
  if (content === undefined) {
    if (current === undefined) return;
    delete run.state.worktree[path];
    run.emit({ type: 'file-deleted', path });
    return;
  }
  if (current === content) return;
  run.state.worktree[path] = content;
  run.emit({ type: 'file-written', path, created: current === undefined });
}

/** Moves the current branch (or a detached HEAD) to `to`. */
function moveHead(run: Run, repo: GitRepo, from: Hash, to: Hash, reflog: string): void {
  const ref = repo.head.kind === 'branch' ? `refs/heads/${repo.head.name}` : 'HEAD';
  if (repo.head.kind === 'branch') repo.branches[repo.head.name] = to;
  else repo.head = { kind: 'detached', hash: to };
  repo.reflog.push({ from, to, message: reflog });
  run.emit({ type: 'ref-moved', ref, from, to });
}

function localChangesError(run: Run, paths: string[], untracked: boolean): void {
  if (untracked) {
    run.err('error: The following untracked working tree files would be overwritten by merge:');
    for (const path of paths) run.err(`\t${path}`);
    run.err('Please move or remove them before you merge.');
    run.err('Aborting');
    run.tip({
      en: 'The branch you are merging has a file with the same name as one of yours. Rename or delete yours first.',
      ka: 'ბრანჩში, რომელსაც აერთიანებ, შენი ერთ-ერთი ფაილის სახელის ფაილია. ჯერ შენს ფაილს სახელი გადაარქვი ან წაშალე.',
    });
    return;
  }
  run.err('error: Your local changes to the following files would be overwritten by merge:');
  for (const path of paths) run.err(`\t${path}`);
  run.err('Please commit your changes or stash them before you merge.');
  run.err('Aborting');
  run.tip({
    en: 'Commit your changes first (git add, then git commit), or throw them away with git restore, then merge again.',
    ka: 'ჯერ დაკომიტე ცვლილებები (git add, შემდეგ git commit) ან git restore-ით გააუქმე და მერე ისევ სცადე გაერთიანება.',
  });
}

function fastForward(run: Run, repo: GitRepo, from: Hash, to: Hash, name: string): ExecResult {
  const current = repo.commits[from]!.files;
  const wanted = repo.commits[to]!.files;
  const changed = diffTrees(current, wanted).map((c) => c.path);
  run.out(`Updating ${shortHash(from)}..${shortHash(to)}`);
  const { blocked, untracked } = overwriteBlockers(
    run.state.worktree,
    repo,
    current,
    wanted,
    changed,
  );
  if (blocked.length > 0 || untracked.length > 0) {
    localChangesError(run, blocked.length > 0 ? blocked : untracked, blocked.length === 0);
    return run.fail(1);
  }

  for (const path of changed) {
    const blob = wanted[path];
    if (blob === undefined) delete repo.index[path];
    else repo.index[path] = blob;
    writeWork(run, path, blob === undefined ? undefined : repo.blobs[blob]);
  }
  moveHead(run, repo, from, to, `merge ${name}: Fast-forward`);
  run.emit({
    type: 'merge-fast-forward',
    branch: repo.head.kind === 'branch' ? repo.head.name : null,
    from,
    to,
    merged: name,
  });
  run.out('Fast-forward');
  run.lines(statLines(repo, current, wanted));
  run.tip({
    en: `Your branch had no new commits of its own, so Git simply moved it forward to ${shortHash(to)}. No merge commit was needed.`,
    ka: `შენს ბრანჩზე საკუთარი ახალი კომიტები არ იყო, ამიტომ Git-მა ის უბრალოდ წინ, ${shortHash(to)}-მდე გადაწია. გაერთიანების კომიტი საჭირო არ გახდა.`,
  });
  return run.done();
}

const STRATEGY_FAILED = 'Merge with strategy ort failed.';

function threeWay(
  run: Run,
  repo: GitRepo,
  head: Hash,
  theirs: Hash,
  base: Hash | null,
  name: string,
  message: string,
): ExecResult {
  const ours = repo.commits[head]!.files;
  const other = repo.commits[theirs]!.files;
  const ancestor = base ? repo.commits[base]!.files : {};

  // A 3-way merge needs a staging area that matches HEAD.
  const staged = diffTrees(ours, repo.index).map((c) => c.path);
  if (staged.length > 0) {
    run.err('error: Your local changes to the following files would be overwritten by merge:');
    for (const path of staged) run.err(`  ${path}`);
    run.err(STRATEGY_FAILED);
    run.tip({
      en: 'You have staged changes. Commit them first, or unstage them with git restore --staged, then merge again.',
      ka: 'მომზადებული ცვლილებები გაქვს. ჯერ დაკომიტე ან git restore --staged-ით მოხსენი და მერე ისევ სცადე გაერთიანება.',
    });
    return run.fail(2);
  }

  const read = (blob: Hash | undefined) => (blob === undefined ? '' : repo.blobs[blob]!);
  const paths = [...new Set([...Object.keys(ours), ...Object.keys(other)])].sort();
  const notes: string[] = [];
  const conflicts: Record<string, ConflictKind> = {};
  const index: TreeMap = { ...ours };
  const work: Record<string, string | undefined> = {};

  for (const path of paths) {
    const o = ours[path];
    const t = other[path];
    const b = ancestor[path];
    if (o === t || t === b) continue;
    if (o === b) {
      if (t === undefined) delete index[path];
      else index[path] = t;
      work[path] = t === undefined ? undefined : read(t);
      continue;
    }
    if (o === undefined || t === undefined) {
      const [gone, kept] = o === undefined ? ['HEAD', name] : [name, 'HEAD'];
      notes.push(
        `CONFLICT (modify/delete): ${path} deleted in ${gone} and modified in ${kept}.  Version ${kept} of ${path} left in tree.`,
      );
      conflicts[path] = o === undefined ? 'deleted-by-us' : 'deleted-by-them';
      work[path] = read(o ?? t);
      continue;
    }
    notes.push(`Auto-merging ${path}`);
    const merged = merge3(read(b), read(o), read(t), { ours: 'HEAD', theirs: name });
    if (merged.conflicts === 0) {
      const blob = hashBlob(merged.text);
      repo.blobs[blob] = merged.text;
      index[path] = blob;
      work[path] = merged.text;
      continue;
    }
    const kind = b === undefined ? 'add/add' : 'content';
    notes.push(`CONFLICT (${kind}): Merge conflict in ${path}`);
    conflicts[path] = b === undefined ? 'both-added' : 'both-modified';
    work[path] = merged.text;
  }

  // Local changes to any file the merge writes would be lost, so stop before touching anything.
  const written = Object.keys(work);
  const blocked: string[] = [];
  const untracked: string[] = [];
  for (const path of written) {
    const inWork = run.state.worktree[path];
    if (ours[path] === undefined) {
      if (inWork !== undefined && inWork !== work[path]) untracked.push(path);
    } else if (inWork === undefined || hashBlob(inWork) !== ours[path]) {
      if (inWork !== work[path]) blocked.push(path);
    }
  }
  if (blocked.length > 0 || untracked.length > 0) {
    localChangesError(run, blocked.length > 0 ? blocked : untracked, blocked.length === 0);
    run.err(STRATEGY_FAILED);
    return run.fail(2);
  }

  repo.index = index;
  for (const path of written) writeWork(run, path, work[path]);
  if (notes.length > 0) run.out(notes.join('\n'));

  const conflicted = Object.keys(conflicts);
  if (conflicted.length > 0) {
    repo.merge = { head: theirs, origHead: head, message, conflicts };
    run.out('Automatic merge failed; fix conflicts and then commit the result.');
    run.emit({ type: 'merge-conflict', paths: conflicted, merged: name, hash: theirs });
    run.tip({
      en: `Both branches changed the same lines, so Git needs you to choose. Open ${conflicted[0]}, keep the text you want and delete the <<<<<<<, ======= and >>>>>>> lines. Then git add it and git commit. Changed your mind? git merge --abort.`,
      ka: `ორივე ბრანჩმა ერთი და იგივე ხაზები შეცვალა, ამიტომ არჩევანი შენ უნდა გააკეთო. გახსენი ${conflicted[0]}, დატოვე სასურველი ტექსტი და წაშალე <<<<<<<, ======= და >>>>>>> ხაზები. მერე გაუშვი git add და git commit. გადაიფიქრე? git merge --abort.`,
    });
    return run.fail(1);
  }

  const now = run.state.clock;
  run.state.clock += 60;
  const commit = buildCommit({
    files: { ...repo.index },
    parents: [head, theirs],
    message,
    author: run.state.user,
    authoredAt: now,
    committedAt: now,
  });
  repo.commits[commit.hash] = commit;
  run.emit({
    type: 'commit-created',
    hash: commit.hash,
    parents: commit.parents,
    message,
    changes: diffTrees(ours, commit.files),
  });
  moveHead(run, repo, head, commit.hash, `merge ${name}: Merge made by the 'ort' strategy.`);
  run.out("Merge made by the 'ort' strategy.");
  run.lines(statLines(repo, ours, commit.files));
  run.tip({
    en: `Both branches had new commits, so Git made merge commit ${shortHash(commit.hash)} with two parents.`,
    ka: `ორივე ბრანჩზე ახალი კომიტები იყო, ამიტომ Git-მა შექმნა გაერთიანების კომიტი ${shortHash(commit.hash)} ორი მშობლით.`,
  });
  return run.done();
}

/** `git merge --abort`: back to `ORIG_HEAD`, keeping local changes the merge did not touch. */
function abort(run: Run, repo: GitRepo): ExecResult {
  const merge = repo.merge;
  if (!merge) {
    return run
      .err('fatal: There is no merge to abort (MERGE_HEAD missing).')
      .tip({
        en: 'No merge is waiting to be finished, so there is nothing to abort.',
        ka: 'დაუსრულებელი გაერთიანება არ არის, ამიტომ გასაუქმებელიც არაფერია.',
      })
      .fail(128);
  }
  const orig = repo.commits[merge.origHead]!.files;
  const paths = new Set([...Object.keys(repo.index), ...Object.keys(orig)]);
  for (const path of Object.keys(merge.conflicts)) paths.add(path);
  for (const path of [...paths].sort()) {
    if (repo.index[path] === orig[path] && merge.conflicts[path] === undefined) continue;
    writeWork(run, path, orig[path] === undefined ? undefined : repo.blobs[orig[path]]);
  }
  repo.index = { ...orig };
  delete repo.merge;
  run.emit({ type: 'merge-aborted', hash: merge.origHead });
  return run.done();
}

export function gitMerge(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let mode: 'merge' | 'abort' | 'continue' = 'merge';
  let ff: 'allow' | 'never' | 'only' = 'allow';
  let message: string | undefined;
  const names: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--abort') mode = 'abort';
    else if (arg === '--continue') mode = 'continue';
    else if (arg === '--no-ff') ff = 'never';
    else if (arg === '--ff-only') ff = 'only';
    else if (arg === '--ff') ff = 'allow';
    else if (arg === '-m' || arg === '--message') {
      message = args[++i];
      if (message === undefined) {
        return run.err(`error: switch \`m' requires a value`).fail(129);
      }
    } else if (arg.startsWith('--message=')) message = arg.slice('--message='.length);
    else if (arg.startsWith('-m') && arg.length > 2) message = arg.slice(2);
    else if (arg.startsWith('-')) {
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    } else names.push(arg);
  }

  if (mode === 'abort') return abort(run, repo);
  if (mode === 'continue') {
    if (!repo.merge) {
      return run.err('fatal: There is no merge in progress (MERGE_HEAD missing).').fail(128);
    }
    return gitCommit(run, repo, []);
  }

  if (repo.merge) {
    if (Object.keys(repo.merge.conflicts).length > 0) {
      unmergedError(run, repo, 'Merging');
      run.tip({
        en: 'Finish this merge first: fix the conflicts, git add the files and git commit. Or undo it with git merge --abort.',
        ka: 'ჯერ ეს გაერთიანება დაასრულე: გაასწორე კონფლიქტები, ფაილები git add-ით მოამზადე და გაუშვი git commit. ან გააუქმე git merge --abort-ით.',
      });
      return run.fail(128);
    }
    return run
      .err('fatal: You have not concluded your merge (MERGE_HEAD exists).')
      .err('Please, commit your changes before you merge.')
      .tip({
        en: 'All conflicts are fixed. Run git commit to finish the merge.',
        ka: 'ყველა კონფლიქტი გასწორებულია. გაერთიანების დასასრულებლად გაუშვი git commit.',
      })
      .fail(128);
  }

  if (names.length === 0) {
    return run
      .err('fatal: No remote for the current branch.')
      .tip({
        en: 'Name the branch to merge into the one you are on, like git merge feature.',
        ka: 'მიუთითე ბრანჩი, რომელიც მიმდინარე ბრანჩს უნდა შეუერთდეს, მაგალითად: git merge feature.',
      })
      .fail(128);
  }
  if (names.length > 1) {
    return run
      .err('fatal: HEADstart merges one branch at a time')
      .tip({
        en: `Merge them one by one: git merge ${names[0]}, then git merge ${names[1]}.`,
        ka: `გააერთიანე სათითაოდ: git merge ${names[0]}, მერე git merge ${names[1]}.`,
      })
      .fail(128);
  }
  const name = names[0]!;
  const head = headCommit(repo);
  const theirs = resolveRevision(repo, name);
  if (!theirs) {
    return run
      .err(`merge: ${name} - not something we can merge`)
      .tip({
        en: `There is no branch or commit called ${name}. See your branches with git branch.`,
        ka: `ბრანჩი ან კომიტი სახელით ${name} არ არსებობს. ბრანჩები git branch-ით ნახე.`,
      })
      .fail(1);
  }
  if (!head) {
    return run
      .err('fatal: HEADstart needs a commit on this branch before it can merge')
      .tip({
        en: 'Make a first commit, or switch to the branch you want to merge.',
        ka: 'გააკეთე პირველი კომიტი ან გადადი იმ ბრანჩზე, რომლის გაერთიანებაც გინდა.',
      })
      .fail(128);
  }

  const base = mergeBase(repo, head.hash, theirs);
  if (base === theirs) {
    run.out('Already up to date.');
    run.tip({
      en: `Every commit of ${name} is already part of your branch. Nothing to merge.`,
      ka: `${name}-ის ყველა კომიტი უკვე შენს ბრანჩშია. გასაერთიანებელი არაფერია.`,
    });
    return run.done();
  }
  if (base === head.hash && ff !== 'never') return fastForward(run, repo, head.hash, theirs, name);
  if (ff === 'only') {
    run.err(
      [
        "hint: Diverging branches can't be fast-forwarded, you need to either:",
        'hint:',
        'hint: \tgit merge --no-ff',
        'hint:',
        'hint: or:',
        'hint:',
        'hint: \tgit rebase',
        'hint:',
        'hint: Disable this message with "git config set advice.diverging false"',
        'fatal: Not possible to fast-forward, aborting.',
      ].join('\n'),
    );
    run.tip({
      en: 'Both branches have commits the other lacks, so Git cannot just move yours forward. Drop --ff-only to make a merge commit.',
      ka: 'ორივე ბრანჩს აქვს კომიტები, რომლებიც მეორეს არ აქვს, ამიტომ Git შენს ბრანჩს უბრალოდ წინ ვერ გადაწევს. გაერთიანების კომიტისთვის --ff-only მოაშორე.',
    });
    return run.fail(128);
  }
  return threeWay(run, repo, head.hash, theirs, base, name, message ?? mergeMessage(repo, name));
}
