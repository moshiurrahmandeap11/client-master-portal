import React from 'react';
import { Metadata } from 'next';
import JobListingView from '@/components/jobs_components/JobListingView';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

interface QualificationMeta {
  filterType: string;
  label: string;
  title: string;
  description: string;
}

const QUALIFICATION_MAP: Record<string, QualificationMeta> = {
  jsc: {
    filterType: 'jsc',
    label: 'অষ্টম / জেএসসি পাস',
    title: 'অষ্টম শ্রেণি / জেএসসি পাস সরকারি চাকরির খবর ২০২৬',
    description: '৮ম শ্রেণি ও জেএসসি পাসে চলমান সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি।',
  },
  'jsc-pass': {
    filterType: 'jsc',
    label: 'অষ্টম / জেএসসি পাস',
    title: 'অষ্টম শ্রেণি / জেএসসি পাস সরকারি চাকরির খবর ২০২৬',
    description: '৮ম শ্রেণি ও জেএসসি পাসে চলমান সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি।',
  },
  'eight-pass': {
    filterType: 'jsc',
    label: 'অষ্টম শ্রেণি পাস',
    title: 'অষ্টম শ্রেণি পাস সরকারি চাকরির খবর ২০২৬',
    description: 'অষ্টম শ্রেণি পাসে চলমান সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি।',
  },
  ssc: {
    filterType: 'ssc',
    label: 'এসএসসি পাস',
    title: 'এসএসসি (SSC) পাস সরকারি ও ব্যাংক চাকরির খবর ২০২৬',
    description: 'এসএসসি বা সমমান পাসে চলমান সকল সরকারি, ডিফেন্স, রেলওয়ে ও অফিস সহায়ক চাকরির বিজ্ঞপ্তি।',
  },
  'ssc-pass': {
    filterType: 'ssc',
    label: 'এসএসসি পাস',
    title: 'এসএসসি (SSC) পাস সরকারি ও ব্যাংক চাকরির খবর ২০২৬',
    description: 'এসএসসি বা সমমান পাসে চলমান সকল সরকারি, ডিফেন্স, রেলওয়ে ও অফিস সহায়ক চাকরির বিজ্ঞপ্তি।',
  },
  hsc: {
    filterType: 'hsc',
    label: 'এইচএসসি পাস',
    title: 'এইচএসসি (HSC) পাস সরকারি ও ব্যাংক চাকরির খবর ২০২৬',
    description: 'এইচএসসি বা সমমান পাসে চলমান সকল সরকারি, অফিস সহকারী কাম-কম্পিউটার মুদ্রাক্ষরিক ও নিয়োগ বিজ্ঞপ্তি।',
  },
  'hsc-pass': {
    filterType: 'hsc',
    label: 'এইচএসসি পাস',
    title: 'এইচএসসি (HSC) পাস সরকারি ও ব্যাংক চাকরির খবর ২০২৬',
    description: 'এইচএসসি বা সমমান পাসে চলমান সকল সরকারি, অফিস সহকারী ও নিয়োগ বিজ্ঞপ্তি।',
  },
  diploma: {
    filterType: 'diploma',
    label: 'ডিপ্লোমা পাস',
    title: 'ডিপ্লোমা ইঞ্জিনিয়ারিং ও নার্সিং চাকরির খবর ২০২৬',
    description: 'ডিপ্লোমা পাসে উপ-সহকারী প্রকৌশলী, নার্সিং ও টেকনিক্যাল সরকারি চাকরির সার্কুলার।',
  },
  'diploma-pass': {
    filterType: 'diploma',
    label: 'ডিপ্লোমা পাস',
    title: 'ডিপ্লোমা ইঞ্জিনিয়ারিং ও নার্সিং চাকরির খবর ২০২৬',
    description: 'ডিপ্লোমা পাসে উপ-সহকারী প্রকৌশলী, নার্সিং ও টেকনিক্যাল সরকারি চাকরির সার্কুলার।',
  },
  bachelor: {
    filterType: 'bachelor',
    label: 'স্নাতক / অনার্স পাস',
    title: 'স্নাতক ও অনার্স (Bachelor) পাস সরকারি ও ব্যাংক চাকরির খবর ২০২৬',
    description: 'স্নাতক বা সমমান ডিগ্রিতে বিসিএস, ব্যাংক, এনটিআরসিএ ও ১ম/২য় শ্রেণির সরকারি চাকরির বিজ্ঞপ্তি।',
  },
  'bachelor-degree': {
    filterType: 'bachelor',
    label: 'স্নাতক / অনার্স পাস',
    title: 'স্নাতক ও অনার্স (Bachelor) পাস সরকারি ও ব্যাংক চাকরির খবর ২০২৬',
    description: 'স্নাতক বা সমমান ডিগ্রিতে বিসিএস, ব্যাংক ও সরকারি চাকরির বিজ্ঞপ্তি।',
  },
  masters: {
    filterType: 'masters',
    label: 'স্নাতকোত্তর / মাস্টার্স',
    title: 'মাস্টার্স (Masters) পাস সরকারি ও উচ্চতর চাকরির খবর ২০২৬',
    description: 'স্নাতকোত্তর ডিগ্রিতে ব্যাংক অফিসার, প্রভাষক ও গবেষণা কর্মকর্তা চাকরির সার্কুলার।',
  },
  'masters-degree': {
    filterType: 'masters',
    label: 'স্নাতকোত্তর / মাস্টার্স',
    title: 'মাস্টার্স (Masters) পাস সরকারি ও উচ্চতর চাকরির খবর ২০২৬',
    description: 'স্নাতকোত্তর ডিগ্রিতে ব্যাংক অফিসার, প্রভাষক ও গবেষণা কর্মকর্তা চাকরির সার্কুলার।',
  },
  'no-experience': {
    filterType: 'no-experience',
    label: 'অভিজ্ঞতা ছাড়া চাকরি',
    title: 'অভিজ্ঞতা ছাড়া (Fresher) সরকারি ও বেসরকারি চাকরির খবর ২০২৬',
    description: 'কোনো পূর্ব অভিজ্ঞতা ছাড়াই ফ্রেশারদের জন্য চলমান সকল চাকরির বিজ্ঞপ্তি।',
  },
};

