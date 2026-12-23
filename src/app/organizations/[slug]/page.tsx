import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { toBn } from '@/lib/utils';
import { 
  Building2, 
  ExternalLink, 
  ChevronLeft, 
  Briefcase, 
  Users, 
  Calendar, 
  DollarSign, 
  ShieldCheck, 
  ArrowRight,
  Sparkles,
  Layers,
  History,
  CheckCircle2,
  Clock,
  FileText
} from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { JobCircular } from '@/types';
import JobLogo from '@/components/shared/JobLogo';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}



function normalizeStr(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]/g, '');
}

function extractAcronym(name: string): string {
  const match = name.match(/\(([^)]+)\)/);
  if (match && match[1]) {
    return match[1].toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  return '';
}

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug).trim();
  const normSlug = normalizeStr(decoded);
  const [directOrg, allOrganizations] = await Promise.all([
    serverApi.getOrganizationBySlug(decoded),
    serverApi.getOrganizations(),
  ]);
  const matchedOrg = directOrg?.organization || allOrganizations.find((c: any) => {
    const normName = normalizeStr(c.name || '');
    const normBn = c.nameBn ? normalizeStr(c.nameBn) : '';
    return c.slug === decoded || normName.includes(normSlug) || normBn.includes(normSlug) || normSlug.includes(normName);
  });

  if (!matchedOrg && !(directOrg?.jobs && directOrg.jobs.length > 0)) {
    return {
      title: 'প্রতিষ্ঠান পাওয়া যায়নি | চাকরি সেবা',
      description: 'অনুসন্ধানকৃত নিয়োগকারী প্রতিষ্ঠানটি খুঁজে পাওয়া যায়নি।',
      robots: { index: false, follow: false },
    };
  }

  const displayName = matchedOrg?.nameBn || matchedOrg?.name || decoded;
  const canonical = `${SITE_URL}/organizations/${encodeURIComponent(matchedOrg?.slug || decoded)}`;
  const title = `${displayName} নিয়োগ সার্কুলার ও শূন্যপদসমূহ | চাকরি সেবা`;
  const description = `${displayName}-এর সর্বশেষ সরকারি ও স্বায়ত্তশাসিত নিয়োগ বিজ্ঞপ্তি, পদসংখ্যা, বেতন স্কেল ও আবেদনের বিস্তারিত নিয়মাবলী।`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'চাকরি সেবা (Chakri Sheba)',
      locale: 'bn_BD',
      type: 'website',
    },
  };
}

