import { NextResponse } from 'next/server';
import type { NextRequest, NextFetchEvent } from 'next/server';

const PROTECTED_ROUTES = [
  '/dashboard',
  '/profile',
  '/applications',
  '/documents',
  '/wallet',
  '/settings',
];

const AUTH_ROUTES = ['/login', '/register'];
const NOINDEX_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/auth',
  '/dashboard',
  '/admin',
  '/profile',
  '/applications',
  '/documents',
  '/wallet',
  '/settings',
];

interface RedirectRuleEntry {
  fromPath: string;
  toPath: string;
  statusCode?: number;
  isEnabled?: boolean;
}

const REDIRECTS_FRESH_TTL_MS = 30_000;
const REDIRECTS_STALE_TTL_MS = 10 * 60_000;

let redirectsCache: { fetchedAt: number; rules: RedirectRuleEntry[] } | null = null;
let inFlightRedirectsPromise: Promise<RedirectRuleEntry[]> | null = null;
let preferredRedirectBase: string | null = null;

function normalizeRedirectPath(p: string): string {
  const clean = (p || '').trim();
  if (!clean) return '';
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1);
  return clean;
}

async function refreshRedirectRules(request: NextRequest): Promise<RedirectRuleEntry[]> {
  if (inFlightRedirectsPromise) {
    return inFlightRedirectsPromise;
  }

  inFlightRedirectsPromise = (async () => {
    const candidates = getCandidateBackendUrls(request);
    const bases =
      preferredRedirectBase && candidates.includes(preferredRedirectBase)
        ? [preferredRedirectBase, ...candidates.filter((b) => b !== preferredRedirectBase)]
        : candidates;

    for (const base of bases) {
      try {
        const res = await fetch(`${base}/api/redirects`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: AbortSignal.timeout(1000),
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          const rawList = json?.redirects || json?.data || (Array.isArray(json) ? json : null);
          if (Array.isArray(rawList)) {
            preferredRedirectBase = base;
            const rules = rawList
              .filter((r: any) => r && r.fromPath && r.toPath && r.isEnabled !== false)
              .map((r: any) => ({
                fromPath: normalizeRedirectPath(String(r.fromPath)),
                toPath: String(r.toPath).trim(),
                statusCode: Number(r.statusCode) === 302 ? 302 : 301,
                isEnabled: r.isEnabled !== false,
              }));
            redirectsCache = { fetchedAt: Date.now(), rules };
            return rules;
          }
        }
      } catch {
        // Try next base URL
      }
    }

    // Do not overwrite existing rules on transient network errors
    return redirectsCache?.rules || [];
  })();

  try {
    return await inFlightRedirectsPromise;
  } finally {
    inFlightRedirectsPromise = null;
  }
}

async function getRedirectRules(request: NextRequest, event?: NextFetchEvent): Promise<RedirectRuleEntry[]> {
  if (redirectsCache) {
    const age = Date.now() - redirectsCache.fetchedAt;
    if (age < REDIRECTS_FRESH_TTL_MS) {
      return redirectsCache.rules;
    }
    if (age < REDIRECTS_STALE_TTL_MS) {
      const bgRefresh = refreshRedirectRules(request);
      if (event && typeof event.waitUntil === 'function') {
        event.waitUntil(bgRefresh);
      }
      return redirectsCache.rules;
    }
  }

  return refreshRedirectRules(request);
}

function applyNoIndexIfNeeded(pathname: string, res: NextResponse): NextResponse {
  if (NOINDEX_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return res;
}

function getCandidateBackendUrls(request: NextRequest): string[] {
  const urls: string[] = [];
  const raw =
    process.env.INTERNAL_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    (process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '')
      : '');
  const cleaned = raw ? raw.replace(/\/+$/, '') : '';
  const isLocalHost =
    request.nextUrl.hostname === 'localhost' ||
    request.nextUrl.hostname === '127.0.0.1';

  if (cleaned && (isLocalHost || (!cleaned.includes('localhost') && !cleaned.includes('127.0.0.1')))) {
    urls.push(cleaned);
  }

  if (process.env.NODE_ENV === 'production' && process.env.VERCEL !== '1' && !urls.includes('http://127.0.0.1:5050')) {
    urls.push('http://127.0.0.1:5050');
  }

  if (process.env.VERCEL === '1' && !urls.includes('https://api.job-portal.moshiur.pro')) {
    urls.push('https://api.job-portal.moshiur.pro');
  }

  const origin = request.nextUrl.origin.replace(/\/+$/, '');
  if (origin && !urls.includes(origin)) {
    urls.push(origin);
  }

  if (urls.length === 0) {
    urls.push('http://localhost:6969');
  }
  return urls;
}

