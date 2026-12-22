'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { type FormEvent, type KeyboardEvent, useId, useState } from 'react';
import { WORK_BADGE_CLASS } from '@/components/visualizer/palette';
import {
  appendLineCommand,
  cleanFileName,
  createFileCommand,
  deleteFileCommand,
  replaceFileCommand,
} from '@/lib/file-commands';
import { treeRows } from '@/lib/file-tree';
import type { SceneFile, SceneStash } from '@/lib/scene';

function FolderIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden>
      <path
        d="M1.5 3.5h4l1.5 1.5h7.5v8h-13z"
        fill="#fcd451"
        stroke="#1b1a1f"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileIcon({ deleted }: { deleted: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden>
      <path
        d="M3.5 1.5h6l3 3v10h-9z"
        fill={deleted ? '#fde4ea' : '#fff'}
        stroke="#1b1a1f"
        strokeWidth="1.3"
        strokeLinejoin="round"
        strokeDasharray={deleted ? '2 1.5' : undefined}
      />
      <path
        d="M9.5 1.5v3h3"
        fill="none"
        stroke="#1b1a1f"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <motion.span
      key={label}
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 18 }}
      className={`rounded-full border border-ink/20 px-1.5 py-px font-mono text-[10px] leading-4 whitespace-nowrap ${className}`}
    >
      {label}
    </motion.span>
  );
}

const rowMotion = {
  initial: { opacity: 0, x: -14, height: 0 },
  animate: { opacity: 1, x: 0, height: 'auto' },
  exit: { opacity: 0, x: 14, height: 0 },
  transition: { type: 'spring', stiffness: 380, damping: 30 },
} as const;

const expand = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { type: 'spring', stiffness: 380, damping: 32 },
} as const;

const inputClass =
  'w-full min-w-0 rounded-md border-2 border-ink bg-card px-2 py-1.5 font-mono text-base sm:text-sm outline-none focus:border-sky';

/** Shows the terminal command a button will run, so learners can type it themselves next time. */
function CommandPreview({ command }: { command: string | null }) {
  if (!command) return null;
  return (
    <p className="truncate font-mono text-[11px] text-muted" title={command}>
      <span className="text-green">$</span> {command}
    </p>
  );
}

function NewFileForm({ onRun, onDone }: { onRun: (line: string) => void; onDone: () => void }) {
  const f = useTranslations('files');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const path = cleanFileName(name);
  const command = path ? createFileCommand(path, text) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!command) return;
    onRun(command);
    onDone();
  }

  return (
    <motion.form
      {...expand}
      onSubmit={submit}
      className="overflow-hidden"
      aria-label={f('createForm')}
    >
      <div className="mt-1 flex flex-col gap-2 rounded-md border-2 border-ink bg-sky-soft p-3">
        <label className="flex flex-col gap-1 text-xs font-medium">
          {f('fileName')}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={f('fileNamePlaceholder')}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          {f('firstLine')}
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={f('firstLinePlaceholder')}
            className={inputClass}
          />
        </label>
        <CommandPreview command={command} />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!command}
            className="hs-btn hs-btn-primary px-3 py-1.5 text-xs"
          >
            {f('create')}
          </button>
          <button type="button" onClick={onDone} className="hs-btn px-3 py-1.5 text-xs">
            {f('cancel')}
          </button>
        </div>
      </div>
    </motion.form>
  );
}

