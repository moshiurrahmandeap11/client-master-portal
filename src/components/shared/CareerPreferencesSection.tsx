'use client';

import React from 'react';
import {
  BD_DIVISIONS_EN,
  BD_DIVISIONS_MAP,
  CAREER_CATEGORY_OPTIONS,
  CAREER_ORG_TYPE_OPTIONS,
} from '@/constants';

export interface CareerPreferencesSectionProps {
  preferredCategories: string[];
  onChangeCategories: (next: string[]) => void;
  preferredOrgTypes: string[];
  onChangeOrgTypes: (next: string[]) => void;
  preferredDivisions: string[];
  onChangeDivisions: (next: string[]) => void;
  preferredSalaryMin: string;
  onChangeSalaryMin: (next: string) => void;
  careerObjective: string;
  onChangeCareerObjective: (next: string) => void;
  professionalSummary: string;
  onChangeProfessionalSummary: (next: string) => void;
  currentPosition: string;
  onChangeCurrentPosition: (next: string) => void;
  currentOrganization: string;
  onChangeCurrentOrganization: (next: string) => void;
  isAdminView?: boolean;
}

/**
 * Shared Career & Employment Preferences section used by both Candidate Profile and Admin User Workspace.
 */
export default function CareerPreferencesSection({
  preferredCategories,
  onChangeCategories,
  preferredOrgTypes,
  onChangeOrgTypes,
  preferredDivisions,
  onChangeDivisions,
  preferredSalaryMin,
  onChangeSalaryMin,
  careerObjective,
  onChangeCareerObjective,
  professionalSummary,
  onChangeProfessionalSummary,
  currentPosition,
  onChangeCurrentPosition,
  currentOrganization,
  onChangeCurrentOrganization,
  isAdminView = false,
}: CareerPreferencesSectionProps) {
  const toggleItem = (list: string[], id: string, checked: boolean) =>
    checked ? (list.includes(id) ? list : [...list, id]) : list.filter((item) => item !== id);

  return (
    <div className="space-y-5 text-xs">
      {/* Preferred Categories */}
      <div className="space-y-2">
        <label className="font-bold text-slate-800 block">
          পছন্দের চাকরির ক্ষেত্র বা ক্যাটাগরি (একাধিক নির্বাচনযোগ্য)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {CAREER_CATEGORY_OPTIONS.map((cat) => {
            const isChecked = preferredCategories.includes(cat.id);
            return (
              <label
                key={cat.id}
                className={`p-3 rounded-xl border cursor-pointer font-bold transition-all flex items-center gap-2 ${
                  isChecked
                    ? 'bg-white border-slate-400 text-slate-950 shadow-xs ring-1 ring-slate-900/5'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => onChangeCategories(toggleItem(preferredCategories, cat.id, e.target.checked))}
                  className="accent-slate-800 rounded"
                />
                <span>{cat.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Preferred Org Types */}
      <div className="space-y-2">
        <label className="font-bold text-slate-800 block">পছন্দের প্রতিষ্ঠানের ধরন</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {CAREER_ORG_TYPE_OPTIONS.map((org) => {
            const isChecked = preferredOrgTypes.includes(org.id);
            return (
              <label
                key={org.id}
                className={`p-3 rounded-xl border cursor-pointer font-bold transition-all flex items-center gap-2 ${
                  isChecked
                    ? 'bg-white border-slate-400 text-slate-950 shadow-xs ring-1 ring-slate-900/5'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => onChangeOrgTypes(toggleItem(preferredOrgTypes, org.id, e.target.checked))}
                  className="accent-slate-800 rounded"
                />
                <span>{org.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Professional Summary & Career Objectives */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
        <div className="space-y-1.5 md:col-span-2">
          <label className="font-bold text-slate-800 block">ক্যারিয়ার উদ্দেশ্য (Career Objective)</label>
          <textarea
            rows={2}
            placeholder="যেমন: সরকারি বা স্বায়ত্তশাসিত প্রতিষ্ঠানে আইসিটি বা সাধারণ প্রশাসনিক পদে দায়িত্বশীল ভূমিকা পালন করা..."
            value={careerObjective}
            onChange={(e) => onChangeCareerObjective(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="font-bold text-slate-800 block">পেশাগত সারসংক্ষেপ (Professional Summary)</label>
          <textarea
            rows={2}
            placeholder="আপনার পূর্ববর্তী কাজের অভিজ্ঞতা বা সামগ্রিক দক্ষতার সংক্ষিপ্ত বিবরণ..."
            value={professionalSummary}
            onChange={(e) => onChangeProfessionalSummary(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-bold text-slate-800 block">বর্তমান পদবি (Current Position — যদি থাকে)</label>
          <input
            type="text"
            placeholder="যেমন: কম্পিউটার অপারেটর / ডাটা এন্ট্রি অ্যাসিস্ট্যান্ট"
            value={currentPosition}
            onChange={(e) => onChangeCurrentPosition(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-bold text-slate-800 block">বর্তমান প্রতিষ্ঠান (Current Organization — যদি থাকে)</label>
          <input
            type="text"
            placeholder="যেমন: বাংলাদেশ কম্পিউটার কাউন্সিল / ফ্রিল্যান্সার"
            value={currentOrganization}
            onChange={(e) => onChangeCurrentOrganization(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
          />
        </div>
      </div>

      {/* Preferred Divisions & Minimum Salary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="font-bold text-slate-800 block">পছন্দের কর্মসংস্থান বিভাগ</label>
          <div className="grid grid-cols-2 gap-2">
            {BD_DIVISIONS_EN.map((div) => {
              const isChecked = preferredDivisions.includes(div);
              return (
                <label
                  key={div}
                  className={`p-2.5 rounded-xl border cursor-pointer font-bold transition-all flex items-center gap-2 text-[11px] ${
                    isChecked
                      ? 'bg-white border-slate-400 text-slate-950 shadow-xs ring-1 ring-slate-900/5'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => onChangeDivisions(toggleItem(preferredDivisions, div, e.target.checked))}
                    className="accent-slate-800 rounded"
                  />
                  <span>{BD_DIVISIONS_MAP[div]?.bn || div}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 block">প্রত্যাশিত সর্বনিম্ন মাসিক মূল বেতন (BDT)</label>
            <input
              type="number"
              placeholder="যেমন: ২৫০০০"
              value={preferredSalaryMin}
              onChange={(e) => onChangeSalaryMin(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
            />
            <p className="text-[11px] text-slate-400">সরকারি চাকরির ক্ষেত্রে স্কেল অনুযায়ী স্বয়ংক্রিয়ভাবে গণনা হবে।</p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-700 leading-relaxed">
            <strong>টিপস:</strong>{' '}
            {isAdminView
              ? 'প্রার্থী যে ক্যাটাগরি ও বিভাগগুলো নির্বাচন করবেন, সেই ফিল্ডের নতুন সার্কুলার প্রকাশিত হওয়ামাত্রই প্রার্থীর ড্যাশবোর্ডে অগ্রাধিকার ভিত্তিতে নোটিফিকেশন পৌঁছাবে।'
              : 'আপনি যে ক্যাটাগরি ও বিভাগগুলো নির্বাচন করবেন, সেই ফিল্ডের নতুন সার্কুলার প্রকাশিত হওয়ামাত্রই আপনার ড্যাশবোর্ডে অগ্রাধিকার ভিত্তিতে নোটিফিকেশন পৌঁছাবে।'}
          </div>
        </div>
      </div>
    </div>
  );
}
