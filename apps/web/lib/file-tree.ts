import type { SceneFile } from './scene';

export interface Row {
  /** Full path, also the React key. */
  id: string;
  name: string;
  depth: number;
  file?: SceneFile;
}

/** Flattens file paths into tree rows: folders first, then files, each sorted by name. */
export function treeRows(files: SceneFile[]): Row[] {
  interface Dir {
    dirs: Map<string, Dir>;
    files: SceneFile[];
  }
  const root: Dir = { dirs: new Map(), files: [] };
  for (const file of files) {
    const parts = file.path.split('/');
    let dir = root;
    for (const part of parts.slice(0, -1)) {
      if (!dir.dirs.has(part)) dir.dirs.set(part, { dirs: new Map(), files: [] });
      dir = dir.dirs.get(part)!;
    }
    dir.files.push(file);
  }
  const rows: Row[] = [];
  const walk = (dir: Dir, prefix: string, depth: number) => {
    for (const name of [...dir.dirs.keys()].sort()) {
      const id = `${prefix}${name}/`;
      rows.push({ id, name, depth });
      walk(dir.dirs.get(name)!, id, depth + 1);
    }
    for (const file of [...dir.files].sort((a, b) => a.path.localeCompare(b.path))) {
      rows.push({ id: file.path, name: file.path.split('/').pop()!, depth, file });
    }
  };
  walk(root, '', 0);
  return rows;
}
