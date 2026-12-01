import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { Clock, AlertTriangle, ArrowRight, Building2, Calendar, MapPin, Banknote, Sparkles } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { CentralDeadlineEngine } from '@/lib/deadlines/engine';
import { BangladeshDateHelper } from '@/lib/feeds/timezone';
import DeadlineCountdown from '@/components/shared/deadlines/DeadlineCountdown';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'আজ শেষ ডেডলাইন — আজকের মধ্যে আবেদনের শেষ সময় যেসব চাকরির | চাকরি সেবা',
  description: 'যেসব সরকারি ও ব্যাংক চাকরির আবেদনের শেষ তারিখ ও সময় আজ রাত ১১:৫৯ মিনিটে শেষ হবে। শেষ মুহূর্তের সার্ভার জ্যাম এড়াতে দ্রুত ১-ক্লিকে আবেদন সম্পন্ন করুন।',
  alternates: {
    canonical: 'https://job-portal.moshiur.pro/deadline-today'
  },
  openGraph: {
    title: 'আজ শেষ ডেডলাইনের চাকরির সার্কুলার | চাকরি সেবা',
    description: 'আজকের মধ্যে অনলাইনে আবেদনের শেষ সময় যেসব নিয়োগ বিজ্ঞপ্তির।',
    url: 'https://job-portal.moshiur.pro/deadline-today',
    type: 'website'
  }
};

export default async function DeadlineTodayPage() {
  const allJobs = await serverApi.getPublicJobs();
  const todayJobs: any[] = [];

  for (const job of allJobs) {
    if (job.id.startsWith('draft-') || (job as any).publicationStatus === 'UNPUBLISHED') {
      continue;
    }
    const evalResult = CentralDeadlineEngine.evaluateDeadline(job);
    if (evalResult.isClosingToday && !evalResult.isClosed) {
      todayJobs.push({
        ...job,
        evaluation: evalResult
      });
    }
  }

  const todayInfo = BangladeshDateHelper.getBangladeshTodayDate();

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'আজ শেষ ডেডলাইনের চাকরির সার্কুলার | চাকরি সেবা',
    description: 'আজকের মধ্যে অনলাইনে আবেদনের শেষ সময় যেসব নিয়োগ বিজ্ঞপ্তির।',
    url: 'https://job-portal.moshiur.pro/deadline-today',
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
        name: 'আজকের ডেডলাইন',
        item: 'https://job-portal.moshiur.pro/deadline-today'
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

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Hub Navigator Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/deadline-today"
            className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-700 text-white shadow-xs flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>আজকের ডেডলাইন ({todayInfo.dateBn})</span>
          </Link>
          <Link
            href="/closing-soon"
            className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            জরুরি ডেডলাইন (৪৮-৭২ ঘণ্টা)
          </Link>
          <Link
            href="/deadline-approaching"
            className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            সকল সমাগত ডেডলাইন
          </Link>
        </div>

        {/* Header Banner */}
        <div className="bg-red-600 text-white rounded-3xl p-6 sm:p-8 lg:p-10 shadow-xs border border-red-700 relative overflow-hidden">
          <div className="max-w-3xl space-y-3 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold animate-pulse">
              <Clock className="w-4 h-4 text-rose-400" />
              <span>আজকের জরুরি ডেডলাইন — {todayInfo.dateBn} ({todayInfo.dayBn})</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              আজকেই আবেদনের শেষ সময় ({CentralDeadlineEngine.toBn(todayJobs.length)}টি সার্কুলার)
            </h1>
            <p className="text-sm sm:text-base text-rose-100/90 leading-relaxed">
              উক্ত সার্কুলারসমূহের অনলাইনে ফরম পূরণ ও এসএমএস ফি প্রদানের সময় আজ রাত ১১:৫৯ মিনিটে শেষ হবে। শেষ মুহূর্তের টেলিটক সার্ভার ট্রাফিক জ্যাম এড়াতে দ্রুত ১-ক্লিকে আবেদন সম্পন্ন করুন।
            </p>
          </div>
        </div>

        {/* Jobs Grid */}
        {todayJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todayJobs.map(job => (
              <div 
                key={job.id}
                className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:border-rose-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                      {job.categoryLabel}
                    </span>
                    <DeadlineCountdown
                      jobId={job.id}
                      deadlineText={job.deadline}
                      initialDaysRemaining={0}
                      compact={true}
                    />
                  </div>

                  <h3 className="text-base font-bold text-slate-900 hover:text-rose-700 transition-colors">
                    <Link href={`/jobs/${job.slug || job.id}`}>{job.title}</Link>
                  </h3>

                  <div className="text-xs text-slate-600 flex items-center gap-1.5 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span>{job.organization}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-slate-400">পদসংখ্যা: </span>
                      <strong className="text-slate-800 font-bold">{CentralDeadlineEngine.toBn(job.totalPosts)}টি</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">সরকারি ফি: </span>
                      <strong className="text-slate-800 font-bold">৳{job.govtFee}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <Link
                    href={`/jobs/${job.slug || job.id}`}
                    className="text-xs font-bold text-slate-700 hover:text-rose-600 transition-colors"
                  >
                    বিস্তারিত সার্কুলার
                  </Link>

                  <Link
                    href={`/apply/${job.id}`}
                    className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold shadow-sm transition-colors flex items-center gap-1"
                  >
                    <span>১-ক্লিকে এখনই আবেদন</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <Clock className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-lg font-bold text-slate-800">আজ কোনো সার্কুলারের ডেডলাইন নেই</h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                আজকের তারিখে ({todayInfo.dateBn}) কোনো চাকরির আবেদনের নির্ধারিত সময়সীমা শেষ হচ্ছে না। আগামী ৪৮ থেকে ৭২ ঘণ্টার মধ্যে শেষ হতে যাওয়া সার্কুলারগুলো দেখতে পারেন।
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/closing-soon"
                className="px-4 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs"
              >
                জরুরি ডেডলাইন (৪৮-৭২ ঘণ্টা)
              </Link>
              <Link
                href="/latest-jobs"
                className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition-all"
              >
                নতুন প্রকাশিত চাকরি
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
