'use client';
import React, { useState, useEffect } from 'react';
import {
  Search,
  ArrowRight,
  Play,
  ShieldCheck,
  Zap,
  Headphones,
  Users,
} from 'lucide-react';
import { usePlatformContext } from '@/components/shared/layout/ConditionalLayout';

export interface HeroFeatureItem {
  title: string;
  desc: string;
}

export interface HeroCmsData {
  title?: string;
  subtitle?: string;
  content?: {
    badge?: string;
    yearBadge?: string;
    titleLine2Prefix?: string;
    titleHighlight?: string;
    verifiedBadgeText?: string;
    portalSubtitle?: string;
    ctaText?: string;
    ctaUrl?: string;
    secondaryCtaText?: string;
    secondaryCtaUrl?: string;
    videoUrl?: string;
    imageUrl?: string;
    floatingHighlights?: string[];
    items?: HeroFeatureItem[];
  };
  style?: {
    titleFontSize?: string;
    subtitleFontSize?: string;
    fontWeight?: string;
    backgroundColor?: string;
    textColor?: string;
    textAlign?: string;
    paddingY?: string;
    imageWidth?: string;
  };
}

const DEFAULT_HERO_VIDEO_EMBED = 'https://www.youtube.com/embed/lu72YfaDU1o?autoplay=1&rel=0';

function toYouTubeEmbedUrl(rawUrl?: string): string {
  if (!rawUrl || !rawUrl.trim() || rawUrl.startsWith('#')) {
    return DEFAULT_HERO_VIDEO_EMBED;
  }
  const clean = rawUrl.trim();
  const watchMatch = clean.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (watchMatch && watchMatch[1]) {
    return `https://www.youtube.com/embed/${watchMatch[1]}?autoplay=1&rel=0`;
  }
  return clean;
}

const DEFAULT_BOTTOM_FEATURES: HeroFeatureItem[] = [
  { title: 'নির্ভরযোগ্য তথ্য', desc: 'সঠিকতার পূর্ণ নিশ্চয়তা' },
  { title: 'দ্রুত আপডেট', desc: 'সর্বশেষ চাকরির খবর' },
  { title: 'বিশেষজ্ঞ গাইড', desc: 'ক্যারিয়ার পরামর্শ' },
  { title: 'সবার জন্য', desc: 'সমান সুযোগ' },
];

