/** A word in its singular and plural forms; Georgian uses the same form for both. */
export interface PluralForms {
  one: string;
  other: string;
}

/** Fills `{name}` placeholders: format('Level {id}', { id: '1.1' }) -> 'Level 1.1'. */
export function format(template: string, params: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

export const plural = (count: number, forms: PluralForms): string =>
  count === 1 ? forms.one : forms.other;

/**
 * Splits a template into text and placeholder parts, so a component can put elements
 * (like <code>) where the placeholders are.
 */
export function splitTemplate(template: string): { text: string; key?: string }[] {
  const parts: { text: string; key?: string }[] = [];
  let last = 0;
  for (const match of template.matchAll(/\{(\w+)\}/g)) {
    if (match.index > last) parts.push({ text: template.slice(last, match.index) });
    parts.push({ text: match[0], key: match[1] });
    last = match.index + match[0].length;
  }
  if (last < template.length) parts.push({ text: template.slice(last) });
  return parts;
}
