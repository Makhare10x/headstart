import type { CommandDoc } from '../types';
import {
  git,
  gitAdd,
  gitCommit,
  gitDiff,
  gitInit,
  gitLog,
  gitMv,
  gitRestore,
  gitRm,
  gitStatus,
} from './git-basics';
import { gitBranch, gitCheckout, gitMerge, gitSwitch } from './git-branching';
import { gitCherryPick, gitRebase, gitReset, gitRevert, gitStash } from './git-history';
import { cat, clear, echo, help, ls, pwd, rm, touch } from './shell';

/** Every command the HEADstart terminal understands, Git first, in learning order. */
export const commandDocs: CommandDoc[] = [
  git,
  gitInit,
  gitStatus,
  gitAdd,
  gitCommit,
  gitLog,
  gitDiff,
  gitRestore,
  gitRm,
  gitMv,
  gitBranch,
  gitSwitch,
  gitCheckout,
  gitMerge,
  gitReset,
  gitRevert,
  gitRebase,
  gitCherryPick,
  gitStash,
  ls,
  cat,
  echo,
  touch,
  rm,
  pwd,
  clear,
  help,
];
