'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  ChevronRight, 
  CheckCircle2, 
  HelpCircle, 
  ArrowRight, 
  Sparkles,
  Award,
  Users,
  Briefcase,
  TrendingUp,
  Layers,
  Star,
  Check,
  ChevronDown,
  Calendar,
  Clock,
  RotateCcw
} from 'lucide-react';
import { FaStar } from 'react-icons/fa6';
import { PageRecord, PageSection, JobCircular } from '@/types';
import JobCard from '@/components/shared/JobCard';

interface CmsPageRendererProps {
  page: PageRecord;
  fallbackContent?: React.ReactNode;
  initialJobs?: JobCircular[];
}

function safeLink(value: unknown): string {
  return typeof value === 'string' && /^(\/(?!\/)|https?:\/\/|#)/i.test(value) ? value : '/jobs';
}

export default function CmsPageRenderer({ page, fallbackContent, initialJobs = [] }: CmsPageRendererProps) {
  const sections = (page.sections || []).filter(s => s.isVisible !== false);
  const [jobs, setJobs] = useState<JobCircular[]>(initialJobs);

  // Client-side fallback fetch if initialJobs was empty
  useEffect(() => {
    if (jobs.length === 0) {
      fetch('/api/jobs')
        .then(res => res.json())
        .then(d => {
          if (d && d.success && Array.isArray(d.jobs)) {
            setJobs(d.jobs);
          }
        })
        .catch(() => {});
    }
  }, [jobs.length]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      
      {/* 1. Breadcrumbs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Link href="/" className="hover:text-emerald-700 transition-colors">হোম</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 font-bold">{page.title}</span>
        </div>
      </div>

      {/* 2. CMS Dynamic Sections */}
      {sections.length > 0 ? (
        <div className="space-y-12">
          {sections.map((section, idx) => (
            <SectionBlock key={section.id || idx} section={section} initialJobs={jobs} />
          ))}
          {fallbackContent && (
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm space-y-6">
                {fallbackContent}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm space-y-6 text-center">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{page.title}</h1>
            {page.metaDescription && (
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl mx-auto">{page.metaDescription}</p>
            )}
            {fallbackContent ? (
              fallbackContent
            ) : (
              <div className="pt-4">
                <Link
                  href="/jobs"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>চলমান চাকরির সার্কুলারগুলো দেখুন</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export function SectionBlock({ section, initialJobs = [] }: { section: PageSection; initialJobs?: JobCircular[] }) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const style = section.style || {};
  const content = section.content || {};
  const bg = style.backgroundColor || 'transparent';
  const textCol = style.textColor || 'inherit';
  const textAlign = style.textAlign || 'left';
  
  // Dynamic Title Font Size
  const getTitleSizeClass = (size?: string) => {
    switch (size) {
      case 'xl': return 'text-xl sm:text-2xl';
      case '2xl': return 'text-2xl sm:text-3xl';
      case '3xl': return 'text-2xl sm:text-4xl';
      case '4xl': return 'text-3xl sm:text-5xl';
      case '5xl': return 'text-4xl sm:text-6xl';
      case '6xl': return 'text-5xl sm:text-7xl';
      default: return 'text-2xl sm:text-4xl';
    }
  };

  const getSubtitleSizeClass = (size?: string) => {
    switch (size) {
      case 'xs': return 'text-xs';
      case 'sm': return 'text-xs sm:text-sm';
      case 'lg': return 'text-base sm:text-lg';
      case 'xl': return 'text-lg sm:text-xl';
      default: return 'text-sm sm:text-base';
    }
  };

  const getFontWeightClass = (weight?: string) => {
    switch (weight) {
      case 'normal': return 'font-normal';
      case 'medium': return 'font-medium';
      case 'semibold': return 'font-semibold';
      case 'bold': return 'font-bold';
      case 'black': return 'font-black';
      default: return 'font-black';
    }
  };

  const getResponsiveClass = () => {
    if (!style.hideOnMobile && !style.hideOnTablet && !style.hideOnDesktop) return '';
    return [
      style.hideOnMobile ? 'hidden' : 'block',
      style.hideOnTablet ? 'md:hidden' : 'md:block',
      style.hideOnDesktop ? 'lg:hidden' : 'lg:block',
    ].join(' ');
  };

  // Dynamic Padding Class
  const getPaddingClass = (pad?: string) => {
    switch (pad) {
      case 'none': return 'py-0';
      case 'sm': return 'py-6 sm:py-8';
      case 'md': return 'py-10 sm:py-14';
      case 'lg': return 'py-16 sm:py-24';
      case 'xl': return 'py-20 sm:py-32';
      default: return 'py-12 sm:py-16';
    }
  };

  // Dynamic Max Width Class
  const getMaxWidthClass = (mw?: string) => {
    switch (mw) {
      case 'sm': return 'max-w-3xl';
      case 'md': return 'max-w-5xl';
      case 'lg': return 'max-w-6xl';
      case 'xl': return 'max-w-7xl';
      case 'full': return 'max-w-full';
      default: return 'max-w-6xl';
    }
  };

  // Dynamic Column Count Class
  const getColumnsClass = (cols?: number) => {
    switch (cols) {
      case 2: return 'grid-cols-1 sm:grid-cols-2';
      case 4: return 'grid-cols-2 md:grid-cols-4';
      default: return 'grid-cols-1 md:grid-cols-3';
    }
  };

  const pyClass = getPaddingClass(style.paddingY);
  const mwClass = getMaxWidthClass(style.maxWidth);
  const customClass = content.customClass || '';
  const responsiveClass = getResponsiveClass();
  const titleWeightClass = getFontWeightClass(style.fontWeight);
  const subtitleSizeClass = getSubtitleSizeClass(style.subtitleFontSize);

  const renderInner = () => {
    switch (section.type) {
    case 'hero':
      return (
        <div 
          className={`w-full ${pyClass} px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden rounded-2xl sm:rounded-3xl ${customClass}`}
          style={{ backgroundColor: bg !== 'transparent' ? bg : '#0f172a', color: textCol }}
        >
          <div className={`${mwClass} mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center`}>
            <div className={content.imageUrl ? 'md:col-span-7 space-y-4 text-left' : `md:col-span-12 text-${textAlign} space-y-4`}>
              {content.badge && (
                <span className="inline-block px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold uppercase tracking-wider">
                  {content.badge}
                </span>
              )}
              <h1 className={`${getTitleSizeClass(style.titleFontSize)} font-black tracking-tight leading-tight`}>
                {section.title}
              </h1>
              {section.subtitle && (
                <p className="text-base sm:text-xl text-slate-300 max-w-2xl leading-relaxed whitespace-pre-line">
                  {section.subtitle}
                </p>
              )}
              {(content.buttonUrl || content.ctaUrl) && (
                <div className="pt-2">
                  <Link
                    href={safeLink(content.buttonUrl || content.ctaUrl)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm sm:text-base shadow-lg transition-all"
                  >
                    <span>{content.buttonLabel || content.ctaText || 'বিস্তারিত দেখুন'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
            {content.imageUrl && (
              <div className="md:col-span-5 flex justify-center">
                <img 
                  src={content.imageUrl} 
                  alt={section.title} 
                  className="rounded-3xl shadow-2xl border border-white/20 max-h-80 object-cover" 
                />
              </div>
            )}
          </div>
        </div>
      );

    case 'banner-image':
      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 shadow-md group bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900">
            {content.imageUrl ? (
              <img 
                src={content.imageUrl} 
                alt={section.title || 'ব্যানার'}
                style={{
                  height: style.imageHeight === 'sm' ? '200px' : style.imageHeight === 'lg' ? '450px' : '320px',
                  width: '100%',
                  objectFit: 'cover'
                }}
                className="w-full transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div
                style={{
                  height: style.imageHeight === 'sm' ? '200px' : style.imageHeight === 'lg' ? '450px' : '320px',
                }}
                className="w-full"
              />
            )}
            {(section.title || content.badge || content.buttonLabel) && (
              <div className="absolute inset-0 bg-slate-950/60 flex flex-col justify-end p-6 sm:p-10 text-white space-y-3">
                {content.badge && (
                  <span className="inline-block px-3 py-1 bg-emerald-700 text-white rounded-full text-xs font-bold uppercase tracking-wider w-fit">
                    {content.badge}
                  </span>
                )}
                <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black`}>{section.title}</h2>
                {section.subtitle && <p className="text-sm sm:text-base text-slate-200 max-w-xl">{section.subtitle}</p>}
                {(content.buttonUrl || content.linkUrl) && (
                  <Link
                    href={safeLink(content.buttonUrl || content.linkUrl)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-950 rounded-xl font-bold text-xs sm:text-sm shadow-md hover:bg-emerald-50 transition-colors w-fit"
                  >
                    <span>{content.buttonLabel || 'বিস্তারিত দেখুন'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      );

    case 'features':
      return (
        <div
          className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${pyClass} ${customClass}`}
          style={{
            backgroundColor: bg !== 'transparent' ? bg : undefined,
            color: textCol !== 'inherit' ? textCol : undefined,
          }}
        >
          <div className={`text-${textAlign} mb-8`}>
            {content.badge && (
              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
                {content.badge}
              </span>
            )}
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} ${titleWeightClass}`} style={{ color: textCol !== 'inherit' ? textCol : '#0f172a' }}>{section.title}</h2>
            {section.subtitle && <p className={`${subtitleSizeClass} opacity-85 mt-2 whitespace-pre-line`} style={{ color: textCol !== 'inherit' ? textCol : '#475569' }}>{section.subtitle}</p>}
          </div>

          <div className={`grid ${getColumnsClass(style.columns)} gap-6`}>
            {(content.items || [
              { title: '১০০% সঠিক তথ্য', desc: 'সরকারি গেজেট ও মূল সার্কুলার থেকে সরাসরি সংগৃহীত ও ভেরিফাইড।' },
              { title: 'সঠিক নিয়মে আবেদন', desc: 'টেলিটক ও ব্যাংক নিয়মে কোনো ত্রুটি ছাড়া নির্ভুল ফরম পূরণ।' },
              { title: 'লাইভ নোটিফিকেশন', desc: 'আবেদনের শেষ তারিখ ও অ্যাডমিট কার্ড রিলিজের তাৎক্ষণিক অ্যালার্ট।' }
            ]).map((item: any, i: number) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2 hover:border-emerald-300 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-bold text-base text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc || item.description}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'stats':
      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className={`text-${textAlign} mb-8`}>
            {content.badge && (
              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
                {content.badge}
              </span>
            )}
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black text-slate-900`}>{section.title}</h2>
            {section.subtitle && <p className="text-sm sm:text-base text-slate-600 mt-2">{section.subtitle}</p>}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(content.items || [
              { value: '৩,৫০০+', label: 'সফল চাকরি আবেদন' },
              { value: '১০০%', label: 'ভেরিফাইড সার্কুলার' },
              { value: '২৪/৭', label: 'লাইভ সাপোর্ট ডেস্ক' },
              { value: '৪.৯/৫', label: 'গড় ক্যান্ডিডেট রেটিং' }
            ]).map((stat: any, i: number) => (
              <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/90 text-center space-y-1 shadow-2xs">
                <div className="text-2xl sm:text-3xl font-black text-emerald-700">{stat.value || stat.title}</div>
                <div className="text-xs sm:text-sm text-slate-600 font-medium">{stat.label || stat.desc}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'how-it-works':
      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            {content.badge && (
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                {content.badge}
              </span>
            )}
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black text-slate-900`}>{section.title}</h2>
            {section.subtitle && <p className="text-sm sm:text-base text-slate-600">{section.subtitle}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(content.items || [
              { step: 1, title: '১ বার ডকুমেন্ট ভল্টে সেভ রাখুন', desc: 'আপনার ছবি ও শিক্ষাগত তথ্য সেভ করে রাখুন।' },
              { step: 2, title: 'পছন্দের জবে আবেদন বুকিং দিন', desc: 'বিকাশ বা নগদে সরকারি ফি ও চার্জ পরিশোধ করুন।' },
              { step: 3, title: 'টিম আবেদন শেষ করে স্লিপ দেবে', desc: 'অফিসিয়াল টেলিটক কপি ড্যাশবোর্ডেই পেয়ে যাবেন।' }
            ]).map((stepItem: any, sIdx: number) => (
              <div key={sIdx} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-3 hover:border-emerald-500 transition-all">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 font-black text-lg flex items-center justify-center">
                  {stepItem.step || sIdx + 1}
                </div>
                <h3 className="text-lg font-bold text-slate-900">{stepItem.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{stepItem.desc}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'testimonials':
      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            {content.badge && (
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                {content.badge}
              </span>
            )}
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black text-slate-900`}>{section.title}</h2>
            {section.subtitle && <p className="text-sm sm:text-base text-slate-600">{section.subtitle}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(content.items || [
              { name: 'তানভীর আহমেদ', role: 'সহকারী পরিচালক • বাংলাদেশ ব্যাংক', quote: 'চাকরি সেবায় মাত্র ১ ক্লিকে রিকোয়েস্ট দিতেই টেলিটক কপি ড্যাশবোর্ডে পেয়ে গেছি!' },
              { name: 'ফারহানা ইয়াসমিন', role: 'প্রাথমিক সহকারী শিক্ষক', quote: 'টিম নিজে থেকেই ৩০০x৩০০ ছবি ও স্বাক্ষর নিখুঁতভাবে রিসাইজ করে সাবমিট করেছে।' },
              { name: 'মাহমুদুল হাসান', role: 'সহকারী স্টেশন মাস্টার', quote: 'একাধিক পদের জন্য আলাদা ড্রয়ার ও স্বচ্ছ ফি ব্রেকডাউন দেখে সাথে সাথে বুকিং দিয়েছি।' }
            ]).map((rev: any, rIdx: number) => (
              <div key={rIdx} className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <FaStar key={s} className="w-3.5 h-3.5" />
                    ))}
                  </div>
                  <span className="text-xs text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded-md">ভেরিফাইড</span>
                </div>
                <p className="text-sm text-slate-700 italic leading-relaxed">“{rev.quote || rev.desc}”</p>
                <div className="pt-2 border-t border-slate-100">
                  <div className="font-bold text-sm text-slate-900">{rev.name}</div>
                  <div className="text-xs text-emerald-700">{rev.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'jobs':
      const targetCategory = content.category;
      const displayJobs = initialJobs
        .filter(j => !targetCategory || targetCategory === 'all' || j.category === targetCategory)
        .slice(0, Math.min(24, Math.max(1, Number(content.limit) || 6)));

      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black text-slate-900`}>{section.title}</h2>
              {section.subtitle && <p className="text-sm sm:text-base text-slate-600 mt-1">{section.subtitle}</p>}
            </div>
            <Link
              href="/jobs"
              className="text-xs sm:text-sm font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
            >
              <span>সকল সার্কুলার দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {displayJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayJobs.map(job => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
              <p className="text-sm text-slate-500 font-medium">বর্তমানে এই ক্যাটাগরিতে কোনো সক্রিয় বিজ্ঞপ্তি নেই।</p>
            </div>
          )}
        </div>
      );

    case 'text':
      const bodyContent = content.bodyHtml || content.bodyText || content.text;
      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${pyClass} ${customClass}`}>
          <div
            className="rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm space-y-4"
            style={{
              backgroundColor: bg !== 'transparent' ? bg : '#ffffff',
              color: textCol !== 'inherit' ? textCol : '#0f172a',
              textAlign,
            }}
          >
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} ${titleWeightClass} border-l-4 border-emerald-600 pl-3`}>
              {section.title}
            </h2>
            {section.subtitle && (
              <p className={`${subtitleSizeClass} opacity-85 font-medium leading-relaxed pl-4`}>
                {section.subtitle}
              </p>
            )}
            {content.bodyHtml ? (
              <div 
                className="prose prose-slate max-w-none text-sm sm:text-base leading-relaxed pl-4 pt-2"
                dangerouslySetInnerHTML={{ __html: content.bodyHtml }}
              />
            ) : bodyContent ? (
              <p className="text-sm sm:text-base opacity-90 leading-relaxed pl-4 pt-2 whitespace-pre-line">
                {bodyContent}
              </p>
            ) : null}
          </div>
        </div>
      );

    case 'faq':
      const faqsList = (Array.isArray(content.items) && content.items.length > 0 ? content.items : null) || content.faqs || [
        { q: 'চাকরি সেবা কি সম্পূর্ণ সরকারি পোর্টাল?', a: 'না, চাকরি সেবা একটি স্বাধীন ডিজিটাল প্ল্যাটফর্ম যা সরকারি এবং ব্যাংক নিয়োগের ভেরিফাইড তথ্য সরবরাহ ও আবেদন সহায়তা প্রদান করে।' },
        { q: 'আবেদন ফি কীভাবে জমা দিতে হয়?', a: 'আপনি বিকাশ, নগদ বা ওয়ালেটের মাধ্যমে নির্ধারিত ফি পরিশোধ করতে পারেন।' },
        { q: 'আমার তথ্যের নিরাপত্তা কীভাবে নিশ্চিত হয়?', a: 'আপনার ব্যক্তিগত তথ্য ও ডকুমেন্টস ব্যাংকিং গ্রেড এনক্রিপশনে সুরক্ষিত থাকে।' }
      ];

      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className="text-center mb-8">
            {content.badge && (
              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
                {content.badge}
              </span>
            )}
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black text-slate-900`}>{section.title}</h2>
            {section.subtitle && <p className="text-sm text-slate-600 mt-2">{section.subtitle}</p>}
          </div>

          <div className="space-y-3">
            {faqsList.map((faq: any, i: number) => {
              const isOpen = openFaqIndex === i;
              return (
                <div 
                  key={i} 
                  className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                    isOpen ? 'border-emerald-500 shadow-md ring-1 ring-emerald-500/20' : 'border-slate-200 shadow-2xs hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : i)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 font-bold text-sm sm:text-base text-slate-900">
                      <HelpCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>{faq.q || faq.question || faq.title}</span>
                    </div>
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform ${
                      isOpen ? 'bg-emerald-100 text-emerald-800 rotate-180' : 'bg-slate-100 text-slate-500'
                    }`}>
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 animate-in fade-in duration-200">
                      <p className="pt-3">{faq.a || faq.answer || faq.desc}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );

    case 'cta':
      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className="bg-emerald-800 text-white rounded-3xl p-8 sm:p-12 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              {content.badge && (
                <span className="inline-block px-3 py-1 bg-white/20 text-white rounded-full text-xs font-bold uppercase tracking-wider mb-1">
                  {content.badge}
                </span>
              )}
              <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black`}>{section.title}</h2>
              {section.subtitle && <p className="text-sm text-emerald-100 max-w-xl">{section.subtitle}</p>}
            </div>
            <Link
              href={safeLink(content.buttonUrl || content.ctaUrl)}
              className="px-6 py-3 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl font-bold text-sm sm:text-base shadow-md transition-all flex items-center gap-2 flex-shrink-0"
            >
              <span>{content.buttonText || content.buttonLabel || content.ctaText || 'চলমান চাকরি দেখুন'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      );

    case 'media-gallery':
      const galleryItems = Array.isArray(content.items) ? content.items : [];
      return (
        <div className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${customClass}`}>
          <div className={`text-${textAlign} mb-8`}>
            {content.badge && (
              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
                {content.badge}
              </span>
            )}
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} font-black text-slate-900`}>{section.title}</h2>
            {section.subtitle && <p className="text-sm sm:text-base text-slate-600 mt-2">{section.subtitle}</p>}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {galleryItems.filter((imgItem: any) => Boolean(imgItem?.url || imgItem?.imageUrl)).map((imgItem: any, gIdx: number) => (
              <div key={gIdx} className="relative rounded-2xl overflow-hidden border border-slate-200 group shadow-xs bg-slate-100">
                <img 
                  src={imgItem.url || imgItem.imageUrl} 
                  alt={imgItem.caption || section.title}
                  className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {imgItem.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 p-2 text-white text-xs truncate">
                    {imgItem.caption}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );

    case 'custom-html':
      return (
        <div
          className={`${mwClass} mx-auto px-4 sm:px-6 lg:px-8 ${pyClass} ${customClass}`}
          style={{
            backgroundColor: bg !== 'transparent' ? bg : undefined,
            color: textCol !== 'inherit' ? textCol : undefined,
            textAlign,
          }}
        >
          {section.title && (
            <h2 className={`${getTitleSizeClass(style.titleFontSize)} ${titleWeightClass} mb-3`}>
              {section.title}
            </h2>
          )}
          {section.subtitle && (
            <p className={`${subtitleSizeClass} opacity-85 mb-4 whitespace-pre-line`}>
              {section.subtitle}
            </p>
          )}
          {content.bodyHtml && (
            <div
              className="prose prose-slate max-w-none"
              dangerouslySetInnerHTML={{ __html: content.bodyHtml }}
            />
          )}
        </div>
      );

    default:
      return null;
    }
  };

  const rendered = renderInner();
  if (!rendered) return null;

  return (
    <div id={section.id} className={responsiveClass || undefined}>
      {content.customCss && (
        <style dangerouslySetInnerHTML={{ __html: `#${section.id} { ${content.customCss} }` }} />
      )}
      {rendered}
    </div>
  );
}
