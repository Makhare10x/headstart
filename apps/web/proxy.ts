import { type NextRequest, NextResponse } from 'next/server';
import { isLocale, LOCALE_COOKIE, LOCALES, negotiateLocale } from './i18n/config';

/**
 * Sends paths without a language (like /play) to /ka/play or /en/play: the language the
 * learner picked before, or else the browser's preferred one, or else Georgian.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : negotiateLocale(request.headers.get('accept-language'));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next.js internals and files such as /icon.svg.
  matcher: ['/((?!_next|.*\\..*).*)'],
};
