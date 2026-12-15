'use client';

import React, { useState } from 'react';
import { BD_EDUCATION_BOARDS, EDUCATION_LEVEL_OPTIONS, RESULT_TYPE_OPTIONS } from '@/constants';
import { CustomSelect } from '@/components/ui/Select';

export interface EducationFormValue {
  level?: string;
  degree?: string;
  board?: string;
  university?: string;
  year?: string;
  resultType?: string;
  result?: string;
  roll?: string;
  reg?: string;
}

export interface EducationFormFieldsProps {
  value: EducationFormValue;
  onChange: (next: EducationFormValue) => void;
}

/**
 * Shared Education Add/Edit form fields used by Candidate Profile and Admin User Workspace.
 */
export default function EducationFormFields({ value, onChange }: EducationFormFieldsProps) {
  const [customLevelMode, setCustomLevelMode] = useState(false);
  const [customBoardMode, setCustomBoardMode] = useState(false);

  const update = (patch: Partial<EducationFormValue>) => onChange({ ...value, ...patch });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div className="sm:col-span-2">
        <div className="flex items-center justify-between mb-1">
          <label className="font-bold text-slate-700">পর্যায় (Level) *</label>
          <button
            type="button"
            onClick={() => setCustomLevelMode(!customLevelMode)}
            className="text-[11px] text-slate-600 hover:text-slate-900 hover:underline font-semibold cursor-pointer"
          >
            {customLevelMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম পর্যায় লিখুন'}
          </button>
        </div>
        {customLevelMode ? (
          <input
            type="text"
            value={value.level || ''}
            onChange={(e) => update({ level: e.target.value })}
            placeholder="যেমন: ও-লেভেল, এ-লেভেল, ডিপ্লোমা ইন নার্সিং..."
            className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
          />
        ) : (
          <CustomSelect
            value={value.level || 'স্নাতক (অনার্স)'}
            onChange={(val: string) => {
              if (val === '__custom__') {
                setCustomLevelMode(true);
                update({ level: '' });
              } else {
                update({ level: val });
              }
            }}
            options={[
              ...EDUCATION_LEVEL_OPTIONS,
              { value: '__custom__', label: 'অন্যান্য / কাস্টম শিক্ষাগত পর্যায় লিখুন...' },
            ]}
          />
        )}
      </div>

      <div className="sm:col-span-2">
        <label className="font-bold text-slate-700 block mb-1">ডিগ্রির নাম ও বিষয় (যেমন: বিএসসি ইন সিএসই) *</label>
        <input
          type="text"
          value={value.degree || ''}
          onChange={(e) => update({ degree: e.target.value })}
          placeholder="যেমন: বিএসসি ইন কম্পিউটার সায়েন্স"
          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="font-bold text-slate-700">বোর্ড (Board)</label>
          <button
            type="button"
            onClick={() => setCustomBoardMode(!customBoardMode)}
            className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-semibold cursor-pointer"
          >
            {customBoardMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম বোর্ড'}
          </button>
        </div>
        {customBoardMode ? (
          <input
            type="text"
            value={value.board || ''}
            onChange={(e) => update({ board: e.target.value })}
            placeholder="যেমন: ঢাকা বোর্ড, কারিগরি বোর্ড"
            className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
          />
        ) : (
          <CustomSelect
            value={value.board || ''}
            onChange={(val: string) => {
              if (val === '__custom__') {
                setCustomBoardMode(true);
                update({ board: '' });
              } else {
                update({ board: val });
              }
            }}
            options={[
              ...BD_EDUCATION_BOARDS,
              { value: '__custom__', label: 'অন্যান্য / কাস্টম বোর্ড লিখুন...' },
            ]}
          />
        )}
      </div>

      <div>
        <label className="font-bold text-slate-700 block mb-1">বিশ্ববিদ্যালয় / প্রতিষ্ঠান (University / Institute)</label>
        <input
          type="text"
          value={value.university || ''}
          onChange={(e) => update({ university: e.target.value })}
          placeholder="যেমন: ঢাকা বিশ্ববিদ্যালয়"
          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="font-bold text-slate-700 block mb-1">পাসের সন (Passing Year)</label>
        <input
          type="text"
          value={value.year || ''}
          onChange={(e) => update({ year: e.target.value })}
          placeholder="যেমন: 2024"
          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="font-bold text-slate-700 block mb-1">ফলাফলের ধরন (Result Type)</label>
        <CustomSelect
          value={value.resultType || 'CGPA'}
          onChange={(val: string) => update({ resultType: val })}
          options={[...RESULT_TYPE_OPTIONS]}
        />
      </div>

      <div>
        <label className="font-bold text-slate-700 block mb-1">ফলাফল / পয়েন্ট (Result) *</label>
        <input
          type="text"
          value={value.result || ''}
          onChange={(e) => update({ result: e.target.value })}
          placeholder="যেমন: 3.75"
          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="font-bold text-slate-700 block mb-1">রোল নম্বর</label>
          <input
            type="text"
            value={value.roll || ''}
            onChange={(e) => update({ roll: e.target.value })}
            className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
          />
        </div>
        <div>
          <label className="font-bold text-slate-700 block mb-1">রেজিস্ট্রেশন</label>
          <input
            type="text"
            value={value.reg || ''}
            onChange={(e) => update({ reg: e.target.value })}
            className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
