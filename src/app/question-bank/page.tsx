import React from 'react';
import { Metadata } from 'next';
import QuestionBankClient from '@/components/guides_components/QuestionBankClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'প্রশ্নব্যাংক ও বিগত সালের চাকরির পরীক্ষার সমাধান ২০২৬ | চাকরি সেবা',
  description: 'বিসিএস প্রিলিমিনারি, প্রাথমিক সহকারী শিক্ষক, এনটিআরসিএ ও ব্যাংক নিয়োগ পরীক্ষার বিগত বছরের প্রশ্নব্যাংক ও ব্যাখ্যাসহ সমাধান।',
  alternates: {
    canonical: `${SITE_URL}/question-bank`,
  },
  openGraph: {
    title: 'প্রশ্নব্যাংক ও বিগত সালের সমাধান | চাকরি সেবা',
    description: 'বিসিএস, ব্যাংক ও সরকারি চাকরির বিগত বছরের প্রশ্নব্যাংক ও নির্ভুল সমাধান।',
    url: `${SITE_URL}/question-bank`,
  },
};

export default function QuestionBankPage() {
  return <QuestionBankClient />;
}