function FileActions({
  path,
  content,
  onRun,
  onDone,
}: {
  path: string;
  content: string | undefined;
  onRun: (line: string) => void;
  onDone: () => void;
}) {
  const f = useTranslations('files');
  const [text, setText] = useState('');
  const append = text === '' ? null : appendLineCommand(path, text);

  function run(command: string, close: boolean) {
    onRun(command);
    setText('');
    if (close) onDone();
  }

  return (
    <motion.div {...expand} className="overflow-hidden">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (append) run(append, false);
        }}
        className="mx-1 mt-1 mb-2 flex flex-col gap-2 rounded-md border-2 border-ink bg-sunken p-2.5"
      >
        <pre className="max-h-28 overflow-auto rounded-sm border border-line-soft bg-card px-2 py-1 font-mono text-xs whitespace-pre-wrap">
          {content === undefined || content === '' ? (
            <span className="text-muted">{f('emptyFile')}</span>
          ) : (
            content
          )}
        </pre>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={f('newLine')}
          aria-label={f('newLineFor', { path })}
          className={inputClass}
        />
        <CommandPreview command={append ?? deleteFileCommand(path)} />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!append}
            className="hs-btn hs-btn-primary px-2.5 py-1 text-[11px]"
          >
            {f('addLine')}
          </button>
          <button
            type="button"
            disabled={text === ''}
            onClick={() => run(replaceFileCommand(path, text), false)}
            className="hs-btn px-2.5 py-1 text-[11px]"
          >
            {f('replace')}
          </button>
          <button
            type="button"
            onClick={() => run(deleteFileCommand(path), true)}
            className="hs-btn px-2.5 py-1 text-[11px] text-brand"
          >
            {f('delete')}
          </button>
        </div>
      </form>
    </motion.div>
  );
}

