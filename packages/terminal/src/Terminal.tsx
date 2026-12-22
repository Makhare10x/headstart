import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { type HashPart, insertHash, splitHashes } from './hashes';
import { createHistory, historyDown, historyUp, pushHistory } from './history';

export type TerminalLineKind = 'out' | 'err' | 'tip';

export type TerminalColor = 'green' | 'red' | 'yellow' | 'blue' | 'magenta' | 'cyan';

/** A coloured piece of a line. */
export interface TerminalSpan {
  text: string;
  color?: TerminalColor;
  bold?: boolean;
}

export interface TerminalEntry {
  id: number;
  command: string;
  output: { kind: TerminalLineKind; text: string; spans?: TerminalSpan[] }[];
}

const expandTabs = (text: string) => text.replaceAll('\t', '        ');

/** Tapping a hash in the output: puts it into the input line, with its accessible name. */
interface HashAction {
  onHash: (hash: string) => void;
  label: string;
}

/** Text with every commit hash as a button that puts the hash into the input line. */
function Linked({ text, hashes }: { text: string; hashes?: HashAction }) {
  if (!hashes) return <>{text}</>;
  return (
    <>
      {splitHashes(text).map((part: HashPart, i) =>
        typeof part === 'string' ? (
          part
        ) : (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: output text never changes
            key={i}
            type="button"
            className="hs-term-hash"
            title={`${hashes.label}: ${part.hash}`}
            aria-label={`${hashes.label}: ${part.hash}`}
            onClick={(event) => {
              event.stopPropagation();
              hashes.onHash(part.hash);
            }}
          >
            {part.hash}
          </button>
        ),
      )}
    </>
  );
}

/** Renders coloured spans with `hs-term-<color>` classes, so the app picks the exact shades. */
function Spans({ spans, hashes }: { spans: TerminalSpan[]; hashes?: HashAction }) {
  return (
    <>
      {spans.map((span, i) => {
        const classes = [span.color ? `hs-term-${span.color}` : '', span.bold ? 'hs-term-bold' : '']
          .join(' ')
          .trim();
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: spans never move or change
          <span key={i} className={classes || undefined}>
            <Linked text={expandTabs(span.text)} hashes={hashes} />
          </span>
        );
      })}
    </>
  );
}

export interface TerminalProps {
  entries: TerminalEntry[];
  /** Called with the typed line when the learner presses Enter. */
  onSubmit: (line: string) => void;
  /** Tab completion: returns the completed line. */
  complete?: (line: string) => string;
  /** Tappable suggestions above the input; essential on phones. */
  chips?: string[];
  /** Shown while the terminal is empty. */
  placeholder?: ReactNode;
  prompt?: string;
  className?: string;
  /**
   * Accessible names, for other languages. `hash` names the button on a commit hash in the
   * output, which puts the hash into the input line.
   */
  labels?: { terminal?: string; input?: string; hash?: string };
  /** Only shows the log, with no input line: for lessons, where commands run by tapping. */
  readOnly?: boolean;
}

const KIND_CLASS: Record<TerminalLineKind, string> = {
  out: 'hs-term-out',
  err: 'hs-term-err',
  tip: 'hs-term-tip',
};

/**
 * A light terminal: a scrolling log and one native input. Using a real <input> keeps phone
 * keyboards, screen readers and paste working, which a canvas terminal would not.
 * Styling comes from the `hs-term-*` classes, so the app decides the look.
 */
export function Terminal({
  entries,
  onSubmit,
  complete,
  chips = [],
  placeholder,
  prompt = '$',
  className = '',
  labels = {},
  readOnly = false,
}: TerminalProps) {
  const [line, setLine] = useState('');
  const [history, setHistory] = useState(createHistory);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll to the newest line whenever entries change
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [entries]);

  function submit() {
    setHistory((h) => pushHistory(h, line));
    onSubmit(line);
    setLine('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const [h, text] = historyUp(history, line);
      setHistory(h);
      setLine(text);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      const [h, text] = historyDown(history, line);
      setHistory(h);
      setLine(text);
    } else if (event.key === 'Tab' && complete) {
      event.preventDefault();
      setLine(complete(line));
    }
  }

  /** Tapping a hash in the output adds it to the command being typed. */
  function pickHash(hash: string) {
    const next = insertHash(line, hash);
    setLine(next);
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    requestAnimationFrame(() => input.setSelectionRange(next.length, next.length));
  }
  const hashes: HashAction | undefined = readOnly
    ? undefined
    : { onHash: pickHash, label: labels.hash ?? 'Put in the command line' };

  function pickChip(chip: string) {
    setLine(chip);
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    // Put the caret inside empty quotes, ready for a commit message.
    const caret = chip.endsWith('""') ? chip.length - 1 : chip.length;
    requestAnimationFrame(() => input.setSelectionRange(caret, caret));
  }

  return (
    <section aria-label={labels.terminal ?? 'Terminal'} className={`hs-term ${className}`}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: clicking the log is a mouse shortcut; the input itself is keyboard reachable */}
      <div
        className="hs-term-log"
        role="log"
        aria-live="polite"
        onClick={() => (readOnly ? undefined : inputRef.current?.focus())}
      >
        {entries.length === 0 && placeholder && (
          <div className="hs-term-placeholder">{placeholder}</div>
        )}
        {entries.map((entry) => (
          <div key={entry.id} className="hs-term-entry">
            <p className="hs-term-command">
              <span className="hs-term-prompt" aria-hidden>
                {prompt}
              </span>{' '}
              {entry.command}
            </p>
            {entry.output.map((out, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: output lines never move or change
              <p key={i} className={KIND_CLASS[out.kind]}>
                {out.kind === 'tip' ? (
                  <Linked text={`→ ${out.text}`} hashes={hashes} />
                ) : out.spans ? (
                  <Spans spans={out.spans} hashes={hashes} />
                ) : (
                  <Linked text={expandTabs(out.text)} hashes={hashes} />
                )}
              </p>
            ))}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {!readOnly && chips.length > 0 && (
        <div className="hs-term-chips">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              className="hs-term-chip"
              onClick={() => pickChip(chip)}
            >
              {chip}
            </button>
          ))}
        </div>
      )}
      {!readOnly && (
        <label className="hs-term-input-row">
          <span className="hs-term-prompt" aria-hidden>
            {prompt}
          </span>
          <input
            ref={inputRef}
            aria-label={labels.input ?? 'Type a command'}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            onKeyDown={onKeyDown}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            className="hs-term-input"
          />
        </label>
      )}
    </section>
  );
}
