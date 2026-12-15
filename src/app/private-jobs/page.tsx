import React from 'react';
import { Metadata } from 'next';
import JobListingView from '@/components/jobs_components/JobListingView';
import { serverApi } from '@/lib/server-api';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'বেসরকারি, কর্পোরেট ও আইটি চাকরির খবর ২০২৬ | চাকরি সেবা',
  description: 'শীর্ষ বেসরকারি কোম্পানি, কর্পোরেট প্রতিষ্ঠান, আইটি, ব্যাংক ও এনজিও-তে চলমান সকল নিয়োগ বিজ্ঞপ্তি।',
  alternates: {
    canonical: 'https://job-portal.moshiur.pro/private-jobs'
  },
  openGraph: {
    title: 'বেসরকারি, কর্পোরেট ও আইটি চাকরির খবর ২০২৬ | চাকরি সেবা',
    description: 'শীর্ষ বেসরকারি কোম্পানি, কর্পোরেট প্রতিষ্ঠান, আইটি ও এনজিও চাকরির বিজ্ঞপ্তি।',
    url: 'https://job-portal.moshiur.pro/private-jobs',
    siteName: 'চাকরি সেবা (Chakri Sheba)',
    locale: 'bn_BD',
    type: 'website'
  }
};

export default async function PrivateJobsPage() {
  const initialJobs = await serverApi.getPublicJobs(200);
  return (
    <JobListingView
      title="বেসরকারি, কর্পোরেট ও আইটি চাকরির খবর ২০২৬"
      subtitle="শীর্ষ বেসরকারি কোম্পানি, কর্পোরেট প্রতিষ্ঠান, আইটি, মাল্টিন্যাশনাল ও এনজিও-তে চলমান সকল নিয়োগ বিজ্ঞপ্তি।"
      badge="বেসরকারি ও কর্পোরেট"
      breadcrumbs={[
        { label: "হোম", href: "/" }, 
        { label: "বেসরকারি চাকরি", href: "/private-jobs" }
      ]}
      filterType="private"
      initialJobs={initialJobs}
      canonicalUrl="https://job-portal.moshiur.pro/private-jobs"
      seoTextContent={{
        heading: "বেসরকারি ও কর্পোরেট প্রতিষ্ঠানে আকর্ষণীয় ক্যারিয়ার",
        paragraphs: [
          "বাংলাদেশের শীর্ষস্থানীয় বেসরকারি কোম্পানি, আইটি ফার্ম, মাল্টিন্যাশনাল প্রতিষ্ঠান এবং এনজিও-তে নিয়মিত অফিসার, এক্সিকিউটিভ ও টেকনিক্যাল পদে নিয়োগ দেওয়া হয়। প্রতিটি বিজ্ঞপ্তিতে নিজে ফ্রি আবেদন (৳০) অথবা চাকরি সেবার মাধ্যমে আবেদন (সার্ভিস চার্জ ৳৩০-৳৫০) উভয় সুবিধাই রয়েছে।"
        ],
        tips: [
          "আবেদনের পূর্বে পদের অভিজ্ঞতা ও কর্মস্থলের তথ্য ভালোভাবে দেখে নিন।",
          "আপডেট করা ১-২ পৃষ্ঠার ATS-ফ্রেন্ডলি সিভি (PDF) ও কভার লেটার প্রস্তুত রাখুন।",
          "অফিশিয়াল ইমেইল বা ক্যারিয়ার পোর্টাল লিংকের মাধ্যমে নির্ধারিত ডেডলাইনের আগেই আবেদন করুন।"
        ]
      }}
    />
  );
}
