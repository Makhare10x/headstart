import { gitAdd } from './commands/git-add';
import { gitBranch } from './commands/git-branch';
import { gitCommit } from './commands/git-commit';
import { gitDiff } from './commands/git-diff';
import { gitInit } from './commands/git-init';
import { gitLog } from './commands/git-log';
import { gitMerge } from './commands/git-merge';
import { gitMv } from './commands/git-mv';
import { gitCherryPick, gitRevert } from './commands/git-pick';
import { gitRebase } from './commands/git-rebase';
import { gitReset } from './commands/git-reset';
import { gitRestore } from './commands/git-restore';
import { gitRm } from './commands/git-rm';
import { gitStash } from './commands/git-stash';
import { gitStatus } from './commands/git-status';
import { gitCheckout, gitSwitch } from './commands/git-switch';
import { cat, clear, echo, ls, pwd, rm, touch } from './commands/shell';
import { cloneState, Run } from './core';
import { tokenize } from './tokenize';
import type { ExecResult, ExecuteOptions, GitRepo, RepoState } from './types';

type GitHandler = (run: Run, repo: GitRepo, args: string[]) => ExecResult;

/** Git commands HEADstart runs today. `init` is handled separately because it needs no repository. */
const GIT_COMMANDS: Record<string, GitHandler> = {
  add: gitAdd,
  branch: gitBranch,
  checkout: gitCheckout,
  'cherry-pick': gitCherryPick,
  commit: gitCommit,
  diff: gitDiff,
  log: gitLog,
  merge: gitMerge,
  mv: gitMv,
  rebase: gitRebase,
  reset: gitReset,
  restore: gitRestore,
  revert: gitRevert,
  rm: gitRm,
  stash: gitStash,
  status: gitStatus,
  switch: gitSwitch,
};

/** Real Git commands that later HEADstart levels will add, so learners get an honest "not yet". */
const PLANNED_GIT_COMMANDS = new Set([
  'bisect',
  'blame',
  'clone',
  'config',
  'fetch',
  'pull',
  'push',
  'reflog',
  'remote',
  'show',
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

const HELP = {
  en: {
    title: 'HEADstart terminal',
    git: 'Git commands:  ',
    shell: 'Shell commands:',
    file: 'Create a file: ',
  },
  ka: {
    title: 'HEADstart-ის ტერმინალი',
    git: 'Git ბრძანებები:',
    shell: 'სხვა ბრძანებები:',
    file: 'ფაილის შექმნა:',
  },
};

function help(run: Run): ExecResult {
  const t = HELP[run.locale];
  return run
    .out(t.title)
    .out(`${t.git} ${SUPPORTED_GIT_COMMANDS.map((c) => `git ${c}`).join(', ')}`)
    .out(`${t.shell} ${SUPPORTED_SHELL_COMMANDS.join(', ')}`)
    .out(`${t.file} echo "Hello" > hello.txt`)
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
        .tip({
          en: `It arrives in a later level. For now you can use: ${SUPPORTED_GIT_COMMANDS.join(', ')}.`,
          ka: `ის მომდევნო დონეებში გამოჩნდება. ჯერჯერობით შეგიძლია გამოიყენო: ${SUPPORTED_GIT_COMMANDS.join(', ')}.`,
        })
        .fail(1);
    }
    return run
      .err(`git: '${sub}' is not a git command. See 'git --help'.`)
      .tip({
        en: 'Check the spelling. Type help to see every command you can use.',
        ka: 'შეამოწმე მართლწერა. ყველა ხელმისაწვდომი ბრძანების სანახავად აკრიფე help.',
      })
      .fail(1);
  }

  const repo = run.state.git;
  if (!repo) {
    return run
      .err('fatal: not a git repository (or any of the parent directories): .git')
      .tip({
        en: 'This folder is not a repository yet. Run git init first.',
        ka: 'ეს საქაღალდე ჯერ არ არის რეპოზიტორი. ჯერ გაუშვი git init.',
      })
      .fail(128);
  }
  return handler(run, repo, rest);
}

/**
 * Runs one line typed in the terminal against `state`.
 *
 * Never mutates `state`; the returned `state` is a new object. `options.locale` picks the
 * language of HEADstart's tips; Git's own output stays English, as in a real terminal. Failed commands that would
 * leave a half-finished change return the original state instead.
 */
export function execute(state: RepoState, input: string, options: ExecuteOptions = {}): ExecResult {
  const run = new Run(cloneState(state), options.locale);
  const line = input.trim();
  if (line === '') return run.done();

  const parsed = tokenize(line);
  if (!parsed.ok) {
    run.err(`bash: ${parsed.error}`);
    run.tip({
      en: 'Every opening quote needs a closing quote, like "my message".',
      ka: 'ყოველ გამხსნელ ბრჭყალს დამხურავი სჭირდება, მაგალითად: "my message".',
    });
    return { ...run.fail(2), state };
  }
  const tokens = parsed.tokens;
  const command = tokens[0]?.value ?? '';
  const hasRedirect = tokens.some((t) => !t.quoted && (t.value === '>' || t.value === '>>'));
  if (hasRedirect && command !== 'echo') {
    run.err(`bash: HEADstart only supports > with echo`);
    run.tip({
      en: 'Create or change a file with echo, like: echo "Hello" > hello.txt',
      ka: 'ფაილი echo-თი შექმენი ან შეცვალე, მაგალითად: echo "Hello" > hello.txt',
    });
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
        .tip({
          en: 'Use paths instead, like cat src/app.js',
          ka: 'ამის ნაცვლად გზა მიუთითე, მაგალითად: cat src/app.js',
        })
        .fail(1);
      break;
    case 'mkdir':
      result = run
        .err('mkdir: folders appear by themselves in HEADstart')
        .tip({
          en: 'Create a file inside the folder, like touch src/app.js. Git never tracks empty folders anyway.',
          ka: 'შექმენი ფაილი საქაღალდის შიგნით, მაგალითად: touch src/app.js. Git ცარიელ საქაღალდეებს მაინც არასდროს აკვირდება.',
        })
        .fail(1);
      break;
    default:
      result = run
        .err(`bash: ${command}: command not found`)
        .tip({
          en: 'Type help to see every command you can use.',
          ka: 'ყველა ხელმისაწვდომი ბრძანების სანახავად აკრიფე help.',
        })
        .fail(127);
  }
  return result;
}
