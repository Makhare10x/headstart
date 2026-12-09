import { DEFAULT_BRANCH, PROJECT_DIR, emptyRepo, type Run } from '../core';
import type { ExecResult } from '../types';

export function gitInit(run: Run, args: string[]): ExecResult {
  let branch = DEFAULT_BRANCH;
  let quiet = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '-q' || arg === '--quiet') quiet = true;
    else if (arg === '-b' || arg === '--initial-branch') {
      const name = args[++i];
      if (!name)
        return run.err(`error: option \`${arg.replace(/^-+/, '')}' requires a value`).fail(129);
      branch = name;
    } else if (arg.startsWith('--initial-branch=')) branch = arg.slice('--initial-branch='.length);
    else if (arg.startsWith('-'))
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    else {
      return run
        .err(`fatal: HEADstart can only create a repository in the current folder`)
        .tip('Run git init with no folder name; your project folder is already open.')
        .fail(128);
    }
  }

  const reinitialized = run.state.git !== null;
  if (reinitialized) {
    branch = run.state.git!.head.kind === 'branch' ? run.state.git!.head.name : branch;
    if (!quiet) run.out(`Reinitialized existing Git repository in ${PROJECT_DIR}/.git/`);
    run.tip('This folder was already a repository. Nothing was lost; git init is safe to repeat.');
  } else {
    run.state.git = emptyRepo(branch);
    if (!quiet) run.out(`Initialized empty Git repository in ${PROJECT_DIR}/.git/`);
  }
  run.emit({ type: 'repo-initialized', branch, reinitialized });
  return run.done();
}
