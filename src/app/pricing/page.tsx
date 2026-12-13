import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { CheckCircle2, ShieldCheck, Wallet, ArrowRight } from 'lucide-react';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'সার্ভিস ফি ও প্রাইসিং | চাকরি সেবা',
  description: 'চাকরি সেবায় সকল সরকারি ও ব্যাংক চাকরির অনলাইন আবেদন সার্ভিস চার্জ ও স্বচ্ছ মূল্য তালিকা।',
  alternates: {
    canonical: `${SITE_URL}/pricing`,
  },
  openGraph: {
    title: 'সার্ভিস ফি ও প্রাইসিং | চাকরি সেবা',
    description: 'চাকরি সেবায় সকল সরকারি ও ব্যাংক চাকরির অনলাইন আবেদন সার্ভিস চার্জ ও স্বচ্ছ মূল্য তালিকা।',
    url: `${SITE_URL}/pricing`,
  },
};

export default function PricingPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
          <Wallet className="w-3.5 h-3.5" /> স্বচ্ছ সার্ভিস চার্জ
        </span>
        <h1 className="text-3xl font-black text-slate-900">আবেদন সার্ভিস চার্জ ও প্রাইসিং</h1>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto">
          অফিসিয়াল সরকারি আবেদন ফি-এর পাশাপাশি মাত্র ন্যূনতম সার্ভিস চার্জে নির্ভুল আবেদন, ছবি/স্বাক্ষর রিসাইজ এবং আজীবন অ্যাপ্লিকেশন কপি ও অ্যাডমিট কার্ড ট্র্যাকিং সুবিধা।
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">স্ট্যান্ডার্ড আবেদন</h2>
          <div className="text-3xl font-black text-emerald-700">৳৫০ <span className="text-xs font-semibold text-slate-500">/ আবেদন (+সরকারি ফি)</span></div>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> টেলিটক ও অনলাইন ফরম পূরণ</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> ৩০০×৩০০ ছবি ও স্বাক্ষর প্রসেসিং</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> ইন-অ্যাপ রসিদ ও ট্র্যাকিং</li>
          </ul>
          <Link href="/jobs" className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800 transition-colors">
            আবেদন শুরু করুন <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl border-2 border-emerald-600 p-6 space-y-4 shadow-sm">
          <h2 className="text-lg font-black text-slate-900">১-ক্লিক স্মার্ট অটো-ফিল</h2>
          <div className="text-3xl font-black text-emerald-700">ফ্রি <span className="text-xs font-semibold text-slate-500">প্রোফাইল ভেরিফিকেশন</span></div>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> প্রোফাইল ও শিক্ষা তথ্য সেভ</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> ডকুমেন্ট ভল্ট ও সনদ সংরক্ষণ</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> বয়স ও কোটা যোগ্যতা যাচাই</li>
          </ul>
          <Link href="/dashboard/profile" className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 transition-colors">
            প্রোফাইল সাজান <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">১০০% রিফান্ড গ্যারান্টি</h2>
          <div className="text-3xl font-black text-emerald-700">তাৎক্ষণিক <span className="text-xs font-semibold text-slate-500">ওয়ালেট রিফান্ড</span></div>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600" /> আবেদন বাতিল হলে অটো-রিফান্ড</li>
            <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600" /> কুপন ও ডিসকাউন্ট সাপোর্ট</li>
            <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600" /> ২৪/৭ সাপোর্ট টিকেট ট্র্যাকিং</li>
          </ul>
          <Link href="/contact" className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-slate-300 text-slate-800 font-bold text-sm hover:bg-slate-50 transition-colors">
            যোগাযোগ করুন <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
