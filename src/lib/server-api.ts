import { JobCircular, PageRecord } from '@/types';

let preferredBaseUrl: string | null = null;
const responseCache = new Map<string, { expiresAt: number; data: any }>();
const inFlightRequests = new Map<string, Promise<any | null>>();

export function clearServerApiCache(pattern?: string) {
  if (!pattern) {
    responseCache.clear();
    return;
  }
  const normalized = pattern.trim();
  for (const key of Array.from(responseCache.keys())) {
    if (key.includes(normalized)) {
      responseCache.delete(key);
    }
  }
}

const getCandidateBackendUrls = (): string[] => {
  const urls: string[] = [];
  if (preferredBaseUrl) {
    urls.push(preferredBaseUrl);
  }
  const isVercel = process.env.VERCEL === '1';
  const candidates = [
    process.env.INTERNAL_BACKEND_URL,
    process.env.NEXT_PUBLIC_API_BASE_URL,
    process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : '',
    process.env.NODE_ENV === 'production' && !isVercel ? 'http://127.0.0.1:5050' : '',
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.NODE_ENV === 'production' ? 'https://job-portal.moshiur.pro' : 'http://localhost:6969',
  ];
  for (const raw of candidates) {
    const clean = (raw || '').trim().replace(/\/+$/, '');
    if (clean && !urls.includes(clean)) {
      if (process.env.NODE_ENV === 'production' && (clean.includes('localhost') || (isVercel && clean.includes('127.0.0.1')))) continue;
      urls.push(clean);
    }
  }
  return urls.length > 0 ? urls : ['http://localhost:6969'];
};

async function fetchBackendJson(path: string, revalidateSeconds = 30): Promise<any | null> {
  if (revalidateSeconds > 0) {
    const cached = responseCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const existing = inFlightRequests.get(path);
    if (existing) {
      return existing;
    }
  }

  const requestPromise = (async () => {
    for (const base of getCandidateBackendUrls()) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(`${base}${path}`, {
          next: revalidateSeconds === 0 ? { revalidate: 0 } : { revalidate: revalidateSeconds },
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (res.ok) {
          preferredBaseUrl = base;
          const json = await res.json();
          if (revalidateSeconds > 0) {
            if (responseCache.size > 500) {
              const firstKey = responseCache.keys().next().value;
              if (firstKey) responseCache.delete(firstKey);
            }
            responseCache.set(path, {
              expiresAt: Date.now() + revalidateSeconds * 1000,
              data: json,
            });
          }
          return json;
        }
        // Backend explicitly returned JSON 404; avoid trying other fallback base URLs
        if (res.status === 404 && (res.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
          preferredBaseUrl = base;
          return { __httpNotFound: true };
        }
      } catch {
        // Try next candidate backend URL
      }
    }
    return null;
  })();

  if (revalidateSeconds > 0) {
    inFlightRequests.set(path, requestPromise);
  }
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(path);
  }
}

const DEFAULT_SETTINGS_SHAPE = {
  id: 'global',
  siteName: 'চাকরি সেবা',
  tagline: 'বাংলাদেশের বিশ্বস্ত সরকারি ও ব্যাংক চাকরি আবেদন প্ল্যাটফর্ম',
  contactEmail: 'support@moshiur.pro',
  supportPhone: '',
  general: {
    siteName: 'চাকরি সেবা',
    tagline: 'বাংলাদেশের বিশ্বস্ত সরকারি ও ব্যাংক চাকরি আবেদন প্ল্যাটফর্ম',
    contactEmail: 'support@moshiur.pro',
    supportPhone: '',
    whatsappNumber: '',
    heroHeadline: 'সঠিক তথ্যে নির্ভুল সরকারি ও ব্যাংক চাকরি আবেদন',
    footerCopyright: `© ${new Date().getFullYear()} চাকরি সেবা (Chakri Sheba)। সর্বস্বত্ব সংরক্ষিত।`,
  },
  workflow: {
    defaultServiceFee: 50,
    autoVerifyEmails: false,
    allowWalletSplit: true,
    enableAiResumeImport: true,
  },
  operational: {
    maintenanceMode: false,
    allowRegistration: true,
    bkashNumber: '',
    nagadNumber: '',
  },
  headerLinks: [],
  footerLinks: { columns: [] },
  seo: {},
};

