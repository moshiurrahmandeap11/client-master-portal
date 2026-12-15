'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CandidateProfile } from '@/types';

export interface ProfileLanguagesSectionProps {
  profile: CandidateProfile;
  syncProfileToServer: (updated: CandidateProfile) => Promise<boolean>;
}

/**
 * Shared Language Proficiency editor used inside Candidate Profile tabs.
 */
export default function ProfileLanguagesSection({
  profile,
  syncProfileToServer,
}: ProfileLanguagesSectionProps) {
  const [newLanguage, setNewLanguage] = useState('');
  const currentLangs: any[] = Array.isArray((profile as any).languages) ? (profile as any).languages : [];

  const addLanguage = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const exists = currentLangs.some(
      (l) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      void syncProfileToServer({ ...profile, languages: [...currentLangs, clean] } as any);
    }
    setNewLanguage('');
  };

  return (
    <div className="space-y-3 pt-5 border-t border-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-slate-800">ভাষা পারদর্শিতা (Languages)</h4>
          <p className="text-[11px] text-slate-500">আপনার জানা ভাষাগুলো যুক্ত করুন (যেমন: বাংলা, English, আরবি)।</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {['বাংলা', 'English', 'আরবি', 'হিন্দি'].map((lang) => {
            const exists = currentLangs.some(
              (l) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === lang.toLowerCase()
            );
            if (exists) return null;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => addLanguage(lang)}
                className="px-2 py-0.5 bg-slate-50 border border-slate-200 hover:border-emerald-400 rounded-lg text-slate-700 font-semibold cursor-pointer"
              >
                + {lang}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap min-h-12 p-3 bg-slate-50 rounded-2xl border border-slate-200">
        {currentLangs.length === 0 ? (
          <span className="text-xs text-slate-400">এখনও কোনো ভাষা যোগ করা হয়নি।</span>
        ) : (
          currentLangs.map((lang, lIdx) => {
            const label = typeof lang === 'string' ? lang : (lang?.name || lang?.label || '');
            if (!label) return null;
            return (
              <span key={lIdx} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-slate-900 border border-slate-200 rounded-xl text-xs font-bold shadow-2xs">
                <span>{label}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = currentLangs.filter((_, i) => i !== lIdx);
                    void syncProfileToServer({ ...profile, languages: next } as any);
                  }}
                  className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label={`${label} মুছুন`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })
        )}
      </div>

      <div className="flex items-center gap-2 text-xs">
        <Input
          type="text"
          value={newLanguage}
          onChange={(e) => setNewLanguage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addLanguage(newLanguage);
            }
          }}
          placeholder="নতুন ভাষা লিখুন (যেমন: বাংলা, English, আরবি)..."
          className="flex-1 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 outline-none"
        />
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!newLanguage.trim()}
          onClick={() => addLanguage(newLanguage)}
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          যুক্ত করুন
        </Button>
      </div>
    </div>
  );
}
