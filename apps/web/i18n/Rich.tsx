import { Fragment, type ReactNode } from 'react';
import { splitTemplate } from './format';

/** Renders a template, putting the given elements where its {placeholders} are. */
export function Rich({ text, parts }: { text: string; parts: Record<string, ReactNode> }) {
  return (
    <>
      {splitTemplate(text).map((part, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: template parts never reorder
        <Fragment key={i}>{part.key && part.key in parts ? parts[part.key] : part.text}</Fragment>
      ))}
    </>
  );
}