async function fetchBackend(
  request: NextRequest,
  path: string,
  init: RequestInit
): Promise<Response> {
  const bases = getCandidateBackendUrls(request);
  let lastError: unknown;
  for (const base of bases) {
    try {
      return await fetch(`${base}${path}`, {
        ...init,
        signal: AbortSignal.timeout(5000),
      });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('All backend auth endpoints unreachable');
}

function extractSetCookies(headers: Headers): string[] {
  const fromGetSetCookie = (headers as any).getSetCookie?.();
  if (Array.isArray(fromGetSetCookie) && fromGetSetCookie.length > 0) {
    return fromGetSetCookie;
  }
  const combined = headers.get('set-cookie');
  if (!combined) return [];
  // Split only at cookie boundaries, ignoring commas inside Expires=Wdy, DD Mon YYYY...
  return combined.split(/,(?=\s*[^;=]+=)/).map((c) => c.trim()).filter(Boolean);
}

async function fetchAuthStatus(request: NextRequest) {
  const cookieHeader = request.headers.get('cookie') || '';
  if (!cookieHeader.includes('accessToken') && !cookieHeader.includes('cs_access_token') && !cookieHeader.includes('refreshToken') && !cookieHeader.includes('cs_refresh_token')) {
    return { authenticated: false as const };
  }

  try {
    const response = await fetchBackend(request, '/api/auth/me', {
      method: 'GET',
      headers: { Cookie: cookieHeader },
      cache: 'no-store',
    });

    if (!response.ok) {
      const refreshResponse = await fetchBackend(request, '/api/auth/refresh-token', {
        method: 'POST',
        headers: { Cookie: cookieHeader },
        cache: 'no-store',
      });

      if (refreshResponse.ok) {
        const newResponse = NextResponse.next();
        const setCookies = extractSetCookies(refreshResponse.headers);
        setCookies.forEach((cookie) => newResponse.headers.append('Set-Cookie', cookie));

        const data = await refreshResponse.json().catch(() => ({}));
        const role = (data?.role || data?.data?.role || data?.user?.role || 'candidate').toLowerCase();

        return {
          authenticated: true as const,
          refreshResponse: newResponse,
          setCookies,
          role,
        };
      }

      return { authenticated: false as const };
    }

    const data = await response.json().catch(() => ({}));
    const role = (data?.role || data?.data?.role || data?.user?.role || 'candidate').toLowerCase();
    return {
      authenticated: true as const,
      role,
    };
  } catch (err) {
    console.error('[proxy] Auth check network error:', err);
    return { authenticated: false as const };
  }
}

export async function proxy(request: NextRequest, event?: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  const staticFileExt = /\.(svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|otf|eot)$/;
  if (
    staticFileExt.test(pathname) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/uploads')
  ) {
    return NextResponse.next();
  }

  // Evaluate active admin-configured 301/302 redirects on public routes
  if (!pathname.startsWith('/admin') && !pathname.startsWith('/dashboard')) {
    const normalizedPath = normalizeRedirectPath(pathname);
    let decodedPath = normalizedPath;
    try {
      decodedPath = normalizeRedirectPath(decodeURIComponent(normalizedPath));
    } catch {}
    const rules = await getRedirectRules(request, event);
    const matched = rules.find(
      (r) => r.fromPath === normalizedPath || r.fromPath === decodedPath,
    );
    if (matched && matched.toPath) {
      const target = matched.toPath.startsWith('http://') || matched.toPath.startsWith('https://')
        ? matched.toPath
        : new URL(matched.toPath.startsWith('/') ? matched.toPath : `/${matched.toPath}`, request.url);
      return NextResponse.redirect(target, matched.statusCode === 302 ? 302 : 301);
    }
  }

  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));

  if (isAuthRoute) {
    const authStatus = await fetchAuthStatus(request);
    if (authStatus.authenticated && authStatus.role !== 'admin') {
      const redirectParam = request.nextUrl.searchParams.get('redirect');
      const safeRedirect = redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
        ? redirectParam
        : '/dashboard/profile';
      const targetUrl = new URL(safeRedirect, request.url);
      const redirect = NextResponse.redirect(targetUrl);
      if ('setCookies' in authStatus && authStatus.setCookies) {
        authStatus.setCookies.forEach((cookie) => redirect.headers.append('Set-Cookie', cookie));
      }
      return redirect;
    }
    return applyNoIndexIfNeeded(pathname, NextResponse.next());
  }

  if (isProtectedRoute) {
    const authStatus = await fetchAuthStatus(request);
    if (!authStatus.authenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return applyNoIndexIfNeeded(pathname, NextResponse.redirect(loginUrl));
    }

    if ('refreshResponse' in authStatus && authStatus.refreshResponse) {
      return applyNoIndexIfNeeded(pathname, authStatus.refreshResponse);
    }
    return applyNoIndexIfNeeded(pathname, NextResponse.next());
  }

  if (pathname.startsWith('/admin')) {
    const cookieHeader = request.headers.get('cookie') || '';
    if (cookieHeader.includes('cs_admin_backup_token')) {
      try {
        const restoreRes = await fetchBackend(request, '/api/admin/impersonate', {
          method: 'DELETE',
          headers: { Cookie: cookieHeader },
          cache: 'no-store',
        });
        if (restoreRes.ok) {
          const res = applyNoIndexIfNeeded(pathname, NextResponse.next());
          extractSetCookies(restoreRes.headers).forEach((c) => res.headers.append('Set-Cookie', c));
          return res;
        }
      } catch {
        // Fallback to normal auth check
      }
    }
    const authStatus = await fetchAuthStatus(request);
    if ('refreshResponse' in authStatus && authStatus.refreshResponse) {
      return applyNoIndexIfNeeded(pathname, authStatus.refreshResponse);
    }
    return applyNoIndexIfNeeded(pathname, NextResponse.next());
  }

  return applyNoIndexIfNeeded(pathname, NextResponse.next());
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|assets|uploads).*)'],
};
