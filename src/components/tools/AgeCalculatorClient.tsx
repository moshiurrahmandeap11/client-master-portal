'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Calculator,
  Calendar,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  Info,
} from 'lucide-react';

function toBn(value: number | string): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

function calculateExactAge(dobStr: string, targetStr: string) {
  const dob = new Date(dobStr);
  const target = new Date(targetStr);
  if (isNaN(dob.getTime()) || isNaN(target.getTime()) || dob > target) {
    return null;
  }

  let years = target.getFullYear() - dob.getFullYear();
  let months = target.getMonth() - dob.getMonth();
  let days = target.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(target.getFullYear(), target.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.floor((target.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24));
  return { years, months, days, totalDays };
}

export default function AgeCalculatorClient() {
  const todayIso = new Date().toISOString().split('T')[0];
  const [dob, setDob] = useState('1998-06-15');
  const [cutoffDate, setCutoffDate] = useState(todayIso);
  const [quota, setQuota] = useState<'general' | 'freedom_fighter' | 'departmental'>('general');

  const age = useMemo(() => calculateExactAge(dob, cutoffDate), [dob, cutoffDate]);

  const maxAgeLimit = quota === 'departmental' ? 35 : quota === 'freedom_fighter' ? 32 : 32;
  const standardLimit = quota === 'departmental' ? 35 : 32;
  const isEligible = age !== null && age.years >= 18 && (age.years < maxAgeLimit || (age.years === maxAgeLimit && age.months === 0 && age.days === 0));

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-800 overflow-x-hidden">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-emerald-700 transition-colors">হোম</Link>
        <span>/</span>
        <span className="text-slate-900 font-bold">সরকারি চাকরির বয়স ক্যালকুলেটর</span>
      </div>

      {/* Hero */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 border border-slate-800 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 border border-emerald-400/30 rounded-full text-xs font-bold text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>সরকারি ও ব্যাংক চাকরির বয়স হিসাব (বছর • মাস • দিন)</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black leading-tight">
            সরকারি চাকরির বয়স ক্যালকুলেটর ২০২৬ (Age Calculator)
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            আপনার জন্ম তারিখ এবং বিজ্ঞপ্তিতে উল্লিখিত বয়স গণনার কাট-অফ তারিখ অনুযায়ী নির্ভুলভাবে বছর, মাস ও দিন হিসাব করুন এবং সরকারি চাকরিতে আবেদনের যোগ্যতা যাচাই করুন।
          </p>
        </div>
      </div>

      {/* Calculator Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-700" />
            <span>তারিখ ও কোটা নির্বাচন করুন</span>
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                জন্ম তারিখ (Date of Birth)
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                যে তারিখে বয়স হিসাব করবেন (Cut-off Date)
              </label>
              <input
                type="date"
                value={cutoffDate}
                onChange={(e) => setCutoffDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                প্রার্থীর ক্যাটাগরি / কোটা
              </label>
              <select
                value={quota}
                onChange={(e) => setQuota(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="general">সাধারণ / মুক্তিযোদ্ধা সন্তান / প্রতিবন্ধী (১৮ - ৩২ বছর)</option>
                <option value="freedom_fighter">বীর মুক্তিযোদ্ধা / শহীদ মুক্তিযোদ্ধার সন্তান (১৮ - ৩২ বছর)</option>
                <option value="departmental">বিভাগীয় প্রার্থী / Departmental Quota (১৮ - ৩৫ বছর)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Result Card */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-4">
              <Calculator className="w-5 h-5 text-emerald-700" />
              <span>বয়সের ফলাফল</span>
            </h2>

            {age ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                    <div className="text-2xl sm:text-3xl font-black text-emerald-800">{toBn(age.years)}</div>
                    <div className="text-xs font-bold text-emerald-700 mt-1">বছর</div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                    <div className="text-2xl sm:text-3xl font-black text-emerald-800">{toBn(age.months)}</div>
                    <div className="text-xs font-bold text-emerald-700 mt-1">মাস</div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                    <div className="text-2xl sm:text-3xl font-black text-emerald-800">{toBn(age.days)}</div>
                    <div className="text-xs font-bold text-emerald-700 mt-1">দিন</div>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-2xl border flex items-start gap-3 ${
                    isEligible
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {isEligible ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs sm:text-sm space-y-1">
                    <div className="font-black">
                      {isEligible
                        ? `আপনি সরকারি চাকরিতে আবেদনের জন্য যোগ্য (১৮-${toBn(standardLimit)} বছর সীমা)`
                        : `নির্ধারিত ১৮-${toBn(standardLimit)} বছর বয়সসীমার বাইরে`}
                    </div>
                    <div className="opacity-80">
                      মোট বয়স: {toBn(age.totalDays.toLocaleString())} দিন।
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-700 text-sm font-bold">
                অনুগ্রহ করে সঠিক জন্ম তারিখ এবং কাট-অফ তারিখ নির্বাচন করুন।
              </div>
            )}
          </div>

          <Link
            href="/jobs"
            className="w-full py-3.5 px-6 rounded-2xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>চলমান সরকারি চাকরির সার্কুলার দেখুন</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-2.5">
        <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-700" />
          <span>সরকারি চাকরির বয়সসীমা সংক্রান্ত তথ্য</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          বর্তমান সরকারি বিধিমালা অনুযায়ী সাধারণ প্রার্থীদের জন্য সরকারি চাকরিতে প্রবেশের বয়সসীমা ১৮ থেকে ৩২ বছর। বিভাগীয় প্রার্থীদের ক্ষেত্রে অনেক নিয়োগে বয়সসীমা ৩৫ বছর পর্যন্ত শিথিলযোগ্য।
        </p>
      </div>
    </div>
  );
}
