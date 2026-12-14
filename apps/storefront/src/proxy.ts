import { NextResponse, type NextRequest } from 'next/server';
import { LANG_COOKIE, isLocale } from './i18n/config';

const YEAR = 60 * 60 * 24 * 365;

/**
 * 1. `?lang=gu|hi|en` on any page stores the language in a cookie (and applies it to this
 *    very request, so the first render is already translated).
 * 2. UX-only redirect for signed-out visitors to private areas. It checks a non-sensitive
 *    session hint cookie; real authentication and authorisation are enforced by the API
 *    on every request.
 */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  if (
    pathname.startsWith('/admin') &&
    pathname !== '/admin/login' &&
    !request.cookies.has('jan_session')
  ) {
    return NextResponse.redirect(
      new URL(`/admin/login?returnTo=${encodeURIComponent(pathname + search)}`, request.url),
    );
  }

  const lang = searchParams.get('lang');
  if (!isLocale(lang) || request.cookies.get(LANG_COOKIE)?.value === lang)
    return NextResponse.next();

  request.cookies.set(LANG_COOKIE, lang);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(LANG_COOKIE, lang, { path: '/', maxAge: YEAR, sameSite: 'lax' });
  return response;
}

export const config = {
  // Pages only: skip Next internals, the API/upload proxies and static files.
  matcher: [
    '/((?!_next/|api/|uploads/|images/|favicon.ico|robots.txt|sitemap.xml|.*\\.[a-z0-9]+$).*)',
  ],
};
