export const GENDER_OPTIONS = [
  { value: 'male', label: 'পুরুষ (Male)' },
  { value: 'female', label: 'নারী (Female)' },
] as const;

export const MARITAL_STATUS_OPTIONS = [
  { value: 'single', label: 'অবিবাহিত (Single)' },
  { value: 'married', label: 'বিবাহিত (Married)' },
  { value: 'other', label: 'অন্যান্য (Other)' },
] as const;

export const RELIGION_OPTIONS = [
  { value: 'ইসলাম', label: 'ইসলাম (Islam)' },
  { value: 'হিন্দু', label: 'হিন্দু (Hinduism)' },
  { value: 'বৌদ্ধ', label: 'বৌদ্ধ (Buddhism)' },
  { value: 'খ্রিস্টান', label: 'খ্রিস্টান (Christianity)' },
  { value: 'অন্যান্য', label: 'অন্যান্য (Other)' },
] as const;

export const CANDIDATE_QUOTA_OPTIONS = [
  { value: 'none', label: 'সাধারণ / কোটা নেই (General / None)' },
  { value: 'freedom_fighter', label: 'মুক্তিযোদ্ধা / শহীদ মুক্তিযোদ্ধার সন্তান (FF Quota)' },
  { value: 'disabled', label: 'শারীরিক প্রতিবন্ধী (Physically Disabled)' },
  { value: 'tribal', label: 'ক্ষুদ্র নৃ-গোষ্ঠী (Ethnic Minority)' },
  { value: 'ansar_vdp', label: 'আনসার ও ভিডিপি (Ansar-VDP)' },
  { value: 'departmental', label: 'বিভাগীয় প্রার্থী (Departmental Candidate)' },
  { value: 'other', label: 'অন্যান্য বিশেষ কোটা (Other)' },
] as const;

export const QUOTA_SELECT_OPTIONS = [
  { value: 'none', label: 'সাধারণ প্রার্থী (কোনো কোটা প্রযোজ্য নয়)' },
  { value: 'freedom_fighter', label: 'বীর মুক্তিযোদ্ধা / শহীদ মুক্তিযোদ্ধার সন্তান কোটা' },
  { value: 'disabled', label: 'শারীরিক প্রতিবন্ধী প্রার্থী কোটা' },
  { value: 'tribal', label: 'ক্ষুদ্র নৃ-গোষ্ঠী / আদিবাসী কোটা' },
  { value: 'ansar', label: 'আনসার ও গ্রাম প্রতিরক্ষা বাহিনী (Ansar & VDP) কোটা' },
  { value: 'orphan', label: 'এতিম ও সমাজসেবা অধিদপ্তর নিবন্ধিত নিবাসী কোটা' },
  { value: 'departmental', label: 'বিভাগীয় প্রার্থী কোটা (Departmental Quota — ৩৫ বছর)' },
  { value: 'ward', label: 'পোষ্য কোটা (Ward Quota)' },
  { value: 'other', label: 'অন্যান্য / কাস্টম কোটা (Custom Quota)' },
];

export const QUOTA_SHORT_LABELS: Record<string, string> = {
  freedom_fighter: 'মুক্তিযোদ্ধা কোটা',
  disabled: 'প্রতিবন্ধী কোটা',
  tribal: 'ক্ষুদ্র নৃগোষ্ঠী কোটা',
  ethnic_minority: 'ক্ষুদ্র নৃগোষ্ঠী কোটা',
  ansar: 'আনসার ও ভিডিপি কোটা',
  ansar_vdp: 'আনসার ও ভিডিপি কোটা',
  orphan: 'এতিম / নিবাসী কোটা',
  departmental: 'বিভাগীয় প্রার্থী কোটা',
  ward: 'পোষ্য কোটা',
  none: 'সাধারণ',
};

export const QUOTA_DETAILED_LABELS: Record<string, string> = {
  freedom_fighter: 'মুক্তিযোদ্ধা কোটা (বয়সসীমা ৩২ বছর পর্যন্ত)',
  disabled: 'প্রতিবন্ধী কোটা (বয়সসীমা ৩২ বছর পর্যন্ত)',
  tribal: 'ক্ষুদ্র নৃগোষ্ঠী কোটা',
  ethnic_minority: 'ক্ষুদ্র নৃগোষ্ঠী কোটা',
  ansar: 'আনসার ও ভিডিপি কোটা',
  ansar_vdp: 'আনসার ও ভিডিপি কোটা',
  orphan: 'এতিম / নিবাসী কোটা',
  departmental: 'বিভাগীয় প্রার্থী কোটা (বয়সসীমা ৩৫ বছর পর্যন্ত)',
  ward: 'পোষ্য কোটা',
  none: 'সাধারণ কোটা',
};

export function getQuotaLabel(quota?: string | null, detailed = false): string {
  const key = String(quota || 'none').trim().toLowerCase();
  const map = detailed ? QUOTA_DETAILED_LABELS : QUOTA_SHORT_LABELS;
  return map[key] || (detailed ? 'সাধারণ কোটা' : 'সাধারণ');
}

export const QUOTA_AGE_CHECK_OPTIONS = [
  { value: 'general', label: 'সাধারণ (১৮-৩০ বছর)' },
  { value: 'freedom_fighter', label: 'মুক্তিযোদ্ধা (৩২ বছর)' },
  { value: 'disabled', label: 'প্রতিবন্ধী (৩২ বছর)' },
] as const;

export const SKILL_PROFICIENCY_OPTIONS = [
  { value: 'BEGINNER', label: 'প্রাথমিক (Beginner)' },
  { value: 'INTERMEDIATE', label: 'মাঝারি (Intermediate)' },
  { value: 'ADVANCED', label: 'উন্নত (Advanced)' },
  { value: 'EXPERT', label: 'বিশেষজ্ঞ (Expert)' },
] as const;

export function getSkillProficiencyLabel(raw?: string | null): string {
  const key = String(raw || '').trim().toUpperCase();
  if (key === 'BEGINNER') return 'প্রাথমিক';
  if (key === 'INTERMEDIATE' || key === 'মাঝারি') return 'মাঝারি';
  if (key === 'ADVANCED') return 'উন্নত';
  if (key === 'EXPERT') return 'বিশেষজ্ঞ';
  return raw ? String(raw) : '';
}
