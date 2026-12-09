import { matchesPathspec, normalizePath, PROJECT_DIR, type Run } from '../core';
import type { Token } from '../tokenize';
import type { ExecResult } from '../types';

const isDir = (files: Record<string, string>, path: string) =>
  path === '' || Object.keys(files).some((f) => f.startsWith(`${path}/`));

/** Returns why a file cannot be written at `path`, or `null` if it can. */
function writeProblem(files: Record<string, string>, path: string): string | null {
  if (path === '' || isDir(files, path)) return 'Is a directory';
  const parts = path.split('/');
  for (let i = 1; i < parts.length; i++) {
    if (files[parts.slice(0, i).join('/')] !== undefined) return 'Not a directory';
  }
  return null;
}

function writeFile(run: Run, path: string, content: string): void {
  const created = run.state.worktree[path] === undefined;
  run.state.worktree[path] = content;
  run.emit({ type: 'file-written', path, created });
}

export function echo(run: Run, tokens: Token[]): ExecResult {
  const redirectAt = tokens.findIndex((t) => !t.quoted && (t.value === '>' || t.value === '>>'));
  const words = (redirectAt === -1 ? tokens : tokens.slice(0, redirectAt)).map((t) => t.value);
  const text = `${words.join(' ')}\n`;
  if (redirectAt === -1) return run.out(words.join(' ')).done();

  const target = tokens[redirectAt + 1];
  if (!target || (!target.quoted && (target.value === '>' || target.value === '>>'))) {
    return run.err("bash: syntax error near unexpected token `newline'").fail(2);
  }
  if (tokens.length > redirectAt + 2) {
    return run
      .err('bash: HEADstart supports one redirect at the end of the line')
      .tip({
        en: 'Write it like this: echo "some text" > file.txt',
        ka: 'დაწერე ასე: echo "some text" > file.txt',
      })
      .fail(2);
  }
  const path = normalizePath(target.value);
  if (path === null) return run.err(`bash: ${target.value}: Permission denied`).fail(1);
  const problem = writeProblem(run.state.worktree, path);
  if (problem) return run.err(`bash: ${target.value}: ${problem}`).fail(1);

  const append = tokens[redirectAt]!.value === '>>';
  writeFile(run, path, append ? (run.state.worktree[path] ?? '') + text : text);
  return run.done();
}

export function touch(run: Run, args: string[]): ExecResult {
  if (args.length === 0) return run.err('touch: missing file operand').fail(1);
  let code = 0;
  for (const arg of args) {
    const path = normalizePath(arg);
    if (path === null) {
      run.err(`touch: cannot touch '${arg}': Permission denied`);
      code = 1;
      continue;
    }
    if (run.state.worktree[path] !== undefined || isDir(run.state.worktree, path)) continue;
    const problem = writeProblem(run.state.worktree, path);
    if (problem) {
      run.err(`touch: cannot touch '${arg}': ${problem}`);
      code = 1;
      continue;
    }
    writeFile(run, path, '');
  }
  return run.done(code);
}

export function cat(run: Run, args: string[]): ExecResult {
  if (args.length === 0) {
    return run
      .err('cat: missing file operand')
      .tip({
        en: 'Name a file to show, like cat notes.txt',
        ka: 'მიუთითე ფაილი, რომლის ნახვაც გინდა, მაგალითად: cat notes.txt',
      })
      .fail(1);
  }
  let code = 0;
  for (const arg of args) {
    const path = normalizePath(arg);
    const content = path === null ? undefined : run.state.worktree[path];
    if (content !== undefined) {
      const body = content.endsWith('\n') ? content.slice(0, -1) : content;
      if (content !== '') run.out(body);
    } else if (path !== null && isDir(run.state.worktree, path)) {
      run.err(`cat: ${arg}: Is a directory`);
      code = 1;
    } else {
      run.err(`cat: ${arg}: No such file or directory`);
      code = 1;
    }
  }
  return run.done(code);
}

export function ls(run: Run, args: string[]): ExecResult {
  let showAll = false;
  const targets: string[] = [];
  for (const arg of args) {
    if (arg === '-a' || arg === '-la' || arg === '-al' || arg === '-A') showAll = true;
    else if (arg === '-l') continue;
    else if (arg.startsWith('-')) return run.err(`ls: invalid option -- '${arg.slice(1)}'`).fail(2);
    else targets.push(arg);
  }
  if (targets.length === 0) targets.push('.');

  let code = 0;
  for (const target of targets) {
    const path = normalizePath(target);
    if (path !== null && run.state.worktree[path] !== undefined) {
      run.out(target);
      continue;
    }
    if (path === null || !isDir(run.state.worktree, path)) {
      run.err(`ls: cannot access '${target}': No such file or directory`);
      code = 2;
      continue;
    }
    const entries = new Set<string>();
    for (const file of Object.keys(run.state.worktree)) {
      if (!matchesPathspec(file, path) || file === path) continue;
      const rest = path === '' ? file : file.slice(path.length + 1);
      const [first, ...more] = rest.split('/');
      entries.add(more.length > 0 ? `${first}/` : first!);
    }
    if (showAll && path === '' && run.state.git) entries.add('.git/');
    const sorted = [...entries].sort((a, b) =>
      a.replace(/^\./, '').localeCompare(b.replace(/^\./, '')),
    );
    if (targets.length > 1) run.out(`${target}:`);
    if (sorted.length > 0) run.out(sorted.join('  '));
  }
  return run.done(code);
}

export function rm(run: Run, args: string[]): ExecResult {
  let recursive = false;
  let force = false;
  const targets: string[] = [];
  for (const arg of args) {
    if (/^-[rRf]+$/.test(arg)) {
      if (/[rR]/.test(arg)) recursive = true;
      if (arg.includes('f')) force = true;
    } else if (arg.startsWith('-'))
      return run.err(`rm: invalid option -- '${arg.slice(1)}'`).fail(1);
    else targets.push(arg);
  }
  if (targets.length === 0) return run.err('rm: missing operand').fail(1);

  let code = 0;
  for (const target of targets) {
    const path = normalizePath(target);
    if (path === '' || path === null) {
      run.err(`rm: refusing to remove '.' or '..' directory: skipping '${target}'`);
      code = 1;
      continue;
    }
    if (path === '.git' || path.startsWith('.git/')) {
      run.err(`rm: cannot remove '${target}': HEADstart protects the .git folder`);
      run.tip({
        en: 'Deleting .git would erase the whole history. Ask your teacher before ever doing that for real!',
        ka: '.git-ის წაშლა მთელ ისტორიას გააქრობს. სანამ ამას ნამდვილ პროექტში გააკეთებ, ჯერ მასწავლებელს ჰკითხე!',
      });
      code = 1;
      continue;
    }
    if (run.state.worktree[path] !== undefined) {
      delete run.state.worktree[path];
      run.emit({ type: 'file-deleted', path });
    } else if (isDir(run.state.worktree, path)) {
      if (!recursive) {
        run.err(`rm: cannot remove '${target}': Is a directory`);
        code = 1;
        continue;
      }
      for (const file of Object.keys(run.state.worktree).sort()) {
        if (!matchesPathspec(file, path)) continue;
        delete run.state.worktree[file];
        run.emit({ type: 'file-deleted', path: file });
      }
    } else if (!force) {
      run.err(`rm: cannot remove '${target}': No such file or directory`);
      code = 1;
    }
  }
  return run.done(code);
}

export function pwd(run: Run): ExecResult {
  return run.out(PROJECT_DIR).done();
}

export function clear(run: Run): ExecResult {
  return run.emit({ type: 'terminal-cleared' }).done();
}
