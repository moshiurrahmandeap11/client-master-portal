import React from 'react';
import { Metadata } from 'next';
import ModelTestsClient from '@/components/guides_components/ModelTestsClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'ফ্রি অনলাইন MCQ প্র্যাকটিস ও মডেল টেস্ট ২০২৬ | চাকরি সেবা',
  description: 'বিসিএস, প্রাথমিক শিক্ষক ও ব্যাংক নিয়োগ পরীক্ষার জন্য বিষয়ভিত্তিক অনলাইন MCQ প্র্যাকটিস, টাইমার ও তাৎক্ষণিক ফলাফল।',
  alternates: {
    canonical: `${SITE_URL}/mcq`,
  },
  openGraph: {
    title: 'ফ্রি অনলাইন MCQ প্র্যাকটিস ও মডেল টেস্ট | চাকরি সেবা',
    description: 'চাকরির পরীক্ষার প্রস্তুতির জন্য বিষয়ভিত্তিক MCQ মডেল টেস্ট ও সমাধান।',
    url: `${SITE_URL}/mcq`,
  },
};

export default function McqPracticePage() {
  return <ModelTestsClient />;
}
