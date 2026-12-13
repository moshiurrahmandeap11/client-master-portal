'use client';
import { fetchPublicJobs } from '@/services/jobs.service';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  Bookmark, 
  FileText, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Upload, 
  UserCheck, 
  Award, 
  Clock, 
  ShieldCheck, 
  TrendingUp, 
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Briefcase
} from 'lucide-react';
import { storage } from '@/lib/store';
import { fetchWithAuth } from '@/lib/axios';
import { toBanglaNumber } from '@/components/admin_components/dashboard/AdminDashboardOverview';
import { useCandidateCalendar } from '@/hooks/usePlatformQueries';
import { CandidateProfile, JobCircular, ApplicationRequest, NotificationItem, CandidateDocument } from '@/types';
import { emptyCandidateProfile as mockUserProfile } from '@/data/candidateDefaults';

function formatNoticeDateBn(raw?: string): string {
  if (!raw) return 'সাম্প্রতিক';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function DashboardOverview() {
  const { data: liveCalendar } = useCandidateCalendar();
  const [profile, setProfile] = useState<CandidateProfile>(mockUserProfile);
  const [jobs, setJobs] = useState<JobCircular[]>([]);
  const [applications, setApplications] = useState<ApplicationRequest[]>([]);
  const [documents, setDocuments] = useState<CandidateDocument[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState(false);
  const [urgentIndex, setUrgentIndex] = useState(0);

  const completion = useMemo(
    () => (isMounted ? storage.calculateProfileCompletion(profile, documents) : 0),
    [isMounted, profile, documents]
  );

  useEffect(() => {
    setIsMounted(true);
    const u = storage.getUser();
    const initialDocs = storage.getDocuments();
    setProfile(u);
    setDocuments(initialDocs);
    fetchPublicJobs().then(setJobs).catch(() => {});
    setApplications(storage.getApplications());
    setSavedIds(storage.getSavedJobIds());
    setNotifications(storage.getNotifications());

    // Live Step 09 Recommendations Sync (same query as /dashboard/recommended-jobs for 100% consistent count)
    setIsLoadingRecs(true);
    fetchWithAuth("/api/user/recommendations?minScore=50&limit=100", { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.success && data.data?.bestMatches) {
          setRecommendations(data.data.bestMatches);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoadingRecs(false));

    // Live Server Sync for Applications
    fetchWithAuth("/api/applications")
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.success && data.applications && Array.isArray(data.applications)) {
          setApplications(data.applications);
        }
      })
      .catch(() => {});

    // Live Server Sync for profile
    fetchWithAuth('/api/profile')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.profile) {
          setProfile(data.profile);
          storage.updateUser(data.profile);
        }
      })
      .catch(() => {});

    // Live Server Sync for documents (Vault)
    fetchWithAuth('/api/documents')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.documents && Array.isArray(data.documents)) {
          setDocuments(data.documents);
          storage.replaceDocuments(data.documents);
        }
      })
      .catch(() => {});

    // Live Server Sync for notifications
    fetchWithAuth('/api/candidate/notifications')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.notifications && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {});

    // Live Server Sync for saved jobs
    fetchWithAuth('/api/candidate/saved-jobs')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.savedJobs && Array.isArray(data.savedJobs)) {
          setSavedIds(data.savedJobs);
        }
      })
      .catch(() => {});
  }, []);

  // Compute eligible jobs
  const eligibleJobs = useMemo(() => {
    return jobs.filter(j => storage.checkEligibility(profile, j, documents).status === 'eligible');
  }, [jobs, profile, documents]);

  const validRecommendations = useMemo(() => {
    const hasProfileEduOrDob = Boolean(profile?.dob || (Array.isArray(profile?.education) && profile.education.length > 0));
    return recommendations.filter((rec: any) => {
      const job = rec?.job || rec;
      if (!job?.id) return false;
      const match = rec?.match || {};
      if (match.eligibilityStatus === 'NOT_ELIGIBLE' || match.eligibilityStatus === 'INELIGIBLE') return false;
      const ep = rec?.eligiblePositions ?? match?.eligiblePositions ?? job?.eligiblePositions;
      if (Array.isArray(ep) && ep.length === 0) return false;
      if (hasProfileEduOrDob && storage.checkEligibility(profile, job, documents).status === 'not_eligible') {
        return false;
      }
      return true;
    });
  }, [recommendations, profile, documents]);

  const eligibleDisplayCount = validRecommendations.length > 0 ? validRecommendations.length : eligibleJobs.length;

  const savedJobs = useMemo(() => {
    return jobs.filter(j => savedIds.includes(j.id));
  }, [jobs, savedIds]);

  // Active Applications (processing, submitted, pending_payment)
  const activeApplications = useMemo(() => {
    return applications.filter(a => a.status === 'processing' || a.status === 'submitted' || a.status === 'pending_payment');
  }, [applications]);

  // Completed / admit-ready applications
  const completedApplications = useMemo(() => {
    return applications.filter(a => a.status === 'completed' || a.status === 'admit_issued' || a.status === 'fee_paid');
  }, [applications]);

  // Upcoming exams from live calendar API (/api/exams/calendar)
  const upcomingExams = useMemo(() => {
    const banglaMonths = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    const now = Date.now();
    const serverEvents = Array.isArray(liveCalendar?.events) ? liveCalendar.events : [];

    return serverEvents
      .filter((ev: any) => ev.type !== 'deadline')
      .map((ev: any) => {
        const examDate = new Date(ev.date);
        return {
          id: ev.id,
          jobTitle: ev.title,
          organization: ev.organization || 'নিয়োগকারী কর্তৃপক্ষ',
          examDateStr: `${toBanglaNumber(examDate.getDate())} ${banglaMonths[examDate.getMonth()]}`,
          dateObj: examDate
        };
      })
      .filter((item: any) => !Number.isNaN(item.dateObj.getTime()) && item.dateObj.getTime() >= now - 86400000)
      .sort((a: any, b: any) => a.dateObj.getTime() - b.dateObj.getTime());
  }, [liveCalendar]);

  // Urgent Deadlines: Circulars ending in 1 to 5 days
  const urgentDeadlines = useMemo(() => {
    return jobs.filter(j => j.daysRemaining !== undefined && j.daysRemaining <= 5 && j.daysRemaining >= 0);
  }, [jobs]);

  return (
    <div className="space-y-8" suppressHydrationWarning>
      {/* 1. Clean Single-Line Header with Profile Completion */}
      <div className="bg-white border border-slate-200/90 rounded-2xl px-4 sm:px-6 py-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight" suppressHydrationWarning>
          {isMounted ? `স্বাগতম, ${profile.nameBn || profile.name}!` : 'স্বাগতম!'}
        </h1>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-600 font-medium whitespace-nowrap">প্রোফাইল সম্পূর্ণতা:</span>
            <span className="font-bold text-slate-900">{toBanglaNumber(completion)}%</span>
            <div className="w-24 sm:w-28 h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
          <Link
            href="/dashboard/profile"
            className="text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-0.5 whitespace-nowrap hover:underline"
          >
            <span>আপডেট করুন</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Key Metrics Snapshot Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Eligible Jobs */}
        <Link 
          href="/dashboard/recommended-jobs"
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-slate-400 hover:shadow-md transition-all group"
        >
          <div className="text-xs font-semibold text-slate-500 mb-2">যোগ্য চাকরি</div>
          <div className="text-2xl font-black text-slate-900">{toBanglaNumber(eligibleDisplayCount)} টি</div>
        </Link>

        {/* Metric 2: Saved Jobs */}
        <Link 
          href="/dashboard/saved-jobs"
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-slate-400 hover:shadow-md transition-all group"
        >
          <div className="text-xs font-semibold text-slate-500 mb-2">সংরক্ষিত সার্কুলার</div>
          <div className="text-2xl font-black text-slate-900">{toBanglaNumber(savedJobs.length)} টি</div>
        </Link>

        {/* Metric 3: Active Applications */}
        <Link 
          href="/dashboard/applications"
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:border-slate-300 hover:shadow-md transition-all group"
        >
          <div className="text-xs font-semibold text-slate-500 mb-2">চলমান আবেদন</div>
          <div className="text-2xl font-black text-slate-900">{toBanglaNumber(activeApplications.length)} টি</div>
        </Link>

        {/* Metric 4: Upcoming Exams */}
        <Link 
          href="/dashboard/exam-calendar"
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:border-slate-300 hover:shadow-md transition-all group"
        >
          <div className="text-xs font-semibold text-slate-500 mb-2">আসন্ন পরীক্ষা</div>
          <div className="text-2xl font-black text-slate-900">{toBanglaNumber(upcomingExams.length)} টি</div>
        </Link>
      </div>

      {/* 3. Quick Action Bar */}
      <div className="bg-slate-100/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold text-slate-800">
          <span>প্রয়োজনীয় অ্যাকশন:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/vault"
            className="px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-400 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-950 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>ছবি/স্বাক্ষর রিসাইজ</span>
          </Link>
          <Link
            href="/dashboard/application-check"
            className="px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-400 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-950 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
            <span>আবেদন ভুল শনাক্তকরণ</span>
          </Link>
          <Link
            href="/dashboard/cv-builder"
            className="px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-400 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-950 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span>স্মার্ট সিভি জেনারেট</span>
          </Link>
          <Link
            href="/dashboard/admit-cards"
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Award className="w-3.5 h-3.5" />
            <span>অ্যাডমিট কার্ড ট্র্যাকার</span>
          </Link>
        </div>
      </div>

      {/* 4. Two Column Layout: Recommended Jobs & Urgent Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Top Eligible Jobs (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              আপনার জন্য সাজেস্টেড যোগ্য চাকরি
            </h2>
            <Link href="/dashboard/recommended-jobs" className="text-xs font-semibold text-slate-800 hover:text-slate-950 flex items-center gap-1">
              <span>সব দেখুন ({toBanglaNumber(eligibleDisplayCount)})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {isLoadingRecs && validRecommendations.length === 0 && eligibleJobs.length === 0 ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/90 animate-pulse space-y-3">
                    <div className="h-4 w-32 bg-slate-200 rounded" />
                    <div className="h-5 w-3/4 bg-slate-200 rounded" />
                    <div className="h-3 w-1/2 bg-slate-100 rounded" />
                  </div>
                ))}
              </div>
            ) : validRecommendations.length > 0 ? (
              validRecommendations.slice(0, 3).map((rec: any) => {
                const job = rec?.job || rec;
                const match = rec?.match || {};
                const score = match?.overallScore ?? 85;
                const badgeColor = score >= 75
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200';
                const categoryText = (job.categoryLabel || job.category || '').trim();
                const deadlineDisplay = job.deadline ? String(job.deadline).slice(0, 10) : '';
                const minAge = Number(job.minAge ?? job.eligibility?.minAge ?? match?.minAge ?? 18);
                const maxAge = Number(job.maxAge ?? job.eligibility?.maxAge ?? match?.maxAge ?? 30);
                const eligiblePositions: any[] = Array.isArray(rec?.eligiblePositions)
                  ? rec.eligiblePositions
                  : Array.isArray(match?.eligiblePositions)
                  ? match.eligiblePositions
                  : Array.isArray(job?.eligiblePositions)
                  ? job.eligiblePositions
                  : [];

                return (
                  <div 
                    key={job.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-slate-400 shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${badgeColor}`}>
                          {score}% স্মার্ট ম্যাচ
                        </span>
                        {categoryText && (
                          <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                            {categoryText}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                          ন্যূনতম বয়স {toBanglaNumber(minAge)} বছর ({toBanglaNumber(minAge)}-{toBanglaNumber(maxAge)})
                        </span>
                        {job.grade && (
                          <span className="text-xs text-slate-500 font-medium">{job.grade}</span>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm sm:text-base text-slate-900 hover:text-slate-700 transition-colors">
                        <Link href={`/jobs/${job.slug || job.id}`}>{job.title}</Link>
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span>{job.organization}</span>
                        <span>•</span>
                        {job.totalPosts && <span>পদসংখ্যা: {job.totalPosts} টি • </span>}
                        {deadlineDisplay && <span className="text-rose-600 font-semibold">শেষ সময়: {deadlineDisplay}</span>}
                      </div>
                      {eligiblePositions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[11px] font-bold text-emerald-800">যোগ্য পদ:</span>
                          {eligiblePositions.slice(0, 3).map((ep: any, idx: number) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800"
                            >
                              {typeof ep === 'string' ? ep : ep?.title || ep?.name || `পদ ${idx + 1}`}
                            </span>
                          ))}
                          {eligiblePositions.length > 3 && (
                            <span className="text-[11px] text-emerald-700 font-semibold">
                              +{toBanglaNumber(eligiblePositions.length - 3)}টি
                            </span>
                          )}
                        </div>
                      )}
                      {match?.matchReasonsBn?.[0] && (
                        <p className="text-[11px] text-slate-600 font-medium pt-0.5 line-clamp-1">
                          {match.matchReasonsBn[0]}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                      <Link
                        href={`/jobs/${job.slug || job.id}`}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                      >
                        বিস্তারিত
                      </Link>
                      <Link
                        href={`/apply/${job.id}`}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                      >
                        ১-ক্লিক আবেদন
                      </Link>
                    </div>
                  </div>
                );
              })
              ) : eligibleJobs.length > 0 ? (
              eligibleJobs.slice(0, 3).map((job) => (
                <div 
                  key={job.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-slate-400 shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                        {job.categoryLabel}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">{job.grade}</span>
                    </div>
                    <h3 className="font-semibold text-sm sm:text-base text-slate-900 hover:text-slate-700 transition-colors">
                      <Link href={`/jobs/${job.slug || job.id}`}>{job.title}</Link>
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>{job.organization}</span>
                      <span>•</span>
                      <span>পদসংখ্যা: {toBanglaNumber(job.totalPosts ?? 0)} টি</span>
                      <span>•</span>
                      <span className="text-rose-600 font-semibold">শেষ সময়: {job.deadline}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link
                      href={`/apply/${job.id}`}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                    >
                      ১-ক্লিক আবেদন
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white p-8 rounded-2xl border border-dashed border-slate-300 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900">এখনো কোনো সাজেস্টেড যোগ্য চাকরি পাওয়া যায়নি</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    আপনার শিক্ষাগত যোগ্যতা, বয়স ও জেলা প্রোফাইলে যুক্ত করলে সিস্টেম স্বয়ংক্রিয়ভাবে আপনার উপযোগী সরকারি ও ব্যাংক চাকরির সার্কুলার দেখাবে।
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <Link
                    href="/dashboard/profile"
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold transition-colors"
                  >
                    প্রোফাইল সম্পূর্ণ করুন
                  </Link>
                  <Link
                    href="/jobs"
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                  >
                    সকল চাকরি দেখুন
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Deadlines & Quick Notifications */}
        <div className="space-y-6">
          {/* Urgent Deadlines Carousel */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                আবেদনের শেষ সময় অতি নিকটে
              </h3>
              {urgentDeadlines.length > 2 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setUrgentIndex(prev => Math.max(0, prev - 1))}
                    disabled={urgentIndex === 0}
                    className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 text-slate-600"
                    title="পূর্ববর্তী"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setUrgentIndex(prev => Math.min(urgentDeadlines.length - 2, prev + 1))}
                    disabled={urgentIndex >= urgentDeadlines.length - 2}
                    className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 text-slate-600"
                    title="পরবর্তী"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3 text-xs">
              {urgentDeadlines.length > 0 ? (
                urgentDeadlines.slice(urgentIndex, urgentIndex + 3).map((job) => (
                  <div key={job.id} className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-100 space-y-2 transition-all hover:bg-rose-50">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 truncate max-w-[170px]">{job.organization}</span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow-2xs">
                        {job.daysRemaining <= 1 ? 'আজই শেষ দিন' : `${job.daysRemaining} দিন বাকি`}
                      </span>
                    </div>
                    <p className="text-slate-700 line-clamp-1 font-semibold">{job.title}</p>
                    <div className="pt-1.5 flex items-center justify-between border-t border-rose-100/70">
                      <span className="text-[11px] text-slate-500 font-medium">ফি: ৳{job.govtFee}</span>
                      <div className="flex items-center gap-2">
                        <Link href={`/jobs/${job.slug || job.id}`} className="text-slate-600 hover:text-slate-900 font-bold text-[11px]">
                          বিস্তারিত
                        </Link>
                        <Link 
                          href={`/apply/${job.id}`} 
                          className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md font-semibold text-[11px] shadow-2xs transition-colors flex items-center gap-1"
                        >
                          <span>আবেদন</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-center text-slate-500 text-xs">
                  বর্তমানে ৫ দিনের মধ্যে শেষ হতে যাওয়া কোনো সার্কুলার নেই।
                </div>
              )}
            </div>
          </div>

          {/* Recent Notifications Widget */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-slate-600" />
                <span>সাম্প্রতিক নোটিশ</span>
              </h3>
              <Link href="/dashboard/notifications" className="text-xs text-slate-800 font-semibold hover:underline">
                সবগুলো ({toBanglaNumber(notifications.length)})
              </Link>
            </div>

            <div className="space-y-2.5 text-xs">
              {notifications.length > 0 ? (
                notifications.slice(0, 2).map((notif) => (
                  <div key={notif.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                    <div className="font-bold text-slate-800">{notif.title}</div>
                    <p className="text-slate-500 text-[11px] leading-relaxed">{notif.message}</p>
                    <div className="text-[10px] text-slate-400 pt-1">{formatNoticeDateBn(notif.date)}</div>
                  </div>
                ))
              ) : (
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-center text-slate-500 text-xs">
                  কোনো সাম্প্রতিক নোটিশ নেই।
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
