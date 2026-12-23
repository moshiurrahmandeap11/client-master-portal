'use client';

import React from 'react';
import Link from 'next/link';
import { toBanglaNumber } from '@/lib/utils';
import { 
  X, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  HelpCircle,
  GraduationCap, 
  Briefcase, 
  Award, 
  MapPin, 
  Layers, 
  Building2, 
  Banknote,
  ArrowRight,
  ExternalLink,
  Bookmark,
  EyeOff
} from 'lucide-react';
import { EnrichedJobRecommendation, JobMatchResult } from '@/types/matching.types';

interface MatchBreakdownModalProps {
  recommendation: EnrichedJobRecommendation | null;
  onClose: () => void;
  onFeedback?: (jobId: string, action: 'RELEVANT' | 'NOT_RELEVANT' | 'HIDDEN') => void;
  onToggleSave?: (jobId: string) => void;
}

export default function MatchBreakdownModal({
  recommendation,
  onClose,
  onFeedback,
  onToggleSave
}: MatchBreakdownModalProps) {
  if (!recommendation) return null;

  const { job, match, isSaved } = recommendation;
  const breakdown = match?.breakdown;
  const matchReasonsBn = Array.isArray(match?.matchReasonsBn) ? match.matchReasonsBn : [];
  const qualificationGapsBn = Array.isArray(match?.qualificationGapsBn) ? match.qualificationGapsBn : [];
  const eduBreakdown = breakdown?.education ?? { effectiveWeight: 0, score: 0, detailsBn: 'তথ্য নেই' };
  const skillsBreakdown = breakdown?.skills ?? { effectiveWeight: 0, score: 0, detailsBn: 'তথ্য নেই' };
  const expBreakdown = breakdown?.experience ?? { effectiveWeight: 0, score: 0, detailsBn: 'তথ্য নেই' };
  const locBreakdown = breakdown?.location ?? { effectiveWeight: 0, score: 0, detailsBn: 'তথ্য নেই' };
  const catBreakdown = breakdown?.category ?? { effectiveWeight: 0, score: 0, detailsBn: 'তথ্য নেই' };
  const salBreakdown = breakdown?.salary ?? { effectiveWeight: 0, score: 0, detailsBn: 'তথ্য নেই' };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (score >= 75) return 'text-blue-700 bg-blue-50 border-blue-200';
    if (score >= 60) return 'text-teal-700 bg-teal-50 border-teal-200';
    if (score >= 40) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-slate-600 bg-slate-50 border-slate-200';
  };

  const getProgressColor = (score: number) => {
    if (score >= 90) return 'bg-emerald-600';
    if (score >= 75) return 'bg-blue-600';
    if (score >= 60) return 'bg-teal-600';
    if (score >= 40) return 'bg-amber-500';
    return 'bg-slate-400';
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200" data-testid="match-breakdown-overlay">
      <div 
        data-testid="match-breakdown-modal"
        className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[88dvh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-3 bg-slate-50/50">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${match.displayBandColor}`}>
                {match.displayBandBn}
              </span>
              <span className="text-[11px] sm:text-xs text-slate-400 font-mono">
                স্কোরিং ভার্সন: {match.scoringVersion}
              </span>
            </div>
            <h2 className="text-base sm:text-xl font-bold text-slate-900 leading-snug break-words">
              {job.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{job.organization}</span>
            </p>
          </div>
          <button
            data-testid="close-breakdown-modal"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6 text-sm">
          {/* Top Score Banner */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] shrink-0 rounded-2xl bg-emerald-600 text-white flex flex-col items-center justify-center font-black shadow-md shadow-emerald-600/20 px-1">
                <span className="text-lg sm:text-xl leading-none">{toBanglaNumber(match.overallScore)}%</span>
                <span className="text-[10px] font-semibold text-emerald-100 uppercase tracking-wider mt-0.5">ম্যাচ</span>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  প্রোফাইল ম্যাচ স্কোর (Profile Match Score)
                </span>
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold border ${match.eligibilityBadgeColor}`}>
                    {match.eligibilityStatus === 'MEETS_VERIFIED_REQUIREMENTS' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    {match.eligibilityStatus === 'DOES_NOT_MEET_VERIFIED_REQUIREMENTS' && <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                    {match.eligibilityStatus === 'NEEDS_MORE_INFORMATION' && <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    <span>{match.eligibilityLabelBn}</span>
                  </span>
                </div>
              </div>
            </div>
            <div className="text-left sm:text-right text-xs text-slate-400 leading-relaxed">
              * রিকমেন্ডেশনটি আপনার বর্তমান প্রোফাইল ডাটার ভিত্তিতে তৈরি। এটি চূড়ান্ত নিয়োগ নিশ্চয়তা নয়।
            </div>
          </div>

          {/* Match Reasons */}
          {matchReasonsBn.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                কেন এই চাকরিটি আপনার জন্য উপযুক্ত (Match Reasons)
              </h3>
              <div className="space-y-1.5">
                {matchReasonsBn.map((reason, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100 text-slate-800 text-xs sm:text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Qualification Gaps */}
          {qualificationGapsBn.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                কোথায় ঘাটতি বা অমিল রয়েছে (Identified Gaps)
              </h3>
              <div className="space-y-1.5">
                {qualificationGapsBn.map((gap, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50/60 border border-amber-100 text-slate-800 text-xs sm:text-sm">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{gap}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dimension by Dimension Breakdown */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              ৮-মাত্রিক ম্যাচিং বিশ্লেষণ (Dimension Breakdown)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Education */}
              <div className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-blue-600" /> শিক্ষাগত যোগ্যতা ({toBanglaNumber(eduBreakdown.effectiveWeight)}%)
                  </span>
                  <span className="text-xs font-bold text-slate-900">{toBanglaNumber(eduBreakdown.score)}%</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${getProgressColor(eduBreakdown.score)}`} style={{ width: `${eduBreakdown.score}%` }}></div>
                </div>
                <p className="text-[11px] text-slate-500 font-medium break-words leading-relaxed">
                  বিজ্ঞপ্তির শর্ত: {eduBreakdown.detailsBn}
                </p>
              </div>

              {/* Skills */}
              <div className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-600" /> বিশেষ দক্ষতা ({toBanglaNumber(skillsBreakdown.effectiveWeight)}%)
                  </span>
                  <span className="text-xs font-bold text-slate-900">{toBanglaNumber(skillsBreakdown.score)}%</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${getProgressColor(skillsBreakdown.score)}`} style={{ width: `${skillsBreakdown.score}%` }}></div>
                </div>
                <p className="text-[11px] text-slate-500 font-medium break-words leading-relaxed">
                  {skillsBreakdown.detailsBn}
                </p>
              </div>

              {/* Experience */}
              <div className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-purple-600" /> কাজের অভিজ্ঞতা ({toBanglaNumber(expBreakdown.effectiveWeight)}%)
                  </span>
                  <span className="text-xs font-bold text-slate-900">{toBanglaNumber(expBreakdown.score)}%</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${getProgressColor(expBreakdown.score)}`} style={{ width: `${expBreakdown.score}%` }}></div>
                </div>
                <p className="text-[11px] text-slate-500 font-medium break-words leading-relaxed">
                  {expBreakdown.detailsBn}
                </p>
              </div>

              {/* Location */}
              <div className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-rose-600" /> কর্মস্থল/এলাকা ({toBanglaNumber(locBreakdown.effectiveWeight)}%)
                  </span>
                  <span className="text-xs font-bold text-slate-900">{toBanglaNumber(locBreakdown.score)}%</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${getProgressColor(locBreakdown.score)}`} style={{ width: `${locBreakdown.score}%` }}></div>
                </div>
                <p className="text-[11px] text-slate-500 font-medium break-words leading-relaxed">
                  {locBreakdown.detailsBn}
                </p>
              </div>

              {/* Category */}
              <div className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-amber-600" /> পছন্দের ক্যাটাগরি ({toBanglaNumber(catBreakdown.effectiveWeight)}%)
                  </span>
                  <span className="text-xs font-bold text-slate-900">{toBanglaNumber(catBreakdown.score)}%</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${getProgressColor(catBreakdown.score)}`} style={{ width: `${catBreakdown.score}%` }}></div>
                </div>
                <p className="text-[11px] text-slate-500 font-medium break-words leading-relaxed">
                  {catBreakdown.detailsBn}
                </p>
              </div>

              {/* Salary */}
              <div className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Banknote className="w-4 h-4 text-teal-600" /> বেতন স্কেল ({toBanglaNumber(salBreakdown.effectiveWeight)}%)
                  </span>
                  <span className="text-xs font-bold text-slate-900">{toBanglaNumber(salBreakdown.score)}%</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${getProgressColor(salBreakdown.score)}`} style={{ width: `${salBreakdown.score}%` }}></div>
                </div>
                <p className="text-[11px] text-slate-500 font-medium break-words leading-relaxed">
                  {salBreakdown.detailsBn}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 sm:p-5 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <button
              onClick={() => onFeedback && onFeedback(job.id, 'HIDDEN')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-600 whitespace-nowrap transition-all cursor-pointer"
              title="হাইড করুন"
            >
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>লুকান</span>
            </button>

            <button
              onClick={() => onToggleSave && onToggleSave(job.id)}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition-all cursor-pointer ${
                isSaved 
                  ? 'bg-amber-50 text-amber-700 border-amber-300' 
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Bookmark className="w-4 h-4 shrink-0" />
              <span>{isSaved ? 'সংরক্ষিত' : 'সংরক্ষণ করুন'}</span>
            </button>
          </div>

          <Link
            href={`/jobs/${job.slug || job.id}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap transition-all shadow-sm shadow-emerald-600/20"
          >
            <span>সম্পূর্ণ সার্কুলার ও আবেদন</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
