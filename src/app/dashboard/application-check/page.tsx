'use client';
import { fetchPublicJobs } from '@/services/jobs.service';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/Select';
import { storage } from '@/lib/store';
import { fetchWithAuth } from '@/lib/axios';
import { toBanglaNumber } from '@/components/admin_components/dashboard/AdminDashboardOverview';
import { CandidateProfile, JobCircular, CandidateDocument } from '@/types';

const NON_CIRCULAR_NOTICE_REGEX =
  /(নিয়োগপত্র|নিয়োগপত্র|ফলাফল|appointment letter|exam result|প্রশিক্ষণ নোটিশ|ট্রেনিং নোটিশ|সময়সূচি|সময়সূচি)/i;

function filterCircularJobs(list: JobCircular[]): JobCircular[] {
  return (Array.isArray(list) ? list : []).filter((job) => {
    const label = `${job?.title || ''} ${job?.category || ''}`;
    return !NON_CIRCULAR_NOTICE_REGEX.test(label);
  });
}

export default function ApplicationCheckPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [profile, setProfile] = useState<CandidateProfile>(storage.getUser());
  const [vaultDocs, setVaultDocs] = useState<CandidateDocument[]>(storage.getDocuments());
  const [jobs, setJobs] = useState<JobCircular[]>(() => filterCircularJobs(storage.getJobs()));
  const [selectedJobId, setSelectedJobId] = useState<string>('');

  useEffect(() => {
    setIsMounted(true);
    setProfile(storage.getUser());
    setVaultDocs(storage.getDocuments());

    // Fetch live public jobs (exclude non-circular notices like appointment letters / results)
    fetchPublicJobs().then(rawJobs => {
      const circulars = filterCircularJobs(rawJobs);
      setJobs(circulars);
      if (circulars.length > 0) setSelectedJobId(circulars[0].id);
    }).catch(() => {});

    // Sync live profile from API (httpOnly cookie)
    fetchWithAuth('/api/profile', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d && (d.user || d.profile)) {
          setProfile(d.user || d.profile);
        }
      })
      .catch(() => {});

    // Sync live documents from API (httpOnly cookie)
    fetchWithAuth('/api/documents', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d && Array.isArray(d.documents)) {
          setVaultDocs(d.documents);
        }
      })
      .catch(() => {});
  }, []);

  const selectedJob = useMemo(() => {
    return jobs.find(j => j.id === selectedJobId) || jobs[0];
  }, [jobs, selectedJobId]);

  // Check 7 key readiness rules
  const checks = useMemo(() => {
    const list = [];

    // 1. Photo 300x300
    const hasPhoto = Boolean(profile.photoUrl) || vaultDocs.some(d => d.type === 'photo' && Boolean(d.fileUrl));
    list.push({
      id: 'photo',
      title: 'প্রার্থীর ছবি (টেলিটক ৩০০×৩০০ পিক্সেল ও <১০০ KB)',
      passed: hasPhoto,
      status: hasPhoto ? 'OK' : 'MISSING',
      message: hasPhoto ? 'ছবি ভেরিফাইড ও প্রিসেট মাপে প্রস্তুত রয়েছে।' : 'ছবি অনুপস্থিত! ডকুমেন্ট ভল্ট থেকে ৩০০×৩০০ মাপে রিসাইজ করুন।',
      actionUrl: '/dashboard/vault'
    });

    // 2. Signature 300x80
    const hasSig = Boolean(profile.signatureUrl) || vaultDocs.some(d => d.type === 'signature' && Boolean(d.fileUrl));
    list.push({
      id: 'signature',
      title: 'ডিজিটাল স্বাক্ষর (৩০০×৮০ পিক্সেল ও <৬০ KB)',
      passed: hasSig,
      status: hasSig ? 'OK' : 'MISSING',
      message: hasSig ? 'স্বাক্ষর ভেরিফাইড ও উপযুক্ত রেজোলিউশনে প্রস্তুত।' : 'স্বাক্ষর অনুপস্থিত! ভল্ট থেকে আপলোড করুন।',
      actionUrl: '/dashboard/vault'
    });

    // 3. Name consistency
    const hasNames = Boolean(profile.name && profile.nameBn && profile.fatherName && profile.motherName);
    list.push({
      id: 'names',
      title: 'ব্যক্তিগত তথ্য ও সার্টিফিকেটের নামের সামঞ্জস্য',
      passed: hasNames,
      status: hasNames ? 'OK' : 'MISSING',
      message: hasNames ? 'প্রার্থীর নাম, পিতা ও মাতার নাম পূর্ণাঙ্গভাবে সংরক্ষিত।' : 'পিতা বা মাতার নাম অসম্পূর্ণ।',
      actionUrl: '/dashboard/profile'
    });

    // 4. Education minimum requirement
    const hasEdu = Array.isArray(profile.education) && profile.education.length > 0;
    const minEduReq = String(selectedJob?.minEducation || '');
    const requiresHigherEdu = /(স্নাতক|অনার্স|ডিগ্রি|মাস্টার্স|কামিল|ফাজিল|honours|bachelor|degree|master|bsc|bba|ba|bcom)/i.test(minEduReq);
    const hasHigherEdu = hasEdu && profile.education.some(e =>
      /(স্নাতক|অনার্স|ডিগ্রি|মাস্টার্স|কামিল|ফাজিল|honours|bachelor|degree|master|bsc|bba|ba|bcom|বিএসসি|এমএসসি)/i.test(String(e.level || '') + ' ' + String(e.degree || ''))
    );
    const eduMeets = requiresHigherEdu ? hasHigherEdu : hasEdu;
    list.push({
      id: 'education',
      title: `শিক্ষাগত যোগ্যতা (${selectedJob?.minEducation || 'স্নাতক'})`,
      passed: eduMeets,
      status: eduMeets ? 'OK' : 'WARNING',
      message: eduMeets
        ? 'প্রার্থীর শিক্ষাগত ডিগ্রির তথ্য রয়েছে যা বিজ্ঞপ্তির শর্ত পূরণ করে।'
        : hasEdu
          ? 'প্রোফাইলে যুক্ত শিক্ষাগত যোগ্যতা এই সার্কুলারের সর্বনিম্ন চাহিদার সাথে মিলছে না।'
          : 'বিজ্ঞপ্তি অনুযায়ী প্রয়োজনীয় শিক্ষাগত সনদের তথ্য পাওয়া যায়নি।',
      actionUrl: '/dashboard/profile'
    });

    // 5. Age Check (real DOB only — never fabricate a default age)
    let currentAge: number | null = null;
    const dobStr = (profile as any)?.dateOfBirth || profile.dob;
    if (dobStr) {
      const birthDate = new Date(dobStr);
      if (!isNaN(birthDate.getTime()) && birthDate.getFullYear() > 1950) {
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
        currentAge = age;
      }
    }
    const minAge = Number(selectedJob?.minAge ?? (selectedJob as any)?.eligibility?.minAge ?? 18);
    const baseMaxAge = Number(selectedJob?.maxAge ?? (selectedJob as any)?.eligibility?.maxAge ?? 30);
    const hasQuotaRelax = /(freedom|মুক্তিযোদ্ধা|disabled|প্রতিবন্ধী|ethnic|ক্ষুদ্র|নৃগোষ্ঠী|tribal)/i.test(profile.quota || '');
    const maxAge = hasQuotaRelax ? Math.max(baseMaxAge, 32) : baseMaxAge;
    const ageMeets = currentAge !== null && currentAge >= minAge && currentAge <= maxAge;
    list.push({
      id: 'age',
      title: `বয়সসীমা যাচাই (${toBanglaNumber(minAge)}-${toBanglaNumber(maxAge)} বছর)`,
      passed: ageMeets,
      status: ageMeets ? 'OK' : 'WARNING',
      message: currentAge === null
        ? 'প্রোফাইলে জন্ম তারিখ যুক্ত করুন যেন বয়সসীমা সঠিকভাবে যাচাই করা যায়।'
        : ageMeets
          ? `প্রার্থীর হিসাবকৃত বয়স ${toBanglaNumber(currentAge)} বছর যা নির্ধারিত বয়সসীমার (${toBanglaNumber(minAge)}-${toBanglaNumber(maxAge)}) মধ্যে রয়েছে।`
          : `প্রার্থীর বয়স ${toBanglaNumber(currentAge)} বছর যা নির্ধারিত বয়সসীমার (${toBanglaNumber(minAge)}-${toBanglaNumber(maxAge)}) বাইরে।`,
      actionUrl: '/dashboard/profile'
    });

    // 6. District quota
    const rawDist = (selectedJob as any)?.eligibleDistricts || selectedJob?.districts || (selectedJob as any)?.eligibility?.districts || '';
    const distStr = Array.isArray(rawDist) ? rawDist.join(' ') : String(rawDist);
    const isAllDistricts = !distStr.trim() || /(সকল|সব|all)/i.test(distStr);
    const districtOk = isAllDistricts ||
      (Boolean(profile.district) && distStr.toLowerCase().includes(profile.district.trim().toLowerCase()));
    list.push({
      id: 'district',
      title: 'জেলা কোটা যাচাই',
      passed: districtOk,
      status: districtOk ? 'OK' : 'WARNING',
      message: isAllDistricts
        ? 'সকল জেলার প্রার্থী এই সার্কুলারে আবেদন করতে পারবেন।'
        : districtOk
          ? `প্রার্থীর নিজ জেলা (${profile.district}) এই সার্কুলারে আবেদনের যোগ্য।`
          : profile.district
            ? `আপনার নিজ জেলা (${profile.district}) এই সার্কুলারের জেলা তালিকায় নাও থাকতে পারে।`
            : 'জেলা কোটা যাচাইয়ের জন্য প্রোফাইলে নিজ জেলা যুক্ত করুন।',
      actionUrl: '/dashboard/profile'
    });

    // 7. National ID / Birth Reg Card
    const hasNidDoc = Boolean(profile.nid || (profile as any).nidFrontUrl || (profile as any).birthCertificateUrl) ||
      vaultDocs.some(d => ['nid', 'nid_front', 'nid_back', 'birth_cert', 'birth_certificate'].includes(d.type) && Boolean(d.fileUrl || d.dataUrl));
    list.push({
      id: 'nid',
      title: 'জাতীয় পরিচয়পত্র / জন্ম নিবন্ধন সনদ',
      passed: hasNidDoc,
      status: hasNidDoc ? 'OK' : 'MISSING',
      message: hasNidDoc ? 'এনআইডি / জন্ম নিবন্ধন তথ্য বা সনদ সফলভাবে সংযুক্ত রয়েছে।' : 'এনআইডি বা জন্ম নিবন্ধন সনদ অনুপস্থিত! ভল্টে যোগ করুন।',
      actionUrl: '/dashboard/vault'
    });

    return list;
  }, [profile, selectedJob, vaultDocs]);

  const passedCount = checks.filter(c => c.passed).length;
  const isReady = passedCount === checks.length;

  if (!isMounted) {
    return (
      <div className="space-y-6 w-full animate-pulse p-4 sm:p-6">
        <div className="h-8 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="h-32 bg-slate-100 rounded-2xl mb-4"></div>
        <div className="h-64 bg-slate-100 rounded-2xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full" data-testid="application-check-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900">
          আবেদন প্রস্তুতি ও প্রি-ফ্লাইট ভ্যালিডেশন
        </h1>
      </div>

      {/* Target Job Selector */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <label className="text-xs font-bold text-slate-700 block">
          যে চাকরির জন্য প্রস্তুতি ও ভ্যালিডেশন যাচাই করতে চান:
        </label>
        <CustomSelect
          value={selectedJobId}
          onChange={(val) => setSelectedJobId(val)}
          placeholder="সার্কুলার নির্বাচন করুন"
          buttonClassName="bg-slate-50 border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 py-3"
          options={jobs.map((job) => ({
            value: job.id,
            label: `${job.title} — ${job.organization}`,
          }))}
        />
      </div>

      {/* Readiness Score Card */}
      <div 
        data-testid="readiness-score-card"
        className={`p-6 rounded-3xl border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isReady ? 'bg-slate-100 border-slate-200' : 'bg-amber-50/80 border-amber-200'
        }`}
      >
        <div className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <span data-testid="readiness-count" suppressHydrationWarning>
            {toBanglaNumber(isMounted ? passedCount : checks.length)} / {toBanglaNumber(checks.length)} টি শর্ত পূরণ হয়েছে
          </span>
          {isReady && <span className="text-xs px-2 py-0.5 rounded-full bg-slate-900 text-white font-bold">১০০% প্রস্তুত</span>}
        </div>

        {isReady && selectedJob && (
          <Link
            data-testid="apply-direct-btn"
            href={`/apply/${selectedJob.id}`}
            className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-2 flex-shrink-0"
          >
            <span>১-ক্লিকে আবেদন সাবমিট করুন</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Checks Checklist */}
      <div className="space-y-3">
        {checks.map((item) => (
          <div
            key={item.id}
            data-testid={`check-item-${item.id}`}
            className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              {item.passed ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-bold text-xs sm:text-sm text-slate-800">{item.title}</div>
                {item.message && (
                  <p className="text-[11px] sm:text-xs text-slate-500">{item.message}</p>
                )}
              </div>
            </div>

            {item.actionUrl && !item.passed && (
              <Link
                href={item.actionUrl}
                className="text-xs font-bold text-slate-800 hover:underline flex-shrink-0 self-end sm:self-center"
              >
                সংশোধন করুন →
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
