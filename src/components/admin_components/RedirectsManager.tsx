'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRight, Plus, Trash2, RefreshCw, Link2, CheckCircle2, AlertCircle } from 'lucide-react';
import { getAdminHeaders } from '@/lib/axios';
import { showConfirm } from '@/lib/sweetalert';
import { CustomSelect } from '@/components/ui/Select';

interface RedirectRule {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
  isEnabled?: boolean;
  createdAt?: string;
}

export default function RedirectsManager() {
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');
  const [statusCode, setStatusCode] = useState<301 | 302>(301);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadRedirects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/redirects', {
        headers: getAdminHeaders(),
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        const rawList = Array.isArray(data.redirects) ? data.redirects : Array.isArray(data.data) ? data.data : [];
        setRedirects(
          rawList.filter(
            (r: any) =>
              r &&
              typeof r.fromPath === 'string' &&
              r.fromPath.trim().length > 0 &&
              r.fromPath.trim().toLowerCase() !== 'undefined' &&
              r.fromPath.trim().toLowerCase() !== '/undefined' &&
              typeof r.toPath === 'string' &&
              r.toPath.trim().length > 0 &&
              r.toPath.trim().toLowerCase() !== 'undefined' &&
              r.toPath.trim().toLowerCase() !== '/undefined'
          )
        );
      }
    } catch (err) {
      console.error('Failed to load redirects:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRedirects();
  }, [loadRedirects]);

  const handleAddRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFrom = fromPath.trim().startsWith('/') ? fromPath.trim() : `/${fromPath.trim()}`;
    const cleanTo = toPath.trim();
    if (!fromPath.trim() || !cleanTo) {
      setFeedback({ type: 'error', text: 'উৎস পাথ (From Path) এবং গন্তব্য (To Path) উভয়ই আবশ্যক।' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/redirects', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          fromPath: cleanFrom,
          toPath: cleanTo,
          statusCode,
          isEnabled: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || 'রিডাইরেক্ট যোগ করা যায়নি');
      }
      setFromPath('');
      setToPath('');
      setFeedback({ type: 'success', text: 'নতুন রিডাইরেক্ট রুল সফলভাবে যুক্ত হয়েছে!' });
      await loadRedirects();
      setTimeout(() => setFeedback(null), 3500);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'রিডাইরেক্ট সংরক্ষণ ব্যর্থ হয়েছে' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRedirect = async (rule: RedirectRule) => {
    if (!await showConfirm(`আপনি কি নিশ্চিত যে "${rule.fromPath}" → "${rule.toPath}" রিডাইরেক্টটি মুছে ফেলতে চান?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/redirects/${encodeURIComponent(rule.id)}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || data.message || 'মোছা যায়নি');
      }
      setRedirects((prev) => prev.filter((r) => r.id !== rule.id));
      setFeedback({ type: 'success', text: 'রিডাইরেক্ট রুল মুছে ফেলা হয়েছে।' });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'মোছা সম্ভব হয়নি' });
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Create Redirect Form */}
      <form onSubmit={handleAddRedirect} className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-emerald-700" />
            <h2 className="font-black text-sm text-slate-900">নতুন ৩0১ / ৩0২ রিডাইরেক্ট রুল যোগ করুন</h2>
          </div>
          <button
            type="button"
            onClick={loadRedirects}
            disabled={loading}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
            aria-label="রিডাইরেক্ট তালিকা রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
          <div className="md:col-span-4 space-y-1">
            <label className="font-bold text-slate-700 block">উৎস পাথ (From Path) *</label>
            <input
              type="text"
              value={fromPath}
              onChange={(e) => setFromPath(e.target.value)}
              placeholder="/old-circular-url"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="font-bold text-slate-700 block">গন্তব্য পাথ / URL (To Path) *</label>
            <input
              type="text"
              value={toPath}
              onChange={(e) => setToPath(e.target.value)}
              placeholder="/jobs/new-slug অথবা https://..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="font-bold text-slate-700 block">স্ট্যাটাস কোড</label>
            <CustomSelect
              value={String(statusCode)}
              onChange={(val) => setStatusCode(Number(val) === 302 ? 302 : 301)}
              options={[
                { value: '301', label: '301 (Permanent)' },
                { value: '302', label: '302 (Temporary)' },
              ]}
              buttonClassName="h-9 rounded-xl bg-white border-slate-300 font-bold text-xs"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'যোগ হচ্ছে...' : 'যুক্ত করুন'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Redirects Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-slate-900">সক্রিয় রিডাইরেক্ট রুলস ({redirects.length} টি)</h3>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 uppercase font-black text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">উৎস পাথ (From)</th>
                <th className="py-2.5 px-3">গন্তব্য (To)</th>
                <th className="py-2.5 px-3">কোড</th>
                <th className="py-2.5 px-3 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400 font-bold">লোড হচ্ছে...</td>
                </tr>
              ) : redirects.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">কোনো রিডাইরেক্ট রুল পাওয়া যায়নি।</td>
                </tr>
              ) : (
                redirects.map((rule) => (
                  <tr key={rule.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{rule.fromPath}</td>
                    <td className="py-2.5 px-3 font-mono text-emerald-700 flex items-center gap-1.5">
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate max-w-md">{rule.toPath}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                        {rule.statusCode || 301}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRedirect(rule)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        aria-label="রিডাইরেক্ট মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
