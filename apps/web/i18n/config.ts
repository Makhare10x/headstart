import type { Locale } from 'next-intl';
import { routing } from './routing';

export type { Locale };

export const LOCALES = routing.locales;
export const DEFAULT_LOCALE = routing.defaultLocale;

export const isLocale = (value: string | undefined): value is Locale =>
  value !== undefined && (LOCALES as readonly string[]).includes(value);

/** Short names for the language switch. */
export const LOCALE_LABELS: Record<Locale, { short: string; name: string }> = {
  ka: { short: 'ქარ', name: 'ქართული' },
  en: { short: 'ENG', name: 'English' },
};

/** The name and blurb of one world on the level map. */
export interface WorldText {
  title: string;
  text: string;
}
