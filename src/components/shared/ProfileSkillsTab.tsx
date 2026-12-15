'use client';

import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CustomSelect } from '@/components/ui/Select';
import ProfileLanguagesSection from '@/components/shared/ProfileLanguagesSection';
import { toBanglaNumber } from '@/lib/utils';
import { CandidateProfile } from '@/types';

export interface ProfileSkillsTabProps {
  profile: CandidateProfile;
  newSkillName: string;
  setNewSkillName: (v: string) => void;
  newSkillProficiency: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  setNewSkillProficiency: (v: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT') => void;
  isSavingSkill: boolean;
  onAddSkill: (e: React.FormEvent) => void;
  onDeleteSkill: (id: string) => void;
  syncProfileToServer: (updated: CandidateProfile) => Promise<boolean>;
}

/**
 * Skills & Competencies tab for Candidate Profile.
 */
export default function ProfileSkillsTab({
  profile,
  newSkillName,
  setNewSkillName,
  newSkillProficiency,
  setNewSkillProficiency,
  isSavingSkill,
  onAddSkill,
  onDeleteSkill,
  syncProfileToServer,
}: ProfileSkillsTabProps) {
  const [showAddSkillForm, setShowAddSkillForm] = useState(false);

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 text-base">
            প্রফেশনাল ও টেকনিক্যাল স্কিলস (Skills & Competencies)
          </h3>
          <p className="text-xs text-slate-500">
            স্মার্ট জব ম্যাচিংয়ে নির্ভুল রিকমেন্ডেশন পেতে আপনার অর্জিত দক্ষতা ও দক্ষতা স্তর নির্বাচন করুন।
          </p>
        </div>
        <button
          type="button"
          data-testid="toggle-add-skill-btn"
          onClick={() => setShowAddSkillForm((v) => !v)}
          className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 cursor-pointer"
        >
          {showAddSkillForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showAddSkillForm ? 'ফর্ম বন্ধ করুন' : 'নতুন স্কিল যুক্ত করুন'}</span>
        </button>
      </div>

      {/* Add Skill Form */}
      {showAddSkillForm && (
        <form onSubmit={onAddSkill} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-4">
          <h4 className="text-xs font-bold text-slate-800">নতুন স্কিল যুক্ত করুন</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2 space-y-1">
              <label className="font-semibold text-slate-700">
                দক্ষতার নাম<span className="text-rose-600 ml-0.5 font-bold" aria-hidden="true">*</span>
              </label>
              <Input
                type="text"
                placeholder="যেমন: এমএস এক্সেল, পাইথন, জাভাস্ক্রিপ্ট, অ্যাকাউন্টিং..."
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">দক্ষতা স্তর (Proficiency)</label>
              <CustomSelect
                value={newSkillProficiency}
                onChange={(val) => setNewSkillProficiency(val as any)}
                buttonClassName="bg-white border-slate-200 rounded-xl text-xs font-bold text-slate-700 py-2.5"
                options={[
                  { value: 'BEGINNER', label: 'প্রাথমিক (Beginner)' },
                  { value: 'INTERMEDIATE', label: 'মাঝারি (Intermediate)' },
                  { value: 'ADVANCED', label: 'উন্নত (Advanced)' },
                  { value: 'EXPERT', label: 'বিশেষজ্ঞ (Expert)' },
                ]}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
              <span className="font-bold">জনপ্রিয় স্কিল:</span>
              {['এমএস এক্সেল', 'জাভাস্ক্রিপ্ট', 'পাইথন', 'অ্যাকাউন্টিং', 'ইংরেজি টাইপিং', 'গ্রাফিক ডিজাইন'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setNewSkillName(s)}
                  className="px-2 py-0.5 bg-white border border-slate-200 hover:border-slate-400 rounded-lg text-slate-700 font-semibold"
                >
                  + {s}
                </button>
              ))}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!newSkillName.trim()}
              loading={isSavingSkill}
              loadingText="যোগ হচ্ছে..."
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              className="ml-auto"
            >
              স্কিল যোগ করুন
            </Button>
          </div>
        </form>
      )}

      {/* Current Skills List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-800">সংরক্ষিত দক্ষতা তালিকা ({toBanglaNumber((profile.skills || []).length)} টি)</h4>
        {(profile.skills || []).length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
            এখনও কোনো স্কিল যোগ করা হয়নি। উপরের ফরম থেকে আপনার দক্ষতা যোগ করুন।
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {(profile.skills || []).map((s: any, idx: number) => {
              const sName = typeof s === 'string' ? s : s.name;
              const sId = typeof s === 'string' ? s : (s.id || s.name);
              const sProf = typeof s === 'string' ? 'INTERMEDIATE' : (s.proficiency || 'INTERMEDIATE');

              let profBadge = 'bg-slate-100 text-slate-700';
              let profLabel = 'মাঝারি';
              if (sProf === 'EXPERT') { profBadge = 'bg-purple-50 text-purple-700 border-purple-200'; profLabel = 'বিশেষজ্ঞ'; }
              else if (sProf === 'ADVANCED') { profBadge = 'bg-slate-100 text-slate-800 border-slate-200'; profLabel = 'উন্নত'; }
              else if (sProf === 'BEGINNER') { profBadge = 'bg-amber-50 text-amber-700 border-amber-200'; profLabel = 'প্রাথমিক'; }

              return (
                <div key={idx} className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2">
                  <div className="space-y-1 truncate">
                    <div className="font-bold text-xs text-slate-900 truncate">{sName}</div>
                    <span className={`inline-block px-2 py-0.2 rounded-full text-[10px] font-bold border ${profBadge}`}>
                      {profLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSkill(sId)}
                    title="মুছুন"
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProfileLanguagesSection profile={profile} syncProfileToServer={syncProfileToServer} />
    </div>
  );
}
