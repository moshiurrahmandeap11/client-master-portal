import { NextResponse } from 'next/server';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');
  const rawJobs = await serverApi.getPublicJobs(100);
  const excludedPubStatuses = new Set([
    'UNPUBLISHED',
    'DRAFT',
    'CONTENT_IN_PROGRESS',
    'PENDING_REVIEW',
    'CHANGES_REQUESTED',
    'SCHEDULED',
    'REJECTED',
    'PUBLICATION_FAILED',
    'ARCHIVED',
    'CANCELLED',
  ]);
  const jobs = rawJobs
    .filter((job: any) => {
      if (!job || job.deletedAt) return false;
      if (job.id?.startsWith('draft-')) return false;
      if (['UNPUBLISHED', 'DRAFT', 'ARCHIVED', 'DELETED'].includes(job.status)) return false;
      if (job.publicationStatus && excludedPubStatuses.has(job.publicationStatus)) return false;
      return true;
    })
    .slice(0, 50);

  const itemsXml = jobs
    .map((job) => {
      const link = `${baseUrl}/jobs/${encodeURIComponent(job.slug || job.id)}`;
      const title = escapeXml(job.title || 'চাকরির বিজ্ঞপ্তি');
      const org = escapeXml(job.organization || '');
      const desc = escapeXml(`${job.organization || ''} — ${job.title || ''} (আবেদনের শেষ তারিখ: ${job.deadline || 'শীঘ্রই'})`);
      const pubDate = job.publishedDate && !isNaN(Date.parse(job.publishedDate))
        ? new Date(job.publishedDate).toUTCString()
        : new Date().toUTCString();

      return `    <item>
      <title>${title}${org ? ` — ${org}` : ''}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${desc}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>চাকরি সেবা — সর্বশেষ চাকরির বিজ্ঞপ্তি</title>
    <link>${baseUrl}</link>
    <description>বাংলাদেশের সকল সরকারি ও বেসরকারি চাকরির নিয়মিত আপডেট</description>
    <language>bn</language>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
