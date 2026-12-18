import React from 'react';
import { Metadata } from 'next';
import JobListingView from '@/components/jobs_components/JobListingView';
import { serverApi } from '@/lib/server-api';

export const revalidate = 60;

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'সকল সরকারি ও ব্যাংক চাকরির সার্কুলার ২০২৬ | চাকরি সেবা',
  description: 'চলমান সকল সরকারি মন্ত্রণালয়, অধিদপ্তর, ব্যাংক, ডিফেন্স ও বেসরকারি নিয়োগ বিজ্ঞপ্তির সমন্বিত তালিকা।',
  alternates: {
    canonical: `${SITE_URL}/jobs`,
  },
  openGraph: {
    title: 'সকল সরকারি ও ব্যাংক চাকরির সার্কুলার ২০২৬ | চাকরি সেবা',
    description: 'চলমান সকল সরকারি মন্ত্রণালয়, অধিদপ্তর, ব্যাংক, ডিফেন্স ও বেসরকারি নিয়োগ বিজ্ঞপ্তির সমন্বিত তালিকা।',
    url: `${SITE_URL}/jobs`,
    siteName: 'চাকরি সেবা (Chakri Sheba)',
    locale: 'bn_BD',
    type: 'website',
  },
};

export default async function Page() {
  const initialJobs = await serverApi.getPublicJobs(200);
  return (
    <JobListingView
      title="সকল সরকারি ও ব্যাংক চাকরির সার্কুলার ২০২৬"
      subtitle="চলমান সকল সরকারি মন্ত্রণালয়, অধিদপ্তর, ব্যাংক, ডিফেন্স ও বেসরকারি নিয়োগ বিজ্ঞপ্তির সমন্বিত তালিকা।"
      badge="সকল বিজ্ঞপ্তি"
      breadcrumbs={[
        { label: "হোম", href: "/" }, { label: "সকল চাকরি", href: "/jobs" }
      ]}
      filterType="all"
      initialJobs={initialJobs}
      seoTextContent={{
        heading: "বাংলাদেশে সরকারি ও ব্যাংক চাকরির প্রস্তুতি ও আবেদনের পূর্ণাঙ্গ গাইড",
        paragraphs: ['"চাকরি সেবা বাংলাদেশের অন্যতম বিশ্বস্ত চাকরি অনুসন্ধান ও অনলাইন আবেদন পোর্টাল। এখানে প্রতিদিন প্রকাশিত সকল সরকারি গেজেট, বাংলাদেশ ব্যাংক, রাষ্ট্রায়ত্ত ও বেসরকারি ব্যাংক, শিক্ষক নিয়োগ (NTRCA ও DPE), বাংলাদেশ রেলওয়ে এবং ডিফেন্সের সকল চাকরির খবর সবার আগে নির্ভুলভাবে প্রকাশিত হয়।"', '"প্রতিটি বিজ্ঞপ্তিতে আবেদনের যোগ্যতা, বয়সসীমা, শূন্যপদ, বেতন স্কেল এবং আবেদনের শেষ সময় স্পষ্ট উল্লেখ থাকে। প্রার্থীরা ঘরে বসেই মাত্র ১ ক্লিকে আমাদের প্রফেশনাল আবেদন টিমের মাধ্যমে ফরম পূরণ করতে পারেন।"'],
        tips: [
          "আবেদনের পূর্বে মূল অফিসিয়াল গ্যাজেট নোটিশটি ভালোভাবে পড়ে নিন।",
          "৩০০×৩০০ ছবি এবং ৩০০×৮০ স্বাক্ষর সঠিকভাবে রিসাইজ করে প্রস্তুত রাখুন।",
          "শেষ দিনের সার্ভার জ্যাম এড়াতে নির্ধারিত সময়ের অন্তত ৩ দিন আগেই আবেদন সম্পন্ন করুন।"
        ]
      }}
    />
  );
}