function resolveQualification(rawSlug: string): QualificationMeta {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {}
  const key = decoded.trim().toLowerCase();
  return (
    QUALIFICATION_MAP[key] || {
      filterType: 'all',
      label: decoded.replace(/-/g, ' '),
      title: `${decoded.replace(/-/g, ' ')} যোগ্যতায় চাকরির বিজ্ঞপ্তি ২০২৬`,
      description: `${decoded.replace(/-/g, ' ')} শিক্ষাগত যোগ্যতায় চলমান সকল সরকারি ও বেসরকারি চাকরির খবর।`,
    }
  );
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const meta = resolveQualification(slug);
  const canonical = `${SITE_URL}/jobs/qualification/${encodeURIComponent(slug)}`;

  return {
    title: `${meta.title} | চাকরি সেবা`,
    description: meta.description,
    alternates: { canonical },
    openGraph: {
      title: `${meta.title} | চাকরি সেবা`,
      description: meta.description,
      url: canonical,
    },
  };
}

export default async function QualificationJobsPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const meta = resolveQualification(slug);
  const canonical = `${SITE_URL}/jobs/qualification/${encodeURIComponent(slug)}`;

  return (
    <JobListingView
      title={meta.title}
      subtitle={meta.description}
      badge={meta.label}
      breadcrumbs={[
        { label: 'হোম', href: '/' },
        { label: 'সকল চাকরি', href: '/jobs' },
        { label: meta.label, href: `/jobs/qualification/${slug}` },
      ]}
      filterType={meta.filterType}
      canonicalUrl={canonical}
    />
  );
}
