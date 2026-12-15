'use client';

import React, { useState } from 'react';
import {
  BD_DIVISIONS_EN,
  BD_DIVISIONS_MAP,
  getDistrictsForDivision,
  getDivisionForDistrict,
  getUpazilasForDistrict,
  normalizeToEnglishDistrict,
  normalizeToEnglishDivision,
} from '@/constants';
import { CustomSelect } from '@/components/ui/Select';

export interface AddressLocationFieldsProps {
  division: string;
  district: string;
  upazila: string;
  onLocationChange: (next: { division: string; district: string; upazila: string }) => void;
  allowCustom?: boolean;
  required?: boolean;
  gridClassName?: string;
  buttonClassName?: string;
}

/**
 * Shared cascading Division -> District -> Upazila/Thana selector using centralized Bangladesh constants.
 */
export default function AddressLocationFields({
  division,
  district,
  upazila,
  onLocationChange,
  allowCustom = true,
  required = false,
  gridClassName = 'grid grid-cols-1 sm:grid-cols-3 gap-4',
  buttonClassName = 'bg-white border-slate-200 rounded-xl text-xs text-slate-900 font-bold py-2.5',
}: AddressLocationFieldsProps) {
  const [customDivMode, setCustomDivMode] = useState(false);
  const [customDistMode, setCustomDistMode] = useState(false);
  const [customUpzMode, setCustomUpzMode] = useState(false);

  const resolvedDistrict = normalizeToEnglishDistrict(district || '') || 'DHAKA';
  const resolvedDivision =
    normalizeToEnglishDivision(division || getDivisionForDistrict(resolvedDistrict) || 'DHAKA') || 'DHAKA';
  const divisionDistricts = getDistrictsForDivision(resolvedDivision);
  const districtUpazilas = getUpazilasForDistrict(resolvedDistrict);
  const currentUpzUpper = String(upazila || '').trim().toUpperCase();
  const resolvedUpazila = districtUpazilas.includes(currentUpzUpper)
    ? currentUpzUpper
    : districtUpazilas[0] || '';

  const handleDivisionSelect = (val: string) => {
    const nextDistricts = getDistrictsForDivision(val);
    const keepDistrict = nextDistricts.some((d) => d.en === resolvedDistrict)
      ? resolvedDistrict
      : nextDistricts[0]?.en || resolvedDistrict;
    const nextUpazilas = getUpazilasForDistrict(keepDistrict);
    const keepUpazila = nextUpazilas.includes(resolvedUpazila)
      ? resolvedUpazila
      : nextUpazilas[0] || '';
    onLocationChange({
      division: val,
      district: keepDistrict,
      upazila: keepUpazila,
    });
  };

  const handleDistrictSelect = (val: string) => {
    const matchedDiv = getDivisionForDistrict(val) || resolvedDivision;
    const nextUpazilas = getUpazilasForDistrict(val);
    const keepUpazila = nextUpazilas.includes(resolvedUpazila)
      ? resolvedUpazila
      : nextUpazilas[0] || '';
    onLocationChange({
      division: matchedDiv,
      district: val,
      upazila: keepUpazila,
    });
  };

  return (
    <div className={gridClassName}>
      {/* Division */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-700 block">
            বিভাগ (Division — English){required && <span className="text-rose-600 ml-0.5">*</span>}
          </label>
          {allowCustom && (
            <button
              type="button"
              onClick={() => setCustomDivMode(!customDivMode)}
              className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer shrink-0"
            >
              {customDivMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম বিভাগ'}
            </button>
          )}
        </div>
        {customDivMode ? (
          <input
            type="text"
            value={division}
            onChange={(e) =>
              onLocationChange({
                division: e.target.value.toUpperCase(),
                district,
                upazila,
              })
            }
            placeholder="e.g. DHAKA"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase text-xs text-slate-900 font-bold outline-none"
          />
        ) : (
          <CustomSelect
            value={resolvedDivision}
            onChange={(val) => {
              if (val === '__custom__') {
                setCustomDivMode(true);
              } else {
                handleDivisionSelect(val);
              }
            }}
            buttonClassName={buttonClassName}
            options={[
              ...BD_DIVISIONS_EN.map((div) => ({
                value: div,
                label: `${div} (${BD_DIVISIONS_MAP[div]?.bn || div})`,
              })),
              ...(allowCustom ? [{ value: '__custom__', label: 'OTHER (TYPE CUSTOM DIVISION)...' }] : []),
            ]}
          />
        )}
      </div>

      {/* District */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-700 block">
            জেলা (District — English){required && <span className="text-rose-600 ml-0.5">*</span>}
          </label>
          {allowCustom && (
            <button
              type="button"
              onClick={() => setCustomDistMode(!customDistMode)}
              className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer shrink-0"
            >
              {customDistMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম জেলা'}
            </button>
          )}
        </div>
        {customDistMode ? (
          <input
            type="text"
            value={district}
            onChange={(e) =>
              onLocationChange({
                division,
                district: e.target.value.toUpperCase(),
                upazila,
              })
            }
            placeholder="e.g. DHAKA"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase text-xs text-slate-900 font-bold outline-none"
          />
        ) : (
          <CustomSelect
            value={resolvedDistrict}
            onChange={(val) => {
              if (val === '__custom__') {
                setCustomDistMode(true);
              } else {
                handleDistrictSelect(val);
              }
            }}
            buttonClassName={buttonClassName}
            options={[
              ...divisionDistricts.map((d) => ({
                value: d.en,
                label: `${d.en} (${d.bn})`,
              })),
              ...(allowCustom ? [{ value: '__custom__', label: 'OTHER (TYPE CUSTOM DISTRICT)...' }] : []),
            ]}
          />
        )}
      </div>

      {/* Upazila / Thana */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-700 block">
            উপজেলা / থানা (Upazila / Thana){required && <span className="text-rose-600 ml-0.5">*</span>}
          </label>
          {allowCustom && (
            <button
              type="button"
              onClick={() => setCustomUpzMode(!customUpzMode)}
              className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer shrink-0"
            >
              {customUpzMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম লিখুন'}
            </button>
          )}
        </div>
        {customUpzMode ? (
          <input
            type="text"
            value={upazila}
            onChange={(e) =>
              onLocationChange({
                division,
                district,
                upazila: e.target.value.toUpperCase(),
              })
            }
            placeholder="e.g. MIRPUR"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase text-xs text-slate-900 font-bold outline-none"
          />
        ) : (
          <CustomSelect
            value={resolvedUpazila}
            onChange={(val) => {
              if (val === '__custom__') {
                setCustomUpzMode(true);
              } else {
                onLocationChange({
                  division: resolvedDivision,
                  district: resolvedDistrict,
                  upazila: val,
                });
              }
            }}
            buttonClassName={buttonClassName}
            options={[
              ...districtUpazilas.map((u) => ({
                value: u,
                label: u,
              })),
              ...(allowCustom ? [{ value: '__custom__', label: 'OTHER (TYPE CUSTOM)...' }] : []),
            ]}
          />
        )}
      </div>
    </div>
  );
}
