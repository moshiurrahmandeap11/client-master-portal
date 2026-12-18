'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  FileText,
  Printer,
  CheckCircle2,
  Copy,
  Sparkles,
  Building2,
  GraduationCap,
  Briefcase,
  Award,
  MapPin,
  Phone,
  Mail,
  User,
  Check,
  RefreshCw,
  ArrowRight,
  Edit3,
  Eye,
  Plus,
  Trash2,
  Languages,
  Landmark,
  LayoutTemplate,
} from 'lucide-react';
import { useCandidateData } from '@/components/shared/CandidateDataProvider';
import { fetchWithAuth } from '@/lib/axios';
import { storage } from '@/lib/store';
import { showError, showSuccess } from '@/lib/sweetalert';
import { toBanglaNumber } from '@/lib/utils';

type CvTemplateId = 'modern' | 'classic' | 'bank' | 'minimal';
type CvLang = 'bn' | 'en';

interface CvEducationItem {
  degree: string;
  boardOrUni: string;
  majorSubject: string;
  year: string;
  result: string;
}

interface CvExperienceItem {
  designation: string;
  company: string;
  duration: string;
  responsibilities: string;
}

interface CvDraft {
  name: string;
  nameBn: string;
  headline: string;
  fatherName: string;
  motherName: string;
  phone: string;
  email: string;
  district: string;
  dob: string;
  nid: string;
  address: string;
  permanentAddress: string;
  religion: string;
  nationality: string;
  maritalStatus: string;
  careerObjective: string;
  education: CvEducationItem[];
  experiences: CvExperienceItem[];
  skills: string[];
  languages: string[];
  references: string;
}

const CV_LABELS = {
  bn: {
    cvTitle: 'জীবনবৃত্তান্ত',
    cvSubtitle: 'CURRICULUM VITAE',
    personalInfo: 'ব্যক্তিগত বিবরণ',
    fatherName: 'পিতার নাম',
    motherName: 'মাতার নাম',
    dobAge: 'জন্ম তারিখ ও বয়স',
    nid: 'জাতীয় পরিচয়পত্র (NID)',
    presentAddress: 'বর্তমান ঠিকানা',
    permanentAddress: 'স্থায়ী ঠিকানা',
    homeDistrict: 'নিজ জেলা',
    religionNationality: 'ধর্ম ও জাতীয়তা',
    maritalStatus: 'বৈবাহিক অবস্থা',
    contact: 'মোবাইল ও ইমেইল',
    skills: 'দক্ষতা ও প্রযুক্তিগত জ্ঞান',
    languages: 'ভাষাগত দক্ষতা',
    careerObjective: 'ক্যারিয়ার উদ্দেশ্য',
    education: 'শিক্ষাগত যোগ্যতা',
    experience: 'কর্মঅভিজ্ঞতা ও ইন্টার্নশিপ',
    references: 'রেফারেন্স (References)',
    declarationTitle: 'শপথ ও প্রত্যয়ন:',
    declarationText:
      'আমি এই মর্মে ঘোষণা করছি যে, উপরে বর্ণিত সমস্ত তথ্য আমার জ্ঞান ও বিশ্বাসমতে সত্য এবং সঠিক। কোনো তথ্য অসত্য বা ভুল প্রমাণিত হলে আমার বিরুদ্ধে আইনানুগ ব্যবস্থা গ্রহণ করা যাবে।',
    date: 'তারিখ',
    place: 'স্থান',
    signature: 'আবেদনকারীর স্বাক্ষর',
    digitalSignature: 'আবেদনকারীর ডিজিটাল স্বাক্ষর',
    noPhoto: 'ছবি আপলোড নেই',
    passportPhoto: 'পাসপোর্ট সাইজ ছবি',
    notMentioned: 'উল্লেখ নেই',
    notApplicable: 'প্রযোজ্য নয়',
    fresherNote: 'কোনো পূর্ব অভিজ্ঞতা যুক্ত করা হয়নি (ফ্রেশার প্রার্থী হিসেবে প্রযোজ্য)।',
    fresherShort: 'প্রযোজ্য নয় (ফ্রেশার)।',
    noEdu: 'কোনো শিক্ষাগত তথ্য প্রোফাইলে যুক্ত নেই।',
    addSkillHint: 'এডিট প্যানেল থেকে দক্ষতা যোগ করুন',
    defaultObjective:
      'একজন উদ্যমী এবং দায়িত্বশীল প্রার্থী হিসেবে বাংলাদেশের সম্মানিত সরকারি, ব্যাংক বা কর্পোরেট প্রতিষ্ঠানে সততা ও নিষ্ঠার সাথে দায়িত্ব পালন করে দেশ ও প্রতিষ্ঠানের সার্বিক অগ্রগতিতে অবদান রাখতে আগ্রহী।',
    defaultSkillsText: 'কম্পিউটার টাইপিং (বাংলা ও ইংরেজি), MS Word, MS Excel, ইন্টারনেট ও ইমেইল যোগাযোগ।',
    defaultLanguages: ['বাংলা (মাতৃভাষা)', 'ইংরেজি (পেশাদার দক্ষতা)'],
    serial: 'ক্রমিক',
    examName: 'পরীক্ষার নাম',
    subject: 'বিভাগ/বিষয়',
    boardUni: 'বোর্ড / বিশ্ববিদ্যালয়',
    passingYear: 'পাসের সন',
    result: 'ফল/জিপিএ',
    gpaLabel: 'জিপিএ/সিজিপিএ',
    defaultHeadline: 'প্রার্থী',
    bangladesh: 'বাংলাদেশ',
    ageUnit: 'বছর',
    calculatedAge: 'হিসাবকৃত বয়স',
    defaultReligion: 'ইসলাম',
    defaultNationality: 'বাংলাদেশী',
    defaultRef: 'অনুরোধ সাপেক্ষে প্রদানযোগ্য।',
  },
  en: {
    cvTitle: 'CURRICULUM VITAE',
    cvSubtitle: 'PROFESSIONAL RESUME',
    personalInfo: 'Personal Details',
    fatherName: "Father's Name",
    motherName: "Mother's Name",
    dobAge: 'Date of Birth & Age',
    nid: 'National ID (NID)',
    presentAddress: 'Present Address',
    permanentAddress: 'Permanent Address',
    homeDistrict: 'Home District',
    religionNationality: 'Religion & Nationality',
    maritalStatus: 'Marital Status',
    contact: 'Phone & Email',
    skills: 'Skills & Competencies',
    languages: 'Language Proficiency',
    careerObjective: 'Career Objective',
    education: 'Educational Qualifications',
    experience: 'Work Experience & Internship',
    references: 'References',
    declarationTitle: 'Declaration:',
    declarationText:
      'I hereby declare that all the information stated above is true and accurate to the best of my knowledge and belief. If any information is found false, I shall be liable to appropriate legal action.',
    date: 'Date',
    place: 'Place',
    signature: 'Signature of Applicant',
    digitalSignature: 'Digital Signature',
    noPhoto: 'No Photo',
    passportPhoto: 'Passport Photo',
    notMentioned: 'Not Specified',
    notApplicable: 'N/A',
    fresherNote: 'No prior work experience added (Applicable as a Fresher).',
    fresherShort: 'N/A (Fresher).',
    noEdu: 'No educational qualifications added yet.',
    addSkillHint: 'Add skills from the editor panel',
    defaultObjective:
      'To build a challenging career in a reputable government, banking, or corporate organization in Bangladesh where I can utilize my academic knowledge, analytical skills, and dedication for organizational growth.',
    defaultSkillsText: 'Computer Literacy (MS Word, Excel, PowerPoint), Bangla & English Typing, Email Communication.',
    defaultLanguages: ['Bangla (Native)', 'English (Professional)'],
    serial: 'SL',
    examName: 'Degree / Exam',
    subject: 'Group / Major',
    boardUni: 'Board / University',
    passingYear: 'Year',
    result: 'Result / GPA',
    gpaLabel: 'GPA/CGPA',
    defaultHeadline: 'Candidate',
    bangladesh: 'Bangladesh',
    ageUnit: 'Years',
    calculatedAge: 'Age',
    defaultReligion: 'Islam',
    defaultNationality: 'Bangladeshi',
    defaultRef: 'Available upon request.',
  },
} as const;

