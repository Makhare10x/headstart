/** Languages HEADstart speaks. Georgian first: most learners are native Georgian speakers. */
export const LOCALES = ['ka', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ka';
/** Remembers the language the learner picked, so the next visit opens in it. */
export const LOCALE_COOKIE = 'hs-lang';

export const isLocale = (value: string | undefined): value is Locale =>
  value !== undefined && (LOCALES as readonly string[]).includes(value);

/** Short names for the language switch. */
export const LOCALE_LABELS: Record<Locale, { short: string; name: string }> = {
  ka: { short: 'ქარ', name: 'ქართული' },
  en: { short: 'ENG', name: 'English' },
};

/**
 * Picks a language from an Accept-Language header: the first of ours the browser lists,
 * in order of preference, or Georgian.
 */
export function negotiateLocale(header: string | null): Locale {
  if (!header) return DEFAULT_LOCALE;
  const ranked = header
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      return { lang: tag.toLowerCase().split('-')[0]!, q: q ? Number(q.split('=')[1]) : 1, index };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { lang } of ranked) if (isLocale(lang)) return lang;
  return DEFAULT_LOCALE;
}
