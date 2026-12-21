import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

/**
 * Sends paths without a language (like /play) to /ka/play or /en/play: the language the
 * learner picked before, or else the browser's preferred one, or else Georgian.
 */
export default createMiddleware(routing);

export const config = {
  // Skip Next.js internals, files such as /icon.svg, and the generated /apple-icon.
  matcher: ['/((?!_next|apple-icon|.*\\..*).*)'],
};
