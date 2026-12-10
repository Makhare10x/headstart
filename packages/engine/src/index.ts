export { decorations, reachableCommits } from './commands/git-log';
export { mergeBase } from './commands/git-merge';
export {
  type CreateStateOptions,
  createRepoState,
  DEFAULT_BRANCH,
  DEFAULT_CLOCK,
  DEFAULT_USER,
  diffTrees,
  formatGitDate,
  hashBlob,
  headCommit,
  PROJECT_DIR,
  shortHash,
  type TreeChange,
} from './core';
export { execute, SUPPORTED_GIT_COMMANDS, SUPPORTED_SHELL_COMMANDS } from './execute';
export { hasConflictMarkers, merge3 } from './merge3';
export { getStatus, isClean, type RepoStatus } from './status';
export { type Token, type TokenizeResult, tokenize } from './tokenize';
export type * from './types';
