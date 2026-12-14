import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearServerApiCache } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

function isAuthorized(req: NextRequest, bodySecret?: string): boolean {
  const configuredSecret = process.env.REVALIDATE_SECRET;
  if (!configuredSecret) return true;
  const headerSecret = req.headers.get('x-revalidate-secret') || req.nextUrl.searchParams.get('secret');
  return bodySecret === configuredSecret || headerSecret === configuredSecret;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    if (!isAuthorized(req, body?.secret)) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const pathsToRevalidate = new Set<string>();
    const slug = typeof body?.slug === 'string' ? body.slug.trim() : '';
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    const type = typeof body?.type === 'string' ? body.type.trim() : '';

    if (typeof body?.path === 'string' && body.path.trim()) {
      pathsToRevalidate.add(body.path.trim());
    }
    if (Array.isArray(body?.paths)) {
      for (const p of body.paths) {
        if (typeof p === 'string' && p.trim()) {
          const cleanPath = p.trim();
          pathsToRevalidate.add(cleanPath);
          if (cleanPath.startsWith('/jobs/')) {
            const segment = cleanPath.slice('/jobs/'.length);
            if (segment) {
              try {
                pathsToRevalidate.add(`/jobs/${decodeURIComponent(segment)}`);
              } catch {}
              try {
                pathsToRevalidate.add(`/jobs/${encodeURIComponent(decodeURIComponent(segment))}`);
              } catch {}
            }
          }
        }
      }
    }

    if (slug) {
      pathsToRevalidate.add(`/jobs/${slug}`);
      pathsToRevalidate.add(`/jobs/${encodeURIComponent(slug)}`);
    }
    if (id) {
      pathsToRevalidate.add(`/jobs/${id}`);
    }

    const hasJobPath = Array.from(pathsToRevalidate).some(
      (p) => p === '/' || p === '/jobs' || p === '/rss.xml' || p.startsWith('/jobs/'),
    );

    if (slug || id || type === 'job' || hasJobPath) {
      pathsToRevalidate.add('/');
      pathsToRevalidate.add('/jobs');
      pathsToRevalidate.add('/latest-jobs');
      pathsToRevalidate.add('/todays-jobs');
      pathsToRevalidate.add('/rss.xml');
      pathsToRevalidate.add('/sitemap.xml');
      revalidatePath('/jobs/[id]', 'page');
      clearServerApiCache('/api/jobs');
    }

    if (type === 'settings' || type === 'cms' || pathsToRevalidate.has('/')) {
      clearServerApiCache('/api/cms');
      revalidatePath('/', 'layout');
    }

    if (type === 'all' || pathsToRevalidate.size === 0) {
      clearServerApiCache();
      pathsToRevalidate.add('/');
      pathsToRevalidate.add('/jobs');
      revalidatePath('/', 'layout');
    }

    for (const p of pathsToRevalidate) {
      try {
        revalidatePath(p);
      } catch {
        // Ignore invalid path errors
      }
    }

    return NextResponse.json({
      success: true,
      revalidated: true,
      paths: Array.from(pathsToRevalidate),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Revalidation failed' },
      { status: 500 },
    );
  }
}