export default function HeroSection({ initialData }: { initialData?: HeroCmsData | null } = {}) {
  const { homeHero } = usePlatformContext();
  const effectiveInitial = initialData || homeHero || null;
  const [cmsData, setCmsData] = useState<HeroCmsData | null>(effectiveInitial);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  useEffect(() => {
    if (homeHero) {
      setCmsData(homeHero);
    }
  }, [homeHero]);

  useEffect(() => {
    if (!isVideoModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsVideoModalOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isVideoModalOpen]);

  const hasCmsHero = Boolean(cmsData);
  const titleLine1 = hasCmsHero ? (cmsData?.title ?? '') : 'চাকরির খবর';
  const titleLine2Prefix = hasCmsHero
    ? (cmsData?.content?.titleLine2Prefix ?? '')
    : 'জানুন';
  const titleHighlight = hasCmsHero
    ? (cmsData?.content?.titleHighlight ?? '')
    : 'সবার আগে';

  const heroSubtitle = hasCmsHero
    ? (cmsData?.subtitle ?? '')
    : 'সরকারি ও বেসরকারি চাকরির সর্বশেষ বিজ্ঞপ্তি, আবেদন প্রক্রিয়া ও ক্যারিয়ার গাইড।';

  const cta1Text = cmsData?.content?.ctaText || 'চাকরির বিজ্ঞপ্তি দেখুন';
  const cta1Url = cmsData?.content?.ctaUrl || '#circulars-section';
  const cta2Text = cmsData?.content?.secondaryCtaText || 'ভিডিও দেখুন';
  const embedVideoUrl = toYouTubeEmbedUrl(
    cmsData?.content?.videoUrl || cmsData?.content?.secondaryCtaUrl
  );

  const bgImageUrl = cmsData?.content?.imageUrl || '/images/hero-bg.jpg';

  const bottomFeatures =
    Array.isArray(cmsData?.content?.items) && cmsData.content.items.length > 0
      ? cmsData.content.items.slice(0, 4)
      : DEFAULT_BOTTOM_FEATURES;

  const featureIcons = [ShieldCheck, Zap, Headphones, Users];

  const getTitleSizeClass = (size?: string) => {
    switch (size) {
      case '2xl':
        return 'text-3xl sm:text-4xl lg:text-[42px]';
      case '3xl':
        return 'text-3xl sm:text-5xl lg:text-[48px]';
      case '4xl':
        return 'text-4xl sm:text-5xl lg:text-[56px]';
      case '5xl':
        return 'text-4xl sm:text-5xl lg:text-[62px]';
      default:
        return 'text-[36px] sm:text-5xl lg:text-[60px] xl:text-[66px]';
    }
  };

  const getSubtitleSizeClass = (size?: string) => {
    switch (size) {
      case 'xs':
        return 'text-[13px] sm:text-[14px]';
      case 'sm':
        return 'text-[14px] sm:text-[15px]';
      case 'lg':
        return 'text-[16px] sm:text-[18px]';
      default:
        return 'text-[15px] sm:text-[18px]';
    }
  };

  const getWeightClass = (weight?: string) => {
    switch (weight) {
      case 'normal':
        return 'font-normal';
      case 'medium':
        return 'font-medium';
      case 'semibold':
        return 'font-semibold';
      case 'bold':
        return 'font-bold';
      default:
        return 'font-black';
    }
  };

  return (
    <>
      <section
        style={{
          backgroundColor: cmsData?.style?.backgroundColor || '#021b14',
          color: cmsData?.style?.textColor || '#ffffff',
        }}
        className="relative overflow-hidden text-white rounded-none lg:rounded-3xl lg:mt-4 border border-emerald-900/50 shadow-lg"
      >
        {/* Full-bleed Clean Background Image */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-no-repeat bg-[position:78%_15%] lg:bg-[position:right_20%] transition-transform duration-700"
          style={{
            backgroundImage: `url('${bgImageUrl}')`,
          }}
        />

        {/* Responsive Readability Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#011610]/95 via-[#022118]/78 to-[#011610]/20 lg:from-[#011610]/92 lg:via-[#02241a]/55 lg:to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#01130e]/85 via-transparent to-[#01130e]/25 lg:from-[#01130e]/60 lg:via-transparent lg:to-transparent"
        />

        {/* Main Content Container */}
        <div className="relative z-10 w-full mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-6 sm:pt-12 sm:pb-8 lg:pt-14 lg:pb-8 min-h-[460px] sm:min-h-[520px] lg:min-h-[560px] flex flex-col justify-between gap-10">
          {/* Main Hero Left Copy & CTAs */}
          <div className="my-auto w-full lg:w-[54%] xl:w-[50%] space-y-5 text-center lg:text-left">
            {/* Main Headline */}
            <h1
              className={`${getTitleSizeClass(cmsData?.style?.titleFontSize)} ${getWeightClass(cmsData?.style?.fontWeight)} text-white leading-[1.16] tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]`}
            >
              <span className="block">{titleLine1}</span>
              {(titleLine2Prefix || titleHighlight) && (
                <span className="block mt-1.5">
                  {titleLine2Prefix && <span>{titleLine2Prefix} </span>}
                  {titleHighlight && (
                    <span className="text-[#34d399]">{titleHighlight}</span>
                  )}
                </span>
              )}
            </h1>

            {/* Subtitle */}
            <p
              className={`${getSubtitleSizeClass(cmsData?.style?.subtitleFontSize)} text-slate-200 font-solaiman leading-relaxed max-w-lg mx-auto lg:mx-0 whitespace-pre-line`}
            >
              {heroSubtitle}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-1">
              <a
                href={cta1Url}
                className="h-[46px] px-5 sm:px-6 rounded-full bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-sm sm:text-[15px] shadow-[0_6px_22px_rgba(34,197,94,0.38)] flex items-center gap-2 transition-all hover:scale-[1.02]"
              >
                <Search className="w-4 h-4 stroke-[2.5]" />
                <span>{cta1Text}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a href={cta2Url} className="px-3.5 py-2.5 sm:px-5 sm:py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-[15px] sm:text-[17px] border border-white/40 transition-all flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-300" />
                <span>{cta2Text}</span>
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 pt-3 sm:pt-4 border-t border-emerald-900/40 text-left">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center flex-shrink-0 shadow-sm">
                  <ShieldCheck className="w-5 h-5 text-slate-950" />
                </div>
                <div>
                  <div className="text-[16px] font-bold text-white leading-tight font-hind">নির্ভরযোগ্য তথ্য</div>
                  <div className="text-[13px] text-slate-400 font-solaiman">অফিসিয়াল সূত্র থেকে</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-sky-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-[16px] font-bold text-white leading-tight font-hind">ধাপে ধাপে গাইড</div>
                  <div className="text-[13px] text-slate-400 font-solaiman">আবেদন সহজ সহায়তা</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-purple-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-[16px] font-bold text-white leading-tight font-hind">নিয়মিত আপডেট</div>
                  <div className="text-[13px] text-slate-400 font-solaiman">নতুন বিজ্ঞপ্তি সবার আগে</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Users className="w-5 h-5 text-slate-950" />
                </div>
                <div>
                  <div className="text-[16px] font-bold text-white leading-tight font-hind">সবার জন্য</div>
                  <div className="text-[13px] text-slate-400 font-solaiman">সরকারি ও বেসরকারি চাকরি</div>
                </div>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-5 relative items-center justify-center">
            {cmsData?.content?.imageUrl ? (
              <div className="relative w-full flex items-center justify-center py-4">
                <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 shadow-2xl">
                  <img 
                    src={cmsData.content.imageUrl} 
                    alt={heroTitle}
                    style={{
                      maxWidth: cmsData.style?.imageWidth === 'sm' ? '250px' : cmsData.style?.imageWidth === 'lg' ? '450px' : cmsData.style?.imageWidth === 'full' ? '100%' : '360px',
                      maxHeight: '400px',
                      objectFit: 'cover'
                    }}
                    className="rounded-3xl"
                  />
                </div>
              </div>
            ) : (
            <div className="relative w-full max-w-[480px] flex items-center justify-center py-4">
              <div className="absolute w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
              <div className="absolute w-[220px] h-[220px] sm:w-[280px] sm:h-[280px] rounded-full bg-teal-400/20 blur-2xl pointer-events-none" />
              <div className="absolute w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] rounded-full border border-emerald-500/20 border-dashed pointer-events-none" />
              <div className="absolute w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] rounded-full border border-teal-500/25 pointer-events-none" />

              <div className="absolute top-2 right-2 sm:right-4 z-20 w-11 h-11 rounded-2xl bg-[#032e26]/85 backdrop-blur-md border border-emerald-400/40 shadow-[0_0_20px_rgba(52,211,153,0.3)] flex items-center justify-center text-emerald-300">
                <FileText className="w-5 h-5" />
              </div>

              <div className="absolute top-1/2 -translate-y-1/2 -right-1 sm:right-2 z-20 w-11 h-11 rounded-2xl bg-[#032e26]/85 backdrop-blur-md border border-teal-400/40 shadow-[0_0_20px_rgba(45,212,191,0.3)] flex items-center justify-center text-teal-300">
                <Briefcase className="w-5 h-5" />
              </div>

              <div className="absolute bottom-6 right-3 sm:right-6 z-20 w-11 h-11 rounded-2xl bg-[#032e26]/85 backdrop-blur-md border border-emerald-400/40 shadow-[0_0_20px_rgba(52,211,153,0.3)] flex items-center justify-center text-emerald-300">
                <Sparkles className="w-5 h-5" />
              </div>

              <div className="relative z-10 w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-700 to-emerald-950 p-1 shadow-2xl shadow-emerald-950 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-[#022822] flex flex-col items-center justify-center p-6 text-center border border-emerald-400/20">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3 border border-emerald-500/30">
                    <Briefcase className="w-7 h-7" />
                  </div>
                  <div className="text-lg font-normal text-white font-hind leading-tight">চাকরি সেবা</div>
                  <div className="text-xs text-emerald-300/80 font-normal mt-1">১০০% ভেরিফাইড সার্কুলার</div>
                  <div className="mt-3 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-normal border border-emerald-500/30">
                    বিডি জব আবেদন পোর্টাল
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
