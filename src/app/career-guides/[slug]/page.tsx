import React from 'react';
import { Metadata } from 'next';
import CareerGuideDetailClient from '@/components/guides_components/CareerGuideDetailClient';
import { CURATED_CAREER_GUIDES } from '@/lib/curated-career-guides';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const guide = CURATED_CAREER_GUIDES.find((g) => g.slug === slug);
  const title = guide ? `${guide.title} | চাকরি সেবা` : 'ক্যারিয়ার গাইড | চাকরি সেবা';
  const description = guide?.excerpt || 'চাকরির প্রস্তুতি ও ক্যারিয়ার উন্নয়নমূলক পূর্ণাঙ্গ বাংলা গাইডলাইন।';
  const canonical = `${SITE_URL}/career-guides/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
    },
  };
}

export default async function DynamicCareerGuidePage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  return <CareerGuideDetailClient slug={slug} />;
}
