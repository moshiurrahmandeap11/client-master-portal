'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, AlertCircle, Loader2 } from 'lucide-react';
import JobEditorWorkspace from '@/components/admin_components/JobEditorWorkspace';
import AdminRouteGuard from '@/components/admin_components/AdminRouteGuard';
import { JobCircular } from '@/types';
import { getAdminHeaders } from '@/lib/axios';

function AdminEditJobPageContent() {
  const params = useParams<{ id: string }>();
  const jobId = params?.id;

  const [job, setJob] = useState<JobCircular | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;

    const loadJob = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/jobs/${encodeURIComponent(jobId)}`, {
          headers: getAdminHeaders(),
          credentials: 'include',
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'চাকরির সার্কুলার লোড করা যায়নি।');
        }
        if (!cancelled) {
          setJob(data.job || data.data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'সার্কুলার লোড করতে সমস্যা হয়েছে।');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadJob();
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-bold">সার্কুলারের তথ্য লোড হচ্ছে...</p>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-base font-black text-slate-900">সার্কুলার পাওয়া যায়নি</h1>
          <p className="text-xs text-slate-600">{error || 'অনুরোধকৃত সার্কুলারটি খুঁজে পাওয়া যায়নি।'}</p>
          <Link
            href="/admin?tab=circulars"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>অ্যাডমিন প্যানেলে ফিরে যান</span>
          </Link>
        </div>
      </div>
    );
  }

  return <JobEditorWorkspace job={job} isNew={false} />;
}

export default function AdminEditJobPage() {
  return (
    <AdminRouteGuard>
      <AdminEditJobPageContent />
    </AdminRouteGuard>
  );
}
