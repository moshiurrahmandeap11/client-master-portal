export interface EducationBoardOption {
  value: string;
  label: string;
}

export const BD_EDUCATION_BOARDS: EducationBoardOption[] = [
  { value: '', label: 'বোর্ড নির্বাচন করুন (যদি প্রযোজ্য হয়)' },
  { value: 'ঢাকা বোর্ড (Dhaka)', label: 'ঢাকা বোর্ড (Dhaka)' },
  { value: 'চট্টগ্রাম বোর্ড (Chattogram)', label: 'চট্টগ্রাম বোর্ড (Chattogram)' },
  { value: 'রাজশাহী বোর্ড (Rajshahi)', label: 'রাজশাহী বোর্ড (Rajshahi)' },
  { value: 'কুমিল্লা বোর্ড (Cumilla)', label: 'কুমিল্লা বোর্ড (Cumilla)' },
  { value: 'যশোর বোর্ড (Jashore)', label: 'যশোর বোর্ড (Jashore)' },
  { value: 'সিলেট বোর্ড (Sylhet)', label: 'সিলেট বোর্ড (Sylhet)' },
  { value: 'বরিশাল বোর্ড (Barishal)', label: 'বরিশাল বোর্ড (Barishal)' },
  { value: 'দিনাজপুর বোর্ড (Dinajpur)', label: 'দিনাজপুর বোর্ড (Dinajpur)' },
  { value: 'ময়মনসিংহ বোর্ড (Mymensingh)', label: 'ময়মনসিংহ বোর্ড (Mymensingh)' },
  { value: 'বাংলাদেশ মাদরাসা শিক্ষা বোর্ড (Madrasah)', label: 'বাংলাদেশ মাদরাসা শিক্ষা বোর্ড (Madrasah)' },
  { value: 'বাংলাদেশ কারিগরি শিক্ষা বোর্ড (Technical)', label: 'বাংলাদেশ কারিগরি শিক্ষা বোর্ড (Technical)' },
  { value: 'বাংলাদেশ উন্মুক্ত বিশ্ববিদ্যালয় (BOU)', label: 'বাংলাদেশ উন্মুক্ত বিশ্ববিদ্যালয় (BOU)' },
];

export const EDUCATION_LEVEL_FILTER_OPTIONS = [
  { value: 'এসএসসি', label: 'এসএসসি / সমমান' },
  { value: 'এইচএসসি', label: 'এইচএসসি / সমমান' },
  { value: 'স্নাতক', label: 'স্নাতক / ডিগ্রি / অনার্স' },
  { value: 'স্নাতকোত্তর', label: 'স্নাতকোত্তর / মাস্টার্স' },
  { value: 'ডিপ্লোমা', label: 'ডিপ্লোমা ইঞ্জিনিয়ারিং' },
] as const;

export const EDUCATION_LEVEL_OPTIONS = [
  { value: 'জেএসসি (JSC) / জেডিসি (JDC)', label: 'জেএসসি (JSC) / জেডিসি (JDC) / ৮ম শ্রেণি' },
  { value: 'মাধ্যমিক (SSC)', label: 'মাধ্যমিক (SSC) / দাখিল' },
  { value: 'উচ্চ মাধ্যমিক (HSC)', label: 'উচ্চ মাধ্যমিক (HSC) / আলিম' },
  { value: 'ডিপ্লোমা ইন ইঞ্জিনিয়ারিং', label: 'ডিপ্লোমা ইন ইঞ্জিনিয়ারিং / কারিগরি / মেডিকেল' },
  { value: 'ডিগ্রি (পাস কোর্স)', label: 'ডিগ্রি (পাস কোর্স) - ৩ বছর মেয়াদী' },
  { value: 'স্নাতক (অনার্স)', label: 'স্নাতক (অনার্স) / সমমান - ৪ বছর মেয়াদী' },
  { value: 'স্নাতকোত্তর (মাস্টার্স)', label: 'স্নাতকোত্তর (মাস্টার্স) / কামিল' },
  { value: 'উচ্চতর গবেষণা (এমফিল / পিএইচডি)', label: 'উচ্চতর গবেষণা (এমফিল / পিএইচডি)' },
] as const;

export const RESULT_TYPE_OPTIONS = [
  { value: 'CGPA', label: 'CGPA (আউট অফ ৪.০)' },
  { value: 'GPA', label: 'GPA (আউট অফ ৫.০)' },
  { value: 'DIVISION', label: '১ম / ২য় / ৩য় বিভাগ' },
  { value: 'CLASS', label: '১ম / ২য় শ্রেণি' },
  { value: 'PASS_FAIL', label: 'পাস / উত্তীর্ণ' },
] as const;
