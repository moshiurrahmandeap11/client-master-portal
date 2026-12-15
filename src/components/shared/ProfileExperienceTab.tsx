'use client';

import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import ProfileLanguagesSection from '@/components/shared/ProfileLanguagesSection';
import { CandidateProfile } from '@/types';
import { toBanglaNumber } from '@/lib/utils';

export interface ProfileExperienceTabProps {
  profile: CandidateProfile;
  newExpDesignation: string;
  setNewExpDesignation: (v: string) => void;
  newExpOrg: string;
  setNewExpOrg: (v: string) => void;
  newExpStartDate: string;
  setNewExpStartDate: (v: string) => void;
  newExpEndDate: string;
  setNewExpEndDate: (v: string) => void;
  newExpIsCurrent: boolean;
  setNewExpIsCurrent: (v: boolean) => void;
  newExpResponsibilities: string;
  setNewExpResponsibilities: (v: string) => void;
  isSavingExp: boolean;
  onAddExperience: (e: React.FormEvent) => void;
  onDeleteExperience: (id: string) => void;
  syncProfileToServer: (updated: CandidateProfile) => Promise<boolean>;
}

/**
 * Employment & Work Experience tab for Candidate Profile.
 */
export default function ProfileExperienceTab({
  profile,
  newExpDesignation,
  setNewExpDesignation,
  newExpOrg,
  setNewExpOrg,
  newExpStartDate,
  setNewExpStartDate,
  newExpEndDate,
  setNewExpEndDate,
  newExpIsCurrent,
  setNewExpIsCurrent,
  newExpResponsibilities,
  setNewExpResponsibilities,
  isSavingExp,
  onAddExperience,
  onDeleteExperience,
  syncProfileToServer,
}: ProfileExperienceTabProps) {
  const [showAddExpForm, setShowAddExpForm] = useState(false);

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 text-base">
            কাজের অভিজ্ঞতা (Employment & Work Experience)
          </h3>
          <p className="text-xs text-slate-500">
            আপনার পূর্ববর্তী বা বর্তমান চাকরির তথ্য যোগ করুন। ফ্রেশার প্রার্থীদের ক্ষেত্রে এটি পূরণ করা বাধ্যতামূলক নয়।
          </p>
        </div>
        <button
          type="button"
          data-testid="toggle-add-exp-btn"
          onClick={() => setShowAddExpForm((v) => !v)}
          className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 cursor-pointer"
        >
          {showAddExpForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showAddExpForm ? 'ফর্ম বন্ধ করুন' : 'নতুন কাজের অভিজ্ঞতা যুক্ত করুন'}</span>
        </button>
      </div>

      {/* Add Experience Form */}
      {showAddExpForm && (
        <form onSubmit={onAddExperience} className="p-5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-4">
          <h4 className="text-xs font-bold text-slate-800">নতুন কাজের অভিজ্ঞতা যুক্ত করুন</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                পদবী (Designation)<span className="text-rose-600 ml-0.5 font-bold" aria-hidden="true">*</span>
              </label>
              <Input
                type="text"
                placeholder="যেমন: সহকারী কর্মকর্তা, সফটওয়্যার ডেভেলপার..."
                value={newExpDesignation}
                onChange={(e) => setNewExpDesignation(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                প্রতিষ্ঠান বা কোম্পানির নাম<span className="text-rose-600 ml-0.5 font-bold" aria-hidden="true">*</span>
              </label>
              <Input
                type="text"
                placeholder="যেমন: রূপালী ব্যাংক লিমিটেড, গ্রামীণফোন..."
                value={newExpOrg}
                onChange={(e) => setNewExpOrg(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">শুরুর তারিখ (Start Date)</label>
              <Input
                type="date"
                value={newExpStartDate}
                onChange={(e) => setNewExpStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">শেষের তারিখ (End Date)</label>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newExpIsCurrent}
                    onChange={(e) => setNewExpIsCurrent(e.target.checked)}
                    className="accent-slate-800 rounded"
                  />
                  <span>বর্তমানে কর্মরত</span>
                </label>
              </div>
              <Input
                type="date"
                disabled={newExpIsCurrent}
                value={newExpEndDate}
                onChange={(e) => setNewExpEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white disabled:bg-slate-100 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-semibold text-slate-700">সংক্ষিপ্ত দায়িত্ব বা ভূমিকা (Optional)</label>
              <textarea
                rows={2}
                placeholder="আপনার প্রধান কাজ বা দায়িত্ব সংক্ষেপে লিখুন..."
                value={newExpResponsibilities}
                onChange={(e) => setNewExpResponsibilities(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!newExpDesignation.trim() || !newExpOrg.trim()}
              loading={isSavingExp}
              loadingText="সংরক্ষণ হচ্ছে..."
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              অভিজ্ঞতা যোগ করুন
            </Button>
          </div>
        </form>
      )}

      {/* Current Experience List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-800">সংরক্ষিত অভিজ্ঞতার তালিকা ({toBanglaNumber((profile.experiences || []).length)} টি)</h4>
        {(profile.experiences || []).length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
            কোনো কাজের অভিজ্ঞতা যুক্ত নেই। প্রযোজ্য হলে উপরের ফর্ম ব্যবহার করে অভিজ্ঞতা যোগ করুন।
          </div>
        ) : (
          <div className="space-y-3">
            {(profile.experiences || []).map((exp: any) => (
              <div key={exp.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="font-bold text-sm text-slate-900">{exp.designation}</div>
                  <div className="text-xs font-semibold text-slate-600 flex items-center gap-2">
                    <span>{exp.organization}</span>
                    <span>•</span>
                    <span className="text-slate-800 font-semibold">
                      {exp.startDate || 'N/A'} হতে {exp.isCurrent ? 'বর্তমান পর্যন্ত' : (exp.endDate || 'N/A')}
                    </span>
                  </div>
                  {exp.responsibilities && (
                    <p className="text-xs text-slate-500 pt-1 leading-relaxed">{exp.responsibilities}</p>
                  )}
                </div>
                <button
                  onClick={() => onDeleteExperience(exp.id)}
                  title="মুছুন"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProfileLanguagesSection profile={profile} syncProfileToServer={syncProfileToServer} />
    </div>
  );
}