export const serverApi = {
  async getPlatformSettings() {
    const data = await fetchBackendJson('/api/cms/settings', 60);
    const live = data?.settings || data?.data;
    return live || DEFAULT_SETTINGS_SHAPE;
  },

  async getPublicStats() {
    const data = await fetchBackendJson('/api/cms/public-stats', 60);
    return (
      data?.stats ||
      data?.data || {
        publishedJobs: 0,
        totalCandidates: 0,
        totalApplications: 0,
        completedApplications: 0,
        totalSubscribers: 0,
        totalOrganizations: 0,
      }
    );
  },

  async getPublicReviews(): Promise<any[]> {
    const data = await fetchBackendJson('/api/cms/reviews', 60);
    const list = data?.reviews || data?.data;
    return Array.isArray(list) ? list : [];
  },

  async getCmsPages(): Promise<PageRecord[]> {
    const data = await fetchBackendJson('/api/cms/pages', 60);
    const list = data?.pages || data?.data;
    return Array.isArray(list) ? list : [];
  },

  async getCmsPageBySlug(slug: string): Promise<PageRecord | null> {
    const clean = slug.replace(/^\/+/, '') || 'home';
    // Use 60s ISR cache so RootLayout does not opt every route out of static/ISR caching
    const data = await fetchBackendJson(`/api/cms/pages/${encodeURIComponent(clean)}`, 60);
    const page = data?.page || data?.data;
    if (page && page.status === 'published') return page as PageRecord;
    return null;
  },

  async getContentPosts(kind?: 'blog' | 'guide'): Promise<any[]> {
    const q = kind ? `?kind=${encodeURIComponent(kind)}` : '';
    const data = await fetchBackendJson(`/api/cms/content${q}`, 60);
    const list = data?.posts || data?.data;
    return Array.isArray(list) ? list : [];
  },

  async getContentPostBySlug(slug: string): Promise<any | null> {
    const data = await fetchBackendJson(`/api/cms/content/${encodeURIComponent(slug)}`, 60);
    return data?.post || data?.data || null;
  },

  async getPublicJobs(limit = 100): Promise<JobCircular[]> {
    const requested = Math.max(1, Number(limit) || 100);
    const perPage = Math.min(100, requested);
    const firstPageData = await fetchBackendJson(`/api/jobs?limit=${perPage}&page=1`, 30);
    const firstList = Array.isArray(firstPageData?.jobs || firstPageData?.data)
      ? ((firstPageData.jobs || firstPageData.data) as JobCircular[])
      : [];

    let combined = firstList;
    const total = Number(firstPageData?.total ?? firstPageData?.meta?.total ?? firstList.length);

    if (requested > 100 && total > 100 && firstList.length === 100) {
      const secondPageData = await fetchBackendJson(`/api/jobs?limit=100&page=2`, 30);
      const secondList = Array.isArray(secondPageData?.jobs || secondPageData?.data)
        ? ((secondPageData.jobs || secondPageData.data) as JobCircular[])
        : [];
      const seenIds = new Set(combined.map((j) => j.id));
      for (const item of secondList) {
        if (item?.id && !seenIds.has(item.id)) {
          seenIds.add(item.id);
          combined.push(item);
        }
      }
    }

    return combined
      .slice(0, requested)
      .filter((j: any) => !j?.deletedAt && j?.status !== 'DELETED' && j?.status !== 'ARCHIVED');
  },

  async getJobFeed(
    feed: 'latest-jobs' | 'todays-jobs' | 'closing-soon' | 'deadline-today' | 'featured-jobs' | 'updated-circulars',
  ): Promise<JobCircular[]> {
    const data = await fetchBackendJson(`/api/jobs/${feed}`, 30);
    const list = data?.jobs || data?.data;
    return Array.isArray(list) ? (list as JobCircular[]) : [];
  },

  async getDailyJobs(date?: string): Promise<JobCircular[]> {
    const path = date ? `/api/jobs/daily/${encodeURIComponent(date)}` : '/api/jobs/daily';
    const data = await fetchBackendJson(path, 30);
    const list = data?.jobs || data?.data;
    return Array.isArray(list) ? (list as JobCircular[]) : [];
  },

  async getJobByIdOrSlug(idOrSlug: string): Promise<JobCircular | null> {
    let clean = String(idOrSlug || '').trim();
    try {
      clean = decodeURIComponent(clean);
    } catch {}
    if (!clean) return null;
    const data = await fetchBackendJson(`/api/jobs/${encodeURIComponent(clean)}`, 60);
    if (data?.__httpNotFound) return null;
    const job = data?.job || data?.data;
    if (job && (job.id || job.slug)) {
      if ((job as any).deletedAt || (job as any).status === 'DELETED') return null;
      return job as JobCircular;
    }
    // Fallback only on network/server failure, not 404
    const publicJobs = await this.getPublicJobs(100);
    const matched = publicJobs.find((j) => j.id === clean || j.slug === clean);
    return matched || null;
  },

  async getCategories(): Promise<any[]> {
    const data = await fetchBackendJson('/api/jobs/categories', 60);
    const list = data?.data || data?.categories;
    if (!Array.isArray(list)) return [];
    const bySlug = new Map<string, any>();
    list.forEach((c: any) => bySlug.set(c.slug, c));
    return list.map((c: any) => {
      const parent = c.parentSlug ? bySlug.get(c.parentSlug) : null;
      return {
        ...c,
        id: c.id,
        slug: c.slug,
        name_bn: c.titleBn || c.name_bn || c.titleEn || c.slug,
        name_en: c.titleEn || c.name_en || c.slug,
        description_bn: c.description || c.description_bn || '',
        icon: c.icon || 'Briefcase',
        parent_id: parent?.id || c.parent_id || null,
        is_active: c.isActive !== false && c.is_active !== false,
        order_index: c.orderIndex ?? c.order_index ?? 0,
        seo_title: c.seo_title || `${c.titleBn || c.titleEn} নিয়োগ বিজ্ঞপ্তি ২০২৬ | চাকরি সেবা`,
        seo_description: c.seo_description || c.description || '',
      };
    });
  },

  async getOrganizations(): Promise<any[]> {
    const data = await fetchBackendJson('/api/jobs/organizations', 60);
    const list = data?.organizations || data?.data;
    return Array.isArray(list) ? list : [];
  },

  async getOrganizationBySlug(slug: string): Promise<{ organization: any; jobs: JobCircular[] } | null> {
    const data = await fetchBackendJson(`/api/jobs/organizations/${encodeURIComponent(slug)}`, 30);
    if (!data?.organization) return null;
    return {
      organization: data.organization,
      jobs: Array.isArray(data.jobs) ? data.jobs : [],
    };
  },
};
