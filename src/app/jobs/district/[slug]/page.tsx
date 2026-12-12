import React from 'react';
import { Metadata } from 'next';
import JobListingView from '@/components/jobs_components/JobListingView';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

const DISTRICT_SLUG_MAP: Record<string, string> = {
  dhaka: 'ঢাকা',
  chattogram: 'চট্টগ্রাম',
  chittagong: 'চট্টগ্রাম',
  rajshahi: 'রাজশাহী',
  khulna: 'খুলনা',
  barishal: 'বরিশাল',
  barisal: 'বরিশাল',
  sylhet: 'সিলেট',
  rangpur: 'রংপুর',
  mymensingh: 'ময়মনসিংহ',
  cumilla: 'কুমিল্লা',
  comilla: 'কুমিল্লা',
  gazipur: 'গাজীপুর',
  narayanganj: 'নারায়ণগঞ্জ',
  bogura: 'বগুড়া',
  bogra: 'বগুড়া',
  jashore: 'যশোর',
  jessore: 'যশোর',
  dinajpur: 'দিনাজপুর',
  tangail: 'টাঙ্গাইল',
  faridpur: 'ফরিদপুর',
  noakhali: 'নোয়াখালী',
  feni: 'ফেনী',
  coxsbazar: 'কক্সবাজার',
  'coxs-bazar': 'কক্সবাজার',
  pabna: 'পাবনা',
  kushtia: 'কুষ্টিয়া',
  sirajganj: 'সিরাজগঞ্জ',
  brahmanbaria: 'ব্রাহ্মণবাড়িয়া',
  chandpur: 'চাঁদপুর',
  narsingdi: 'নরসিংদী',
  kishoreganj: 'কিশোরগঞ্জ',
  jamalpur: 'জামালপুর',
  satkhira: 'সাতক্ষীরা',
  natore: 'নাটোর',
  naogaon: 'নওগাঁ',
  patuakhali: 'পটুয়াখালী',
  bhola: 'ভোলা',
  habiganj: 'হবিগঞ্জ',
  moulvibazar: 'মৌলভীবাজার',
  sunamganj: 'সুনামগঞ্জ',
  rangamati: 'রাঙ্গামাটি',
  bandarban: 'বান্দরবান',
  khagrachhari: 'খাগড়াছড়ি',
  manikganj: 'মানিকগঞ্জ',
  munshiganj: 'মুন্সিগঞ্জ',
  gopalganj: 'গোপালগঞ্জ',
  madaripur: 'মাদারীপুর',
  shariatpur: 'শরীয়তপুর',
  rajbari: 'রাজবাড়ী',
  netrokona: 'নেত্রকোণা',
  sherpur: 'শেরপুর',
  gaibandha: 'গাইবান্ধা',
  kurigram: 'কুড়িগ্রাম',
  lalmonirhat: 'লালমনিরহাট',
  nilphamari: 'নীলফামারী',
  panchagarh: 'পঞ্চগড়',
  thakurgaon: 'ঠাকুরগাঁও',
  joypurhat: 'জয়পুরহাট',
  chapainawabganj: 'চাঁপাইনবাবগঞ্জ',
  bagerhat: 'বাগেরহাট',
  chuadanga: 'চুয়াডাঙ্গা',
  jhenaidah: 'ঝিনাইদহ',
  magura: 'মাগুরা',
  meherpur: 'মেহেরপুর',
  narail: 'নড়াইল',
  barguna: 'বরগুনা',
  jhalokati: 'ঝালকাঠি',
  pirojpur: 'পিরোজপুর',
  lakshmipur: 'লক্ষ্মীপুর',
};

function resolveDistrictName(rawSlug: string): string {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {}
  const clean = decoded.trim().toLowerCase();
  return DISTRICT_SLUG_MAP[clean] || decoded.replace(/-/g, ' ').trim();
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const districtBn = resolveDistrictName(slug);
  const canonical = `${SITE_URL}/jobs/district/${encodeURIComponent(slug)}`;

  return {
    title: `${districtBn} জেলার সরকারি ও বেসরকারি চাকরির খবর ২০২৬ | চাকরি সেবা`,
    description: `${districtBn} জেলার প্রার্থীদের জন্য চলমান সকল সরকারি, ব্যাংক, জেলা প্রশাসক কার্যালয় ও বেসরকারি চাকরির বিজ্ঞপ্তি।`,
    alternates: { canonical },
    openGraph: {
      title: `${districtBn} জেলার চাকরির বিজ্ঞপ্তি ২০২৬ | চাকরি সেবা`,
      description: `${districtBn} জেলার সকল নতুন নিয়োগ বিজ্ঞপ্তি ও অনলাইন আবেদন তথ্য।`,
      url: canonical,
    },
  };
}

export default async function DistrictJobsPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const districtBn = resolveDistrictName(slug);
  const canonical = `${SITE_URL}/jobs/district/${encodeURIComponent(slug)}`;

  return (
    <JobListingView
      title={`${districtBn} জেলার চাকরির বিজ্ঞপ্তি ২০২৬`}
      subtitle={`${districtBn} জেলার প্রার্থীদের জন্য উন্মুক্ত সকল সরকারি মন্ত্রণালয়, জেলা প্রশাসক কার্যালয়, ব্যাংক ও বেসরকারি চাকরির সার্কুলার।`}
      badge={`${districtBn} জেলা`}
      breadcrumbs={[
        { label: 'হোম', href: '/' },
        { label: 'সকল চাকরি', href: '/jobs' },
        { label: `${districtBn} জেলা`, href: `/jobs/district/${slug}` },
      ]}
      filterType="all"
      defaultDistrict={districtBn}
      canonicalUrl={canonical}
      seoTextContent={{
        heading: `${districtBn} জেলার প্রার্থীদের জন্য চাকরি আবেদন নির্দেশিকা`,
        paragraphs: [
          `${districtBn} জেলার স্থায়ী বাসিন্দা ও সাধারণ প্রার্থীদের জন্য প্রযোজ্য সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি এখানে একসাথে সাজানো হয়েছে।`,
          `জেলাভিত্তিক কোটা এবং সাধারণ সকল জেলার (সকল জেলা) সার্কুলারগুলোতে আবেদনের শেষ তারিখ, বয়সসীমা ও শিক্ষাগত যোগ্যতা দেখে সহজেই আবেদন করতে পারবেন।`,
        ],
        tips: [
          'জেলাভিত্তিক চাকরিতে নাগরিকত্ব সনদ ও স্থায়ী ঠিকানার প্রমাণপত্র প্রস্তুত রাখুন।',
          'আবেদনের পূর্বে বিজ্ঞপ্তিতে আপনার জেলার নাম উল্লেখ আছে কি না নিশ্চিত হয়ে নিন।',
        ],
      }}
    />
  );
}
