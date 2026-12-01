import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, ChevronRight, Sparkles, Clock, ArrowRight, Layers, Database } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { JobFeedEngine } from '@/lib/feeds/engine';
import { BangladeshDateHelper } from '@/lib/feeds/timezone';
import DailyDateJumpPicker from '@/components/shared/feeds/DailyDateJumpPicker';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'দৈনিক চাকরির আর্কাইভ ক্যালেন্ডার — Daily Job Archives | চাকরি সেবা',
  description: 'তারিখভিত্তিক সকল সরকারি, ব্যাংক ও বেসরকারি চাকরির অতীত ও বর্তমান সার্কুলার আর্কাইভ। যে কোনো দিনের প্রকাশিত সার্কুলার এক নজরে দেখুন।',
  alternates: {
    canonical: 'https://job-portal.moshiur.pro/daily-jobs'
  },
  openGraph: {
    title: 'দৈনিক চাকরির আর্কাইভ ক্যালেন্ডার | চাকরি সেবা',
    description: 'তারিখভিত্তিক সকল সরকারি, ব্যাংক ও বেসরকারি চাকরির অতীত ও বর্তমান সার্কুলার আর্কাইভ।',
    url: 'https://job-portal.moshiur.pro/daily-jobs',
    type: 'website'
  }
};

const toBn = (n: number | string) => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]);

export default async function DailyJobsDirectoryPage() {
  const jobs = await serverApi.getPublicJobs();
  const archives = JobFeedEngine.getDailyArchiveDates(jobs, 30);
  const todayInfo = BangladeshDateHelper.getBangladeshTodayDate();

  // Compute yesterday
  const todayDate = new Date(`${todayInfo.isoDate}T00:00:00Z`);
  const yesterdayDate = new Date(todayDate.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayIso = yesterdayDate.toISOString().split('T')[0];
  const yesterdayBn = BangladeshDateHelper.formatBengaliFullDate(yesterdayIso);

  // Quick dates for popular dates with jobs
  const topPopulatedDates = archives
    .filter(a => a.jobCount > 0 && a.date !== todayInfo.isoDate)
    .slice(0, 5)
    .map(a => ({
      date: a.date,
      label: a.date_bn,
      count: a.jobCount
    }));

  const quickDates = [
    { date: todayInfo.isoDate, label: `আজ (${todayInfo.dateBn})` },
    { date: yesterdayIso, label: `গতকাল (${yesterdayBn})` },
    ...topPopulatedDates
  ];

  const totalArchivedJobs = archives.reduce((acc, curr) => acc + curr.jobCount, 0);

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'দৈনিক চাকরির আর্কাইভ ক্যালেন্ডার | চাকরি সেবা',
    description: 'তারিখভিত্তিক সকল সরকারি, ব্যাংক ও বেসরকারি চাকরির অতীত ও বর্তমান সার্কুলার আর্কাইভ।',
    url: 'https://job-portal.moshiur.pro/daily-jobs',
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
        name: 'দৈনিক আর্কাইভ',
        item: 'https://job-portal.moshiur.pro/daily-jobs'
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

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Banner */}
        <div className="bg-slate-900 text-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 lg:p-10 shadow-xs border border-slate-800 relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[13px] font-bold px-3 py-1 rounded-full shadow-xs mb-3">
              <Calendar className="w-3.5 h-3.5 text-amber-300" />
              <span>তারিখভিত্তিক জব আর্কাইভ</span>
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              দৈনিক চাকরির আর্কাইভ ক্যালেন্ডার
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-2.5 leading-relaxed">
              নির্দিষ্ট ক্যালেন্ডার তারিখ অনুযায়ী প্রকাশিত সকল সরকারি গেজেট ও বেসরকারি চাকরির সার্কুলার ব্রাউজ করুন। গত ৩০ দিনের সম্পূর্ণ আর্কাইভ এখানে সংরক্ষিত রয়েছে।
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/todays-jobs"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition-all"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>আজকের চাকরির খবর ({todayInfo.dateBn})</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/latest-jobs"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 font-bold text-sm transition-all"
              >
                <span>সর্বশেষ প্রকাশিত সার্কুলার</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Interactive Calendar Date Picker Card */}
        <DailyDateJumpPicker
          todayIso={todayInfo.isoDate}
          todayBn={todayInfo.dateBn}
          quickDates={quickDates}
        />

        {/* Date Tiles Grid */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-700" />
              <span>সাম্প্রতিক প্রকাশিত তারিখসমূহ</span>
            </h2>
            <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
              <span>মোট {toBn(archives.length)}টি তারিখ</span>
              <span className="w-1 h-1 rounded-full bg-slate-300" />
              <span className="text-emerald-700 font-bold">{toBn(totalArchivedJobs)}টি সার্কুলার আর্কাইভড</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {archives.map((item) => {
              const isToday = item.date === todayInfo.isoDate;
              return (
                <Link
                  key={item.date}
                  href={`/daily-jobs/${item.date}`}
                  className={`p-4 rounded-xl border transition-all flex items-center justify-between group ${
                    isToday
                      ? 'bg-emerald-50/70 border-emerald-300/80 hover:bg-emerald-100/60 shadow-xs'
                      : item.hasJobs
                      ? 'bg-slate-50/60 border-slate-200/80 hover:bg-white hover:border-emerald-500/50 hover:shadow-sm'
                      : 'bg-slate-50/30 border-slate-100 opacity-60'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 group-hover:text-emerald-800 transition-colors">
                        {item.date_bn}
                      </span>
                      {isToday && (
                        <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          আজ
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.date}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      item.jobCount > 0 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {toBn(item.jobCount)}টি
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
