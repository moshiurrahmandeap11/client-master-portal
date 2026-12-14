import React, { cache } from 'react';
import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { serverApi } from '@/lib/server-api';
import { JobCircular } from '@/types';
import JobDetailClient from '@/components/jobs_components/JobDetailClient';

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const jobs = await serverApi.getPublicJobs(10);
    const params: { id: string }[] = [];
    for (const j of jobs) {
      if (j?.id) params.push({ id: String(j.id) });
      if (j?.slug && j.slug !== j.id) params.push({ id: String(j.slug) });
    }
    return params.slice(0, 12);
  } catch {
    return [];
  }
}

interface Props {
  params: Promise<{ id: string }>;
}

function parseBengaliDateToIso(dateStr?: string): string | undefined {
  if (!dateStr || typeof dateStr !== 'string') return undefined;

  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  let normalized = dateStr;
  bengaliDigits.forEach((digit, idx) => {
    normalized = normalized.split(digit).join(String(idx));
  });

  const directParse = Date.parse(normalized);
  if (!isNaN(directParse)) {
    try {
      return new Date(directParse).toISOString().split('T')[0];
    } catch {}
  }

  const slashMatch = normalized.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (slashMatch) {
    const day = slashMatch[1].padStart(2, '0');
    const month = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3];
    return `${year}-${month}-${day}`;
  }

  const monthMap: Record<string, string> = {
    'জানুয়ারি': '01', 'ফেব্রুয়ারি': '02', 'মার্চ': '03', 'এপ্রিল': '04',
    'মে': '05', 'জুন': '06', 'জুলাই': '07', 'আগস্ট': '08',
    'সেপ্টেম্বর': '09', 'অক্টোবর': '10', 'নভেম্বর': '11', 'ডিসেম্বর': '12'
  };

  for (const [bnMonth, numMonth] of Object.entries(monthMap)) {
    if (normalized.includes(bnMonth)) {
      const match = normalized.match(/(\d{1,2})\s*([^\d\s]+)\s*(\d{4})/);
      if (match) {
        const day = match[1].padStart(2, '0');
        const year = match[3];
        return `${year}-${numMonth}-${day}`;
      }
    }
  }

  return undefined;
}

function parseSalaryRange(salaryStr?: string): { min?: number; max?: number } | null {
  if (!salaryStr) return null;
  const bengaliDigits: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  let normalized = '';
  for (const char of salaryStr) {
    normalized += bengaliDigits[char] || char;
  }
  normalized = normalized.replace(/,/g, '');
  const matches = normalized.match(/\d+/g);
  if (!matches) return null;

  const salaryNumbers = matches.map(n => parseInt(n, 10)).filter(n => n >= 1000);
  if (salaryNumbers.length >= 2) {
    return {
      min: Math.min(salaryNumbers[0], salaryNumbers[1]),
      max: Math.max(salaryNumbers[0], salaryNumbers[1])
    };
  } else if (salaryNumbers.length === 1) {
    return { min: salaryNumbers[0], max: salaryNumbers[0] };
  }
  return null;
}

