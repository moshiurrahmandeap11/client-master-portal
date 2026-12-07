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
import { useTranslations } from 'next-intl';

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
  const t = useTranslations('hero');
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
  const titleLine1 = hasCmsHero ? (cmsData?.title ?? '') : t('titleLine1');
  const titleLine2Prefix = hasCmsHero
    ? (cmsData?.content?.titleLine2Prefix ?? '')
    : t('titleLine2Prefix');
  const titleHighlight = hasCmsHero
    ? (cmsData?.content?.titleHighlight ?? '')
    : t('titleHighlight');

  const heroSubtitle = hasCmsHero
    ? (cmsData?.subtitle ?? '')
    : t('subtitle');

  const cta1Text = cmsData?.content?.ctaText || t('ctaPrimary');
  const cta1Url = cmsData?.content?.ctaUrl || '#circulars-section';
  const cta2Text = cmsData?.content?.secondaryCtaText || t('ctaSecondary');
  const embedVideoUrl = toYouTubeEmbedUrl(
    cmsData?.content?.videoUrl || cmsData?.content?.secondaryCtaUrl
  );

  const bgImageUrl = cmsData?.content?.imageUrl || '/images/hero-bg.jpg';

  const localizedDefaultFeatures: HeroFeatureItem[] = [
    { title: t('reliableInfo'), desc: t('reliableInfoDesc') },
    { title: t('fastUpdates'), desc: t('fastUpdatesDesc') },
    { title: t('expertGuide'), desc: t('expertGuideDesc') },
    { title: t('forEveryone'), desc: t('forEveryoneDesc') },
  ];

  const bottomFeatures =
    Array.isArray(cmsData?.content?.items) && cmsData.content.items.length > 0
      ? cmsData.content.items.slice(0, 4)
      : localizedDefaultFeatures;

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
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </a>
              <button
                type="button"
                onClick={() => setIsVideoModalOpen(true)}
                className="relative h-[46px] px-5 sm:px-6 rounded-full bg-[#02241a]/85 backdrop-blur-md text-white font-bold text-sm sm:text-[15px] border border-emerald-400/60 shadow-[0_0_20px_rgba(52,211,153,0.22)] flex items-center gap-2 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400/75 btn-video-wave-1"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border border-emerald-300/60 btn-video-wave-2"
                />
                <span className="relative z-10 w-5 h-5 rounded-full bg-white text-[#043326] flex items-center justify-center flex-shrink-0">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
                <span className="relative z-10">{cta2Text}</span>
              </button>
            </div>
          </div>

          {/* Bottom 4-Column Glass Feature Dock Bar */}
          <div className="w-full rounded-2xl bg-[#021912]/88 backdrop-blur-md border border-emerald-400/35 shadow-[0_10px_30px_rgba(0,0,0,0.45)] px-4 py-3 sm:px-6 sm:py-3.5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-0 lg:divide-x lg:divide-emerald-500/20">
              {bottomFeatures.map((feat, idx) => {
                const Icon = featureIcons[idx] || ShieldCheck;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 ${idx > 0 ? 'lg:pl-5' : ''} ${idx < 3 ? 'lg:pr-3' : ''}`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#22c55e]/15 border border-emerald-400/35 text-[#4ade80] flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-[15px] font-bold text-white leading-tight truncate">
                        {feat.title}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* YouTube Intro Video Modal */}
      {isVideoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="প্ল্যাটফর্ম পরিচিতি ভিডিও"
          onClick={() => setIsVideoModalOpen(false)}
          className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-8 animate-fluid-form cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[95vw] max-w-6xl bg-black rounded-2xl sm:rounded-3xl border border-emerald-500/30 shadow-[0_25px_70px_rgba(0,0,0,0.8)] overflow-hidden cursor-default"
          >
            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={embedVideoUrl}
                title="চাকরি সেবা ভিডিও গাইড"
                className="absolute inset-0 w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
