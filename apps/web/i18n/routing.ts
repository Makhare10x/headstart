import { defineRouting } from 'next-intl/routing';

/**
 * Languages HEADstart speaks, Georgian first: most learners are native Georgian speakers.
 * Paths without a language go to the one the learner picked before (the `hs-lang` cookie),
 * else the browser's preferred one, else Georgian.
 */
export const routing = defineRouting({
  locales: ['ka', 'en'],
  defaultLocale: 'ka',
  localePrefix: 'always',
  localeCookie: { name: 'hs-lang', maxAge: 60 * 60 * 24 * 365 },
});