const resolveJob = cache(async (idOrSlug: string): Promise<JobCircular | null> => {
  let decoded = idOrSlug;
  try {
    decoded = decodeURIComponent(idOrSlug);
  } catch {}
  return await serverApi.getJobByIdOrSlug(decoded);
});

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const jobId = params?.id || '';
  const job = await resolveJob(jobId);
  const pubStatus = (job as any)?.publicationStatus;
  if (
    !job ||
    (job as any).deletedAt ||
    (job as any).status === 'DELETED' ||
    job.id?.startsWith('draft-') ||
    (job as any).status === 'UNPUBLISHED' ||
    (job as any).status === 'DRAFT' ||
    (job as any).status === 'ARCHIVED' ||
    pubStatus === 'UNPUBLISHED' ||
    pubStatus === 'DRAFT' ||
    pubStatus === 'CONTENT_IN_PROGRESS' ||
    pubStatus === 'PENDING_REVIEW' ||
    pubStatus === 'CHANGES_REQUESTED' ||
    pubStatus === 'SCHEDULED' ||
    pubStatus === 'REJECTED' ||
    pubStatus === 'PUBLICATION_FAILED'
  ) {
    return {
      title: 'বিজ্ঞপ্তি পাওয়া যায়নি | চাকরি সেবা',
      description: 'অনুরোধকৃত নিয়োগ বিজ্ঞপ্তিটি খুঁজে পাওয়া যায়নি বা এর মেয়াদ সমাপ্ত হয়েছে।',
      robots: { index: false, follow: false }
    };
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');
  const canonicalUrl = `${siteUrl}/jobs/${encodeURIComponent(job.slug || job.id)}`;

  const pageTitle = job.seoTitle && job.seoTitle.trim() !== ''
    ? job.seoTitle
    : `${job.title} - ${job.organization} নিয়োগ বিজ্ঞপ্তি ২০২৬ | চাকরি সেবা`;

  const resolvedTotalPosts =
    Number(job.totalPosts) ||
    Number((job as any).totalPositions) ||
    (Array.isArray(job.positions)
      ? job.positions.reduce((sum: number, p: any) => sum + (Number(p?.posts) || 0), 0)
      : 0) ||
    1;

  const pageDescription = job.seoDescription && job.seoDescription.trim() !== ''
    ? job.seoDescription
    : `${job.organization}-এ ${job.title} পদে নতুন নিয়োগ বিজ্ঞপ্তি। মোট পদ: ${resolvedTotalPosts}টি, আবেদনের শেষ সময়: ${job.deadline}। শিক্ষাগত যোগ্যতা: ${job.minEducation}। সরকারি ফি: ৳${job.govtFee}। সহজে অনলাইনে আবেদনের নিয়ম দেখুন।`;

  const rawOgImage =
    (job as any).bannerUrl ||
    job.circularImage ||
    (job.logo && String(job.logo).startsWith('http') ? job.logo : undefined) ||
    `${siteUrl}/og-image.png`;
  const resolvedOgImage = String(rawOgImage).startsWith('/')
    ? `${siteUrl}${rawOgImage}`
    : rawOgImage;

  const defaultKeywords = [
    job.title,
    job.organization,
    `${job.organization} job circular 2026`,
    `${job.title} নিয়োগ বিজ্ঞপ্তি`,
    'সরকারি চাকরির খবর ২০২৬',
    'বিসিএস ও ব্যাংক জব সার্কুলার',
    'Teletalk apply online',
    job.districts === 'সকল জেলা' ? 'সকল জেলার চাকরি' : `${job.districts} জেলা চাকরি`,
    'চাকরি সেবা',
    'chakri sheba'
  ];

  const keywords = job.seoKeywords && job.seoKeywords.length > 0
    ? Array.from(new Set([...job.seoKeywords, ...defaultKeywords]))
    : defaultKeywords;

  return {
    title: pageTitle,
    description: pageDescription,
    keywords: keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: pageTitle,
      description: pageDescription,
      url: canonicalUrl,
      siteName: 'চাকরি সেবা (Chakri Sheba)',
      type: 'article',
      locale: 'bn_BD',
      publishedTime: parseBengaliDateToIso(job.publishedDate),
      modifiedTime: new Date().toISOString(),
      images: [
        {
          url: resolvedOgImage,
          width: 1200,
          height: 630,
          alt: `${job.title} - ${job.organization}`
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDescription,
      images: [resolvedOgImage],
    }
  };
}

export default async function SingleJobPage(props: Props) {
  const params = await props.params;
  // Resolve job by ID or clean SEO Slug from live PostgreSQL backend
  const job = await resolveJob(params.id);
  const pubStatus = (job as any)?.publicationStatus;

  // 3. Strict public visibility guard (0% leakage of drafts/unapproved/scheduled)
  if (
    !job ||
    (job as any).deletedAt ||
    (job as any).status === 'DELETED' ||
    job.id?.startsWith('draft-') ||
    (job as any).status === 'UNPUBLISHED' ||
    (job as any).status === 'DRAFT' ||
    (job as any).status === 'ARCHIVED' ||
    pubStatus === 'UNPUBLISHED' ||
    pubStatus === 'DRAFT' ||
    pubStatus === 'CONTENT_IN_PROGRESS' ||
    pubStatus === 'PENDING_REVIEW' ||
    pubStatus === 'CHANGES_REQUESTED' ||
    pubStatus === 'SCHEDULED' ||
    pubStatus === 'REJECTED' ||
    pubStatus === 'PUBLICATION_FAILED'
  ) {
    notFound();
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');
  const canonicalUrl = `${siteUrl}/jobs/${encodeURIComponent(job.slug || job.id)}`;
  const datePostedRaw = parseBengaliDateToIso(job.publishedDate);
  const datePosted = datePostedRaw ? `${datePostedRaw}T09:00:00+06:00` : new Date().toISOString();
  const validThroughRaw = parseBengaliDateToIso(job.deadline);
  const validThrough = validThroughRaw ? `${validThroughRaw}T17:00:00+06:00` : undefined;
  const salaryRange = parseSalaryRange(job.salary);

  // 1. Google for Jobs - Rich JobPosting Schema
  const jobPostingSchema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    "title": job.title,
    "description": `
      <h3>${job.title} - ${job.organization}</h3>
      <p><strong>প্রতিষ্ঠানের নাম:</strong> ${job.organization}</p>
      <p><strong>মোট শূন্যপদ:</strong> ${Number(job.totalPosts) || Number((job as any).totalPositions) || 1}টি</p>
      <p><strong>বেতন স্কেল:</strong> ${job.salary}</p>
      <p><strong>ন্যূনতম শিক্ষাগত যোগ্যতা:</strong> ${job.minEducation}</p>
      <p><strong>বয়সসীমা:</strong> ${job.minAge ?? (job as any).eligibility?.minAge ?? 18} থেকে ${job.maxAge ?? (job as any).eligibility?.maxAge ?? 30} বছর (কোটা প্রার্থীদের ক্ষেত্রে ৩২ বছর পর্যন্ত প্রযোজ্য)</p>
      <p><strong>আবেদনের শেষ তারিখ ও সময়:</strong> ${job.deadline}</p>
      <p><strong>সরকারি ফি:</strong> ৳${job.govtFee} | <strong>সার্ভিস ফি:</strong> ৳${job.serviceFee}</p>
      <p><strong>আবেদনের লিংক:</strong> ${job.officialLink || 'অনলাইন পোর্টাল'}</p>
    `.trim(),
    "identifier": {
      "@type": "PropertyValue",
      "name": job.organization,
      "value": job.id
    },
    "datePosted": datePosted,
    "validThrough": validThrough,
    "employmentType": "FULL_TIME",
    "directApply": true,
    "hiringOrganization": {
      "@type": "Organization",
      "name": job.organization,
      "sameAs": job.officialLink || ((job as any).organizationSlug ? `${siteUrl}/organizations/${(job as any).organizationSlug}` : canonicalUrl),
      "logo": (() => {
        const rawLogo = job.logo || job.circularImage || '';
        if (typeof rawLogo === 'string' && rawLogo.trim()) {
          const clean = rawLogo.trim();
          if (/^https?:\/\//i.test(clean)) return clean;
          if (clean.startsWith('/')) return `${siteUrl}${clean}`;
        }
        return `${siteUrl}/og-image.png`;
      })()
    },
    "jobLocation": {
      "@type": "Place",
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "BD",
        "addressRegion": job.districts === 'সকল জেলা' ? 'Bangladesh' : job.districts
      }
    },
    "applicantLocationRequirements": {
      "@type": "Country",
      "name": "Bangladesh"
    },
    "educationRequirements": {
      "@type": "EducationalOccupationalCredential",
      "credentialCategory": job.minEducation || "স্নাতক বা সমমান"
    },
    "experienceRequirements": {
      "@type": "OccupationalExperienceRequirements",
      "monthsOfExperience": 0
    },
    "totalJobOpenings": job.totalPosts || 1,
    "potentialAction": {
      "@type": "ApplyAction",
      "target": job.officialLink || canonicalUrl
    }
  };

  if (salaryRange && salaryRange.min) {
    jobPostingSchema["baseSalary"] = {
      "@type": "MonetaryAmount",
      "currency": "BDT",
      "value": {
        "@type": "QuantitativeValue",
        "minValue": salaryRange.min,
        "maxValue": salaryRange.max || salaryRange.min,
        "unitText": "MONTH"
      }
    };
  }

  // 2. BreadcrumbList Schema
  const categorySlugMap: Record<string, { name: string; url: string }> = {
    govt: { name: 'সরকারি চাকরি', url: `${siteUrl}/government-jobs` },
    bank: { name: 'ব্যাংক চাকরি', url: `${siteUrl}/bank-jobs` },
    teacher: { name: 'শিক্ষক নিয়োগ', url: `${siteUrl}/teacher-jobs` },
    ngo: { name: 'এনজিও চাকরি', url: `${siteUrl}/ngo-jobs` },
    defense: { name: 'প্রতিরক্ষা বাহিনী', url: `${siteUrl}/jobs` },
    railway: { name: 'রেলওয়ে চাকরি', url: `${siteUrl}/jobs` },
    private: { name: 'বেসরকারি চাকরি', url: `${siteUrl}/private-jobs` }
  };

  const categoryMeta = categorySlugMap[job.category] || { name: job.categoryLabel || 'সকল চাকরি', url: `${siteUrl}/jobs` };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "হোম",
        "item": siteUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": categoryMeta.name,
        "item": categoryMeta.url
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": job.title,
        "item": canonicalUrl
      }
    ]
  };

  // 3. Dynamic High-Intent FAQPage Schema
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": `${job.organization}-এ ${job.title} পদে আবেদনের শেষ সময় কবে?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `এই পদে আবেদনের শেষ তারিখ ও সময় ${job.deadline}। নির্ধারিত তারিখ ও সময়ের পর আবেদন লিঙ্ক স্বয়ংক্রিয়ভাবে বন্ধ হয়ে যাবে।`
        }
      },
      {
        "@type": "Question",
        "name": `এই বিজ্ঞপ্তিতে সরকারি আবেদন ফি ও সার্ভিস চার্জ কত টাকা?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `সরকারি পরীক্ষার ফি ৳${job.govtFee} এবং চাকরি সেবার প্রক্রিয়াকরণ ফি ৳${job.serviceFee}। প্রার্থীরা বিকাশ, নগদ বা ব্যাংক চালানের মাধ্যমে নিরাপদে ফি পরিশোধ করতে পারবেন।`
        }
      },
      {
        "@type": "Question",
        "name": `প্রার্থীর সর্বোচ্চ ও সর্বনিম্ন বয়সসীমা কত হতে হবে?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `সাধারণ প্রার্থীদের জন্য বয়সসীমা ${job.minAge ?? (job as any).eligibility?.minAge ?? 18} থেকে ${job.maxAge ?? (job as any).eligibility?.maxAge ?? 30} বছর। তবে বীর মুক্তিযোদ্ধা/শহীদ মুক্তিযোদ্ধার সন্তান এবং শারীরিক প্রতিবন্ধী প্রার্থীদের ক্ষেত্রে সরকারি নিয়মানুযায়ী সর্বোচ্চ ৩২ বছর পর্যন্ত আবেদন গ্রহণযোগ্য। বয়স গণনার কাট-অফ তারিখ: ${job.ageCutOffDate || 'বিজ্ঞপ্তি অনুসারে'}।`
        }
      },
      {
        "@type": "Question",
        "name": `কারা এবং কোন জেলার প্রার্থীরা এই পদের জন্য আবেদন করতে পারবেন?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `ন্যূনতম শিক্ষাগত যোগ্যতা ${job.minEducation}। অনুমোদিত জেলা: ${job.districts || 'সকল জেলা'}।${job.allowThirdDivision === false ? ' উল্লেখ্য, শিক্ষা জীবনের কোনো স্তরে ৩য় বিভাগ বা শ্রেণি গ্রহণযোগ্য হবে না।' : ''}`
        }
      }
    ]
  };

  // 4. Voice Search Speakable Schema (Google Assistant & Siri)
  const speakableSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": job.title,
    "speakable": {
      "@type": "SpeakableSpecification",
      "cssSelector": [
        ".job-hero-headline",
        ".job-summary-facts",
        ".job-editorial-lead"
      ]
    }
  };

  // 5. Semantic Internal Related Jobs (Topic Clusters) - Top 3 Scored
  const precomputedRelated = Array.isArray((job as any).relatedJobs)
    ? ((job as any).relatedJobs as JobCircular[])
    : null;

  let relatedJobs: JobCircular[] = [];
  if (precomputedRelated) {
    relatedJobs = precomputedRelated.filter((j) => j && j.id !== job.id).slice(0, 3);
  } else {
    const allJobs = await serverApi.getPublicJobs(24);
    const activeJobs = allJobs.filter(
      (j) =>
        j.id !== job.id &&
        (j.status === 'OPEN' || j.status === 'PUBLISHED' || (j as any).publicationStatus === 'PUBLISHED'),
    );

    const scoredJobs = activeJobs.map((other) => {
      let score = 0;
      if (other.organization === job.organization) score += 4;
      if (other.category === job.category) score += 2;
      if (other.minEducation === job.minEducation) score += 1;
      return { job: other, score };
    });

    scoredJobs.sort((a, b) => b.score - a.score);
    relatedJobs =
      scoredJobs.length > 0 ? scoredJobs.slice(0, 3).map((item) => item.job) : activeJobs.slice(0, 3);
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(speakableSchema).replace(/</g, '\\u003c') }}
      />
      <JobDetailClient job={job} relatedJobs={relatedJobs} />
    </>
  );
}
