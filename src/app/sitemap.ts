import { MetadataRoute } from 'next';
import { serverApi } from '@/lib/server-api';
import { JobFeedEngine } from '@/lib/feeds/engine';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

  const staticRoutes = [
    '',
    '/jobs',
    '/latest-jobs',
    '/todays-jobs',
    '/daily-jobs',
    '/featured-jobs',
    '/closing-soon',
    '/deadline-today',
    '/updated-circulars',
    '/government-jobs',
    '/private-jobs',
    '/job-categories',
    '/deadline-approaching',
    '/bank-jobs',
    '/teacher-jobs',
    '/ngo-jobs',
    '/it-jobs',
    '/medical-jobs',
    '/tutoring-jobs',
    '/part-time-jobs',
    '/internships',
    '/fresher-jobs',
    '/marketing-jobs',
    '/engineering-jobs',
    '/accounting-finance-jobs',
    '/jobs/jsc-pass',
    '/jobs/ssc-pass',
    '/jobs/hsc-pass',
    '/jobs/diploma-pass',
    '/jobs/bachelor-degree',
    '/jobs/masters-degree',
    '/jobs/no-experience',
    '/organizations',
    '/organizations/bangladesh-bank',
    '/organizations/bpsc',
    '/organizations/government-ministries',
    '/organizations/government-directorates',
    '/exam-notices',
    '/admit-cards',
    '/exam-results',
    '/written-exam-results',
    '/viva-notices',
    '/exam-preparation',
    '/previous-year-questions',
    '/question-bank',
    '/mcq',
    '/model-tests',
    '/career-guides',
    '/career-guides/cv-writing',
    '/career-guides/online-job-application',
    '/career-guides/interview-preparation',
    '/career-guides/viva-preparation',
    '/career-guides/job-exam-preparation',
    '/career-guides/job-search-tips',
    '/career-advice',
    '/blog',
    '/photo-resizer',
    '/age-calculator',
    '/about-us',
    '/contact-us',
    '/faq',
    '/editorial-policy',
    '/job-verification-policy',
    '/corrections-policy',
    '/report-a-job',
    '/privacy-policy',
    '/terms-and-conditions',
    '/disclaimer',
    '/job-alerts'
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/jobs' || route === '/todays-jobs' || route === '/latest-jobs' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : (route === '/todays-jobs' || route === '/latest-jobs') ? 0.9 : route.startsWith('/jobs') ? 0.9 : 0.7,
  }));

  let canonicalJobs = await serverApi.getPublicJobs(200);
  if (!canonicalJobs || canonicalJobs.length === 0) {
    canonicalJobs = await serverApi.getPublicJobs(50);
  }
  const eligibleJobs = JobFeedEngine.filterPublicEligibleJobs(canonicalJobs, true);

  const jobEntries: MetadataRoute.Sitemap = eligibleJobs
    .filter(job => {
      if ((job as any).deletedAt || (job as any).status === 'DELETED') return false;
      const pubStatus = (job as any).publicationStatus;
      return (
        pubStatus !== 'UNPUBLISHED' &&
        pubStatus !== 'DRAFT' &&
        pubStatus !== 'CONTENT_IN_PROGRESS' &&
        pubStatus !== 'PENDING_REVIEW' &&
        pubStatus !== 'CHANGES_REQUESTED' &&
        pubStatus !== 'SCHEDULED' &&
        pubStatus !== 'REJECTED' &&
        pubStatus !== 'ARCHIVED'
      );
    })
    .map((job) => ({
      url: `${baseUrl}/jobs/${encodeURIComponent(job.slug || job.id)}`,
      lastModified: (job as any).lastUpdatedDate ? new Date((job as any).lastUpdatedDate) : new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    }));

  const categories = await serverApi.getCategories();
  const activeCategories = Array.isArray(categories) ? categories.filter((c: any) => c.isActive !== false && c.is_active !== false) : [];
  const categoryEntries: MetadataRoute.Sitemap = activeCategories.map((cat: any) => ({
    url: `${baseUrl}/categories/${cat.slug}`,
    lastModified: cat.updatedAt || cat.updated_at ? new Date(cat.updatedAt || cat.updated_at) : new Date(),
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  // Daily archive date entries that have real jobs
  const archiveDates = JobFeedEngine.getDailyArchiveDates(eligibleJobs, 30).filter(a => a.hasJobs);
  const archiveEntries: MetadataRoute.Sitemap = archiveDates.map((a) => ({
    url: `${baseUrl}/daily-jobs/${a.date}`,
    lastModified: new Date(a.date),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [...staticEntries, ...categoryEntries, ...archiveEntries, ...jobEntries];
}