/** The working directory as a file tree, with Git status badges, plus the staging area. */
export function FileTree({
  files,
  initialized,
  stash = [],
  contents = {},
  onRun,
}: {
  files: SceneFile[];
  initialized: boolean;
  /** Saved `git stash` entries, newest first; the drawer shows only while it holds some. */
  stash?: SceneStash[];
  /** Working-directory file contents, shown when a file is opened. */
  contents?: Record<string, string>;
  /** When set (in the sandbox), files can be created, changed and deleted with buttons. */
  onRun?: (line: string) => void;
}) {
  const rows = treeRows(files);
  const staged = files.filter((f) => f.staged !== null);
  const id = useId();
  const d = useTranslations('files');
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby={`${id}-files`} className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id={`${id}-files`} className="font-ui text-xs font-semibold uppercase">
            {d('working')}
          </h3>
          {onRun ? (
            <button
              type="button"
              onClick={() => setCreating((c) => !c)}
              aria-expanded={creating}
              className="hs-btn px-2.5 py-1 text-[11px]"
            >
              {creating ? d('close') : d('newFile')}
            </button>
          ) : (
            <span className="font-mono text-[11px] text-muted">~/project</span>
          )}
        </div>
        <AnimatePresence initial={false}>
          {creating && onRun && (
            <NewFileForm key="new" onRun={onRun} onDone={() => setCreating(false)} />
          )}
        </AnimatePresence>
        {onRun && rows.length > 0 && <p className="text-xs text-muted">{d('tapToEdit')}</p>}
        {rows.length === 0 ? (
          <p className="rounded-md border-2 border-dashed border-line-soft p-3 text-sm text-muted">
            {d.rich('empty', {
              cmd: () => <code className="font-mono text-ink">echo "hi" &gt; a.txt</code>,
            })}
          </p>
        ) : (
          <ul className="flex flex-col">
            <AnimatePresence initial={false}>
              {rows.map((row) => {
                const file = row.file;
                const work =
                  file && file.work !== 'clean'
                    ? {
                        label: d(`work.${file.work}` as const),
                        className: WORK_BADGE_CLASS[file.work],
                      }
                    : null;
                const changeKey = file ? `${file.work}-${file.staged}` : 'dir';
                const editable = onRun !== undefined && file !== undefined && file.path in contents;
                const open = editable && selected === row.id;
                return (
                  <motion.li
                    key={row.id}
                    {...rowMotion}
                    layout="position"
                    className="overflow-hidden"
                  >
                    <motion.div
                      key={changeKey}
                      {...(editable
                        ? {
                            role: 'button',
                            tabIndex: 0,
                            'aria-expanded': open,
                            onClick: () => setSelected(open ? null : row.id),
                            onKeyDown: (e: KeyboardEvent) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelected(open ? null : row.id);
                              }
                            },
                          }
                        : {})}
                      initial={file ? { backgroundColor: 'rgba(252, 212, 81, 0.55)' } : false}
                      animate={{ backgroundColor: 'rgba(252, 212, 81, 0)' }}
                      transition={{ duration: 1.1, ease: 'easeOut' }}
                      className={`flex items-center gap-2 rounded-md py-1 pr-1 ${editable ? 'cursor-pointer hover:bg-sunken' : ''} ${open ? 'bg-sunken' : ''}`}
                      style={{ paddingLeft: 6 + row.depth * 16 }}
                    >
                      {file ? (
                        <FileIcon
                          deleted={
                            file.work === 'deleted' ||
                            (file.staged === 'deleted' && file.work === 'clean')
                          }
                        />
                      ) : (
                        <FolderIcon />
                      )}
                      <span
                        className={`min-w-0 flex-1 truncate font-mono text-[13px] ${file && (file.work === 'deleted' || file.staged === 'deleted') ? 'text-muted line-through' : ''}`}
                        title={file?.from ? `${file.from} → ${row.id}` : row.id}
                      >
                        {row.name}
                        {!file && '/'}
                      </span>
                      {file?.staged && (
                        <Badge
                          label={d(`staged.${file.staged}` as const)}
                          className="bg-green-soft text-green"
                        />
                      )}
                      {work && <Badge label={work.label} className={work.className} />}
                      {file && initialized && file.work === 'clean' && !file.staged && (
                        <span className="h-2 w-2 rounded-full bg-sky" title={d('saved')} />
                      )}
                    </motion.div>
                    <AnimatePresence initial={false}>
                      {open && onRun && (
                        <FileActions
                          key="actions"
                          path={row.id}
                          content={contents[row.id]}
                          onRun={onRun}
                          onDone={() => setSelected(null)}
                        />
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {initialized && (
        <section aria-labelledby={`${id}-stage`} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3 id={`${id}-stage`} className="font-ui text-xs font-semibold uppercase">
              {d('staging')}
            </h3>
            <span className="font-mono text-[11px] text-muted">{d('nextCommit')}</span>
          </div>
          <motion.ul
            layout
            className="flex min-h-11 flex-wrap gap-2 rounded-md border-2 border-dashed border-green/40 bg-green-soft/40 p-2"
          >
            <AnimatePresence mode="popLayout">
              {staged.length === 0 && (
                <motion.li
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="self-center text-xs text-muted"
                >
                  {d('nothingStaged')}
                </motion.li>
              )}
              {staged.map((f) => (
                <motion.li
                  key={f.path}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -24, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  className="rounded-md border-2 border-ink bg-card px-2 py-0.5 font-mono text-xs shadow-pop-sm"
                >
                  {f.staged === 'deleted' ? '− ' : f.staged === 'added' ? '+ ' : '~ '}
                  {f.from ? `${f.from} → ${f.path}` : f.path}
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </section>
      )}

      <AnimatePresence initial={false}>
        {initialized && stash.length > 0 && (
          <motion.section
            key="stash"
            aria-labelledby={`${id}-stash`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="flex flex-col gap-2 overflow-hidden"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 id={`${id}-stash`} className="font-ui text-xs font-semibold uppercase">
                {d('stash')}
              </h3>
              <span className="font-mono text-[11px] text-muted">{d('stashHint')}</span>
            </div>
            {/* A drawer: new entries drop in on top, popped ones rise out. */}
            <ul className="flex flex-col gap-1.5 rounded-md border-2 border-ink bg-sunken p-2 shadow-pop-sm">
              <AnimatePresence initial={false} mode="popLayout">
                {stash.map((entry) => (
                  <motion.li
                    key={`${entry.message}-${stash.length - stash.indexOf(entry)}`}
                    layout
                    initial={{ opacity: 0, y: -28, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -28, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    className="rounded-md border-2 border-ink bg-card px-2 py-1 text-xs"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono font-semibold">{entry.name}</span>
                      <span className="text-muted">
                        {d('stashFiles', { count: entry.paths.length })}
                      </span>
                    </div>
                    <p className="truncate text-ink-soft" title={entry.message}>
                      {entry.message}
                    </p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
