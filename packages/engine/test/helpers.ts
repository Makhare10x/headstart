import { createRepoState, type ExecResult, execute, type RepoState } from '../src/index';

/** Runs commands one after another and returns the final result. Throws if any command fails. */
export function runAll(lines: string[], state: RepoState = createRepoState()): ExecResult {
  let result: ExecResult = { state, output: [], events: [], exitCode: 0 };
  for (const line of lines) {
    result = execute(result.state, line);
    if (result.exitCode !== 0) {
      throw new Error(`"${line}" failed (${result.exitCode}):\n${text(result)}`);
    }
  }
  return result;
}

/** All output lines (out, err and tip) as one string. */
export const text = (result: ExecResult): string => result.output.map((l) => l.text).join('\n');

/** Only the lines a real Git or shell would print, without HEADstart tips. */
export const gitText = (result: ExecResult): string =>
  result.output
    .filter((l) => l.kind !== 'tip')
    .map((l) => l.text)
    .join('\n');

export const tips = (result: ExecResult): string[] =>
  result.output.filter((l) => l.kind === 'tip').map((l) => l.text);
