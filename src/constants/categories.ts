export const JOB_CATEGORY_OPTIONS = [
  { key: 'govt', labelBn: 'সরকারি চাকরি', labelEn: 'Government Jobs', href: '/government-jobs' },
  { key: 'bank', labelBn: 'ব্যাংক ও আর্থিক', labelEn: 'Bank & Finance', href: '/bank-jobs' },
  { key: 'private', labelBn: 'বেসরকারি ও কর্পোরেট', labelEn: 'Private & Corporate', href: '/private-jobs' },
  { key: 'it', labelBn: 'আইটি ও সফটওয়্যার', labelEn: 'IT & Software', href: '/it-jobs' },
  { key: 'ngo', labelBn: 'এনজিও ও উন্নয়ন', labelEn: 'NGO & Development', href: '/ngo-jobs' },
  { key: 'teacher', labelBn: 'শিক্ষক ও একাডেমিক', labelEn: 'Teaching & Academic', href: '/teacher-jobs' },
  { key: 'health', labelBn: 'চিকিৎসা ও স্বাস্থ্য', labelEn: 'Medical & Health', href: '/medical-jobs' },
  { key: 'engineer', labelBn: 'প্রকৌশল ও কারিগরি', labelEn: 'Engineering', href: '/engineering-jobs' },
  { key: 'international', labelBn: 'বিদেশি ও আন্তর্জাতিক', labelEn: 'International', href: '/international-jobs' },
] as const;

export const PAYMENT_METHOD_OPTIONS = [
  { id: 'bKash', label: 'বিকাশ (bKash)', number: '' },
  { id: 'Nagad', label: 'নগদ (Nagad)', number: '' },
  { id: 'Wallet', label: 'চাকরি সেবা ওয়ালেট', number: '' },
] as const;

export const QUOTA_OPTIONS = [
  'সাধারণ (General)',
  'মুক্তিযোদ্ধা / শহীদ মুক্তিযোদ্ধা সন্তান',
  'প্রতিবন্ধী (Physically Challenged)',
  'ক্ষুদ্র নৃ-গোষ্ঠী (Ethnic Minority)',
  'আনসার ও ভিডিপি',
  'এতিম ও শারীরিক প্রতিবন্ধী',
] as const;

export const CAREER_CATEGORY_OPTIONS = [
  { id: 'govt', label: 'সরকারি চাকরি' },
  { id: 'bank', label: 'ব্যাংক ও আর্থিক' },
  { id: 'teacher', label: 'শিক্ষক নিয়োগ' },
  { id: 'defense', label: 'প্রতিরক্ষা ও বাহিনী' },
  { id: 'railway', label: 'বাংলাদেশ রেলওয়ে' },
  { id: 'ngo', label: 'এনজিও ও উন্নয়ন' },
  { id: 'private', label: 'প্রাইভেট ও কর্পোরেট' },
  { id: 'engineer', label: 'প্রকৌশল ও কারিগরি' },
] as const;

export const CAREER_ORG_TYPE_OPTIONS = [
  { id: 'government', label: 'সরকারি প্রতিষ্ঠান' },
  { id: 'bank', label: 'ব্যাংক ও আর্থিক প্রতিষ্ঠান' },
  { id: 'autonomous', label: 'স্বায়ত্তশাসিত সংস্থা' },
  { id: 'ngo', label: 'এনজিও ও আন্তর্জাতিক সংস্থা' },
  { id: 'private_company', label: 'প্রাইভেট ও করপোরেট কোম্পানি' },
  { id: 'multinational', label: 'মাল্টিন্যাশনাল কোম্পানি' },
] as const;

export const ORG_TYPE_OPTIONS = [
  { value: 'government', label: 'সরকারি (Government)' },
  { value: 'autonomous', label: 'স্বায়ত্তশাসিত সংস্থা' },
  { value: 'bank', label: 'ব্যাংক ও আর্থিক' },
  { value: 'private', label: 'বেসরকারি / কর্পোরেট' },
  { value: 'ngo', label: 'এনজিও / আন্তর্জাতিক' },
] as const;

export const GOVT_GRADE_FILTER_OPTIONS = [
  { value: '৯ম গ্রেড', label: '৯ম গ্রেড (১ম শ্রেণি)' },
  { value: '১০ম গ্রেড', label: '১০ম গ্রেড (২য় শ্রেণি)' },
  { value: '১১তম - ১৬তম', label: '১১তম - ১৬তম গ্রেড (৩য় শ্রেণি)' },
  { value: '১৭তম - ২০তম', label: '১৭তম - ২০তম গ্রেড (৪র্থ শ্রেণি)' },
] as const;
