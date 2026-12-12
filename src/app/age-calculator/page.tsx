import React from 'react';
import { Metadata } from 'next';
import AgeCalculatorClient from '@/components/tools/AgeCalculatorClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'সরকারি চাকরির বয়স ক্যালকুলেটর ২০২৬ (Age Calculator) | চাকরি সেবা',
  description: 'সরকারি, বিসিএস ও ব্যাংক চাকরির আবেদনের জন্য নির্ভুলভাবে আপনার বয়স (বছর, মাস, দিন) হিসাব করুন এবং বয়সসীমা যাচাই করুন।',
  alternates: {
    canonical: `${SITE_URL}/age-calculator`,
  },
  openGraph: {
    title: 'সরকারি চাকরির বয়স ক্যালকুলেটর ২০২৬ | চাকরি সেবা',
    description: 'জন্ম তারিখ অনুযায়ী সরকারি চাকরির বয়স ও যোগ্যতা যাচাই করুন।',
    url: `${SITE_URL}/age-calculator`,
  },
};

export default function AgeCalculatorPage() {
  return <AgeCalculatorClient />;
}
