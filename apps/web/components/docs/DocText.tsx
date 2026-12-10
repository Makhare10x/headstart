import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import { docHref, type InlinePart, parseInline } from '@/lib/inline';

function Part({ part, lang }: { part: InlinePart; lang: Locale }) {
  switch (part.kind) {
    case 'code':
      return (
        <code className="rounded-sm border border-line-soft bg-sunken px-1 py-px font-mono text-[0.9em]">
          {part.text}
        </code>
      );
    case 'bold':
      return <strong className="font-semibold text-ink">{part.text}</strong>;
    case 'link':
      return (
        <Link
          href={docHref(part.target, lang)}
          className="font-medium text-brand underline decoration-2 underline-offset-2 hover:text-brand-dark"
        >
          {part.text}
        </Link>
      );
    default:
      return part.text;
  }
}

/** Docs text with its `code`, **bold** and [links](slug-or-/path). */
export function DocText({ text, lang }: { text: string; lang: Locale }) {
  return parseInline(text).map((part, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: parts of a fixed text never reorder
    <Part key={i} part={part} lang={lang} />
  ));
}
