import React from 'react';
import { Metadata } from 'next';
import PhotoResizerClient from '@/components/tools/PhotoResizerClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'টেলিটক ছবি ও স্বাক্ষর রিসাইজার (300x300 ও 300x80) | চাকরি সেবা',
  description: 'সরকারি চাকরি ও টেলিটক (Teletalk) অনলাইন আবেদনের জন্য ফ্রি ৩০০×৩০০ ছবি (১০০ KB) এবং ৩০০×৮০ স্বাক্ষর (৬০ KB) রিসাইজ করুন।',
  alternates: {
    canonical: `${SITE_URL}/photo-resizer`,
  },
  openGraph: {
    title: 'টেলিটক ছবি ও স্বাক্ষর রিসাইজার (300x300 ও 300x80) | চাকরি সেবা',
    description: 'ফ্রি অনলাইন সরকারি চাকরি ফটো ও সিগনেচার রিসাইজার।',
    url: `${SITE_URL}/photo-resizer`,
  },
};

export default function PhotoResizerPage() {
  return <PhotoResizerClient />;
}
