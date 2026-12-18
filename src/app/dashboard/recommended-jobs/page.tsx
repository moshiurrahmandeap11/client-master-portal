'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  SlidersHorizontal, 
  ArrowRight, 
  Bookmark, 
  BookmarkCheck, 
  Building2, 
  MapPin, 
  GraduationCap, 
  Briefcase, 
  ThumbsUp, 
  ThumbsDown, 
  EyeOff, 
  RefreshCw, 
  Search,
  BarChart3,
  Award,
  Zap,
  Clock,
  ArrowUpRight
} from 'lucide-react';
import { storage } from '@/lib/store';
import { fetchWithAuth } from '@/lib/axios';
import { CustomSelect } from '@/components/ui/Select';
import { showError } from '@/lib/sweetalert';
import { toBanglaNumber } from '@/lib/utils';
import { CandidateProfile } from '@/types';
import { EnrichedJobRecommendation, RecommendationSectionFeeds } from '@/types/matching.types';
import MatchBreakdownModal from '@/components/shared/matching/MatchBreakdownModal';
import { useUrlTab } from '@/hooks/useUrlTab';

export default function RecommendedJobsPage() {
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [feeds, setFeeds] = useState<RecommendationSectionFeeds | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useUrlTab<'best' | 'skills' | 'education' | 'location' | 'closingSoon' | 'recent'>('best', {
    validTabs: ['best', 'skills', 'education', 'location', 'closingSoon', 'recent'],
  });
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [tabPillStyle, setTabPillStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const [selectedJobForModal, setSelectedJobForModal] = useState<EnrichedJobRecommendation | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const res = await fetchWithAuth('/api/user/recommendations?minScore=50&limit=100', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data) {
          setFeeds(data.data);
        } else {
          setFetchError(data.message || data.error || 'রিকমেন্ডেশন লোড করতে সমস্যা হয়েছে।');
        }
      } else {
        setFetchError('সার্ভার থেকে রিকমেন্ডেশন তথ্য আনা যায়নি।');
      }
    } catch (err) {
      setFetchError('নেটওয়ার্ক ত্রুটির কারণে রিকমেন্ডেশন লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = storage.getUser();
    if (user) {
      setProfile(user);
    }
    const saved = storage.getSavedJobIds();
    setSavedJobIds(saved || []);
    fetchWithAuth('/api/candidate/saved-jobs', { cache: 'no-store' }).then(res => res.ok ? res.json() : null).then(data => {
      if (Array.isArray(data?.savedJobs)) { storage.replaceSavedJobIds(data.savedJobs); setSavedJobIds(data.savedJobs); }
    }).catch(() => {});
    fetchRecommendations();
  }, []);

  useEffect(() => {
    const updatePill = () => {
      const el = tabButtonRefs.current[activeTab];
      if (el) {
        setTabPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
      }
    };
    updatePill();
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [activeTab, feeds, loading]);

  const handleToggleSave = async (jobId: string) => {
    try {
      const response = await fetchWithAuth('/api/candidate/saved-jobs', {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, action: savedJobIds.includes(jobId) ? 'unsave' : 'save' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save job');
      storage.replaceSavedJobIds(data.savedJobs);
      setSavedJobIds(data.savedJobs);
    } catch (error) {
      showError(error instanceof Error ? error.message : 'সংরক্ষণ ব্যর্থ হয়েছে');
    }
  };

  const handleFeedback = async (jobId: string, action: 'RELEVANT' | 'NOT_RELEVANT' | 'HIDDEN') => {
    try {
      const res = await fetchWithAuth('/api/user/recommendations/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, action })
      });
      if (res.ok) {
        setFeedbackSuccess(action === 'HIDDEN' ? 'সার্কুলার তালিকা থেকে লুকানো হয়েছে' : 'মতামত সফলভাবে সংরক্ষিত হয়েছে');
        setTimeout(() => setFeedbackSuccess(null), 3000);
        fetchRecommendations();
      } else {
        const errData = await res.json().catch(() => ({}));
        showError(errData.message || errData.error || 'মতামত সংরক্ষণ ব্যর্থ হয়েছে।');
      }
    } catch (err: any) {
      showError(err?.message || 'মতামত সংরক্ষণ করতে নেটওয়ার্ক সমস্যা হয়েছে।');
    }
  };

  const isEligibleRecommendation = (rec: any): boolean => {
    const job = rec?.job || rec;
    if (!job?.id) return false;
    const match = rec?.match || {};
    if (match.eligibilityStatus === 'NOT_ELIGIBLE' || match.eligibilityStatus === 'INELIGIBLE') return false;
    const ep = rec?.eligiblePositions ?? match?.eligiblePositions ?? job?.eligiblePositions;
    if (Array.isArray(ep) && ep.length === 0) return false;
    if (profile && (profile.dob || (Array.isArray(profile.education) && profile.education.length > 0))) {
      if (storage.checkEligibility(profile, job).status === 'not_eligible') return false;
    }
    return true;
  };

  const eligibleBestMatches = useMemo(
    () => (feeds?.bestMatches || []).filter(isEligibleRecommendation),
    [feeds, profile]
  );

  const activeList = useMemo(() => {
    if (!feeds) return [];
    let list: EnrichedJobRecommendation[] = [];
    switch (activeTab) {
      case 'best':
        list = feeds.bestMatches || [];
        break;
      case 'skills':
        list = feeds.skillsMatches || [];
        break;
      case 'education':
        list = feeds.educationMatches || [];
        break;
      case 'location':
        list = feeds.locationMatches || [];
        break;
      case 'closingSoon':
        list = feeds.closingSoonMatches || [];
        break;
      case 'recent':
        list = feeds.recentlyPublishedMatches || [];
        break;
      default:
        list = feeds.bestMatches || [];
    }

    list = list.filter(isEligibleRecommendation);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(r => 
        r.job.title?.toLowerCase().includes(q) ||
        r.job.organization?.toLowerCase().includes(q) ||
        r.job.categoryLabel?.toLowerCase().includes(q) ||
        r.job.districts?.toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== 'all') {
      list = list.filter(r => r.job.category === selectedCategory);
    }

    return list;
  }, [feeds, activeTab, searchQuery, selectedCategory, profile]);

  const totalMatchesCount = eligibleBestMatches.length;
  const excellentMatchesCount = eligibleBestMatches.filter(r => (r.match?.overallScore ?? 0) >= 90).length;
  const strongMatchesCount = eligibleBestMatches.filter(r => {
    const s = r.match?.overallScore ?? 0;
    return s >= 75 && s < 90;
  }).length;
  const locationMatchesCount = (feeds?.locationMatches || []).filter(isEligibleRecommendation).length;

  return (
    <div className="space-y-6 w-full pb-16" data-testid="recommended-jobs-page">
      {/* Clean Minimal Header */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          আপনার জন্য সুপারিশকৃত চাকরি
        </h1>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div data-testid="kpi-total-matches" className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট যোগ্য সার্কুলার</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{toBanglaNumber(totalMatchesCount)}</p>
        </div>

        <div data-testid="kpi-excellent-matches" className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs">
          <p className="text-xs font-semibold text-slate-700">উৎকৃষ্ট ম্যাচ (৯০%+)</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{toBanglaNumber(excellentMatchesCount)}</p>
        </div>

        <div data-testid="kpi-strong-matches" className="bg-white rounded-2xl p-4 border border-blue-200 shadow-2xs">
          <p className="text-xs font-semibold text-blue-700">উপযুক্ত ম্যাচ (৭৫-৮৯%)</p>
          <p className="text-2xl font-black text-blue-800 mt-1">{toBanglaNumber(strongMatchesCount)}</p>
        </div>

        <div data-testid="kpi-location-matches" className="bg-white rounded-2xl p-4 border border-teal-200 shadow-2xs">
          <p className="text-xs font-semibold text-teal-700">পছন্দের লোকেশনে</p>
          <p className="text-2xl font-black text-teal-800 mt-1">{toBanglaNumber(locationMatchesCount)}</p>
        </div>
      </div>

      {/* Success Notification Alert */}
      {feedbackSuccess && (
        <div className="p-3 bg-slate-100 border border-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-slate-700" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {/* Navigation Tabs and Search / Filter Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <div className="relative p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200/80 inline-flex flex-wrap sm:flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
            {tabPillStyle.width > 0 && (
              <span
                aria-hidden="true"
                className="hidden sm:block absolute top-1.5 bottom-1.5 bg-slate-900 rounded-xl shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
                style={{ left: tabPillStyle.left, width: tabPillStyle.width }}
              />
            )}
            {[
              { id: 'best' as const, label: `সেরা ম্যাচ (${toBanglaNumber(eligibleBestMatches.length)})` },
              { id: 'skills' as const, label: `স্কিলভিত্তিক (${toBanglaNumber(feeds?.skillsMatches?.length || 0)})` },
              { id: 'education' as const, label: `শিক্ষাগত যোগ্যতা (${toBanglaNumber(feeds?.educationMatches?.length || 0)})` },
              { id: 'location' as const, label: `পছন্দের লোকেশন (${toBanglaNumber(feeds?.locationMatches?.length || 0)})` },
              { id: 'closingSoon' as const, label: `শীঘ্রই শেষ হচ্ছে (${toBanglaNumber(feeds?.closingSoonMatches?.length || 0)})` },
              { id: 'recent' as const, label: `সম্প্রতি প্রকাশিত (${toBanglaNumber(feeds?.recentlyPublishedMatches?.length || 0)})` },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => { tabButtonRefs.current[tab.id] = el; }}
                  data-testid={`tab-${tab.id}`}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    tabButtonRefs.current[tab.id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                  }}
                  className={`relative z-10 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 sm:bg-transparent text-white shadow-sm sm:shadow-none'
                      : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              data-testid="recommendations-search-input"
              type="text"
              placeholder="পদবী, প্রতিষ্ঠান বা জেলা দিয়ে ফিল্টার..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-slate-400/20 outline-none"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-full sm:w-60">
              <CustomSelect
                value={selectedCategory}
                onChange={(val) => setSelectedCategory(val)}
                buttonClassName="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                options={[
                  { value: 'all', label: 'সকল চাকরির ক্যাটাগরি' },
                  { value: 'govt', label: 'সরকারি চাকরি' },
                  { value: 'bank', label: 'ব্যাংক ও আর্থিক' },
                  { value: 'teacher', label: 'শিক্ষক নিয়োগ' },
                  { value: 'defense', label: 'প্রতিরক্ষা ও বাহিনী' },
                  { value: 'railway', label: 'বাংলাদেশ রেলওয়ে' },
                  { value: 'ngo', label: 'এনজিও ও আন্তর্জাতিক' },
                  { value: 'private', label: 'প্রাইভেট ও কর্পোরেট' },
                  { value: 'engineer', label: 'প্রকৌশল ও কারিগরি' },
                ]}
              />
            </div>

            <button
              data-testid="refresh-recommendations-btn"
              onClick={fetchRecommendations}
              disabled={loading}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
              title="রিকমেন্ডেশন রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-slate-700' : ''}`} />
              <span className="hidden sm:inline">রিফ্রেশ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Jobs Listing Content */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-slate-700 animate-spin mx-auto" />
          <p className="font-bold text-slate-700 text-sm">স্মার্ট ম্যাচিং ফলাফল বিশ্লেষণ করা হচ্ছে...</p>
          <p className="text-xs text-slate-400">আপনার প্রোফাইলের সাথে সার্কুলারগুলোর শতভাগ যাচাইকৃত শর্তাবলী মেলানো হচ্ছে</p>
        </div>
      ) : fetchError ? (
        <div className="bg-white rounded-3xl p-10 border border-rose-200 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="font-bold text-slate-800 text-sm">{fetchError}</p>
          <button
            type="button"
            onClick={fetchRecommendations}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : activeList.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
            <SlidersHorizontal className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">এই ফিল্টারে কোনো চাকরি পাওয়া যায়নি</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              অন্যান্য ফিল্টার নির্বাচন করুন অথবা আপনার প্রোফাইলে নতুন স্কিল ও পছন্দের ক্যাটাগরি যোগ করে রিকমেন্ডেশনের পরিধি বৃদ্ধি করুন।
            </p>
          </div>
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            প্রোফাইল পরিমার্জন করুন
          </Link>
        </div>
      ) : (
        <div
          key={activeTab}
          className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in slide-in-from-bottom-1 duration-300"
        >
          {activeList.filter((rec: any) => Boolean((rec?.job || rec)?.id)).map((rec: any) => {
            const job = rec?.job || rec;
            const match = rec?.match || {};
            const isSaved = savedJobIds.includes(job.id);
            const score = match?.overallScore ?? 0;
            const minAge = Number(job.minAge ?? job.eligibility?.minAge ?? match?.minAge ?? 18);
            const maxAge = Number(job.maxAge ?? job.eligibility?.maxAge ?? match?.maxAge ?? 30);
            const eligiblePositions: any[] = Array.isArray(rec?.eligiblePositions)
              ? rec.eligiblePositions
              : Array.isArray(match?.eligiblePositions)
              ? match.eligiblePositions
              : Array.isArray(job?.eligiblePositions)
              ? job.eligiblePositions
              : [];

            let badgeBg = 'bg-slate-50 text-slate-600 border-slate-200';
            if (score >= 90) badgeBg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
            else if (score >= 75) badgeBg = 'bg-slate-100 text-slate-900 border-slate-200';
            else if (score >= 50) badgeBg = 'bg-slate-50 text-slate-700 border-slate-200';

            return (
              <div 
                key={job.id} 
                data-testid="recommendation-card"
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-slate-200 transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {job.categoryLabel || job.category || 'সাধারণ'}
                      </span>
                      <span
                        data-testid="job-min-age-badge"
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                      >
                        ন্যূনতম বয়স {toBanglaNumber(minAge)} বছর ({toBanglaNumber(minAge)}-{toBanglaNumber(maxAge)})
                      </span>
                      {job.category === 'govt' && job.categoryLabel !== 'সরকারি চাকরি' && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                          সরকারি চাকরি
                        </span>
                      )}
                      {match.eligibilityStatus === 'MEETS_VERIFIED_REQUIREMENTS' ? (
                        eligiblePositions.length > 0 && Array.isArray(job.positions) && eligiblePositions.length < job.positions.length ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <CheckCircle2 className="w-3 h-3 text-amber-600" />
                            আংশিক যোগ্য
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                            <CheckCircle2 className="w-3 h-3 text-slate-700" />
                            সম্পূর্ণ যোগ্য
                          </span>
                        )
                      ) : match.eligibilityStatus === 'NEEDS_MORE_INFORMATION' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <HelpCircle className="w-3 h-3 text-amber-600" />
                          তথ্য অসম্পূর্ণ
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          শর্ত অসঙ্গতি
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-black text-slate-900 group-hover:text-slate-950 transition-colors line-clamp-2">
                      {job.title}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{job.organization}</span>
                    </p>
                  </div>

                  <span className={`px-3 py-1 rounded-xl border shrink-0 text-xs font-extrabold tabular-nums ${badgeBg}`}>
                    {toBanglaNumber(score)}%
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {job.districts || 'সমগ্র বাংলাদেশ'}
                  </span>
                  <span className={`flex items-center gap-1 font-semibold ${job.daysRemaining <= 7 ? 'text-rose-600' : 'text-slate-600'}`}>
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {job.deadline ? `ডেডলাইন: ${job.deadline}` : 'চলমান'}
                    {job.daysRemaining !== undefined && job.daysRemaining <= 7 && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                        {job.daysRemaining <= 0 ? 'আজ শেষ' : `${toBanglaNumber(job.daysRemaining)} দিন বাকি`}
                      </span>
                    )}
                  </span>
                </div>

                {eligiblePositions.length > 0 && (
                  <div
                    data-testid="eligible-positions-section"
                    className="bg-emerald-50/70 rounded-2xl p-3 border border-emerald-200/80 space-y-1.5"
                  >
                    <p className="text-[11px] font-bold text-emerald-800 flex items-center justify-between gap-2">
                      <span>আপনার যোগ্য পদসমূহ ({toBanglaNumber(eligiblePositions.length)} টি):</span>
                      {Array.isArray(job.positions) && job.positions.length > eligiblePositions.length && (
                        <span className="text-[10px] font-semibold text-emerald-700">
                          মোট {toBanglaNumber(job.positions.length)} পদের মধ্যে
                        </span>
                      )}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {eligiblePositions.map((ep: any, idx: number) => {
                        const posTitle = typeof ep === 'string' ? ep : ep?.title || ep?.name || `পদ ${idx + 1}`;
                        const posEdu = typeof ep === 'object' && ep?.minEducation ? ` (${ep.minEducation})` : '';
                        return (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-[11px] font-bold text-emerald-900"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{posTitle}{posEdu}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-slate-700" />
                    কেন আপনি নির্বাচিত হয়েছেন:
                  </p>
                  <ul className="space-y-1">
                    {(Array.isArray(match?.matchReasonsBn) ? match.matchReasonsBn : []).slice(0, 2).map((reason: string, idx: number) => (
                      <li key={idx} className="text-xs text-slate-700 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{reason}</span>
                      </li>
                    ))}
                    {Array.isArray(match?.qualificationGapsBn) && match.qualificationGapsBn.length > 0 && (
                      <li className="text-xs text-amber-700 flex items-start gap-1.5 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">ঘাটতি: {match.qualificationGapsBn[0]}</span>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    data-testid="btn-match-breakdown"
                    onClick={() => setSelectedJobForModal(rec)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-800 rounded-xl text-xs font-bold transition-colors"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>ম্যাচ বিশ্লেষণ</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      data-testid="btn-feedback-relevant"
                      onClick={() => handleFeedback(job.id, 'RELEVANT')}
                      title="প্রাসঙ্গিক সুপারিশ"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-950 hover:bg-slate-100 transition-colors"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      data-testid="btn-feedback-not-relevant"
                      onClick={() => handleFeedback(job.id, 'NOT_RELEVANT')}
                      title="অপ্রাসঙ্গিক সুপারিশ"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      data-testid="btn-feedback-hide"
                      onClick={() => handleFeedback(job.id, 'HIDDEN')}
                      title="এই সার্কুলার লুকান"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </button>

                    <button
                      data-testid="btn-toggle-save"
                      onClick={() => handleToggleSave(job.id)}
                      title={isSaved ? 'সংরক্ষিত তালিকা থেকে মুছুন' : 'সার্কুলার সংরক্ষণ করুন'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isSaved ? 'text-slate-800 bg-slate-100' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {isSaved ? <BookmarkCheck className="w-4 h-4 text-slate-700" /> : <Bookmark className="w-4 h-4" />}
                    </button>

                    <Link
                      data-testid="btn-apply-job"
                      href={`/jobs/${job.slug || job.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      <span>আবেদন ও বিস্তারিত</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedJobForModal && (
        <MatchBreakdownModal
          recommendation={{
            ...selectedJobForModal,
            isSaved: savedJobIds.includes(selectedJobForModal.job.id),
          }}
          onClose={() => setSelectedJobForModal(null)}
          onFeedback={handleFeedback}
          onToggleSave={handleToggleSave}
        />
      )}
    </div>
  );
}
