'use client';
import { CentralDeadlineEngine } from '@/lib/deadlines/engine';

import React from 'react';
import Link from 'next/link';
import {
  Clock,
  Users,
  GraduationCap,
  Banknote,
  Layers,
  Sparkles,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { JobCircular } from '@/types';
import { formatDateBn, toBanglaNumber } from '@/lib/utils';

interface JobCardProps {
  job: JobCircular;
  isExpanded?: boolean;
  onTogglePositions?: (jobId: string) => void;
}

export default function JobCard({ job, isExpanded, onTogglePositions }: JobCardProps) {
  const isExpired = Boolean(
    CentralDeadlineEngine.evaluateDeadline(job).isClosed ||
    (job as any).status === 'EXPIRED' ||
    (job as any).status === 'CLOSED' ||
    (job.deadline && (job.deadline.includes('সমাপ্ত') || job.deadline.includes('শেষ')))
  );
  const daysLeft = job.daysRemaining ?? Math.max(0, Math.ceil((new Date(job.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const isUrgent = !isExpired && daysLeft <= 3;
  const cleanFeeRange = job.feeRange
    ? String(job.feeRange).replace(/\u00A0/g, ' ').trim()
    : '';
  const feeDisplay = toBanglaNumber(
    cleanFeeRange
      ? cleanFeeRange.includes('মোট') ||
        cleanFeeRange.includes('সার্ভিস চার্জ') ||
        cleanFeeRange.includes('+')
        ? cleanFeeRange
        : `${cleanFeeRange} + ৳${job.serviceFee || 50}`
      : `৳${job.govtFee || (job as any).officialFee || 200} + ৳${job.serviceFee || 50}`,
  );
  const rawGrade = job.grade || job.positions?.[0]?.grade || '';
  const safeGrade = rawGrade && !/\?{2,}/.test(String(rawGrade)) ? toBanglaNumber(rawGrade) : '';

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-950/5 transition-all duration-300 p-4 sm:p-5 flex flex-col justify-between group relative overflow-hidden min-w-0 w-full">
      {/* Top Badge */}
      {job.featured && (
        <div className="absolute top-0 right-0 bg-emerald-700 text-white text-xs font-normal px-3 py-0.5 rounded-bl-xl shadow-xs flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          <span>হট সার্কুলার</span>
        </div>
      )}

      <div className="space-y-3.5 sm:space-y-4 min-w-0">
        {/* Badges Bar */}
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1 sm:gap-1.5">
          <span className="bg-slate-100 text-slate-800 text-[12px] sm:text-xs font-normal px-2 py-0.5 rounded-md border border-slate-200 whitespace-nowrap">
            {job.categoryLabel || (job as any).category?.titleBn || 'সরকারি'}
          </span>
          {job.positions && job.positions.length > 1 ? (
            <span className="bg-slate-100 text-slate-800 text-[12px] sm:text-xs font-normal px-2 py-0.5 rounded-md border border-slate-200 flex items-center gap-1 whitespace-nowrap">
              <Layers className="w-3 h-3 text-slate-600" />
              <span>{toBanglaNumber(job.positions.length)}টি ভিন্ন পদ {safeGrade ? `(${safeGrade})` : ''}</span>
            </span>
          ) : (
            <span className="bg-slate-100 text-slate-800 text-[12px] sm:text-xs font-normal px-2 py-0.5 rounded-md border border-slate-200 whitespace-nowrap">
              {safeGrade || 'সরকারি গ্রেড'}
            </span>
          )}
          <span className="bg-slate-100 text-slate-800 text-[12px] sm:text-xs font-normal px-2 py-0.5 rounded-md border border-slate-200 flex items-center gap-1 whitespace-nowrap">
            <Users className="w-3 h-3 text-slate-600" />
            {toBanglaNumber((job as any).totalPositions || job.totalPosts || 1)} টি পদ
          </span>
          <span className={`sm:ml-auto text-[12px] sm:text-xs font-normal px-2 py-0.5 rounded-md flex items-center gap-1 whitespace-nowrap shrink-0 ${
            isUrgent
              ? 'bg-rose-50 text-rose-700 border border-rose-300 font-semibold'
              : isExpired
              ? 'bg-slate-100 text-slate-600 border border-slate-200'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
          }`}>
            <Clock className="w-3 h-3" />
            {toBanglaNumber(daysLeft)} দিন বাকি
          </span>
        </div>

        {/* Org & Title */}
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-emerald-700 truncate mb-1">
            {job.organization}
          </p>
          <Link href={`/jobs/${job.id}`} className="group-hover:text-emerald-700 transition-colors block">
            <h3 className="text-base sm:text-[17px] font-bold text-slate-900 leading-snug break-words">
              {job.title}
            </h3>
          </Link>
        </div>

        {/* Summary Card */}
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-2 text-xs sm:text-sm text-slate-700 min-w-0">
          <div className="flex items-start gap-2">
            <GraduationCap className="w-3.5 h-3.5 text-slate-500 mt-0.5 flex-shrink-0" />
            <div className="min-w-0 break-words">
              <span className="font-bold text-slate-800">যোগ্যতা: </span>
              <span className="text-slate-600">{job.minEducation || (job as any).eligibility?.education || job.positions?.[0]?.minEducation || 'বিজ্ঞপ্তি অনুসারে'}</span>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Banknote className="w-3.5 h-3.5 text-slate-500 mt-0.5 flex-shrink-0" />
            <div className="min-w-0 break-words">
              <span className="font-bold text-slate-800">বেতন: </span>
              <span className="text-slate-600">{job.salary || job.positions?.[0]?.salary || 'জাতীয় পে স্কেল অনুযায়ী'}</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-200 text-xs sm:text-[13px] flex flex-col items-start gap-1.5 sm:flex-row sm:items-start sm:justify-between min-w-0">
            <div className="text-slate-500 w-full sm:w-auto sm:shrink-0 min-w-0 whitespace-normal break-words">
              শেষ তারিখ:{' '}
              <strong className="text-slate-800 font-bold">
                {(() => {
                  const rawDeadline = (job as any).deadlineFormatted || job.deadline;
                  return rawDeadline ? toBanglaNumber(formatDateBn(rawDeadline)) : 'চলমান';
                })()}
              </strong>
            </div>
            <div className="text-slate-500 w-full sm:w-auto min-w-0 pr-2 sm:pr-0 whitespace-normal break-words [overflow-wrap:anywhere] leading-snug sm:text-right">
              ফি:{' '}
              <strong className="text-slate-800 font-bold whitespace-normal break-words [overflow-wrap:anywhere]">
                {feeDisplay}
              </strong>
            </div>
          </div>
        </div>

        {/* Multi-Position Collapsible Drawer */}
        {onTogglePositions && job.positions && job.positions.length > 1 && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden transition-all duration-300 shadow-xs">
            <button
              type="button"
              onClick={() => onTogglePositions(job.id)}
              className="w-full px-3.5 py-2.5 text-left flex items-center justify-between hover:bg-slate-100 transition-colors cursor-pointer group/toggle"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                  <Layers className="w-3.5 h-3.5" />
                </span>
                <span className="text-[15px] font-bold text-slate-800 group-hover/toggle:text-emerald-800 transition-colors">
                  পদসমূহের তালিকা ও গ্রেড ({toBanglaNumber(job.positions.length)}টি পদ)
                </span>
              </div>
              <span className="flex items-center gap-1 text-[13px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 flex-shrink-0">
                {isExpanded ? (
                  <>
                    <span>লুকান</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>দেখুন</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </span>
            </button>

            {isExpanded && (
              <div className="px-3.5 pb-3 pt-1 border-t border-slate-200 space-y-2 animate-in fade-in duration-200">
                <div className="space-y-2 divide-y divide-slate-100">
                  {job.positions.map((pos: any, pIdx: number) => (
                    <div key={pIdx} className="pt-3 pb-1.5 first:pt-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-bold text-slate-900 leading-snug">
                          {toBanglaNumber(pIdx + 1)}. {pos.title}
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[13px] font-bold px-2.5 py-0.5 rounded-lg border border-emerald-200 whitespace-nowrap flex-shrink-0">
                          {toBanglaNumber(pos.posts)} টি পদ
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-slate-800 font-semibold bg-white border border-slate-200 px-2 py-0.5 rounded-md text-[13px]">
                          {pos.grade && !/\?{2,}/.test(String(pos.grade)) ? toBanglaNumber(pos.grade) : 'সরকারি গ্রেড'} • {toBanglaNumber(pos.salary || '')}
                        </span>
                        {pos.govtFee && (
                          <span className="text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md text-[13px]">
                            সরকারি ফি: ৳{toBanglaNumber(pos.govtFee)}
                          </span>
                        )}
                      </div>

                      <div className="text-[13px] bg-white p-2 rounded-xl border border-slate-200 flex items-start gap-1.5">
                        <span className="font-bold text-slate-800 flex-shrink-0 inline-flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 text-emerald-700" /> যোগ্যতা:
                        </span>
                        <span className="text-slate-600 leading-relaxed font-medium">
                          {pos.minEducation}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action */}
      <div className="pt-4 border-t border-slate-100 mt-4">
        <Link
          href={`/jobs/${job.id}`}
          className="w-full px-3 py-2.5 sm:py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm sm:text-[15px] text-center whitespace-nowrap flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
        >
          <span>সার্কুলার নোটিশ</span>
        </Link>
      </div>
    </div>
  );
}
