'use client';
import { fetchPublicJobs } from '@/services/jobs.service';

import DeadlineCountdown from '@/components/shared/deadlines/DeadlineCountdown';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  Bookmark,
  Bell,
  BellRing,
  CheckCircle2,
  AlertTriangle, 
  Trash2, 
  Clock, 
  Building2, 
  ArrowRight, 
  Sparkles,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { storage } from '@/lib/store';
import { fetchWithAuth } from '@/lib/axios';
import { toBanglaNumber } from '@/components/admin_components/dashboard/AdminDashboardOverview';
import { JobCircular } from '@/types';

const getDaysRemaining = (job: JobCircular): number =>
  job.daysRemaining !== undefined ? job.daysRemaining : 10;

export default function SavedJobsPage() {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [jobs, setJobs] = useState<JobCircular[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [activeUrgencyFilter, setActiveUrgencyFilter] = useState<'all' | 'closing_today' | 'closing_soon' | 'active' | 'expired'>('all');
  const [activeReminderJobIds, setActiveReminderJobIds] = useState<Set<string>>(new Set());
  const [reminderToast, setReminderToast] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    // 1. Initial hydration from local store
    setJobs(storage.getJobs());
    const localSaved = storage.getSavedJobIds();
    setSavedIds(localSaved);

    // 2. Cross-device sync with backend API
    const syncWithServer = async () => {
      setIsSyncing(true);
      try {
        const token = storage.getToken();
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        // Fetch server saved jobs
        const res = await fetchWithAuth('/api/candidate/saved-jobs', { headers });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.savedJobs)) {
            setSavedIds(data.savedJobs);
            storage.replaceSavedJobIds(data.savedJobs);
          }
        }
      } catch {
        // Fallback to local storage gracefully if offline or unauthenticated
      }

      // Fetch canonical jobs from API to ensure full catalog is available
      try {
        setJobs(await fetchPublicJobs());
      } catch {
        // Keep storage.getJobs()
      } finally {
        setIsSyncing(false);
      }
    };

    syncWithServer();
    // 3. Fetch candidate active reminders from Step 08 API
    const fetchReminders = async () => {
      try {
        const token = storage.getToken();
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const rRes = await fetchWithAuth('/api/candidate/job-reminders', { headers });
        if (rRes.ok) {
          const rData = await rRes.json();
          if (rData.success && Array.isArray(rData.reminders)) {
            const activeSet = new Set<string>(rData.reminders.map((r: any) => String(r.jobId)));
            setActiveReminderJobIds(activeSet);
          }
        }
      } catch {}
    };
    fetchReminders();

    const handleSavedChange = () => setSavedIds(storage.getSavedJobIds());
    window.addEventListener('cs_saved_changed', handleSavedChange);
    return () => window.removeEventListener('cs_saved_changed', handleSavedChange);
  }, []);

  const savedJobs = useMemo(() => {
    return jobs.filter(j => savedIds.includes(j.id));
  }, [jobs, savedIds]);

  const filteredSavedJobs = useMemo(() => {
    return savedJobs.filter(job => {
      const days = getDaysRemaining(job);
      if (activeUrgencyFilter === 'closing_today') return days === 0;
      if (activeUrgencyFilter === 'closing_soon') return days > 0 && days <= 3;
      if (activeUrgencyFilter === 'active') return days >= 0;
      if (activeUrgencyFilter === 'expired') return days < 0;
      return true;
    });
  }, [savedJobs, activeUrgencyFilter]);

  const handleToggleReminder = async (jobId: string, jobTitle: string) => {
    const isSubscribed = activeReminderJobIds.has(jobId);
    try {
      const token = storage.getToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      if (isSubscribed) {
        const res = await fetchWithAuth(`/api/candidate/job-reminders?jobId=${encodeURIComponent(jobId)}`, {
          method: 'DELETE',
          headers
        });
        if (res.ok) {
          setActiveReminderJobIds(prev => {
            const next = new Set(prev);
            next.delete(jobId);
            return next;
          });
          setReminderToast(`"${jobTitle}" এর রিমাইন্ডার বন্ধ করা হয়েছে`);
          setTimeout(() => setReminderToast(null), 3000);
        } else {
          const errData = await res.json().catch(() => ({}));
          setReminderToast(errData.error || 'রিমাইন্ডার বন্ধ করা যায়নি');
          setTimeout(() => setReminderToast(null), 3000);
        }
      } else {
        const res = await fetchWithAuth('/api/candidate/job-reminders', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jobId,
            daysBefore: [7, 3, 1, 0],
            channel: 'in_app'
          })
        });
        if (res.ok) {
          setActiveReminderJobIds(prev => new Set(prev).add(jobId));
          setReminderToast(`"${jobTitle}" এর জন্য ডেডলাইন অ্যালার্ট সক্রিয় করা হয়েছে`);
          setTimeout(() => setReminderToast(null), 3000);
        } else {
          const errData = await res.json().catch(() => ({}));
          setReminderToast(errData.error || 'রিমাইন্ডার চালু করা যায়নি');
          setTimeout(() => setReminderToast(null), 3000);
        }
      }
    } catch {
      setReminderToast('রিমাইন্ডার আপডেট ব্যর্থ হয়েছে');
      setTimeout(() => setReminderToast(null), 3000);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      const token = storage.getToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetchWithAuth('/api/candidate/saved-jobs', {
        method: 'POST',
        headers,
        body: JSON.stringify({ jobId: id, action: 'unsave' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'সংরক্ষিত চাকরি সরানো যায়নি');
      storage.replaceSavedJobIds(data.savedJobs);
      setSavedIds(data.savedJobs);
      window.dispatchEvent(new Event('cs_saved_changed'));
    } catch (error) {
      setReminderToast(error instanceof Error ? error.message : 'সংরক্ষিত চাকরি সরানো যায়নি');
    }
  };

  return (
    <div data-testid="saved-jobs-page" className="space-y-6 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Bookmark className="w-6 h-6 text-slate-800" />
            <span>সংরক্ষিত সার্কুলার ({toBanglaNumber(isMounted ? savedJobs.length : 0)} টি)</span>
            {isSyncing && (
              <RefreshCw className="w-4 h-4 text-slate-400 animate-spin ml-2" />
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            যেসব চাকরির সার্কুলার আপনি পরবর্তীতে আবেদনের জন্য সেভ করে রেখেছেন।
          </p>
        </div>
      </div>

      {/* Step 08 Deadline Urgency Filter Pills & Toast */}
      {reminderToast && (
        <div data-testid="saved-jobs-toast" className="p-3 bg-slate-100 border border-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-slate-700" />
          <span>{reminderToast}</span>
        </div>
      )}

      {savedJobs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <button
            data-testid="urgency-filter-all"
            onClick={() => setActiveUrgencyFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeUrgencyFilter === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            সকল সংরক্ষিত ({toBanglaNumber(savedJobs.length)})
          </button>
          <button
            data-testid="urgency-filter-closing-today"
            onClick={() => setActiveUrgencyFilter('closing_today')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeUrgencyFilter === 'closing_today'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-200'
            }`}
          >
            আজই শেষ ({toBanglaNumber(savedJobs.filter(j => getDaysRemaining(j) === 0).length)})
          </button>
          <button
            data-testid="urgency-filter-closing-soon"
            onClick={() => setActiveUrgencyFilter('closing_soon')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeUrgencyFilter === 'closing_soon'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white text-amber-700 hover:bg-amber-50 border border-amber-200'
            }`}
          >
            শীঘ্রই শেষ ({toBanglaNumber(savedJobs.filter(j => getDaysRemaining(j) > 0 && getDaysRemaining(j) <= 3).length)})
          </button>
          <button
            data-testid="urgency-filter-active"
            onClick={() => setActiveUrgencyFilter('active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeUrgencyFilter === 'active'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            চলমান ({toBanglaNumber(savedJobs.filter(j => getDaysRemaining(j) >= 0).length)})
          </button>
          <button
            data-testid="urgency-filter-expired"
            onClick={() => setActiveUrgencyFilter('expired')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeUrgencyFilter === 'expired'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-white text-slate-500 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            মেয়াদোত্তীর্ণ ({toBanglaNumber(savedJobs.filter(j => getDaysRemaining(j) < 0).length)})
          </button>
        </div>
      )}

      {filteredSavedJobs.length > 0 ? (
        <div className="space-y-3">
          {filteredSavedJobs.map((job) => {
            const isReminded = activeReminderJobIds.has(job.id);
            const isExpired = (job.daysRemaining || 0) < 0;
            return (
              <div
                key={job.id}
                data-testid="saved-job-card"
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                      {job.categoryLabel}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">{job.grade}</span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 hover:text-slate-950 transition-colors">
                    <Link href={`/jobs/${job.id}`}>{job.title}</Link>
                  </h3>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                    <span>{job.organization}</span>
                    <span>•</span>
                    <span>পদসংখ্যা: {toBanglaNumber(job.totalPosts ?? 0)} টি</span>
                    <span>•</span>
                    <DeadlineCountdown jobId={job.id} deadlineText={job.deadline} initialDaysRemaining={job.daysRemaining} compact={true} />
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                  <button
                    data-testid="toggle-reminder-btn"
                    onClick={() => handleToggleReminder(job.id, job.title)}
                    className={`p-2 rounded-xl transition-colors cursor-pointer ${
                      isReminded
                        ? 'bg-amber-50 text-amber-600 hover:bg-amber-100'
                        : 'text-slate-400 hover:text-amber-600 hover:bg-slate-100'
                    }`}
                    title={isReminded ? 'রিমাইন্ডার বন্ধ করুন' : 'ডেডলাইন রিমাইন্ডার চালু করুন'}
                  >
                    {isReminded ? <BellRing className="w-4 h-4 text-amber-600" /> : <Bell className="w-4 h-4" />}
                  </button>
                  <button
                    data-testid="unsave-job-btn"
                    onClick={() => handleRemove(job.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                    title="তালিকা থেকে সরান"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link
                    data-testid="apply-now-btn"
                    href={`/apply/${job.id}`}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    ১-ক্লিক আবেদন
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : savedJobs.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <Bookmark className="w-9 h-9 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800">এই ফিল্টারে কোনো সংরক্ষিত চাকরি নেই</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            আপনার অন্যান্য সংরক্ষিত সার্কুলার দেখতে ফিল্টার পরিবর্তন করুন।
          </p>
          <button
            type="button"
            onClick={() => setActiveUrgencyFilter('all')}
            className="inline-block px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold mt-2 cursor-pointer"
          >
            সবগুলো দেখুন
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <Bookmark className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800">কোনো চাকরি সংরক্ষিত নেই</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            চলমান সরকারি ও ব্যাংক চাকরির সার্কুলার থেকে পছন্দের চাকরিগুলো বুকমার্ক করে রাখুন।
          </p>
          <Link
            href="/jobs"
            className="inline-block px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold mt-2 cursor-pointer"
          >
            সার্কুলার ব্রাউজ করুন
          </Link>
        </div>
      )}
    </div>
  );
}