function buildDraftFromProfile(src: any): CvDraft {
  const rawEdu = Array.isArray(src?.education)
    ? src.education
    : Array.isArray(src?.educations)
      ? src.educations
      : [];
  const rawExp = Array.isArray(src?.experiences)
    ? src.experiences
    : Array.isArray(src?.experience)
      ? src.experience
      : [];
  const rawSkills = Array.isArray(src?.skills) ? src.skills : [];
  const rawLangs = Array.isArray(src?.languages) ? src.languages : [];

  return {
    name: src?.name || '',
    nameBn: src?.nameBn || '',
    headline: src?.careerPreferences?.cvHeadline || src?.currentPosition || rawEdu?.[0]?.degree || '',
    fatherName: src?.fatherName || '',
    motherName: src?.motherName || '',
    phone: src?.phone || '',
    email: src?.email || '',
    district: src?.district || '',
    dob: src?.dateOfBirth || src?.dob || '',
    nid: src?.nid || '',
    address: src?.address || '',
    permanentAddress: src?.permanentAddress || '',
    religion: src?.religion || '',
    nationality: src?.nationality || '',
    maritalStatus: src?.maritalStatus || '',
    careerObjective:
      src?.summary ||
      src?.professionalSummary ||
      src?.careerObjective ||
      src?.about ||
      src?.careerPreferences?.careerObjective ||
      src?.careerPreferences?.objective ||
      '',
    education: rawEdu.map((e: any) => ({
      degree: e?.degree || e?.degreeName || e?.level || '',
      boardOrUni: e?.boardOrUni || e?.board || e?.university || e?.institution || '',
      majorSubject: e?.majorSubject || e?.subject || e?.group || '',
      year: String(e?.year || e?.passingYear || ''),
      result: String(e?.result || e?.gpa || ''),
    })),
    experiences: rawExp.map((exp: any) => ({
      designation: exp?.designation || exp?.title || '',
      company: exp?.company || exp?.organization || '',
      duration:
        exp?.duration ||
        (exp?.startDate ? `${exp.startDate} - ${exp.endDate || 'Present'}` : ''),
      responsibilities: exp?.responsibilities || exp?.description || '',
    })),
    skills: rawSkills
      .map((s: any) => (typeof s === 'string' ? s : s?.name || s?.skillName || ''))
      .filter(Boolean),
    languages: rawLangs
      .map((l: any) => (typeof l === 'string' ? l : l?.name || l?.language || ''))
      .filter(Boolean),
    references: src?.careerPreferences?.cvReferences || '',
  };
}

