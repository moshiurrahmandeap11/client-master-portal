import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function getBackendBaseUrl(): string {
  const raw =
    process.env.INTERNAL_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    (process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '')
      : '') ||
    'http://localhost:6969';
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

  const backendUrl = `${getBackendBaseUrl()}/api/jobs/media-stream?b=${encodeURIComponent(b)}`;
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

    if (!upstream.ok) {
      return NextResponse.json(
        { success: false, message: `Upstream error: ${upstream.status}` },
        { status: upstream.status },
      );
    }

    const arrayBuf = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const contentType = detectMimeType(buffer, decodedTarget, upstream.headers.get('content-type'));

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
  } catch (err: any) {
    clearTimeout(timeout);
    const isTimeout = err?.name === 'AbortError';
    return NextResponse.json(
      { success: false, message: isTimeout ? 'Upstream timeout' : 'Failed to stream media' },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
