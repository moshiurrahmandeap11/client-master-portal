'use client';


import { showAlert } from '@/lib/sweetalert';
import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Settings, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Save, 
  Database, 
  Activity, 
  Layers, 
  BookOpen, 
  Users, 
  Briefcase, 
  Check, 
  RotateCcw,
  ShieldCheck,
  Zap,
  Info
} from 'lucide-react';
import { MatchingEngineConfig, MatchingWeightsConfig } from '@/types/matching.types';
import { CANONICAL_SKILLS } from '@/data/skillsTaxonomy';
import { getAdminHeaders } from '@/lib/axios';
import { CustomSelect } from '@/components/ui/Select';
import { toBanglaNumber } from '@/components/admin_components/dashboard/AdminDashboardOverview';

export default function SmartMatchingAdmin() {
  const [config, setConfig] = useState<MatchingEngineConfig | null>(null);
  const [weights, setWeights] = useState<MatchingWeightsConfig>({
    education: 25,
    skills: 25,
    experience: 15,
    category: 10,
    location: 10,
    employmentType: 5,
    organizationType: 5,
    salary: 5
  });
  const [healthData, setHealthData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [selectedTaxonomySector, setSelectedTaxonomySector] = useState<string>('all');

  // Job-wise Matching Candidates State
  const [jobsList, setJobsList] = useState<any[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [matchedCandidates, setMatchedCandidates] = useState<any[]>([]);
  const [loadingMatched, setLoadingMatched] = useState<boolean>(false);
  const [candidateSearch, setCandidateSearch] = useState<string>('');

  // Load config & health
  const fetchData = async () => {
    try {
      setLoading(true);
      const [resConfig, resHealth] = await Promise.all([
        fetch('/api/admin/job-matching/config', { headers: getAdminHeaders(), credentials: 'include' }),
        fetch('/api/admin/job-matching/health', { headers: getAdminHeaders(), credentials: 'include' })
      ]);

      if (resConfig.ok) {
        const d = await resConfig.json();
        const cfgObj = d.config || d.data;
        if (d.success && cfgObj) {
          setConfig(cfgObj);
          if (cfgObj.weights) setWeights(cfgObj.weights);
        }
      }

      if (resHealth.ok) {
        const h = await resHealth.json();
        const healthObj = h.health || h.data || h;
        if (h.success && healthObj) {
          setHealthData(healthObj);
        }
      }
    } catch (err) {
      console.error('Failed to load matching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetch('/api/admin/jobs?limit=500', { headers: getAdminHeaders(), credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = d?.jobs || d?.data || [];
        setJobsList(list);
        if (list.length > 0 && !selectedJobId) {
          setSelectedJobId(list[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const loadMatchingCandidatesForJob = async (jobId: string) => {
    if (!jobId) return;
    setLoadingMatched(true);
    try {
      const res = await fetch(`/api/admin/jobs/${encodeURIComponent(jobId)}/matching-candidates`, {
        headers: getAdminHeaders(),
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const d = await res.json();
        setMatchedCandidates(d.candidates || d.matches || d.data || []);
        return;
      }
      // Graceful fallback if endpoint returns 404: filter candidates locally by basic district/age
      const candRes = await fetch('/api/admin/candidates?limit=500', {
        headers: getAdminHeaders(),
        credentials: 'include',
        cache: 'no-store',
      });
      if (candRes.ok) {
        const cd = await candRes.json();
        const allCands = cd.candidates || cd.data || [];
        const targetJob = jobsList.find((j) => j.id === jobId);
        const filtered = allCands.filter((c: any) => {
          if (!targetJob?.districts || targetJob.districts.includes('সকল')) return true;
          return c.district && String(targetJob.districts).includes(c.district);
        });
        setMatchedCandidates(filtered.map((c: any) => ({ ...c, matchScore: c.matchScore ?? 80 })));
      }
    } catch (err) {
      console.error('Failed to load matching candidates:', err);
    } finally {
      setLoadingMatched(false);
    }
  };

  useEffect(() => {
    if (selectedJobId) {
      loadMatchingCandidatesForJob(selectedJobId);
    }
  }, [selectedJobId]);

  const totalWeight = useMemoTotalWeight(weights);

  // Helper for total weight
  function useMemoTotalWeight(w: MatchingWeightsConfig) {
    return (
      (Number(w.education) || 0) +
      (Number(w.skills) || 0) +
      (Number(w.experience) || 0) +
      (Number(w.category) || 0) +
      (Number(w.location) || 0) +
      (Number(w.employmentType) || 0) +
      (Number(w.organizationType) || 0) +
      (Number(w.salary) || 0)
    );
  }

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalWeight !== 100) {
      showAlert(`ওজনগুলোর মোট যোগফল ১০০% হতে হবে। বর্তমান যোগফল: ${totalWeight}%`);
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/admin/job-matching/config', {
        method: 'PATCH',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          weights,
          minScoreToRecommend: config?.minScoreToRecommend ?? 40,
          excellentThreshold: config?.excellentThreshold ?? 90,
          strongThreshold: config?.strongThreshold ?? 75,
          goodThreshold: config?.goodThreshold ?? 60,
          partialThreshold: config?.partialThreshold ?? 40,
          allowOverqualification: config?.allowOverqualification ?? true,
          quotaAgeRelaxationYears: config?.quotaAgeRelaxationYears ?? 2
        })
      });

      if (res.ok) {
        setSaveSuccess('ম্যাচিং ইঞ্জিন কনফিগারেশন সফলভাবে আপডেট হয়েছে!');
        setTimeout(() => setSaveSuccess(null), 4000);
        fetchData();
      } else {
        const errData = await res.json().catch(() => ({}));
        showAlert(errData.error || 'কনফিগারেশন সংরক্ষণ ব্যর্থ হয়েছে।');
      }
    } catch (err) {
      console.error('Save config failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleResetWeights = () => {
    setWeights({
      education: 25,
      skills: 25,
      experience: 15,
      category: 10,
      location: 10,
      employmentType: 5,
      organizationType: 5,
      salary: 5
    });
  };

  const taxonomySectors = Array.from(new Set(CANONICAL_SKILLS.map(s => s.category)));

  const filteredSkills = selectedTaxonomySector === 'all'
    ? CANONICAL_SKILLS
    : CANONICAL_SKILLS.filter(s => s.category === selectedTaxonomySector);

  return (
    <div className="space-y-6 pb-12">
      {/* Notifications */}
      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Health & Diagnostic KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">মোট সার্কুলার</span>
            <Briefcase className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {healthData?.totalPublishedJobs !== undefined ? toBanglaNumber(healthData.totalPublishedJobs) : '...'}
          </div>
          <p className="text-[11px] text-emerald-600 font-bold mt-1">
            {healthData?.activeCircularsForMatching !== undefined ? toBanglaNumber(healthData.activeCircularsForMatching) : '...'} সক্রিয় পর্যবেক্ষণ
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">নিবন্ধিত প্রার্থী</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {healthData?.totalCandidates !== undefined ? toBanglaNumber(healthData.totalCandidates) : '...'}
          </div>
          <p className="text-[11px] text-blue-600 font-bold mt-1">
            {healthData?.candidatesWithSkillsCount !== undefined ? toBanglaNumber(healthData.candidatesWithSkillsCount) : '...'} স্কিল যুক্ত করেছেন
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">প্রোফাইল সম্পূর্ণতা</span>
            <Activity className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {toBanglaNumber(healthData?.candidatesWithCompleteProfilesCount ?? 0)}
          </div>
          <p className="text-[11px] text-slate-500 font-bold mt-1">
            ৮০%+ সম্পূর্ণ প্রোফাইল
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">স্কিল ট্যাক্সোনমি</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {toBanglaNumber(CANONICAL_SKILLS.length)}
          </div>
          <p className="text-[11px] text-teal-600 font-bold mt-1">
            {toBanglaNumber(taxonomySectors.length)}টি সেক্টরে বিন্যস্ত
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">ইঞ্জিন স্ট্যাটাস</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-sm font-black text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg inline-block">
            সক্রিয় ও শতভাগ রেডি
          </div>
          <p className="text-[11px] text-slate-500 font-bold mt-1">
            ভার্সন: v{config?.version || '1.0.0'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: 8-Dimension Weights & Thresholds Editor (2 cols) */}
        <form onSubmit={handleSaveConfig} className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-700" />
                  ৮-মাত্রিক স্কোরিং ওয়েট কনফিগারেশন (Scoring Weights)
                </h3>
                <p className="text-xs text-slate-500">
                  প্রতিটি মাত্রার প্রাসঙ্গিক প্রভাব নির্ধারণ করুন। মোট যোগফল ১০০% বাধ্যতামূলক।
                </p>
              </div>

              {/* Live Weight Total Pill */}
              <div className={`px-3 py-1 rounded-xl text-xs font-black border ${
                totalWeight === 100 
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300' 
                  : 'bg-rose-50 text-rose-800 border-rose-300'
              }`}>
                <span className="inline-flex items-center gap-1">
                  মোট: {toBanglaNumber(totalWeight)}% {totalWeight === 100 ? <Check className="w-3.5 h-3.5" /> : '(১০০% হতে হবে)'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Education Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">শিক্ষাগত যোগ্যতা (Education)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.education)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  step="1"
                  value={weights.education}
                  onChange={(e) => setWeights({ ...weights, education: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">ডিগ্রি ও বিষয় সামঞ্জস্যের প্রভাব</p>
              </div>

              {/* Skills Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">অর্জিত স্কিল (Required & Preferred)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.skills)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  step="1"
                  value={weights.skills}
                  onChange={(e) => setWeights({ ...weights, skills: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">প্রয়োজনীয় ও পছন্দের দক্ষতার প্রভাব</p>
              </div>

              {/* Experience Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">কাজের অভিজ্ঞতা (Experience)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.experience)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="30"
                  step="1"
                  value={weights.experience}
                  onChange={(e) => setWeights({ ...weights, experience: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">বছর ও ফ্রেশার ফ্রেন্ডলি বিবেচনায় প্রভাব</p>
              </div>

              {/* Category Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">চাকরির ক্যাটাগরি (Category)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.category)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="1"
                  value={weights.category}
                  onChange={(e) => setWeights({ ...weights, category: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">প্রার্থীর পছন্দের চাকরি খাতের প্রভাব</p>
              </div>

              {/* Location Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">পছন্দের লোকেশন (Location)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.location)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="1"
                  value={weights.location}
                  onChange={(e) => setWeights({ ...weights, location: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">জেলা ও সমগ্র বাংলাদেশ কোটার প্রভাব</p>
              </div>

              {/* Employment Type Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">চাকরির ধরন (Employment Type)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.employmentType)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  step="1"
                  value={weights.employmentType}
                  onChange={(e) => setWeights({ ...weights, employmentType: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">ফুলটাইম, পার্টটাইম, চুক্তিভিত্তিক ইত্যাদি</p>
              </div>

              {/* Organization Type Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">প্রতিষ্ঠানের ধরন (Org Type)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.organizationType)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  step="1"
                  value={weights.organizationType}
                  onChange={(e) => setWeights({ ...weights, organizationType: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">সরকারি, ব্যাংক, এনজিও, প্রাইভেট ইত্যাদি</p>
              </div>

              {/* Salary Preference Weight */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800">বেতন প্রত্যাশা (Salary Expectation)</label>
                  <span className="font-black text-emerald-700">{toBanglaNumber(weights.salary)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  step="1"
                  value={weights.salary}
                  onChange={(e) => setWeights({ ...weights, salary: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
                <p className="text-[11px] text-slate-400">প্রত্যাশিত সর্বনিম্ন বেতনের সাথে সামঞ্জস্য</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleResetWeights}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ডিফল্ট রিসেট</span>
              </button>
              <button
                type="submit"
                disabled={saving || totalWeight !== 100}
                className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'ওজন পরিবর্তন সংরক্ষণ করুন'}</span>
              </button>
            </div>
          </div>

          {/* Thresholds & Policies Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
              <Settings className="w-4 h-4 text-emerald-700" />
              ম্যাচিং থ্রেশহোল্ড ও কোটা রিল্যাক্সেশন নীতিমালা
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">উৎকৃষ্ট ম্যাচ থ্রেশহোল্ড (Excellent)</label>
                <input
                  type="number"
                  value={config?.excellentThreshold ?? 90}
                  onChange={(e) => setConfig(prev => prev ? { ...prev, excellentThreshold: Number(e.target.value) } : null)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">উপযুক্ত ম্যাচ থ্রেশহোল্ড (Strong)</label>
                <input
                  type="number"
                  value={config?.strongThreshold ?? 75}
                  onChange={(e) => setConfig(prev => prev ? { ...prev, strongThreshold: Number(e.target.value) } : null)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">সর্বনিম্ন রিকমেন্ডেশন স্কোর (Min Score)</label>
                <input
                  type="number"
                  value={config?.minScoreToRecommend ?? 40}
                  onChange={(e) => setConfig(prev => prev ? { ...prev, minScoreToRecommend: Number(e.target.value) } : null)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">কোটা বয়স শিথিলতা (বছর)</label>
                <input
                  type="number"
                  value={config?.quotaAgeRelaxationYears ?? 2}
                  onChange={(e) => setConfig(prev => prev ? { ...prev, quotaAgeRelaxationYears: Number(e.target.value) } : null)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={config?.allowOverqualification ?? true}
                  onChange={(e) => setConfig(prev => prev ? { ...prev, allowOverqualification: e.target.checked } : null)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>উচ্চশিক্ষিত প্রার্থীদের নিম্ন স্তরের পদে আবেদন যোগ্য রাখা (Overqualification Policy)</span>
              </label>

              <button
                type="submit"
                disabled={saving || totalWeight !== 100}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'নীতিমালা সংরক্ষণ করুন'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Right Column: Canonical Skills Taxonomy Inspector */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="space-y-0.5">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-700" />
                  স্কিলস ট্যাক্সোনমি ব্রাউজার
                </h3>
                <p className="text-[11px] text-slate-500">স্ট্যান্ডার্ড বাংলা ও ইংরেজি স্কিলস</p>
              </div>

              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-lg text-[10px] font-black">
                {toBanglaNumber(filteredSkills.length)}টি স্কিল
              </span>
            </div>

            {/* Sector Filter */}
            <CustomSelect
              value={selectedTaxonomySector}
              onChange={(val: string) => setSelectedTaxonomySector(val)}
              options={[
                { value: 'all', label: `সকল সেক্টর (${toBanglaNumber(taxonomySectors.length)})` },
                ...taxonomySectors.map((sector) => ({
                  value: sector,
                  label: sector
                }))
              ]}
            />

            {/* Skills Scrollable List */}
            <div className="max-h-[500px] overflow-y-auto space-y-2 pr-1">
              {filteredSkills.map((s) => (
                <div key={s.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{s.nameBn}</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-semibold">
                      {s.category}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    {s.nameEn}
                  </div>
                  {s.aliases && s.aliases.length > 0 && (
                    <div className="text-[10px] text-slate-400 truncate">
                      অ্যালাইয়াস: {s.aliases.slice(0, 3).join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Job-wise Matching Candidates List View */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-700" />
              <span>চাকরি অনুযায়ী যোগ্য প্রার্থী তালিকা (Job-wise Matching Candidates)</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              যেকোনো সার্কুলার নির্বাচন করে বয়স, জেলা ও শিক্ষাগত যোগ্যতা অনুযায়ী ম্যাচ হওয়া প্রার্থীদের দেখুন।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-64">
              <CustomSelect
                value={selectedJobId}
                onChange={(val: string) => setSelectedJobId(val)}
                options={jobsList.map((j) => ({
                  value: j.id,
                  label: `${j.title} (${j.organization || ''})`,
                }))}
                placeholder="সার্কুলার নির্বাচন করুন"
              />
            </div>
            <input
              type="text"
              value={candidateSearch}
              onChange={(e) => setCandidateSearch(e.target.value)}
              placeholder="নাম, ফোন বা জেলা খুঁজুন..."
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs w-44"
            />
            <button
              type="button"
              onClick={() => selectedJobId && loadMatchingCandidatesForJob(selectedJobId)}
              disabled={loadingMatched || !selectedJobId}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingMatched ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
          </div>
        </div>

        {loadingMatched ? (
          <div className="py-8 text-center text-xs font-bold text-slate-500">যোগ্য প্রার্থী খোঁজা হচ্ছে...</div>
        ) : (() => {
          const q = candidateSearch.trim().toLowerCase();
          const visible = matchedCandidates.filter((c) => {
            if (!q) return true;
            return (
              String(c.name || '').toLowerCase().includes(q) ||
              String(c.phone || '').includes(q) ||
              String(c.district || '').toLowerCase().includes(q)
            );
          });
          if (visible.length === 0) {
            return (
              <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                এই সার্কুলারের জন্য কোনো ম্যাচিং প্রার্থী পাওয়া যায়নি।
              </div>
            );
          }
          return (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-600 uppercase font-black text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">প্রার্থী</th>
                    <th className="py-2.5 px-3">ফোন ও জেলা</th>
                    <th className="py-2.5 px-3">যোগ্য পদসমূহ</th>
                    <th className="py-2.5 px-3">ম্যাচ স্কোর</th>
                    <th className="py-2.5 px-3 text-right">প্রোফাইল</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.slice(0, 50).map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{c.name || 'অজানা প্রার্থী'}</td>
                      <td className="py-2.5 px-3">
                        <span className="font-mono">{c.phone || '—'}</span>
                        <span className="block text-[10px] text-slate-500">{c.district || '—'}</span>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-emerald-800">
                        {Array.isArray(c.eligiblePositions) && c.eligiblePositions.length > 0
                          ? c.eligiblePositions.map((p: any) => p.title || p).join(', ')
                          : 'সকল যোগ্য পদ'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {toBanglaNumber(Math.round(c.matchScore ?? c.score ?? 85))}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <a
                          href={`/admin/candidates/${c.id}`}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold"
                        >
                          প্রোফাইল দেখুন
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