export default function CvBuilderPage() {
  const { profile, documents, loading, refresh } = useCandidateData();
  const [cvProfile, setCvProfile] = useState<any>(null);
  const [template, setTemplate] = useState<CvTemplateId>('modern');
  const [lang, setLang] = useState<CvLang>('bn');
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<CvDraft>(() => buildDraftFromProfile(null));
  const [draftInitialized, setDraftInitialized] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [newLang, setNewLang] = useState('');
  const [copied, setCopied] = useState(false);
  const [isSavingCv, setIsSavingCv] = useState(false);
  const [cvSavedMsg, setCvSavedMsg] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [signatureError, setSignatureError] = useState(false);

  useEffect(() => {
    let active = true;
    fetchWithAuth('/api/cv', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const loaded = data?.cv || data?.data;
        if (loaded && typeof loaded === 'object') {
          setCvProfile(loaded);
          if (!isEditing) {
            setDraft(buildDraftFromProfile(loaded));
            setDraftInitialized(true);
          }
          const tpl = loaded?.careerPreferences?.cvTemplate;
          if (tpl === 'modern' || tpl === 'classic' || tpl === 'bank' || tpl === 'minimal') {
            setTemplate(tpl);
          }
          const savedLang = loaded?.careerPreferences?.cvLanguage;
          if (savedLang === 'bn' || savedLang === 'en') {
            setLang(savedLang);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const effectiveProfile = cvProfile || profile;

  useEffect(() => {
    if (effectiveProfile && !draftInitialized) {
      setDraft(buildDraftFromProfile(effectiveProfile));
      setDraftInitialized(true);
    }
  }, [effectiveProfile, draftInitialized]);

  const photoUrl = effectiveProfile?.photoUrl || documents.find((d) => d.type === 'photo')?.fileUrl;
  const signatureUrl =
    effectiveProfile?.signatureUrl || documents.find((d) => d.type === 'signature')?.fileUrl;

  useEffect(() => {
    setPhotoError(false);
  }, [photoUrl]);
  useEffect(() => {
    setSignatureError(false);
  }, [signatureUrl]);

  const t = CV_LABELS[lang];
  const formatNum = (val: string | number) =>
    lang === 'bn' ? toBanglaNumber(String(val)) : String(val);

  const calculateAge = useMemo(() => {
    if (!draft.dob) return '';
    const birthDate = new Date(draft.dob);
    if (Number.isNaN(birthDate.getTime()) || birthDate.getFullYear() <= 1950) return '';
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? `${formatNum(age)} ${t.ageUnit}` : '';
  }, [draft.dob, lang, t.ageUnit]);

  const formatMaritalStatus = (status?: string) => {
    const normalized = (status || '').trim().toLowerCase();
    if (lang === 'en') {
      if (!normalized || normalized === 'single' || normalized === 'unmarried' || status === 'অবিবাহিত')
        return 'Single';
      if (normalized === 'married' || status === 'বিবাহিত') return 'Married';
      if (normalized === 'divorced' || status === 'তালাকপ্রাপ্ত') return 'Divorced';
      if (normalized === 'widowed' || status === 'বিধবা/বিপত্নীক') return 'Widowed';
      return status || 'Single';
    }
    if (!normalized || normalized === 'single' || normalized === 'unmarried') return 'অবিবাহিত';
    if (normalized === 'married') return 'বিবাহিত';
    if (normalized === 'divorced') return 'তালাকপ্রাপ্ত';
    if (normalized === 'widowed') return 'বিধবা/বিপত্নীক';
    return status || 'অবিবাহিত';
  };

  const displayName =
    lang === 'bn' ? draft.nameBn || draft.name : draft.name || draft.nameBn;
  const secondaryName =
    lang === 'bn' &&
    draft.name &&
    draft.nameBn &&
    draft.name.trim().toLowerCase() !== draft.nameBn.trim().toLowerCase()
      ? draft.name
      : lang === 'en' &&
          draft.nameBn &&
          draft.name &&
          draft.name.trim().toLowerCase() !== draft.nameBn.trim().toLowerCase()
        ? draft.nameBn
        : '';

  const handlePrint = () => {
    window.print();
  };

  const handleResetFromProfile = () => {
    if (!profile) return;
    setDraft(buildDraftFromProfile(profile));
    showSuccess('প্রোফাইলের তথ্য সিভিতে পুনরায় লোড করা হয়েছে।');
  };

  const handleSaveCv = async () => {
    if (!effectiveProfile || isSavingCv) return;
    setIsSavingCv(true);
    setCvSavedMsg(null);
    try {
      const payload = {
        name: draft.name,
        nameBn: draft.nameBn,
        fatherName: draft.fatherName,
        motherName: draft.motherName,
        phone: draft.phone,
        email: draft.email,
        district: draft.district,
        dob: draft.dob,
        nid: draft.nid,
        address: draft.address,
        permanentAddress: draft.permanentAddress,
        religion: draft.religion,
        nationality: draft.nationality,
        maritalStatus: draft.maritalStatus,
        summary: draft.careerObjective,
        professionalSummary: draft.careerObjective,
        careerObjective: draft.careerObjective,
        education: draft.education,
        experiences: draft.experiences,
        skills: draft.skills,
        languages: draft.languages,
        careerPreferences: {
          ...(effectiveProfile?.careerPreferences || {}),
          cvTemplate: template,
          cvLanguage: lang,
          cvHeadline: draft.headline,
          cvReferences: draft.references,
          cvUpdatedAt: new Date().toISOString(),
        },
      };

      const res = await fetchWithAuth('/api/cv', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'সিভি সংরক্ষণ ব্যর্থ হয়েছে।');
      }
      const updated = data.cv || data.data;
      if (updated) {
        setCvProfile(updated);
        storage.updateUser(updated);
        window.dispatchEvent(new Event('cs_user_changed'));
      }
      await refresh();
      setCvSavedMsg(data.message || 'সিভি তথ্য সফলভাবে সংরক্ষিত ও প্রোফাইলের সাথে সিঙ্ক হয়েছে।');
      showSuccess('সিভি তথ্য সফলভাবে সংরক্ষিত হয়েছে।');
      setTimeout(() => setCvSavedMsg(null), 4000);
    } catch (err: any) {
      showError(err?.message || 'সিভি সংরক্ষণে সমস্যা হয়েছে।');
    } finally {
      setIsSavingCv(false);
    }
  };

  const handleCopyText = () => {
    const lines = [
      `${t.cvTitle} (${t.cvSubtitle})`,
      `---------------------------------`,
      `${lang === 'bn' ? 'নাম' : 'Name'}: ${displayName}${secondaryName ? ` (${secondaryName})` : ''}`,
      `${t.fatherName}: ${draft.fatherName || t.notMentioned}`,
      `${t.motherName}: ${draft.motherName || t.notMentioned}`,
      `${t.contact}: ${[draft.phone, draft.email].filter(Boolean).join(' | ') || t.notMentioned}`,
      `${t.homeDistrict}: ${draft.district || t.notMentioned}`,
      `${t.dobAge}: ${draft.dob ? `${draft.dob}${calculateAge ? ` (${calculateAge})` : ''}` : t.notMentioned}`,
      `${t.nid}: ${draft.nid || t.notApplicable}`,
      `${t.presentAddress}: ${draft.address || draft.permanentAddress || t.notMentioned}`,
      `${t.permanentAddress}: ${draft.permanentAddress || draft.address || t.notMentioned}`,
      ``,
      `${t.careerObjective}:`,
      draft.careerObjective || t.defaultObjective,
      ``,
      `${t.education}:`,
      ...(draft.education.length > 0
        ? draft.education.map(
            (e, i) =>
              `${i + 1}. ${e.degree} - ${e.boardOrUni} (${e.year}) | ${t.result}: ${e.result} | ${t.subject}: ${e.majorSubject || '-'}`,
          )
        : [t.noEdu]),
      ``,
      `${t.experience}:`,
      ...(draft.experiences.length > 0
        ? draft.experiences.map(
            (exp, i) =>
              `${i + 1}. ${exp.designation} - ${exp.company} (${exp.duration})`,
          )
        : [t.fresherShort]),
      ``,
      `${t.skills}:`,
      draft.skills.length > 0 ? draft.skills.join(', ') : t.defaultSkillsText,
    ];

    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const updateField = <K extends keyof CvDraft>(key: K, value: CvDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const addEducationRow = () => {
    setDraft((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        { degree: '', boardOrUni: '', majorSubject: '', year: '', result: '' },
      ],
    }));
  };

  const updateEducationRow = (idx: number, field: keyof CvEducationItem, val: string) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const removeEducationRow = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== idx),
    }));
  };

  const addExperienceRow = () => {
    setDraft((prev) => ({
      ...prev,
      experiences: [
        ...prev.experiences,
        { designation: '', company: '', duration: '', responsibilities: '' },
      ],
    }));
  };

  const updateExperienceRow = (idx: number, field: keyof CvExperienceItem, val: string) => {
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const removeExperienceRow = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((_, i) => i !== idx),
    }));
  };

  const addSkillTag = () => {
    const clean = newSkill.trim();
    if (!clean) return;
    if (!draft.skills.includes(clean)) {
      updateField('skills', [...draft.skills, clean]);
    }
    setNewSkill('');
  };

  const addLangTag = () => {
    const clean = newLang.trim();
    if (!clean) return;
    if (!draft.languages.includes(clean)) {
      updateField('languages', [...draft.languages, clean]);
    }
    setNewLang('');
  };

  if (loading && !effectiveProfile) {
    return (
      <div className="p-16 text-center text-xs font-bold text-slate-500 bg-white rounded-3xl border border-slate-200 space-y-3">
        <div className="w-10 h-10 border-3 border-slate-300 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-sm font-bold text-slate-700">সিভি তথ্য স্বয়ংক্রিয়ভাবে প্রস্তুত হচ্ছে...</p>
        <p className="text-slate-400">ভল্ট এবং প্রোফাইল থেকে তথ্যাদি সিঙ্ক করা হচ্ছে</p>
      </div>
    );
  }

  if (!effectiveProfile) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4 max-w-xl mx-auto">
        <FileText className="w-12 h-12 text-slate-400 mx-auto" />
        <h3 className="text-base font-bold text-slate-800">প্রোফাইল তথ্য পাওয়া যায়নি</h3>
        <p className="text-xs text-slate-500">সিভি তৈরির পূর্বে অনুগ্রহ করে প্রোফাইল হালনাগাদ করুন।</p>
        <Link
          href="/dashboard/profile"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
        >
          <span>প্রোফাইল তৈরি করুন</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  const todayFormatted =
    lang === 'bn'
      ? new Date().toLocaleDateString('bn-BD')
      : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const languagesToShow =
    draft.languages.length > 0 ? draft.languages : [...t.defaultLanguages];
  const skillsToShow = draft.skills;
  const resolvedObjective = draft.careerObjective || t.defaultObjective;
  const resolvedPresentAddress =
    draft.address ||
    draft.permanentAddress ||
    (draft.district ? `${draft.district}, ${t.bangladesh}` : t.notMentioned);
  const resolvedPermanentAddress =
    draft.permanentAddress ||
    draft.address ||
    (draft.district ? `${draft.district}, ${t.bangladesh}` : t.notMentioned);

  return (
    <div className="space-y-5 w-full pb-16" data-testid="cv-builder-page">
      {/* Top Header & Cleanly Grouped Controls (Hidden on Print) */}
      <div className="no-print bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 text-slate-800 rounded-full text-[11px] font-bold border border-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>বাংলাদেশ স্ট্যান্ডার্ড স্মার্ট সিভি জেনারেটর</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-6 h-6 text-emerald-700" />
              <span>স্মার্ট সিভি বিল্ডার (CV &amp; Resume)</span>
            </h1>
            <p className="text-xs text-slate-500">
              প্রোফাইলের তথ্য স্বয়ংক্রিয়ভাবে লোড হয়েছে — চাইলে এখান থেকেই বাংলা বা ইংরেজিতে এডিট ও ৪টি ফরম্যাটে ডাউনলোড করুন।
            </p>
          </div>

          {/* Language Toggle + Live Edit Toggle */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200" title="সিভির ভাষা নির্বাচন করুন">
              <span className="px-2 text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Languages className="w-3.5 h-3.5" />
                ভাষা:
              </span>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lang === 'en'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                isEditing
                  ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-xs'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              {isEditing ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
              <span>{isEditing ? 'এডিটর লুকান' : 'সিভি তথ্য এডিট করুন'}</span>
            </button>
          </div>
        </div>

        {/* Row 2: Template Selector (4 BD Templates) + Export/Save Actions */}
        <div className="pt-3 border-t border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* 4 BD CV Templates */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200">
            <button
              data-testid="template-btn-modern"
              type="button"
              onClick={() => setTemplate('modern')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                template === 'modern'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${template === 'modern' ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>মডার্ন প্রফেশনাল</span>
            </button>

            <button
              data-testid="template-btn-classic"
              type="button"
              onClick={() => setTemplate('classic')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                template === 'classic'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className={`w-3.5 h-3.5 ${template === 'classic' ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>ক্লাসিক বিডি সরকারি</span>
            </button>

            <button
              data-testid="template-btn-bank"
              type="button"
              onClick={() => setTemplate('bank')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                template === 'bank'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Landmark className={`w-3.5 h-3.5 ${template === 'bank' ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>ব্যাংক / বিসিএস / এনজিও</span>
            </button>

            <button
              data-testid="template-btn-minimal"
              type="button"
              onClick={() => setTemplate('minimal')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                template === 'minimal'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutTemplate className={`w-3.5 h-3.5 ${template === 'minimal' ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>মিনিমাল / ATS কর্পোরেট</span>
            </button>
          </div>

          {/* Separated Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/profile"
              className="px-3 py-2 border border-emerald-200 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 flex items-center gap-1.5 transition-colors"
              title="বিদ্যমান সিভি PDF আপলোড করে প্রোফাইল হালনাগাদ করুন"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>PDF সিভি ইম্পোর্ট</span>
            </Link>

            <button
              data-testid="save-cv-btn"
              type="button"
              disabled={isSavingCv}
              onClick={handleSaveCv}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              {isSavingCv ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{isSavingCv ? 'সংরক্ষণ হচ্ছে...' : 'সিভি সংরক্ষণ'}</span>
            </button>

            <button
              data-testid="copy-cv-btn"
              type="button"
              onClick={handleCopyText}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              <span>{copied ? 'কপি হয়েছে' : 'টেক্সট কপি'}</span>
            </button>

            <button
              data-testid="print-cv-btn"
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট / PDF ডাউনলোড</span>
            </button>
          </div>
        </div>
      </div>

      {/* CV Save Confirmation Banner */}
      {cvSavedMsg && (
        <div className="no-print p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{cvSavedMsg}</span>
        </div>
      )}

      {/* Live CV Editor Drawer / Panel */}
      {isEditing && (
        <div className="no-print bg-white rounded-3xl border border-amber-200 shadow-sm p-5 sm:p-6 space-y-6 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">লাইভ সিভি তথ্য এডিটর</h2>
              <p className="text-[11px] text-slate-500">
                এখানে পরিবর্তন করলে নিচের প্রিভিউ সাথে সাথে আপডেট হবে। স্থায়ীভাবে রাখতে &ldquo;সিভি সংরক্ষণ&rdquo; বাটনে ক্লিক করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFromProfile}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>প্রোফাইল থেকে রিলোড</span>
            </button>
          </div>

          {/* Personal Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">পূর্ণ নাম (English)</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">পূর্ণ নাম (বাংলা)</label>
              <input
                type="text"
                value={draft.nameBn}
                onChange={(e) => updateField('nameBn', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">পদবি / হেডলাইন (Headline)</label>
              <input
                type="text"
                value={draft.headline}
                onChange={(e) => updateField('headline', e.target.value)}
                placeholder="যেমন: B.Sc in CSE / Officer Candidate"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">পিতার নাম</label>
              <input
                type="text"
                value={draft.fatherName}
                onChange={(e) => updateField('fatherName', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">মাতার নাম</label>
              <input
                type="text"
                value={draft.motherName}
                onChange={(e) => updateField('motherName', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">মোবাইল নম্বর</label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">ইমেইল</label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">নিজ জেলা</label>
              <input
                type="text"
                value={draft.district}
                onChange={(e) => updateField('district', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">জন্ম তারিখ (YYYY-MM-DD)</label>
              <input
                type="date"
                value={draft.dob ? String(draft.dob).slice(0, 10) : ''}
                onChange={(e) => updateField('dob', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">জাতীয় পরিচয়পত্র (NID)</label>
              <input
                type="text"
                value={draft.nid}
                onChange={(e) => updateField('nid', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">ধর্ম ও জাতীয়তা</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={draft.religion}
                  onChange={(e) => updateField('religion', e.target.value)}
                  placeholder="ইসলাম"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <input
                  type="text"
                  value={draft.nationality}
                  onChange={(e) => updateField('nationality', e.target.value)}
                  placeholder="বাংলাদেশী"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">বৈবাহিক অবস্থা</label>
              <select
                value={draft.maritalStatus || 'single'}
                onChange={(e) => updateField('maritalStatus', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
              >
                <option value="single">অবিবাহিত (Single)</option>
                <option value="married">বিবাহিত (Married)</option>
                <option value="divorced">তালাকপ্রাপ্ত (Divorced)</option>
                <option value="widowed">বিধবা/বিপত্নীক (Widowed)</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">বর্তমান ঠিকানা</label>
                <input
                  type="text"
                  value={draft.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">স্থায়ী ঠিকানা</label>
                <input
                  type="text"
                  value={draft.permanentAddress}
                  onChange={(e) => updateField('permanentAddress', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Career Objective */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">ক্যারিয়ার উদ্দেশ্য (Career Objective)</label>
            <textarea
              rows={2}
              value={draft.careerObjective}
              onChange={(e) => updateField('careerObjective', e.target.value)}
              placeholder={t.defaultObjective}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
            />
          </div>

          {/* Education Editor */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">শিক্ষাগত যোগ্যতা</h3>
              <button
                type="button"
                onClick={addEducationRow}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>ডিগ্রি যোগ করুন</span>
              </button>
            </div>
            <div className="space-y-2">
              {draft.education.map((edu, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => updateEducationRow(idx, 'degree', e.target.value)}
                    placeholder="পরীক্ষা/ডিগ্রি (যেমন: HSC / B.Sc)"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    value={edu.boardOrUni}
                    onChange={(e) => updateEducationRow(idx, 'boardOrUni', e.target.value)}
                    placeholder="বোর্ড / বিশ্ববিদ্যালয়"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    value={edu.majorSubject}
                    onChange={(e) => updateEducationRow(idx, 'majorSubject', e.target.value)}
                    placeholder="বিভাগ/বিষয়"
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    value={edu.year}
                    onChange={(e) => updateEducationRow(idx, 'year', e.target.value)}
                    placeholder="সন"
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <div className="sm:col-span-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={edu.result}
                      onChange={(e) => updateEducationRow(idx, 'result', e.target.value)}
                      placeholder="জিপিএ"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeEducationRow(idx)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title="মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Experience Editor */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">কর্মঅভিজ্ঞতা</h3>
              <button
                type="button"
                onClick={addExperienceRow}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>অভিজ্ঞতা যোগ করুন</span>
              </button>
            </div>
            <div className="space-y-2">
              {draft.experiences.map((exp, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="text"
                    value={exp.designation}
                    onChange={(e) => updateExperienceRow(idx, 'designation', e.target.value)}
                    placeholder="পদবি (Designation)"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => updateExperienceRow(idx, 'company', e.target.value)}
                    placeholder="প্রতিষ্ঠান (Organization)"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    value={exp.duration}
                    onChange={(e) => updateExperienceRow(idx, 'duration', e.target.value)}
                    placeholder="সময়কাল (যেমন: 2022 - Present)"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <div className="sm:col-span-3 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={exp.responsibilities}
                      onChange={(e) => updateExperienceRow(idx, 'responsibilities', e.target.value)}
                      placeholder="দায়িত্ব (ঐচ্ছিক)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeExperienceRow(idx)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title="মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skills, Languages & References */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="block font-bold text-slate-700">দক্ষতাসমূহ (Skills)</label>
              <div className="flex flex-wrap gap-1.5">
                {draft.skills.map((sk, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold">
                    {sk}
                    <button
                      type="button"
                      onClick={() => updateField('skills', draft.skills.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkillTag())}
                  placeholder="নতুন দক্ষতা..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
                />
                <button
                  type="button"
                  onClick={addSkillTag}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                >
                  যোগ
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-700">ভাষাগত দক্ষতা (Languages)</label>
              <div className="flex flex-wrap gap-1.5">
                {draft.languages.map((lg, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold">
                    {lg}
                    <button
                      type="button"
                      onClick={() => updateField('languages', draft.languages.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newLang}
                  onChange={(e) => setNewLang(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLangTag())}
                  placeholder="যেমন: Bangla, English..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
                />
                <button
                  type="button"
                  onClick={addLangTag}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                >
                  যোগ
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-700">রেফারেন্স (References)</label>
              <textarea
                rows={3}
                value={draft.references}
                onChange={(e) => updateField('references', e.target.value)}
                placeholder={t.defaultRef}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* CV Live Document Preview Canvas */}
      <div className="printable-cv bg-white rounded-3xl border border-slate-200 shadow-lg max-w-4xl mx-auto overflow-hidden text-slate-800">
        {/* =========================================================
            TEMPLATE 1: MODERN PROFESSIONAL CORPORATE
           ========================================================= */}
        {template === 'modern' && (
          <div data-testid="cv-preview-modern" className="p-8 sm:p-12 space-y-8">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pb-6 border-b-2 border-slate-300">
              <div className="space-y-2 flex-1">
                <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-100 text-slate-800 inline-block">
                  {t.cvTitle}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {displayName}
                </h2>
                {secondaryName && (
                  <p className="text-base font-bold text-slate-600">{secondaryName}</p>
                )}
                <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {draft.headline || t.defaultHeadline} — {draft.district ? `${draft.district}, ${t.bangladesh}` : t.bangladesh}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                  {draft.phone && (
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-700" />
                      <strong>{draft.phone}</strong>
                    </span>
                  )}
                  {draft.email && (
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-700" />
                      {draft.email}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-700" />
                    {draft.district ? `${draft.district}, ${t.bangladesh}` : t.bangladesh}
                  </span>
                </div>
              </div>

              {photoUrl && !photoError ? (
                <div className="shrink-0 w-28 h-28 rounded-2xl overflow-hidden border-2 border-slate-300 p-1 bg-white shadow-md">
                  <img
                    src={photoUrl}
                    alt={displayName}
                    onError={() => setPhotoError(true)}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
              ) : (
                <div className="shrink-0 w-28 h-28 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 text-center p-2">
                  <User className="w-8 h-8 text-slate-300 mb-1" />
                  <span className="text-[10px] font-semibold">{t.noPhoto}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-6 md:border-r md:pr-6 border-slate-100 text-xs">
                <div className="space-y-2.5">
                  <h3 className="font-black text-slate-900 uppercase tracking-wider border-b pb-1 text-[11px] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>{t.personalInfo}</span>
                  </h3>
                  <div className="space-y-2 text-slate-700">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.fatherName}</span>
                      <span className="font-semibold">{draft.fatherName || t.notMentioned}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.motherName}</span>
                      <span className="font-semibold">{draft.motherName || t.notMentioned}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.dobAge}</span>
                      <span className="font-semibold">
                        {draft.dob ? `${draft.dob}${calculateAge ? ` (${calculateAge})` : ''}` : t.notMentioned}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.nid}</span>
                      <span className="font-mono font-semibold">{draft.nid || t.notApplicable}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.permanentAddress}</span>
                      <span className="font-semibold">{resolvedPermanentAddress}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.religionNationality}</span>
                      <span className="font-semibold">
                        {draft.religion || t.defaultReligion} | {draft.nationality || t.defaultNationality}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.maritalStatus}</span>
                      <span className="font-semibold">{formatMaritalStatus(draft.maritalStatus)}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-black text-slate-900 uppercase tracking-wider border-b pb-1 text-[11px] flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    <span>{t.skills}</span>
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {skillsToShow.length > 0 ? (
                      skillsToShow.map((sk, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-slate-800 font-bold text-[11px]">
                          {sk}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">{t.addSkillHint}</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-black text-slate-900 uppercase tracking-wider border-b pb-1 text-[11px]">
                    {t.languages}
                  </h3>
                  <ul className="space-y-1 text-slate-700">
                    {languagesToShow.map((lg, idx) => (
                      <li key={idx} className="font-semibold">• {lg}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="md:col-span-2 space-y-6">
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b pb-1 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-slate-800" />
                    <span>{t.careerObjective}</span>
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed text-justify bg-slate-50/60 p-3.5 rounded-2xl border border-slate-100">
                    {resolvedObjective}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b pb-1 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-slate-800" />
                    <span>{t.education}</span>
                  </h3>
                  <div className="space-y-3">
                    {draft.education.length > 0 ? (
                      draft.education.map((edu, idx) => (
                        <div key={idx} className="p-3.5 rounded-2xl border border-slate-100 bg-white shadow-2xs space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-black text-slate-900">{edu.degree}</span>
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200">
                              {t.gpaLabel}: {edu.result}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-600">{edu.boardOrUni}</p>
                          <div className="flex items-center gap-4 text-[11px] text-slate-400 font-medium">
                            <span>{t.subject}: {edu.majorSubject || '-'}</span>
                            <span>•</span>
                            <span>{t.passingYear}: {formatNum(edu.year)}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic">{t.noEdu}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b pb-1 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-slate-800" />
                    <span>{t.experience}</span>
                  </h3>
                  {draft.experiences.length > 0 ? (
                    <div className="space-y-3">
                      {draft.experiences.map((exp, idx) => (
                        <div key={idx} className="p-3.5 rounded-2xl border border-slate-100 bg-white space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{exp.designation}</span>
                            <span className="text-[11px] font-semibold text-slate-500">{exp.duration}</span>
                          </div>
                          <p className="text-xs text-slate-800 font-semibold">{exp.company}</p>
                          {exp.responsibilities && (
                            <p className="text-[11px] text-slate-600 leading-relaxed mt-1">{exp.responsibilities}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200">
                      {t.fresherNote}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-end justify-between gap-4">
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <p>{t.date}: {todayFormatted}</p>
                    <p>{t.place}: {draft.district ? `${draft.district}, ${t.bangladesh}` : t.bangladesh}</p>
                  </div>

                  <div className="text-center space-y-1">
                    {signatureUrl && !signatureError ? (
                      <div className="w-32 h-10 mx-auto">
                        <img src={signatureUrl} alt="Signature" onError={() => setSignatureError(true)} className="h-full object-contain mx-auto" />
                      </div>
                    ) : (
                      <div className="h-8 border-b border-dashed border-slate-400 w-32 mx-auto"></div>
                    )}
                    <span className="text-xs font-bold text-slate-900 block">({displayName})</span>
                    <span className="text-[10px] text-slate-400 block">{t.digitalSignature}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TEMPLATE 2: CLASSIC BANGLADESH GOVT STANDARD
           ========================================================= */}
        {template === 'classic' && (
          <div data-testid="cv-preview-classic" className="p-8 sm:p-12 space-y-6 font-serif">
            <div className="relative text-center border-b-2 border-slate-900 pb-4">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-wide uppercase">
                {t.cvTitle}
              </h2>
              <p className="text-sm font-bold text-slate-700 tracking-widest uppercase">
                ({t.cvSubtitle})
              </p>

              <div className="sm:absolute sm:right-0 sm:top-0 mx-auto mt-3 sm:mt-0 w-24 h-28 border-2 border-slate-800 p-0.5 bg-white text-center flex items-center justify-center">
                {photoUrl && !photoError ? (
                  <img src={photoUrl} alt={displayName} onError={() => setPhotoError(true)} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[10px] text-slate-400 font-sans">{t.passportPhoto}</span>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-slate-900 leading-relaxed pt-2">
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(1)}. {lang === 'bn' ? 'প্রার্থীর নাম' : 'Full Name'}:</span>
                <span className="col-span-7 sm:col-span-8 font-semibold">
                  {displayName} {secondaryName ? `(${secondaryName})` : ''}
                </span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(2)}. {t.fatherName}:</span>
                <span className="col-span-7 sm:col-span-8">{draft.fatherName || t.notMentioned}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(3)}. {t.motherName}:</span>
                <span className="col-span-7 sm:col-span-8">{draft.motherName || t.notMentioned}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(4)}. {t.presentAddress}:</span>
                <span className="col-span-7 sm:col-span-8">{resolvedPresentAddress}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(5)}. {t.permanentAddress}:</span>
                <span className="col-span-7 sm:col-span-8">{resolvedPermanentAddress}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(6)}. {t.homeDistrict}:</span>
                <span className="col-span-7 sm:col-span-8 font-bold">{draft.district || t.notMentioned}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(7)}. {t.dobAge}:</span>
                <span className="col-span-7 sm:col-span-8">
                  {draft.dob ? `${draft.dob}${calculateAge ? ` (${t.calculatedAge}: ${calculateAge})` : ''}` : t.notMentioned}
                </span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(8)}. {t.religionNationality}:</span>
                <span className="col-span-7 sm:col-span-8">{draft.nationality || t.defaultNationality} | {draft.religion || t.defaultReligion}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(9)}. {t.maritalStatus}:</span>
                <span className="col-span-7 sm:col-span-8">{formatMaritalStatus(draft.maritalStatus)}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(10)}. {t.nid}:</span>
                <span className="col-span-7 sm:col-span-8 font-mono font-bold">{draft.nid || t.notApplicable}</span>
              </div>
              <div className="grid grid-cols-12 gap-2 py-0.5">
                <span className="col-span-5 sm:col-span-4 font-bold">{formatNum(11)}. {t.contact}:</span>
                <span className="col-span-7 sm:col-span-8">{[draft.phone, draft.email].filter(Boolean).join(' | ') || t.notMentioned}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 uppercase">
                {formatNum(12)}. {t.education}:
              </h3>
              <div className="overflow-x-auto border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-800 text-slate-900 font-bold">
                      <th className="p-2 border-r border-slate-800 w-12 text-center">{t.serial}</th>
                      <th className="p-2 border-r border-slate-800">{t.examName}</th>
                      <th className="p-2 border-r border-slate-800">{t.subject}</th>
                      <th className="p-2 border-r border-slate-800">{t.boardUni}</th>
                      <th className="p-2 border-r border-slate-800 w-20 text-center">{t.passingYear}</th>
                      <th className="p-2 w-28 text-center">{t.result}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.education.length > 0 ? (
                      draft.education.map((edu, idx) => (
                        <tr key={idx} className="border-b border-slate-300">
                          <td className="p-2 border-r border-slate-800 text-center font-bold">{formatNum(idx + 1)}</td>
                          <td className="p-2 border-r border-slate-800 font-semibold">{edu.degree}</td>
                          <td className="p-2 border-r border-slate-800">{edu.majorSubject || '-'}</td>
                          <td className="p-2 border-r border-slate-800">{edu.boardOrUni}</td>
                          <td className="p-2 border-r border-slate-800 text-center font-mono">{formatNum(edu.year)}</td>
                          <td className="p-2 text-center font-mono font-bold">{edu.result}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-3 text-center text-slate-400 italic">{t.noEdu}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 uppercase">
                {formatNum(13)}. {t.experience}:
              </h3>
              <div className="text-xs text-slate-800 pl-4 space-y-1">
                {draft.experiences.length > 0 ? (
                  draft.experiences.map((exp, idx) => (
                    <div key={idx}>
                      • <strong>{exp.designation}</strong>, {exp.company} ({exp.duration})
                    </div>
                  ))
                ) : (
                  <p className="italic text-slate-500">{t.fresherShort}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 uppercase">
                {formatNum(14)}. {t.skills}:
              </h3>
              <p className="text-xs text-slate-800 pl-4 leading-relaxed">
                {skillsToShow.length > 0 ? skillsToShow.join(', ') : t.defaultSkillsText}
              </p>
            </div>

            <div className="pt-6 space-y-6">
              <p className="text-xs text-slate-800 leading-relaxed text-justify">
                <strong>{t.declarationTitle}</strong> {t.declarationText}
              </p>

              <div className="flex items-end justify-between pt-4">
                <div className="text-xs text-slate-700 space-y-1">
                  <p>{t.date}: {todayFormatted}</p>
                  <p>{t.place}: {draft.district || t.bangladesh}</p>
                </div>

                <div className="text-center space-y-1">
                  {signatureUrl && !signatureError ? (
                    <div className="w-32 h-10 mx-auto">
                      <img src={signatureUrl} alt="Signature" onError={() => setSignatureError(true)} className="h-full object-contain mx-auto" />
                    </div>
                  ) : (
                    <div className="h-8 border-b border-dotted border-slate-600 w-32 mx-auto"></div>
                  )}
                  <span className="text-xs font-bold text-slate-900 block">({displayName})</span>
                  <span className="text-[10px] text-slate-600 block">{t.signature}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TEMPLATE 3: EXECUTIVE / BANK / BCS / NGO STANDARD
           ========================================================= */}
        {template === 'bank' && (
          <div data-testid="cv-preview-bank" className="font-sans">
            {/* Dark Emerald Executive Header */}
            <div className="bg-emerald-900 text-white p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                  {t.cvTitle} • {draft.headline || t.defaultHeadline}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{displayName}</h2>
                {secondaryName && <p className="text-sm font-semibold text-emerald-100">{secondaryName}</p>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-emerald-100 pt-1">
                  {draft.phone && <span>📞 {draft.phone}</span>}
                  {draft.email && <span>✉️ {draft.email}</span>}
                  <span>📍 {draft.district ? `${draft.district}, ${t.bangladesh}` : t.bangladesh}</span>
                </div>
              </div>
              {photoUrl && !photoError ? (
                <div className="w-24 h-28 rounded-xl overflow-hidden border-2 border-emerald-300 bg-white shrink-0">
                  <img src={photoUrl} alt={displayName} onError={() => setPhotoError(true)} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-24 h-28 rounded-xl border-2 border-dashed border-emerald-400/60 flex items-center justify-center text-[10px] text-emerald-200 shrink-0">
                  {t.passportPhoto}
                </div>
              )}
            </div>

            <div className="p-8 sm:p-10 space-y-6 text-xs">
              <div className="space-y-1.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 border-b-2 border-emerald-800 pb-1">
                  {t.careerObjective}
                </h3>
                <p className="text-slate-700 leading-relaxed text-justify pt-1">{resolvedObjective}</p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 border-b-2 border-emerald-800 pb-1">
                  {t.education}
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-emerald-50 text-emerald-950 font-bold border-b border-slate-200">
                        <th className="p-2.5">{t.examName}</th>
                        <th className="p-2.5">{t.subject}</th>
                        <th className="p-2.5">{t.boardUni}</th>
                        <th className="p-2.5 text-center">{t.passingYear}</th>
                        <th className="p-2.5 text-center">{t.result}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {draft.education.length > 0 ? (
                        draft.education.map((edu, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-bold text-slate-900">{edu.degree}</td>
                            <td className="p-2.5 text-slate-700">{edu.majorSubject || '-'}</td>
                            <td className="p-2.5 text-slate-700">{edu.boardOrUni}</td>
                            <td className="p-2.5 text-center font-mono">{formatNum(edu.year)}</td>
                            <td className="p-2.5 text-center font-mono font-bold text-emerald-800">{edu.result}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="p-3 text-center text-slate-400 italic">{t.noEdu}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 border-b-2 border-emerald-800 pb-1">
                    {t.experience}
                  </h3>
                  {draft.experiences.length > 0 ? (
                    <div className="space-y-2.5">
                      {draft.experiences.map((exp, idx) => (
                        <div key={idx} className="border-l-2 border-emerald-600 pl-3 space-y-0.5">
                          <div className="font-bold text-slate-900">{exp.designation}</div>
                          <div className="text-slate-600 font-semibold">{exp.company} • {exp.duration}</div>
                          {exp.responsibilities && <p className="text-slate-500">{exp.responsibilities}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500 italic">{t.fresherNote}</p>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 border-b-2 border-emerald-800 pb-1">
                      {t.skills}
                    </h3>
                    <p className="text-slate-700 leading-relaxed">
                      {skillsToShow.length > 0 ? skillsToShow.join(' • ') : t.defaultSkillsText}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 border-b-2 border-emerald-800 pb-1">
                      {t.languages}
                    </h3>
                    <p className="text-slate-700">{languagesToShow.join(' • ')}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 border-b-2 border-emerald-800 pb-1">
                  {t.personalInfo}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-slate-700">
                  <div><strong>{t.fatherName}:</strong> {draft.fatherName || t.notMentioned}</div>
                  <div><strong>{t.motherName}:</strong> {draft.motherName || t.notMentioned}</div>
                  <div><strong>{t.dobAge}:</strong> {draft.dob ? `${draft.dob}${calculateAge ? ` (${calculateAge})` : ''}` : t.notMentioned}</div>
                  <div><strong>{t.nid}:</strong> <span className="font-mono">{draft.nid || t.notApplicable}</span></div>
                  <div><strong>{t.maritalStatus}:</strong> {formatMaritalStatus(draft.maritalStatus)}</div>
                  <div><strong>{t.religionNationality}:</strong> {draft.religion || t.defaultReligion} / {draft.nationality || t.defaultNationality}</div>
                  <div className="sm:col-span-2"><strong>{t.permanentAddress}:</strong> {resolvedPermanentAddress}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 border-b-2 border-emerald-800 pb-1">
                  {t.references}
                </h3>
                <p className="text-slate-700">{draft.references || t.defaultRef}</p>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TEMPLATE 4: MINIMAL / ATS-FRIENDLY CORPORATE & IT
           ========================================================= */}
        {template === 'minimal' && (
          <div data-testid="cv-preview-minimal" className="p-8 sm:p-12 space-y-5 font-sans text-xs text-slate-800">
            <div className="text-center border-b border-slate-300 pb-4 space-y-1">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-950">{displayName}</h2>
              {secondaryName && <p className="text-sm font-semibold text-slate-600">{secondaryName}</p>}
              <p className="font-bold text-slate-700">{draft.headline || t.defaultHeadline}</p>
              <p className="text-[11px] text-slate-600">
                {[draft.phone, draft.email, draft.district ? `${draft.district}, ${t.bangladesh}` : t.bangladesh]
                  .filter(Boolean)
                  .join('  |  ')}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                {t.careerObjective}
              </h3>
              <p className="leading-relaxed text-slate-700 pt-1">{resolvedObjective}</p>
            </div>

            <div className="space-y-2">
              <h3 className="font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                {t.experience}
              </h3>
              {draft.experiences.length > 0 ? (
                <div className="space-y-2 pt-1">
                  {draft.experiences.map((exp, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{exp.designation} — {exp.company}</span>
                        <span className="text-slate-500">{exp.duration}</span>
                      </div>
                      {exp.responsibilities && <p className="text-slate-600 mt-0.5">{exp.responsibilities}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="italic text-slate-500 pt-1">{t.fresherNote}</p>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                {t.education}
              </h3>
              {draft.education.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  {draft.education.map((edu, idx) => (
                    <div key={idx} className="flex flex-wrap justify-between gap-2">
                      <div>
                        <strong className="text-slate-900">{edu.degree}</strong>
                        {edu.majorSubject ? ` (${edu.majorSubject})` : ''} — {edu.boardOrUni}
                      </div>
                      <div className="font-mono text-slate-700">
                        {t.gpaLabel}: <strong>{edu.result}</strong> ({formatNum(edu.year)})
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="italic text-slate-500 pt-1">{t.noEdu}</p>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                {t.skills} &amp; {t.languages}
              </h3>
              <p className="pt-1">
                <strong>{t.skills}:</strong> {skillsToShow.length > 0 ? skillsToShow.join(', ') : t.defaultSkillsText}
              </p>
              <p>
                <strong>{t.languages}:</strong> {languagesToShow.join(', ')}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                {t.personalInfo}
              </h3>
              <p className="pt-1 text-slate-700">
                {t.fatherName}: {draft.fatherName || t.notMentioned} | {t.motherName}: {draft.motherName || t.notMentioned} | {t.dobAge}: {draft.dob || t.notMentioned} | {t.nid}: {draft.nid || t.notApplicable} | {t.permanentAddress}: {resolvedPermanentAddress}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
