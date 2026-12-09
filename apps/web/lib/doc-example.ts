import {
  createRepoState,
  type ExecResult,
  execute,
  type Locale,
  type OutputLine,
  type RepoState,
} from '@headstart/engine';
import type { DocExample, ExampleCommand } from '@/docs/types';

export interface ExampleStep {
  command: string;
  output: OutputLine[];
  exitCode: number;
  /** Whether the example says this command should fail. */
  expectFailure: boolean;
}

export interface ExampleRun {
  steps: ExampleStep[];
  /** Setup commands that did not succeed; an example with any is broken. */
  setupErrors: string[];
  state: RepoState;
}

const commandOf = (c: ExampleCommand) => (typeof c === 'string' ? c : c.cmd);

/** Runs an example through the engine, so the docs show exactly what the game prints. */
export function runExample(example: DocExample, locale: Locale): ExampleRun {
  let state = createRepoState({ files: example.files ?? {} });
  const setupErrors: string[] = [];
  const run = (line: string): ExecResult => {
    const result = execute(state, line, { locale });
    state = result.state;
    return result;
  };
  for (const line of example.setup ?? []) {
    if (run(line).exitCode !== 0) setupErrors.push(line);
  }
  const steps = example.commands.map((c) => {
    const command = commandOf(c);
    const { output, exitCode } = run(command);
    return { command, output, exitCode, expectFailure: typeof c !== 'string' };
  });
  return { steps, setupErrors, state };
}