export default async function OrganizationDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug).trim();
  const normSlug = normalizeStr(decodedSlug);

  const [directOrg, allJobs, allOrganizations] = await Promise.all([
    serverApi.getOrganizationBySlug(decodedSlug),
    serverApi.getPublicJobs(),
    serverApi.getOrganizations(),
  ]);

  // 1. Find all matching jobs for this organization
  const matchingJobs = directOrg?.jobs?.length
    ? directOrg.jobs
    : allJobs.filter(job => {
        if (!job.organization) return false;
        const normOrg = normalizeStr(job.organization);
        const acronym = extractAcronym(job.organization);

        if (normOrg.includes(normSlug) || normSlug.includes(normOrg)) return true;
        if (acronym && normSlug.includes(acronym)) return true;
        if (job.organization.toLowerCase().includes(decodedSlug.toLowerCase())) return true;
        return false;
      });

  // 2. Find matching organization profile if any
  const matchedOrg = directOrg?.organization || allOrganizations.find((c: any) => {
    const normName = normalizeStr(c.name || '');
    const normBn = c.nameBn ? normalizeStr(c.nameBn) : '';
    return c.slug === decodedSlug || normName.includes(normSlug) || normBn.includes(normSlug) || normSlug.includes(normName);
  });

  // Return a real HTTP 404 when neither an organization profile nor matching jobs exist
  if (!matchedOrg && matchingJobs.length === 0) {
    notFound();
  }

  // Determine Organization Display Attributes
  const primaryJob = matchingJobs[0];
  const orgName = matchedOrg?.nameBn || matchedOrg?.name || primaryJob?.organization || decodedSlug;
  const logoUrl = matchedOrg?.logoUrl || primaryJob?.logo || '';
  const orgType = matchedOrg?.type || primaryJob?.orgType || 'সরকারি / স্বায়ত্তশাসিত প্রতিষ্ঠান';
  const officialWebsite = matchedOrg?.websiteUrl || primaryJob?.officialLink || '';
  const totalVacancies = matchingJobs.reduce((sum, j) => sum + (Number(j.totalPosts) || 1), 0);

  // Only real archived records (no fabricated past gazettes)
  const pastRecruitmentHistory: Array<{
    year: string;
    title: string;
    posts: number;
    status: string;
    examType: string;
    gazetteNo: string;
  }> = [];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-0 py-6 space-y-6 text-slate-800">
      
      {/* 1. Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-emerald-700 transition-colors flex items-center gap-1">
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>হোম</span>
        </Link>
        <span>/</span>
        <Link href="/organizations" className="hover:text-emerald-700 transition-colors">
          প্রতিষ্ঠান ডিরেক্টরি
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-bold truncate max-w-xs sm:max-w-md">
          {orgName}
        </span>
      </nav>

      {/* 2. Organization Header Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-7 border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <JobLogo logo={logoUrl} organization={orgName} size="lg" />

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-0.5 rounded-md border border-slate-200">
                  ভেরিফাইড প্রতিষ্ঠান
                </span>
                <span className="bg-slate-100 text-slate-600 text-xs font-medium px-2.5 py-0.5 rounded-md border border-slate-200">
                  {orgType}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                {orgName}
              </h1>

              <p className="text-xs sm:text-sm text-slate-500">
                গণপ্রজাতন্ত্রী বাংলাদেশ সরকার অনুমোদিত নিয়োগকারী কর্তৃপক্ষ
              </p>
            </div>
          </div>

          {officialWebsite && (
            <div className="shrink-0">
              <a
                href={officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-bold transition-colors"
              >
                <span>অফিসিয়াল ওয়েবসাইট</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>

        {/* Aggregate Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 mt-5 border-t border-slate-100">
          <div className="bg-slate-50 px-3.5 py-3 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-medium text-slate-500 block">চলমান সার্কুলার</span>
            <span className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 block">
              {toBn(matchingJobs.length)} টি বিজ্ঞপ্তি
            </span>
          </div>

          <div className="bg-slate-50 px-3.5 py-3 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-medium text-slate-500 block">মোট শূন্যপদ</span>
            <span className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 block">
              {toBn(totalVacancies)} জন
            </span>
          </div>

          <div className="bg-slate-50 px-3.5 py-3 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-medium text-slate-500 block">বিগত নিয়োগ রেকর্ড</span>
            <span className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 block">
              {toBn(pastRecruitmentHistory.length)} টি সার্কুলার
            </span>
          </div>

          <div className="bg-slate-50 px-3.5 py-3 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-medium text-slate-500 block">নিয়োগ পদ্ধতি</span>
            <span className="text-sm sm:text-base font-bold text-slate-900 mt-0.5 block">
              অনলাইন / টেলিটক
            </span>
          </div>
        </div>
      </div>

      {/* 3. Live Circulars Section */}
      <div className="space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              চলমান সকল নিয়োগ সার্কুলার ({toBn(matchingJobs.length)})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              এই প্রতিষ্ঠানের সকল ক্যাডার ও নন-ক্যাডার পদের পূর্ণাঙ্গ বিবরণী ও আবেদনের লিংক
            </p>
          </div>
        </div>

        {matchingJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {matchingJobs.map((job) => {
              const hasPositions = job.positions && job.positions.length > 0;
              const positionsCount = hasPositions ? job.positions!.length : 1;
              const govtFee = job.govtFee ?? 200;
              const totalFee = govtFee + (job.serviceFee ?? 80);

              return (
                <div 
                  key={job.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-500 transition-all p-5 sm:p-6 flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="bg-slate-100 text-slate-700 border border-slate-200 text-[11px] sm:text-xs font-medium px-2.5 py-0.5 rounded-md">
                          {job.categoryLabel || 'সরকারি চাকরি'}
                        </span>
                        <span className="bg-slate-100 text-slate-700 border border-slate-200 text-[11px] sm:text-xs font-medium px-2.5 py-0.5 rounded-md">
                          {job.grade || '৯ম গ্রেড'}
                        </span>
                        {hasPositions && (
                          <span className="bg-slate-100 text-slate-700 border border-slate-200 text-[11px] sm:text-xs font-medium px-2.5 py-0.5 rounded-md">
                            {toBn(positionsCount)} টি ভিন্ন পদ
                          </span>
                        )}
                      </div>

                      <div className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-0.5 rounded-md text-xs font-semibold shrink-0">
                        বাকি {toBn(job.daysRemaining ?? 15)} দিন
                      </div>
                    </div>

                    <h3 className="text-lg font-black text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                      <Link href={`/jobs/${job.id}`}>
                        {job.title}
                      </Link>
                    </h3>

                    {/* Positions Breakdown list if available */}
                    {hasPositions && (
                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1.5 text-xs">
                        <span className="font-bold text-slate-700 block text-[11px] uppercase tracking-wider">
                          অন্তর্ভুক্ত পদবীসমূহ:
                        </span>
                        <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                          {job.positions!.map((pos, pIdx) => (
                            <div key={pIdx} className="flex items-center justify-between text-slate-600 border-b border-slate-200/50 pb-1 last:border-none">
                              <span className="font-semibold truncate max-w-[200px]">{pos.title}</span>
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-bold">{pos.grade}</span>
                                <span className="text-emerald-700 font-bold">{toBn(pos.posts)} জন</span>
                                {pos.govtFee && (
                                  <span className="text-slate-500 font-medium">৳{toBn(pos.govtFee)}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Specs Grid */}
                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">মোট শূন্যপদ</span>
                        <span className="font-black text-slate-900 text-sm">{toBn(job.totalPosts)} জন</span>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">আবেদন ফি</span>
                        <span className="font-bold text-emerald-800 text-sm">৳{toBn(totalFee)} (চার্জ সহ)</span>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 col-span-2">
                        <span className="text-slate-400 block text-[11px]">ন্যূনতম শিক্ষাগত যোগ্যতা</span>
                        <span className="font-semibold text-slate-800 truncate block">{job.minEducation}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium">
                      শেষ তারিখ: <span className="font-bold text-slate-800">{job.deadline}</span>
                    </span>

                    <Link
                      href={`/jobs/${job.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors shadow-2xs"
                    >
                      <span>বিস্তারিত ও আবেদন</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-800">
              বর্তমানে এই প্রতিষ্ঠানে কোনো সক্রিয় নিয়োগ বিজ্ঞপ্তি নেই
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              {orgName}-এ নতুন কোনো সার্কুলার প্রকাশিত হলে আমাদের পোর্টালে সরাসরি আপডেট করা হবে। আপনি নিচে পূর্ববর্তী নিয়োগের ইতিহাস দেখতে পারেন।
            </p>
          </div>
        )}
      </div>

      {/* 4. Previous Recruitment History Archive Feed */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-700" />
              <span>{orgName}-এর পূর্ববর্তী নিয়োগের ইতিহাস ও আর্কাইভ</span>
            </h2>
            <p className="text-xs text-slate-500">
              বিগত বছরগুলোতে এই প্রতিষ্ঠানের প্রকাশিত সার্কুলার ও নিয়োগ সম্পন্ন হওয়ার রেকর্ড
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 self-start sm:self-auto">
            ঐতিহাসিক ডাটাবেজ
          </span>
        </div>

        <div className="space-y-3">
          {pastRecruitmentHistory.map((past, pIdx) => (
            <div 
              key={pIdx}
              className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-mono">
                    {past.year}
                  </span>
                  <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded text-[11px]">
                    {past.examType}
                  </span>
                  <span className="text-slate-400 font-mono text-[11px]">
                    {past.gazetteNo}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900">
                  {past.title}
                </h3>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-bold text-slate-600">
                  পদসংখ্যা: <strong className="font-mono text-emerald-800">{toBn(past.posts)} জন</strong>
                </span>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{past.status}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
