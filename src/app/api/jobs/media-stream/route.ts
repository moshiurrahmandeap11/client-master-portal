import { NextRequest, NextResponse } from 'next/server';
import dns from 'node:dns/promises';
import net from 'node:net';

export const dynamic = 'force-dynamic';

function isPrivateOrBlockedIp(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (clean === '::1' || clean === '::' || clean === '0.0.0.0' || clean === 'localhost') return true;
  if (clean.startsWith('::ffff:')) {
    return isPrivateOrBlockedIp(clean.slice(7));
  }
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(clean)) {
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true;
    if (/^fe[89ab]/.test(clean)) return true;
    return false;
  }
  return false;
}

async function isSafeMediaTarget(target: string): Promise<boolean> {
  const trimmed = target.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/')) return true;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) {
    return false;
  }
  if (isPrivateOrBlockedIp(hostname)) return false;

  try {
    const records = await dns.lookup(hostname, { all: true });
    for (const rec of records) {
      if (isPrivateOrBlockedIp(rec.address)) return false;
    }
  } catch {
    // Allow if DNS lookup fails here; upstream fetch will validate
  }
  return true;
}

function getBackendBaseUrl(): string {
  const isVercel = process.env.VERCEL === '1';
  const raw =
    process.env.INTERNAL_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    (process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '')
      : '') ||
    (process.env.NODE_ENV === 'production' && !isVercel ? 'http://127.0.0.1:5050' : '') ||
    (process.env.NODE_ENV === 'production' ? 'https://job-portal.moshiur.pro' : 'http://localhost:6969');
  return raw.trim().replace(/\/+$/, '');
}

function detectMimeType(buf: Buffer, decodedTarget: string, upstreamContentType?: string | null): string {
  if (buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === '%PDF') {
    return 'application/pdf';
  }
  const cleanTarget = decodedTarget.split('?')[0].split('#')[0].toLowerCase();
  if (cleanTarget.endsWith('.pdf')) return 'application/pdf';
  if (cleanTarget.endsWith('.png')) return 'image/png';
  if (cleanTarget.endsWith('.webp')) return 'image/webp';
  if (cleanTarget.endsWith('.jpg') || cleanTarget.endsWith('.jpeg')) return 'image/jpeg';
  if (cleanTarget.endsWith('.gif')) return 'image/gif';

  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (upstreamContentType && upstreamContentType !== 'application/octet-stream') {
    return upstreamContentType;
  }
  return 'application/pdf';
}

async function fetchDirectExternalMedia(targetUrl: string): Promise<NextResponse | null> {
  if (!/^https?:\/\//i.test(targetUrl)) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    const parsed = new URL(targetUrl);
    const directRes = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'application/pdf,image/*,*/*;q=0.8',
        Referer: `${parsed.origin}/`,
      },
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeout);
    if (!directRes.ok) return null;
    const arrayBuf = await directRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const contentType = detectMimeType(buffer, targetUrl, directRes.headers.get('content-type'));
    if (contentType.includes('text/html')) return null;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': contentType === 'application/pdf' ? 'inline; filename="circular.pdf"' : 'inline',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

export async function GET(req: NextRequest) {
  const b = req.nextUrl.searchParams.get('b') || '';
  if (!b) {
    return NextResponse.json({ success: false, message: 'Missing parameter b' }, { status: 400 });
  }

  let decodedTarget = '';
  try {
    decodedTarget = Buffer.from(b, 'base64').toString('utf8').trim();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid parameter b' }, { status: 400 });
  }

  const safe = await isSafeMediaTarget(decodedTarget);
  if (!safe) {
    return NextResponse.json({ success: false, message: 'Forbidden media target' }, { status: 403 });
  }

  const backendBase = getBackendBaseUrl();
  const reqOrigin = req.nextUrl.origin.replace(/\/+$/, '');
  const isSelfLoop = backendBase === reqOrigin;

  if (!isSelfLoop) {
    const backendUrl = `${backendBase}/api/jobs/media-stream?b=${encodeURIComponent(b)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 14000);

    try {
      const cookieHeader = req.headers.get('cookie') || '';
      const upstream = await fetch(backendUrl, {
        headers: {
          ...(cookieHeader ? { cookie: cookieHeader } : {}),
        },
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timeout);

      if (upstream.ok) {
        const arrayBuf = await upstream.arrayBuffer();
        const buffer = Buffer.from(arrayBuf);
        const contentType = detectMimeType(buffer, decodedTarget, upstream.headers.get('content-type'));
        if (!contentType.includes('text/html')) {
          return new NextResponse(buffer, {
            status: 200,
            headers: {
              'Content-Type': contentType,
              'Content-Disposition': contentType === 'application/pdf' ? 'inline; filename="circular.pdf"' : 'inline',
              'X-Content-Type-Options': 'nosniff',
              'X-Frame-Options': 'SAMEORIGIN',
              'Cache-Control': 'public, max-age=3600',
            },
          });
        }
      }
    } catch {
      clearTimeout(timeout);
      // Fall through to direct external fetch if safe external URL
    }
  }

  // Direct fetch fallback for validated safe external http(s) URLs (prevents self-loop / upstream 502)
  const directResponse = await fetchDirectExternalMedia(decodedTarget);
  if (directResponse) {
    return directResponse;
  }

  return NextResponse.json(
    { success: false, message: 'Failed to stream media' },
    { status: 502 },
  );
}
