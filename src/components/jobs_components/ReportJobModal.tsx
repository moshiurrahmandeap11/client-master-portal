'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  AlertCircle,
  Send,
  CheckCircle2,
  Search,
  Clock,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { storage } from '@/lib/store';

const ISSUE_OPTIONS = [
  { id: 'fake_job', label: 'ভুয়া বা অননুমোদিত বিজ্ঞপ্তি', desc: 'সরকারি বা ব্যাংক বিজ্ঞপ্তির নামে ভুয়া সার্কুলার প্রচার' },
  { id: 'wrong_deadline', label: 'আবেদনের ডেডলাইন বা তারিখে অসঙ্গতি', desc: 'বিজ্ঞপ্তির আসল শেষ সময়ের সাথে তথ্যের অমিল' },
  { id: 'fee_issue', label: 'আবেদন ফি নিয়ে বিভ্রান্তি', desc: 'নির্ধারিত ফি এর চেয়ে বেশি বা ভুল ফি উল্লেখ' },
  { id: 'broken_link', label: 'অফিসিয়াল আবেদন লিংক কাজ করছে না', desc: 'টেলিটক বা ক্যারিয়ার ওয়েবসাইটের লিংক লোড হচ্ছে না' },
  { id: 'scam_warning', label: 'জালিয়াতি বা টাকা দাবির সতর্কতা', desc: 'চাকরি পাইয়ে দেওয়ার নামে অর্থ দাবি' },
  { id: 'other', label: 'অন্যান্য সমস্যা', desc: 'পদবী, শিক্ষাগত যোগ্যতা বা অন্যান্য তথ্যে ভুল' },
];

interface ReportJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobId: string;
  jobTitle: string;
  jobUrl?: string;
}

export default function ReportJobModal({
  isOpen,
  onClose,
  jobId,
  jobTitle,
  jobUrl,
}: ReportJobModalProps) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'submit' | 'track'>('submit');
  const [issueType, setIssueType] = useState('wrong_deadline');
  const [details, setDetails] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<{ trackingCode: string; message: string } | null>(null);

  const [trackingInput, setTrackingInput] = useState('');
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);
  const [trackResult, setTrackResult] = useState<any | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!shouldRender) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [shouldRender]);

  useEffect(() => {
    if (!isOpen) return;
    const user = storage.getUser();
    if (user?.name) {
      setReporterName(user.nameBn || user.name);
      if (user.phone) setReporterPhone(user.phone);
      if (user.email) setReporterEmail(user.email);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!shouldRender || typeof document === 'undefined') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) {
      setErrorMsg('অভিযোগের বিস্তারিত বিবরণ লিখুন।');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const selectedOption = ISSUE_OPTIONS.find((o) => o.id === issueType);

    try {
      const res = await fetch('/api/jobs/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: jobId || undefined,
          jobTitle: jobTitle.trim(),
          jobUrl: jobUrl?.trim() || (typeof window !== 'undefined' ? window.location.href : undefined),
          issueType,
          issueLabel: selectedOption?.label || 'সাধারণ অভিযোগ',
          details: details.trim(),
          reporterName: reporterName.trim() || undefined,
          reporterPhone: reporterPhone.trim() || undefined,
          reporterEmail: reporterEmail.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'অভিযোগ সাবমিট করা সম্ভব হয়নি।');
      }

      setSubmittedData({
        trackingCode: data.trackingCode,
        message: data.message,
      });
      setTrackingInput(data.trackingCode || '');
      setDetails('');
    } catch (err: any) {
      setErrorMsg(err.message || 'সার্ভার যোগাযোগে ত্রুটি হয়েছে।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingInput.trim()) return;

    setIsTrackingLoading(true);
    setTrackError(null);
    setTrackResult(null);

    try {
      const res = await fetch(`/api/jobs/report?id=${encodeURIComponent(trackingInput.trim())}`);
      const data = await res.json();
      if (!res.ok || !data.success || !data.report) {
        throw new Error(data.message || data.error || 'এই ট্র্যাকিং নম্বরের কোনো অভিযোগ পাওয়া যায়নি।');
      }
      setTrackResult(data.report);
    } catch (err: any) {
      setTrackError(err.message || 'তথ্য লোড করতে সমস্যা হয়েছে।');
    } finally {
      setIsTrackingLoading(false);
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 transition-opacity duration-200 ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ease-out ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
        }`}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>ভুল তথ্য বা ভুয়া নিয়োগ রিপোর্ট করুন</span>
            </h3>
            <p className="text-xs text-slate-500 truncate mt-0.5">{jobTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-200 flex items-center gap-2 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('submit')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'submit'
                ? 'border-rose-600 text-rose-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            অভিযোগ সাবমিট করুন
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('track')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'track'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            স্ট্যাটাস ট্র্যাক করুন
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'submit' ? (
            submittedData ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <div className="text-base font-black text-slate-900">আপনার অভিযোগটি গৃহীত হয়েছে!</div>
                <p className="text-xs sm:text-sm text-slate-600">{submittedData.message}</p>
                <div className="bg-white border border-emerald-200 rounded-xl p-3 inline-block">
                  <div className="text-[11px] text-slate-500">ট্র্যাকিং কোড</div>
                  <div className="text-base font-mono font-black text-emerald-700">{submittedData.trackingCode}</div>
                </div>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('track')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    স্ট্যাটাস দেখুন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedData(null);
                      onClose();
                    }}
                    className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">সমস্যার ধরন নির্বাচন করুন *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ISSUE_OPTIONS.map((opt) => {
                      const active = issueType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setIssueType(opt.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-rose-500 bg-rose-50/70'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className={`text-xs font-bold ${active ? 'text-rose-800' : 'text-slate-800'}`}>
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">অভিযোগের বিস্তারিত বিবরণ *</label>
                  <textarea
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="বিজ্ঞপ্তির কোন অংশটি ভুল বা সন্দেহজনক তা সংক্ষেপে লিখুন..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">আপনার নাম (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      placeholder="নাম"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">মোবাইল (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={reporterPhone}
                      onChange={(e) => setReporterPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">ইমেইল (ঐচ্ছিক)</label>
                    <input
                      type="email"
                      value={reporterEmail}
                      onChange={(e) => setReporterEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'সাবমিট হচ্ছে...' : 'রিপোর্ট সাবমিট করুন'}</span>
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleTrackSearch} className="flex gap-2">
                <input
                  type="text"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="ট্র্যাকিং কোড দিন (যেমন: REP-123456-789)"
                  className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="submit"
                  disabled={isTrackingLoading}
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{isTrackingLoading ? 'খুঁজছি...' : 'খুঁজুন'}</span>
                </button>
              </form>

              {trackError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
                  {trackError}
                </div>
              )}

              {trackResult && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-900">{trackResult.trackingCode || trackResult.id}</span>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                      trackResult.status === 'resolved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : trackResult.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}>
                      {trackResult.status === 'resolved' ? <CheckCircle className="w-3 h-3" /> : trackResult.status === 'rejected' ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span>{trackResult.status === 'resolved' ? 'সমাধানকৃত' : trackResult.status === 'rejected' ? 'বাতিলকৃত' : 'পর্যালোচনাধীন'}</span>
                    </span>
                  </div>
                  <div className="font-bold text-slate-800">{trackResult.reason}</div>
                  {trackResult.description && <p className="text-slate-600">{trackResult.description}</p>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
