'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Input } from '@/components/ui/Input';
import { CandidateProfile } from '@/types';
import { storage } from '@/lib/store';
import { showError, toast } from '@/lib/sweetalert';

export interface ProfileQuotaTabProps {
  profile: CandidateProfile;
  candidateDocuments: any[];
  customQuotaMode: boolean;
  setCustomQuotaMode: (val: boolean) => void;
  customQuotaTitle: string;
  setCustomQuotaTitle: (val: string) => void;
  onQuotaSelect: (quotaValue: string, clearDetails?: boolean) => void;
  syncProfileToServer: (updated: CandidateProfile) => Promise<boolean>;
}

/**
 * Quota & special privilege selection tab for Candidate Profile.
 */
export default function ProfileQuotaTab({
  profile,
  candidateDocuments,
  customQuotaMode,
  setCustomQuotaMode,
  customQuotaTitle,
  setCustomQuotaTitle,
  onQuotaSelect,
  syncProfileToServer,
}: ProfileQuotaTabProps) {
  const [quotaVaultWarning, setQuotaVaultWarning] = useState<string | null>(null);

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5">
      <div className="space-y-1">
        <h3 className="font-bold text-slate-900 text-base">কোটা ও বিশেষ সুবিধা যাচাই</h3>
        <p className="text-xs text-slate-500">
          সরকারি চাকরিতে বয়সসীমা ও সংরক্ষিত কোটা সুবিধার জন্য প্রযোজ্য অপশনটি নির্বাচন করুন। সঠিক প্রমাণ ছাড়া কোটা ক্লেইম করা দণ্ডনীয় অপরাধ।
        </p>
      </div>

      <div className="space-y-2.5 text-xs">
        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={!profile.quota || profile.quota === 'none'}
            onChange={() => onQuotaSelect('none', true)}
            className="accent-slate-800 text-slate-800"
          />
          <div>
            <strong className="text-slate-800 block">সাধারণ প্রার্থী (কোনো কোটা প্রযোজ্য নয়)</strong>
            <span className="text-slate-500">বয়সসীমা সাধারণ নিয়মে ১৮ হতে ৩০ বছর পর্যন্ত।</span>
          </div>
        </label>

        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={profile.quota === 'freedom_fighter'}
            onChange={() => onQuotaSelect('freedom_fighter')}
            className="accent-slate-800 text-slate-800"
          />
          <div>
            <strong className="text-slate-800 block">বীর মুক্তিযোদ্ধা / শহীদ মুক্তিযোদ্ধার সন্তান কোটা</strong>
            <span className="text-slate-500">সরকারি নিয়মে আবেদনের বয়সসীমা ৩২ বছর পর্যন্ত কার্যকর হবে।</span>
          </div>
        </label>

        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={profile.quota === 'disabled'}
            onChange={() => onQuotaSelect('disabled')}
            className="accent-slate-800 text-slate-800"
          />
          <div>
            <strong className="text-slate-800 block">শারীরিক প্রতিবন্ধী প্রার্থী কোটা</strong>
            <span className="text-slate-500">সমাজসেবা অধিদপ্তর কর্তৃক প্রদত্ত প্রতিবন্ধী পরিচয়পত্র থাকতে হবে (বয়স ৩২ বছর)।</span>
          </div>
        </label>

        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={(profile.quota as any) === 'tribal'}
            onChange={() => onQuotaSelect('tribal')}
            className="accent-slate-800 text-slate-800"
          />
          <div>
            <strong className="text-slate-800 block">ক্ষুদ্র নৃ-গোষ্ঠী / আদিবাসী কোটা</strong>
            <span className="text-slate-500">জেলা প্রশাসক বা সার্কেল চিফ কর্তৃক প্রদত্ত আদিবাসী সনদপত্র থাকতে হবে (বয়স ৩২ বছর)।</span>
          </div>
        </label>

        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={(profile.quota as any) === 'ansar'}
            onChange={() => onQuotaSelect('ansar')}
            className="accent-slate-800 text-slate-800"
          />
          <div>
            <strong className="text-slate-800 block">আনসার ও গ্রাম প্রতিরক্ষা বাহিনী (Ansar & VDP) কোটা</strong>
            <span className="text-slate-500">আনসার ও ভিডিপি মৌলিক প্রশিক্ষণ সনদপত্রধারী প্রার্থীরা প্রযোজ্য হবেন।</span>
          </div>
        </label>

        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={(profile.quota as any) === 'orphan'}
            onChange={() => {
              setCustomQuotaMode(false);
              const u = { ...profile, quota: 'orphan' as any };
              syncProfileToServer(u);
            }}
            className="accent-slate-800 text-slate-800"
          />
          <div>
            <strong className="text-slate-800 block">এতিম ও সমাজসেবা অধিদপ্তর নিবন্ধিত নিবাসী কোটা</strong>
            <span className="text-slate-500">সরকারি বা অনুমোদিত শিশু পরিবারের নিবাসী প্রার্থীরা প্রযোজ্য হবেন।</span>
          </div>
        </label>

        <label className="flex items-start gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={(profile.quota as any) === 'departmental'}
            onChange={() => {
              const docs = candidateDocuments?.length ? candidateDocuments : storage.getDocuments();
              const hasNoc =
                docs.some((d: any) => ['noc_certificate', 'noc', 'departmental_noc'].includes(String(d?.type || '').toLowerCase())) ||
                Boolean((profile as any)?.nocCertificateUrl || (profile as any)?.nocUrl);
              const hasExp =
                docs.some((d: any) => ['experience_certificate', 'experience'].includes(String(d?.type || '').toLowerCase())) ||
                Boolean((profile as any)?.experienceCertificateUrl || (profile as any)?.experienceUrl);
              if (!hasNoc || !hasExp) {
                const msg = 'বিভাগীয় কোটা (৩৫ বছর) সক্রিয় করতে আপনার ডকুমেন্ট ভল্টে অবশ্যই NOC (অনাপত্তিপত্র) এবং অভিজ্ঞতা সনদ (Experience Certificate) আপলোড থাকতে হবে।';
                setQuotaVaultWarning(msg);
                showError(msg, 'প্রয়োজনীয় সনদ অনুপস্থিত');
                return;
              }
              setQuotaVaultWarning(null);
              setCustomQuotaMode(false);
              const u = { ...profile, quota: 'departmental' as any };
              syncProfileToServer(u);
            }}
            className="accent-slate-800 text-slate-800 mt-0.5 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-slate-800">বিভাগীয় প্রার্থী কোটা (Departmental Quota)</strong>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                সর্বোচ্চ ৩৫ বছর বয়সসীমা
              </span>
            </div>
            <span className="text-slate-500 block mt-1">সংশ্লিষ্ট সরকারি/স্বায়ত্তশাসিত প্রতিষ্ঠানে কর্মরত বিভাগীয় প্রার্থীদের জন্য বয়সসীমা ৩৫ বছর পর্যন্ত শিথিলযোগ্য (ভল্টে NOC ও অভিজ্ঞতা সনদ থাকা আবশ্যক)।</span>
          </div>
        </label>
        {quotaVaultWarning && (
          <div
            data-testid="departmental-quota-warning"
            className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900"
          >
            <span className="font-semibold">{quotaVaultWarning}</span>
            <Link
              href="/dashboard/vault"
              className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg font-bold whitespace-nowrap self-start sm:self-center"
            >
              ভল্টে আপলোড করুন
            </Link>
          </div>
        )}

        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={(profile.quota as any) === 'ward'}
            onChange={() => {
              setCustomQuotaMode(false);
              const u = { ...profile, quota: 'ward' as any };
              syncProfileToServer(u);
            }}
            className="accent-slate-800 text-slate-800"
          />
          <div>
            <strong className="text-slate-800 block">পোষ্য কোটা (Ward Quota)</strong>
            <span className="text-slate-500">সংশ্লিষ্ট প্রতিষ্ঠান/মন্ত্রণালয়ে কর্মরত চাকরিজীবীদের সন্তানদের ক্ষেত্রে প্রযোজ্য।</span>
          </div>
        </label>

        <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="radio"
            name="quota"
            checked={customQuotaMode || (profile.quota as any) === 'custom'}
            onChange={() => {
              setCustomQuotaMode(true);
              const u = { ...profile, quota: 'custom' as any };
              syncProfileToServer(u);
            }}
            className="accent-slate-800 text-slate-800"
          />
          <div className="flex-1">
            <strong className="text-slate-800 block">অন্যান্য / কাস্টম কোটা (Custom Quota)</strong>
            <span className="text-slate-500">অন্যান্য বিশেষ কোটা সুবিধা থাকলে নিজে নাম লিখে উল্লেখ করুন।</span>
            {(customQuotaMode || (profile.quota as any) === 'custom') && (
              <div className="mt-2">
                <Input
                  type="text"
                  value={customQuotaTitle || (profile as any).careerPreferences?.customQuotaName || (profile as any).customQuotaName || ''}
                  onChange={(e) => {
                    setCustomQuotaTitle(e.target.value);
                  }}
                  onBlur={async () => {
                    const val = customQuotaTitle.trim();
                    const u: any = {
                      ...profile,
                      quota: 'custom',
                      careerPreferences: {
                        ...((profile as any).careerPreferences || {}),
                        customQuotaName: val,
                      },
                    };
                    const ok = await syncProfileToServer(u);
                    if (ok && val) {
                      toast.fire({ icon: 'success', title: 'কাস্টম কোটার নাম সংরক্ষিত হয়েছে!' });
                    }
                  }}
                  placeholder="কাস্টম কোটার নাম লিখুন (যেমন: ক্রীড়াবিদ কোটা, রেলওয়ে পোষ্য কোটা...)"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-semibold text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400"
                />
              </div>
            )}
          </div>
        </label>
      </div>

      {profile.quota && profile.quota !== 'none' && (
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs mt-4">
          <div className="flex items-start gap-2.5">
            <div>
              <strong className="text-slate-900 block font-semibold">কোটা প্রমাণক সনদ সংযুক্তির নিয়মাবলী</strong>
              <span className="text-slate-600">
                নির্বাচিত কোটার সুবিধা পাওয়ার জন্য স্মার্ট ডকুমেন্ট ভল্টে কোটা প্রমাণক বা প্রত্যয়নপত্র আপলোড থাকা বাধ্যতামূলক।
              </span>
            </div>
          </div>
          <Link
            href="/dashboard/vault"
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold transition-all shadow-xs shrink-0 flex items-center justify-center gap-1.5"
          >
            <span>ডকুমেন্ট ভল্টে সনদ আপলোড করুন</span>
          </Link>
        </div>
      )}
    </div>
  );
}
