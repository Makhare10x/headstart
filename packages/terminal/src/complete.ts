import {
  type RepoState,
  SUPPORTED_GIT_COMMANDS,
  SUPPORTED_SHELL_COMMANDS,
} from '@headstart/engine';

/** Possible endings for the word being typed, for Tab completion and the tappable command chips. */
export function completions(state: RepoState, line: string): string[] {
  const words = line.split(/\s+/);
  const current = words[words.length - 1] ?? '';
  const before = words.slice(0, -1);

  let candidates: string[];
  if (before.length === 0) candidates = ['git', ...SUPPORTED_SHELL_COMMANDS];
  else if (before.length === 1 && before[0] === 'git') candidates = SUPPORTED_GIT_COMMANDS;
  else if (before[0] === 'git' && ['switch', 'checkout', 'branch'].includes(before[1] ?? ''))
    candidates = Object.keys(state.git?.branches ?? {}).sort();
  else if (before[0] === 'git' && before[1] === 'rm')
    // `git rm` also takes tracked files already deleted from the folder.
    candidates = [
      ...new Set([...Object.keys(state.git?.index ?? {}), ...Object.keys(state.worktree)]),
    ].sort();
  else candidates = Object.keys(state.worktree).sort();

  return candidates.filter((c) => c.startsWith(current) && c !== current);
}

/** Completes the last word when exactly one candidate fits; otherwise returns the line unchanged. */
export function complete(state: RepoState, line: string): string {
  const options = completions(state, line);
  if (options.length !== 1) return line;
  const words = line.split(/\s+/);
  words[words.length - 1] = options[0]!;
  return `${words.join(' ')} `;
}
