import { gitAdd } from './commands/git-add';
import { gitCommit } from './commands/git-commit';
import { gitInit } from './commands/git-init';
import { gitLog } from './commands/git-log';
import { gitStatus } from './commands/git-status';
import { cat, clear, echo, ls, pwd, rm, touch } from './commands/shell';
import { cloneState, Run } from './core';
import { tokenize } from './tokenize';
import type { ExecResult, GitRepo, RepoState } from './types';

type GitHandler = (run: Run, repo: GitRepo, args: string[]) => ExecResult;

/** Git commands HEADstart runs today. `init` is handled separately because it needs no repository. */
const GIT_COMMANDS: Record<string, GitHandler> = {
  add: gitAdd,
  commit: gitCommit,
  log: gitLog,
  status: gitStatus,
};

/** Real Git commands that later HEADstart levels will add, so learners get an honest "not yet". */
const PLANNED_GIT_COMMANDS = new Set([
  'bisect',
  'blame',
  'branch',
  'checkout',
  'cherry-pick',
  'clone',
  'config',
  'diff',
  'fetch',
  'merge',
  'mv',
  'pull',
  'push',
  'rebase',
  'reflog',
  'remote',
  'reset',
  'restore',
  'revert',
  'rm',
  'show',
  'stash',
  'switch',
  'tag',
]);

export const SUPPORTED_GIT_COMMANDS = ['init', ...Object.keys(GIT_COMMANDS)].sort();
export const SUPPORTED_SHELL_COMMANDS = [
  'cat',
  'clear',
  'echo',
  'help',
  'ls',
  'pwd',
  'rm',
  'touch',
];

function help(run: Run): ExecResult {
  return run
    .out('HEADstart terminal')
    .out(`Git commands:   ${SUPPORTED_GIT_COMMANDS.map((c) => `git ${c}`).join(', ')}`)
    .out(`Shell commands: ${SUPPORTED_SHELL_COMMANDS.join(', ')}`)
    .out('Create a file:  echo "Hello" > hello.txt')
    .done();
}

function git(run: Run, args: string[]): ExecResult {
  const [sub, ...rest] = args;
  if (sub === undefined || sub === '--help' || sub === 'help') {
    run.out('usage: git <command> [<args>]');
    run.out('');
    run.out(`Commands you can use here: ${SUPPORTED_GIT_COMMANDS.join(', ')}`);
    return run.done(sub === undefined ? 1 : 0);
  }
  if (sub === '--version' || sub === 'version')
    return run.out('git version 2.47.0 (HEADstart)').done();
  if (sub === 'init') return gitInit(run, rest);

  const handler = GIT_COMMANDS[sub];
  if (!handler) {
    if (PLANNED_GIT_COMMANDS.has(sub)) {
      return run
        .err(`git: '${sub}' is a real Git command, but HEADstart does not support it yet.`)
        .tip(
          `It arrives in a later level. For now you can use: ${SUPPORTED_GIT_COMMANDS.join(', ')}.`,
        )
        .fail(1);
    }
    return run
      .err(`git: '${sub}' is not a git command. See 'git --help'.`)
      .tip('Check the spelling. Type help to see every command you can use.')
      .fail(1);
  }

  const repo = run.state.git;
  if (!repo) {
    return run
      .err('fatal: not a git repository (or any of the parent directories): .git')
      .tip('This folder is not a repository yet. Run git init first.')
      .fail(128);
  }
  return handler(run, repo, rest);
}

/**
 * Runs one line typed in the terminal against `state`.
 *
 * Never mutates `state`; the returned `state` is a new object. Failed commands that would
 * leave a half-finished change return the original state instead.
 */
export function execute(state: RepoState, input: string): ExecResult {
  const run = new Run(cloneState(state));
  const line = input.trim();
  if (line === '') return run.done();

  const parsed = tokenize(line);
  if (!parsed.ok) {
    run.err(`bash: ${parsed.error}`);
    run.tip('Every opening quote needs a closing quote, like "my message".');
    return { ...run.fail(2), state };
  }
  const tokens = parsed.tokens;
  const command = tokens[0]?.value ?? '';
  const hasRedirect = tokens.some((t) => !t.quoted && (t.value === '>' || t.value === '>>'));
  if (hasRedirect && command !== 'echo') {
    run.err(`bash: HEADstart only supports > with echo`);
    run.tip('Create or change a file with echo, like: echo "Hello" > hello.txt');
    return { ...run.fail(2), state };
  }
  const args = tokens.slice(1).map((t) => t.value);

  let result: ExecResult;
  switch (command) {
    case 'git':
      result = git(run, args);
      break;
    case 'echo':
      result = echo(run, tokens.slice(1));
      break;
    case 'touch':
      result = touch(run, args);
      break;
    case 'cat':
      result = cat(run, args);
      break;
    case 'ls':
      result = ls(run, args);
      break;
    case 'rm':
      result = rm(run, args);
      break;
    case 'pwd':
      result = pwd(run);
      break;
    case 'clear':
      result = clear(run);
      break;
    case 'help':
      result = help(run);
      break;
    case 'cd':
      result = run
        .err('cd: HEADstart keeps you inside the project folder')
        .tip('Use paths instead, like cat src/app.js')
        .fail(1);
      break;
    case 'mkdir':
      result = run
        .err('mkdir: folders appear by themselves in HEADstart')
        .tip(
          'Create a file inside the folder, like touch src/app.js. Git never tracks empty folders anyway.',
        )
        .fail(1);
      break;
    default:
      result = run
        .err(`bash: ${command}: command not found`)
        .tip('Type help to see every command you can use.')
        .fail(127);
  }
  return result;
}
