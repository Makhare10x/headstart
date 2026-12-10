import type { DocBlock, DocExample } from '@/docs';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { runExample } from '@/lib/doc-example';
import { buildScene } from '@/lib/scene';
import { DocTerminal } from './DocTerminal';
import { DocText } from './DocText';
import { ExampleGraph } from './ExampleGraph';

/** The anchor of the heading at this position in a page body. */
export const sectionId = (index: number) => `section-${index + 1}`;

/** The headings of a page body, for "On this page". */
export const sectionsOf = (body: DocBlock[]) =>
  body.flatMap((b, i) => (b.type === 'h' ? [{ text: b.text, id: sectionId(i) }] : []));

function Block({
  block,
  index,
  examples,
  lang,
  dict,
}: {
  block: DocBlock;
  index: number;
  examples: Record<string, DocExample>;
  lang: Locale;
  dict: Dictionary;
}) {
  switch (block.type) {
    case 'h':
      return (
        <h2
          id={sectionId(index)}
          className="mt-6 scroll-mt-6 font-ui text-xl font-semibold uppercase sm:text-2xl"
        >
          {block.text}
        </h2>
      );
    case 'p':
      return (
        <p className="leading-relaxed text-ink-soft">
          <DocText text={block.text} lang={lang} />
        </p>
      );
    case 'list': {
      const ListTag = block.ordered ? 'ol' : 'ul';
      return (
        <ListTag
          className={`flex flex-col gap-1.5 pl-6 leading-relaxed text-ink-soft ${block.ordered ? 'list-decimal' : 'list-disc'} marker:text-brand`}
        >
          {block.items.map((item) => (
            <li key={item}>
              <DocText text={item} lang={lang} />
            </li>
          ))}
        </ListTag>
      );
    }
    case 'note': {
      const tip = block.tone === 'tip';
      return (
        <aside
          className={`rounded-md border-2 border-ink p-4 text-sm leading-relaxed ${tip ? 'bg-teal-soft' : 'bg-orange-soft'}`}
        >
          <p
            className={`mb-1 font-ui text-xs font-semibold uppercase ${tip ? 'text-teal' : 'text-brand'}`}
          >
            {tip ? dict.docs.tip : dict.docs.warn}
          </p>
          <p>
            <DocText text={block.text} lang={lang} />
          </p>
        </aside>
      );
    }
    case 'table':
      return (
        <div className="overflow-x-auto rounded-md border-2 border-ink bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-sunken font-ui text-xs uppercase">
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} className="border-b-2 border-ink px-3 py-2 font-semibold">
                    <DocText text={cell} lang={lang} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join('|')} className="border-b border-line-soft last:border-0">
                  {row.map((cell, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: columns never reorder
                    <td key={i} className="px-3 py-2 align-top text-ink-soft">
                      <DocText text={cell} lang={lang} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'example': {
      const example = examples[block.example];
      if (!example) return null;
      const run = runExample(example, lang);
      return (
        <div className="flex flex-col gap-3">
          <p className="text-sm">
            <span className="mr-2 rounded-sm bg-ink px-1.5 py-0.5 font-ui text-[11px] font-semibold text-white uppercase">
              {dict.docs.example}
            </span>
            <span className="text-ink-soft">{block.caption}</span>
          </p>
          <DocTerminal steps={run.steps} label={block.caption} />
          {example.graph && (
            <ExampleGraph scene={buildScene(run.state)} label={dict.docs.graphAfter} />
          )}
        </div>
      );
    }
  }
}

/** A docs page body: headings, text, notes, tables and engine-run examples. */
export function DocBlocks({
  body,
  examples,
  lang,
  dict,
}: {
  body: DocBlock[];
  examples: Record<string, DocExample>;
  lang: Locale;
  dict: Dictionary;
}) {
  return body.map((block, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a page's blocks are fixed
    <Block key={i} block={block} index={i} examples={examples} lang={lang} dict={dict} />
  ));
}
