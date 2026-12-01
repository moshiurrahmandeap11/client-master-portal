import React from 'react';
import { Metadata } from 'next';
import { serverApi } from '@/lib/server-api';
import { JobFeedEngine } from '@/lib/feeds/engine';
import JobFeedClient from '@/components/shared/feeds/JobFeedClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'সর্বশেষ চাকরির বিজ্ঞপ্তি ২০২৬ — Latest Job Circulars in Bangladesh | চাকরি সেবা',
  description: 'বাংলাদেশের সকল নতুন সরকারি চাকরি, ব্যাংক জব, বেসরকারি ও আন্তর্জাতিক চাকরির সর্বশেষ নিয়োগ বিজ্ঞপ্তি। প্রতিদিনের নতুন চাকরি সার্কুলার অনলাইনে দেখুন।',
  alternates: {
    canonical: 'https://job-portal.moshiur.pro/latest-jobs'
  },
  openGraph: {
    title: 'সর্বশেষ চাকরির বিজ্ঞপ্তি ২০২৬ | চাকরি সেবা',
    description: 'বাংলাদেশের সকল নতুন সরকারি ও ব্যাংক চাকরির সর্বশেষ নিয়োগ বিজ্ঞপ্তি।',
    url: 'https://job-portal.moshiur.pro/latest-jobs',
    type: 'website'
  }
};

export default async function LatestJobsPage() {
  const [jobs, rawCategories] = await Promise.all([
    serverApi.getPublicJobs(),
    serverApi.getCategories(),
  ]);
  const categories = rawCategories
    .filter((c: any) => c.isActive !== false && c.is_active !== false)
    .map((c: any) => ({
      id: c.id,
      name_bn: c.titleBn || c.name_bn || c.titleEn || c.slug,
      slug: c.slug,
    }));

  const initialResult = JobFeedEngine.getFeed(jobs, { feedType: 'latest', limit: 9 }, []);

  // CollectionPage & BreadcrumbList structured schemas (Strictly NO JobPosting on feed pages)
  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'সর্বশেষ চাকরির বিজ্ঞপ্তি ২০২৬ | চাকরি সেবা',
    description: 'বাংলাদেশের সকল নতুন সরকারি ও ব্যাংক চাকরির সর্বশেষ নিয়োগ বিজ্ঞপ্তি।',
    url: 'https://job-portal.moshiur.pro/latest-jobs',
    isPartOf: {
      '@type': 'WebSite',
      name: 'চাকরি সেবা (Chakri Sheba)',
      url: 'https://job-portal.moshiur.pro'
    }
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'হোম',
        item: 'https://job-portal.moshiur.pro'
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'সর্বশেষ চাকরি',
        item: 'https://job-portal.moshiur.pro/latest-jobs'
      }
    ]
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="max-w-7xl mx-auto">
        <JobFeedClient
          feedType="latest"
          title="সর্বশেষ চাকরির বিজ্ঞপ্তি ২০২৬"
          subtitle="বাংলাদেশ সরকারের বিভিন্ন মন্ত্রণালয়, ব্যাংক, স্বায়ত্তশাসিত প্রতিষ্ঠান ও শীর্ষ কর্পোরেটের সদ্য প্রকাশিত সকল চলমান চাকরির সার্কুলার এক প্ল্যাটফর্মে।"
          initialResult={initialResult}
          categories={categories}
        />
      </div>
    </div>
  );
}
