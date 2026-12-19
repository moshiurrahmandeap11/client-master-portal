'use client';

import React from 'react';
import { Copy, X, Lightbulb, Check } from 'lucide-react';

export interface TeletalkQuickCopierModalProps {
  candidate: any;
  currentCandidate: any;
  copiedField: string | null;
  onCopy: (val: string, label: string) => void;
  onClose: () => void;
}

/**
 * Teletalk 1-Click Form-Fill Console modal for copying candidate fields to clipboard.
 */
export default function TeletalkQuickCopierModal({
  candidate,
  currentCandidate,
  copiedField,
  onCopy,
  onClose,
}: TeletalkQuickCopierModalProps) {
  const rawEdus =
    (Array.isArray(currentCandidate?.education) && currentCandidate.education.length > 0
      ? currentCandidate.education
      : Array.isArray(currentCandidate?.educations) && currentCandidate.educations.length > 0
      ? currentCandidate.educations
      : Array.isArray(candidate?.education) && candidate.education.length > 0
      ? candidate.education
      : Array.isArray(candidate?.educations)
      ? candidate.educations
      : []) as any[];
  const getEduText = (e: any) =>
    `${e?.level || ''} ${e?.exam || ''} ${e?.examTitle || ''} ${e?.degree || ''}`.toLowerCase();
  const ssc = rawEdus.find((e) => /\bssc\b|মাধ্যমিক|দাখিল|dakhil/.test(getEduText(e)) && !/hsc|উচ্চ/.test(getEduText(e)));
  const hsc = rawEdus.find((e) => /\bhsc\b|উচ্চ মাধ্যমিক|আলিম|alim/.test(getEduText(e)));
  const grad = rawEdus.find((e) =>
    /honour|graduation|graduate|bachelor|degree|bsc|b\.sc|bba|b\.ba|bss|b\.ss|\bba\b|b\.a|স্নাতক|অনার্স|ডিগ্রি/.test(getEduText(e)),
  );
  const masters = rawEdus.find((e) =>
    /master|msc|m\.sc|mba|m\.ba|\bma\b|m\.a|মাস্টার্স|স্নাতকোত্তর|কামিল/.test(getEduText(e)),
  );
  const highestEdu = masters || grad || hsc || ssc || rawEdus[0];

  const personalFields = [
    { label: 'APPLICANT NAME', val: (candidate.name || candidate.nameBn || '').toUpperCase() },
    { label: 'FATHER NAME', val: (candidate.fatherName || candidate.biodata?.fatherName || '').toUpperCase() },
    { label: 'MOTHER NAME', val: (candidate.motherName || candidate.biodata?.motherName || '').toUpperCase() },
    { label: 'DATE OF BIRTH', val: candidate.dob || candidate.biodata?.dob || '' },
    { label: 'GENDER', val: candidate.gender?.toUpperCase() || 'MALE' },
    { label: 'NATIONALITY', val: (candidate.nationality || 'BANGLADESHI').toUpperCase() },
    { label: 'RELIGION', val: (candidate.religion || 'ISLAM').toUpperCase() },
    { label: 'NID NUMBER', val: candidate.nid || candidate.biodata?.nid || '' },
    { label: 'MOBILE NUMBER', val: candidate.phone },
  ];

  const addressFields = [
    { label: 'CARE OF', val: (candidate.presentAddressDetails?.careOf || candidate.fatherName || candidate.name || '').toUpperCase() },
    { label: 'VILLAGE / ROAD', val: (candidate.presentAddressDetails?.villageRoad || candidate.address || '').toUpperCase() },
    { label: 'DISTRICT', val: (candidate.presentAddressDetails?.district || candidate.district || 'DHAKA').toUpperCase() },
    {
      label: 'THANA / UPAZILA',
      val: (
        candidate.presentAddressDetails?.upazilaThana ||
        candidate.presentAddressDetails?.upazila ||
        candidate.presentAddressDetails?.thana ||
        candidate.upazila ||
        ''
      ).toUpperCase(),
    },
    { label: 'POST CODE', val: candidate.presentAddressDetails?.postCode || candidate.postCode || '' },
    { label: 'PERMANENT ADDR', val: (candidate.permanentAddress || candidate.permanentAddressDetails?.villageRoad || candidate.address || '').toUpperCase() },
  ];

  const eduFields = [
    { label: 'SSC ROLL', val: ssc?.roll || ssc?.rollNumber || (currentCandidate as any)?.sscRoll || 'উপলব্ধ নয়' },
    { label: 'SSC REG', val: ssc?.registration || ssc?.reg || ssc?.regNumber || ssc?.registrationNumber || (currentCandidate as any)?.regNo || 'উপলব্ধ নয়' },
    { label: 'SSC GPA', val: ssc?.result || ssc?.gpa || ssc?.gpaCgpa || 'উপলব্ধ নয়' },
    { label: 'HSC ROLL', val: hsc?.roll || hsc?.rollNumber || (currentCandidate as any)?.hscRoll || 'উপলব্ধ নয়' },
    { label: 'HSC REG', val: hsc?.registration || hsc?.reg || hsc?.regNumber || hsc?.registrationNumber || (currentCandidate as any)?.regNo || 'উপলব্ধ নয়' },
    { label: 'HSC GPA', val: hsc?.result || hsc?.gpa || hsc?.gpaCgpa || 'উপলব্ধ নয়' },
    { label: 'HONOURS CGPA', val: grad?.result || grad?.cgpa || grad?.gpaCgpa || masters?.result || masters?.cgpa || 'উপলব্ধ নয়' },
    { label: 'PASSING YEAR', val: highestEdu?.passingYear || highestEdu?.year || 'উপলব্ধ নয়' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto animate-scaleUp">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
              <Copy className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-black text-sm text-slate-900">টেলিটক ১-ক্লিক ফর্ম-ফিল কনসোল</h3>
              <p className="text-[11px] text-slate-500">প্রার্থী: {candidate.name} ({candidate.phone})</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600 bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex items-start gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <span><span className="font-bold text-emerald-900">টিপস:</span> টেলিটক সরকারি পোর্টালে ফর্ম পূরণের সময় নিচের যেকোনো বাটনে ক্লিক করলেই সেই মানটি ক্লিপবোর্ডে কপি হয়ে যাবে।</span>
        </p>

        <div className="space-y-4 text-xs">
          {/* Personal Fields */}
          <div className="space-y-2">
            <span className="font-bold text-slate-700 block">ব্যক্তিগত তথ্য (English Standard):</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {personalFields.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onCopy(f.val || '', f.label)}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition-all"
                >
                  <span className="text-[10px] text-slate-400 block font-mono">{f.label}</span>
                  <span className="font-bold text-slate-900 font-mono text-[11px] truncate block">{f.val || 'N/A'}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Address Fields */}
          <div className="space-y-2">
            <span className="font-bold text-slate-700 block">ঠিকানা সংক্রান্ত (Address Fields):</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {addressFields.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onCopy(f.val || '', f.label)}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition-all"
                >
                  <span className="text-[10px] text-slate-400 block font-mono">{f.label}</span>
                  <span className="font-bold text-slate-900 font-mono text-[11px] truncate block">{f.val}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Education Fields - 100% REAL CANDIDATE DATA */}
          <div className="space-y-2">
            <span className="font-bold text-slate-700 block">শিক্ষাগত রোল ও রেজাল্ট:</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {eduFields.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => f.val !== 'উপলব্ধ নয়' && onCopy(f.val, f.label)}
                  className={`p-2 rounded-xl text-left transition-all ${
                    f.val !== 'উপলব্ধ নয়'
                      ? 'bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 cursor-pointer'
                      : 'bg-slate-50/50 border border-dashed border-slate-200 cursor-default opacity-60'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 block font-mono">{f.label}</span>
                  <span className="font-bold text-slate-900 font-mono text-[11px] block">{f.val}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-between items-center border-t border-slate-100">
          {copiedField && (
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> {copiedField} ক্লিপবোর্ডে কপি করা হয়েছে!
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold ml-auto"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
