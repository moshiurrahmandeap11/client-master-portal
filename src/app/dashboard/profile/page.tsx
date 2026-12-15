'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  User, 
  Zap, 
  Sliders, 
  Sparkles, 
  Building2, 
  GraduationCap, 
  Briefcase, 
  Award, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Check,
  X,
  Upload,
  RefreshCw,
  FileText,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { storage } from '@/lib/store';
import { fetchWithAuth } from '@/lib/axios';
import { useCandidateData } from '@/components/shared/CandidateDataProvider';
import { toast, showAlert, showConfirm, showSuccess, showError } from '@/lib/sweetalert';
import { toBanglaNumber } from '@/components/admin_components/dashboard/AdminDashboardOverview';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CustomSelect } from '@/components/ui/Select';
import { useUrlTab } from '@/hooks/useUrlTab';
import UsernameAvailabilityInput from '@/components/shared/UsernameAvailabilityInput';
import { CandidateProfile, EducationRecord, ExperienceRecord } from '@/types';
import { emptyCandidateProfile as mockUserProfile } from '@/data/candidateDefaults';
import { BD_DIVISIONS_EN, BD_DIVISIONS_MAP, BD_EDUCATION_BOARDS, getAllDistrictsList, getDivisionForDistrict, getDistrictsForDivision, getUpazilasForDistrict, normalizeToEnglishDistrict, normalizeToEnglishDivision } from '@/constants';

const RequiredStar = () => (
  <span className="text-rose-600 ml-0.5 font-bold" aria-hidden="true">*</span>
);

function ProfilePageContent() {
  const searchParams = useSearchParams();
  const { profile: candidateProfile, documents: candidateDocuments, refresh: refreshCandidateData } = useCandidateData();
  const [profile, setProfile] = useState<CandidateProfile>(mockUserProfile);
  const [activeTab, setActiveTab] = useUrlTab<'personal' | 'education' | 'skills' | 'experience' | 'preferences' | 'quota'>('personal', {
    validTabs: ['personal', 'education', 'skills', 'experience', 'preferences', 'quota'],
  });
  const [highlightedField, setHighlightedField] = useState<string | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [tabPillStyle, setTabPillStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const focusParam = searchParams.get('focus');
    if (tabParam && ['personal', 'education', 'skills', 'experience', 'preferences', 'quota'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
    if (focusParam) {
      setHighlightedField(focusParam);
      if (!tabParam && (focusParam === 'dob' || focusParam === 'district' || focusParam === 'nid')) {
        setActiveTab('personal');
      }
      const scrollTimer = setTimeout(() => {
        const el =
          document.getElementById(`profile-field-${focusParam}`) ||
          document.getElementById(`profile-tab-${tabParam || 'personal'}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const input = el.querySelector('input, select, button') as HTMLElement | null;
          if (input && typeof input.focus === 'function') {
            input.focus({ preventScroll: true });
          }
        }
      }, 200);
      const clearTimer = setTimeout(() => setHighlightedField(null), 3500);
      return () => {
        clearTimeout(scrollTimer);
        clearTimeout(clearTimer);
      };
    }
  }, [searchParams]);

  useEffect(() => {
    const el = tabButtonRefs.current[activeTab];
    if (el) {
      setTabPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeTab, profile.education?.length, profile.skills?.length, profile.experiences?.length]);

  // Skills state
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProficiency, setNewSkillProficiency] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'>('INTERMEDIATE');
  const [isSavingSkill, setIsSavingSkill] = useState(false);
  const [newLanguage, setNewLanguage] = useState('');
  const [isUsernameValid, setIsUsernameValid] = useState(true);

  // Experience state
  const [newExpDesignation, setNewExpDesignation] = useState('');
  const [newExpOrg, setNewExpOrg] = useState('');
  const [newExpStartDate, setNewExpStartDate] = useState('');
  const [newExpEndDate, setNewExpEndDate] = useState('');
  const [newExpIsCurrent, setNewExpIsCurrent] = useState(false);
  const [newExpResponsibilities, setNewExpResponsibilities] = useState('');
  const [isSavingExp, setIsSavingExp] = useState(false);

  // Career Preferences state
  const [prefCategories, setPrefCategories] = useState<string[]>([]);
  const [prefOrgTypes, setPrefOrgTypes] = useState<string[]>([]);
  const [prefDivisions, setPrefDivisions] = useState<string[]>([]);
  const [prefSalaryMin, setPrefSalaryMin] = useState<string>('');
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Structured Address States
  const [sameAsPresent, setSameAsPresent] = useState<boolean>(true);
  
  // Present Address Fields (Teletalk / Govt / Bank English Standard)
  const [presentCareOf, setPresentCareOf] = useState<string>('');
  const [presentVillageRoad, setPresentVillageRoad] = useState<string>('');
  const [presentDivision, setPresentDivision] = useState<string>('DHAKA');
  const [presentDistrict, setPresentDistrict] = useState<string>('DHAKA');
  const [presentThana, setPresentThana] = useState<string>('MIRPUR');
  const [presentPostOffice, setPresentPostOffice] = useState<string>('');
  const [presentPostCode, setPresentPostCode] = useState<string>('');

  // Permanent Address Fields (Teletalk / Govt / Bank English Standard)
  const [permanentCareOf, setPermanentCareOf] = useState<string>('');
  const [permanentVillageRoad, setPermanentVillageRoad] = useState<string>('');
  const [permanentDivision, setPermanentDivision] = useState<string>('DHAKA');
  const [permanentDistrict, setPermanentDistrict] = useState<string>('DHAKA');
  const [permanentThana, setPermanentThana] = useState<string>('MIRPUR');
  const [permanentPostOffice, setPermanentPostOffice] = useState<string>('');
  const [permanentPostCode, setPermanentPostCode] = useState<string>('');

  // Auto-selected Upazila / Thana Custom Input Modes
  const [homeDistrictCustomMode, setHomeDistrictCustomMode] = useState<boolean>(false);
  const [presentCustomDivisionMode, setPresentCustomDivisionMode] = useState<boolean>(false);
  const [presentCustomDistrictMode, setPresentCustomDistrictMode] = useState<boolean>(false);
  const [presentCustomThanaMode, setPresentCustomThanaMode] = useState<boolean>(false);
  const [permanentCustomDivisionMode, setPermanentCustomDivisionMode] = useState<boolean>(false);
  const [permanentCustomDistrictMode, setPermanentCustomDistrictMode] = useState<boolean>(false);
  const [permanentCustomThanaMode, setPermanentCustomThanaMode] = useState<boolean>(false);
  const [customQuotaMode, setCustomQuotaMode] = useState<boolean>(false);
  const [customQuotaTitle, setCustomQuotaTitle] = useState<string>('');
  const [quotaVaultWarning, setQuotaVaultWarning] = useState<string | null>(null);
  const [showAddSkillForm, setShowAddSkillForm] = useState<boolean>(false);
  const [showAddExpForm, setShowAddExpForm] = useState<boolean>(false);
  const [eduCustomLevelMode, setEduCustomLevelMode] = useState<boolean>(false);
  const [eduCustomBoardMode, setEduCustomBoardMode] = useState<boolean>(false);

  // Education Modal / Form State
  const [showEduModal, setShowEduModal] = useState(false);
  const [isSavingEdu, setIsSavingEdu] = useState(false);
  const [eduLevel, setEduLevel] = useState('স্নাতক (অনার্স)');
  const [eduDegree, setEduDegree] = useState('');
  const [eduBoard, setEduBoard] = useState('');
  const [eduUniversity, setEduUniversity] = useState('');
  const [eduRoll, setEduRoll] = useState('');
  const [eduReg, setEduReg] = useState('');
  const [eduYear, setEduYear] = useState('2021');
  const [eduResult, setEduResult] = useState('');

  // AI Resume / CV PDF Import States
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isDraggingResume, setIsDraggingResume] = useState<boolean>(false);
  const [isImportingResume, setIsImportingResume] = useState<boolean>(false);
  const [resumeImportSuccess, setResumeImportSuccess] = useState<string | null>(null);
  const [resumeImportError, setResumeImportError] = useState<string | null>(null);
  const [isResumeCardExpanded, setIsResumeCardExpanded] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsResumeCardExpanded(false);
    }
  }, []);

  const mapGeminiResumeToProfile = (parsed: any, currentProfile: CandidateProfile): CandidateProfile => {
    // Normalize Education
    const educations: EducationRecord[] = (parsed.educations || []).map((e: any, idx: number) => {
      let lvl = 'স্নাতক (অনার্স)';
      const rawLvl = (e.level || '').toLowerCase();
      if (rawLvl.includes('ssc') || rawLvl.includes('secondary') || rawLvl.includes('dakhil')) {
        lvl = 'মাধ্যমিক (SSC)';
      } else if (rawLvl.includes('hsc') || rawLvl.includes('higher') || rawLvl.includes('alim') || rawLvl.includes('diploma')) {
        lvl = 'উচ্চ মাধ্যমিক (HSC)';
      } else if (rawLvl.includes('master') || rawLvl.includes('post') || rawLvl.includes('mba') || rawLvl.includes('m.sc')) {
        lvl = 'স্নাতকোত্তর (মাস্টার্স)';
      }

      return {
        id: 'EDU-' + Date.now().toString(36) + '-' + idx,
        level: lvl,
        degree: e.examTitle || e.degree || (lvl === 'মাধ্যমিক (SSC)' ? 'এসএসসি' : 'এইচএসসি'),
        boardOrUni: e.boardUniversity || e.institute || 'ঢাকা',
        roll: e.rollNumber || 'N/A',
        reg: e.regNumber || 'N/A',
        year: String(e.passingYear || '2020'),
        result: e.gpaCgpa ? String(e.gpaCgpa) : 'GPA 5.00',
      };
    });

    // Normalize Experiences
    const experiences = (parsed.experiences || []).map((exp: any, idx: number) => ({
      id: 'exp_' + Date.now() + '_' + idx,
      designation: exp.designation || 'কর্মকর্তা',
      organization: exp.organization || 'প্রতিষ্ঠান',
      startDate: exp.startDate || '2022-01',
      endDate: exp.isCurrent ? '' : (exp.endDate || '2024-01'),
      isCurrent: Boolean(exp.isCurrent),
      responsibilities: exp.responsibilities || '',
    }));

    // Normalize Skills
    const skills = (parsed.skills || []).map((s: string, idx: number) => ({
      id: 'sk_' + Date.now() + '_' + idx,
      name: typeof s === 'string' ? s : (s as any).name,
      proficiency: 'INTERMEDIATE',
    }));

    return {
      ...currentProfile,
      name: parsed.name || currentProfile.name,
      nameBn: parsed.nameBn || currentProfile.nameBn || currentProfile.name,
      fatherName: parsed.fatherName || currentProfile.fatherName,
      motherName: parsed.motherName || currentProfile.motherName,
      dob: parsed.dob || currentProfile.dob,
      gender: (parsed.gender === 'female' ? 'female' : 'male') as any,
      maritalStatus: (parsed.maritalStatus === 'married' ? 'married' : 'single') as any,
      religion: parsed.religion || currentProfile.religion || 'ইসলাম (Islam)',
      nid: parsed.nid || currentProfile.nid,
      phone: parsed.phone || currentProfile.phone,
      email: parsed.email || currentProfile.email,
      district: parsed.district ? parsed.district.toUpperCase() : currentProfile.district,
      division: parsed.division ? parsed.division.toUpperCase() : currentProfile.division,
      careerObjective: parsed.careerObjective || currentProfile.careerObjective,
      education: educations.length > 0 ? educations : currentProfile.education,
      experiences: experiences.length > 0 ? experiences : currentProfile.experiences,
      skills: skills.length > 0 ? skills : currentProfile.skills,
    };
  };

  const handleImportResumePdf = async () => {
    if (!resumeFile) {
      toast.fire({ icon: 'warning', title: 'অনুগ্রহ করে একটি সিভি PDF ফাইল নির্বাচন করুন।' });
      return;
    }

    setIsImportingResume(true);
    setResumeImportError(null);
    setResumeImportSuccess(null);

    try {
      const formData = new FormData();
      formData.append('file', resumeFile);

      const res = await fetchWithAuth('/api/candidate/import-resume', {
        method: 'POST',
        body: formData,
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('সার্ভার থেকে সঠিক ফরম্যাটে উত্তর পাওয়া যায়নি।');
      }

      if (!res.ok || !data.success || !data.parsed) {
        throw new Error(data.message || data.error || 'সিভি বিশ্লেষণ করতে সমস্যা হয়েছে।');
      }

      const updated = mapGeminiResumeToProfile(data.parsed, profile);
      setProfile(updated);

      if (data.parsed.district) {
        const distUpper = data.parsed.district.toUpperCase();
        setPresentDistrict(distUpper);
        setPermanentDistrict(distUpper);
      }
      if (data.parsed.division) {
        const divUpper = data.parsed.division.toUpperCase();
        setPresentDivision(divUpper);
        setPermanentDivision(divUpper);
      }
      if (data.parsed.presentAddress) {
        setPresentVillageRoad(data.parsed.presentAddress);
      }
      if (data.parsed.permanentAddress) {
        setPermanentVillageRoad(data.parsed.permanentAddress);
      }

      await syncProfileToServer(updated);
      try {
        if (refreshCandidateData) {
          await refreshCandidateData();
        }
      } catch {}

      const eduCount = (data.parsed.educations || []).length;
      const expCount = (data.parsed.experiences || []).length;
      const skillCount = (data.parsed.skills || []).length;

      const successMsg = `সিভি সফলভাবে বিশ্লেষণ হয়েছে! ${toBanglaNumber(eduCount)}টি ডিগ্রি, ${toBanglaNumber(expCount)}টি অভিজ্ঞতা ও ${toBanglaNumber(skillCount)}টি স্কিল আপনার প্রোফাইলে যুক্ত হয়েছে।`;
      setResumeImportSuccess(successMsg);
      toast.fire({ icon: 'success', title: successMsg });
      setResumeFile(null);
    } catch (err: any) {
      const msg = err.message || 'সিভি আপলোড ব্যর্থ হয়েছে।';
      setResumeImportError(msg);
      showError(msg, 'ত্রুটি');
    } finally {
      setIsImportingResume(false);
    }
  };

  // Transliterate / Normalize Bengali Address data to English Standard
  const toEnDigits = (str: string) => str.replace(/[০-৯]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x09E6 + 0x30));

  const calculateAge = (dobString: string): string => {
    if (!dobString) return '';
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return '';
    const today = new Date();
    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    let days = today.getDate() - birthDate.getDate();
    if (days < 0) {
      months--;
      days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    return `${toBanglaNumber(years)} বছর ${toBanglaNumber(months)} মাস`;
  };

  const convertBnAddressToEn = (str: string): string => {
    if (!str) return '';
    let res = str
      .replace(/[০-৯]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x09E6 + 0x30))
      .replace(/বাড়ি|বাড়ি|বাসা/gi, 'HOUSE')
      .replace(/রোড|রাস্তা/gi, 'ROAD')
      .replace(/ফ্ল্যাট/gi, 'FLAT')
      .replace(/গ্রাম/gi, 'VILL')
      .replace(/পোস্ট|ডাকঘর/gi, 'PO')
      .replace(/থানা|উপজেলা/gi, 'THANA')
      .replace(/জেলা/gi, 'DIST');
    
    return res.trim().replace(/,\s*$/, '');
  };

  const populateAddressFromProfile = (p: CandidateProfile) => {
    const pAddr = p.presentAddressDetails || {};
    const permAddr = p.permanentAddressDetails || {};
    
    const pCareOf = (pAddr.careOf || p.fatherName || (p as any).biodata?.fatherName || '').trim();

    const pDistrict = pAddr.district || p.district || 'DHAKA';
    const normDistrict = normalizeToEnglishDistrict(pDistrict);
    const derivedDiv = getDivisionForDistrict(normDistrict);
    const normDiv = derivedDiv || normalizeToEnglishDivision(pAddr.division || p.division || 'DHAKA');
    
    // Parse raw address if structured details not yet present
    const rawAddr = p.address || '';
    const postCodeMatch = rawAddr.match(/(\d{4}|[০-৯]{4})/);
    const pCode = toEnDigits(pAddr.postCode || (postCodeMatch ? postCodeMatch[1] : ''));

    const rawVillage = pAddr.villageRoad || (rawAddr ? rawAddr.replace(/(\d{4}|[০-৯]{4})/, '').trim().replace(/,\s*$/, '') : '');
    const pVillage = rawVillage.trim();
    
    let defaultThana = pAddr.upazilaThana || '';
    if (!defaultThana) {
      const upazilas = getUpazilasForDistrict(normDistrict);
      for (const u of upazilas) {
        if (rawAddr.toLowerCase().includes(u.toLowerCase())) {
          defaultThana = u;
          break;
        }
      }
      if (!defaultThana) defaultThana = upazilas[0] || '';
    }

    const normThana = defaultThana.trim();
    const normPostOffice = (pAddr.postOffice || normThana).trim();

    setPresentCareOf(pCareOf);
    setPresentVillageRoad(pVillage);
    setPresentDivision(normDiv);
    setPresentDistrict(normDistrict);
    setPresentThana(normThana);
    setPresentPostOffice(normPostOffice);
    setPresentPostCode(pCode);

    const isSame = p.sameAsPresentAddress ?? true;
    setSameAsPresent(isSame);

    const permDist = normalizeToEnglishDistrict(permAddr.district || pDistrict);
    const permDiv = getDivisionForDistrict(permDist) || normalizeToEnglishDivision(permAddr.division || p.division || 'DHAKA');

    if (isSame) {
      setPermanentCareOf(pCareOf);
      setPermanentVillageRoad(pVillage);
      setPermanentDivision(normDiv);
      setPermanentDistrict(normDistrict);
      setPermanentThana(normThana);
      setPermanentPostOffice(normPostOffice);
      setPermanentPostCode(pCode);
    } else {
      const rawPermCare = (permAddr.careOf || pCareOf).trim();
      setPermanentCareOf(rawPermCare);

      const rawPermVillage = (permAddr.villageRoad || pVillage).trim();
      setPermanentVillageRoad(rawPermVillage);

      setPermanentDivision(permDiv);
      setPermanentDistrict(permDist);
      setPermanentThana((permAddr.upazilaThana || normThana).trim());
      setPermanentPostOffice((permAddr.postOffice || normPostOffice).trim());
      setPermanentPostCode(toEnDigits(permAddr.postCode || pCode));
    }
  };

  const populatePreferencesFromProfile = (p: any) => {
    if (!p) return;
    const prefs = p.careerPreferences;
    if (prefs && typeof prefs === 'object') {
      if (Array.isArray(prefs.preferredCategories)) setPrefCategories(prefs.preferredCategories);
      if (Array.isArray(prefs.preferredOrgTypes)) setPrefOrgTypes(prefs.preferredOrgTypes);
      if (Array.isArray(prefs.preferredDivisions)) setPrefDivisions(prefs.preferredDivisions);
      if (prefs.preferredSalaryMin !== undefined && prefs.preferredSalaryMin !== null && prefs.preferredSalaryMin !== '') {
        setPrefSalaryMin(String(prefs.preferredSalaryMin));
      }
    }
  };

  useEffect(() => {
    const local = storage.getUser();
    setProfile(local);
    if (typeof window !== 'undefined') {
      const searchTab = new URLSearchParams(window.location.search).get('tab');
      if (searchTab && ['personal', 'education', 'skills', 'experience', 'preferences', 'quota'].includes(searchTab)) {
        setActiveTab(searchTab as any);
      }
    }
    populateAddressFromProfile(local);
    populatePreferencesFromProfile(local);
    setIsLoaded(true);
  }, []);

  // Synchronize profile data from TanStack Query candidate context (zero duplicate requests!)
  useEffect(() => {
    if (candidateProfile) {
      const cleanedIncoming = Object.fromEntries(
        Object.entries(candidateProfile).map(([k, v]) => [k, v === null ? undefined : v]),
      );
      const normalized = {
        ...mockUserProfile,
        ...cleanedIncoming,
        education: Array.isArray(candidateProfile.education) ? candidateProfile.education : Array.isArray((candidateProfile as any).educations) ? (candidateProfile as any).educations : [],
        skills: Array.isArray(candidateProfile.skills) ? candidateProfile.skills : [],
        experiences: Array.isArray(candidateProfile.experiences) ? candidateProfile.experiences : [],
        documents: Array.isArray(candidateProfile.documents) ? candidateProfile.documents : [],
      };
      setProfile(normalized);
      populateAddressFromProfile(normalized);
      populatePreferencesFromProfile(normalized);
      storage.updateUser(normalized);
      setIsLoaded(true);
    }
  }, [candidateProfile]);

  // Auto-sync permanent address whenever present address changes and sameAsPresent is checked
  useEffect(() => {
    if (sameAsPresent) {
      setPermanentCareOf(presentCareOf);
      setPermanentVillageRoad(presentVillageRoad);
      setPermanentDivision(presentDivision);
      setPermanentDistrict(presentDistrict);
      setPermanentThana(presentThana);
      setPermanentPostOffice(presentPostOffice);
      setPermanentPostCode(presentPostCode);
    }
  }, [sameAsPresent, presentCareOf, presentVillageRoad, presentDivision, presentDistrict, presentThana, presentPostOffice, presentPostCode]);

  const handlePresentDivisionChange = (div: string) => {
    setPresentDivision(div);
    const districts = getDistrictsForDivision(div);
    const exists = districts.some(d => d.en === presentDistrict);
    const newDistrict = exists ? presentDistrict : (districts[0]?.en || 'DHAKA');
    setPresentDistrict(newDistrict);
    const upazilas = getUpazilasForDistrict(newDistrict);
    if (!upazilas.includes(presentThana)) {
      setPresentThana(upazilas[0] || 'MIRPUR');
      setPresentCustomThanaMode(false);
    }
  };

  const handlePermanentDivisionChange = (div: string) => {
    setPermanentDivision(div);
    const districts = getDistrictsForDivision(div);
    const exists = districts.some(d => d.en === permanentDistrict);
    const newDistrict = exists ? permanentDistrict : (districts[0]?.en || 'DHAKA');
    setPermanentDistrict(newDistrict);
    const upazilas = getUpazilasForDistrict(newDistrict);
    if (!upazilas.includes(permanentThana)) {
      setPermanentThana(upazilas[0] || 'MIRPUR');
      setPermanentCustomThanaMode(false);
    }
  };

  const handlePresentDistrictChange = (dist: string) => {
    setPresentDistrict(dist);
    setPresentDivision(getDivisionForDistrict(dist));
    const upazilas = getUpazilasForDistrict(dist);
    if (!upazilas.includes(presentThana)) {
      setPresentThana(upazilas[0] || 'SADAR');
      setPresentCustomThanaMode(false);
    }
  };

  const handlePermanentDistrictChange = (dist: string) => {
    setPermanentDistrict(dist);
    setPermanentDivision(getDivisionForDistrict(dist));
    const upazilas = getUpazilasForDistrict(dist);
    if (!upazilas.includes(permanentThana)) {
      setPermanentThana(upazilas[0] || 'SADAR');
      setPermanentCustomThanaMode(false);
    }
  };

  const syncProfileToServer = async (profileToSave: CandidateProfile): Promise<boolean> => {
    const previousProfile = profile;
    try {
      // Optimistically update local state & dispatch change event immediately
      setProfile(profileToSave);
      storage.updateUser(profileToSave);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cs_user_changed'));
      }
      refreshCandidateData().catch(() => {});

      const response = await fetchWithAuth('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
        body: JSON.stringify(profileToSave)
      });
      const data = await response.json();
      if (!response.ok || !data.profile) throw new Error(data.message || data.error || 'প্রোফাইল সংরক্ষণ ব্যর্থ হয়েছে');
      const mergedProfile = {
        ...profileToSave,
        ...data.profile,
        education: (Array.isArray(data.profile?.education) && data.profile.education.length > 0)
          ? data.profile.education
          : (Array.isArray(profileToSave.education) ? profileToSave.education : (data.profile?.education || [])),
      };
      setProfile(mergedProfile);
      storage.updateUser(mergedProfile);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cs_user_changed'));
      }
      refreshCandidateData().catch(() => {});
      return true;
    } catch (error) {
      setProfile(previousProfile);
      storage.updateUser(previousProfile);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cs_user_changed'));
      }
      showError(error instanceof Error ? error.message : 'প্রোফাইল সংরক্ষণ ব্যর্থ হয়েছে', 'সংরক্ষণ ব্যর্থ');
      return false;
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isUsernameValid) {
      showError('অনুগ্রহ করে একটি সঠিক ও ব্যবহারযোগ্য ইউজারনেম দিন।', 'অবৈধ ইউজারনেম');
      return;
    }

    const normalizedNid = toEnDigits(String(profile.nid || '')).replace(/\D/g, '');
    if (![10, 13, 17].includes(normalizedNid.length)) {
      showError('অনুগ্রহ করে সঠিক ১০, ১৩ অথবা ১৭ ডিজিটের জাতীয় পরিচয়পত্র (NID) নম্বর দিন।', 'অবৈধ NID নম্বর');
      return;
    }
    
    // Combine structured fields into standard text address strings for backward compatibility
    const combinedPresent = `${presentVillageRoad}${presentPostOffice ? ', ' + presentPostOffice : ''}${presentThana ? ', ' + presentThana : ''}${presentDistrict ? ', ' + presentDistrict : ''}${presentPostCode ? '-' + presentPostCode : ''}`;
    const combinedPerm = sameAsPresent 
      ? combinedPresent 
      : `${permanentVillageRoad}${permanentPostOffice ? ', ' + permanentPostOffice : ''}${permanentThana ? ', ' + permanentThana : ''}${permanentDistrict ? ', ' + permanentDistrict : ''}${permanentPostCode ? '-' + permanentPostCode : ''}`;

    const updatedProfile: CandidateProfile = {
      ...profile,
      division: (profile.division || '').trim() || presentDivision,
      district: (profile.district || '').trim() || presentDistrict,
      address: combinedPresent,
      permanentAddress: combinedPerm,
      sameAsPresentAddress: sameAsPresent,
      presentAddressDetails: {
        careOf: presentCareOf,
        villageRoad: presentVillageRoad,
        division: presentDivision,
        district: presentDistrict,
        upazilaThana: presentThana,
        postOffice: presentPostOffice,
        postCode: presentPostCode
      },
      permanentAddressDetails: {
        careOf: sameAsPresent ? presentCareOf : permanentCareOf,
        villageRoad: sameAsPresent ? presentVillageRoad : permanentVillageRoad,
        division: sameAsPresent ? presentDivision : permanentDivision,
        district: sameAsPresent ? presentDistrict : permanentDistrict,
        upazilaThana: sameAsPresent ? presentThana : permanentThana,
        postOffice: sameAsPresent ? presentPostOffice : permanentPostOffice,
        postCode: sameAsPresent ? presentPostCode : permanentPostCode
      }
    };

    if (!await syncProfileToServer(updatedProfile)) return;
    setSavedSuccess(true);
    toast.fire({
      icon: 'success',
      title: 'প্রোফাইল তথ্য সফলভাবে সংরক্ষণ করা হয়েছে!'
    });
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleAddEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduDegree || !eduResult) return;
    setIsSavingEdu(true);
    try {
      const cleanBoard = eduBoard.trim();
      const cleanUni = eduUniversity.trim();
      const newEdu: EducationRecord = {
        id: 'EDU-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        level: eduLevel,
        degree: eduDegree,
        board: cleanBoard || undefined,
        university: cleanUni || undefined,
        boardOrUni: [cleanBoard, cleanUni].filter(Boolean).join(' / ') || 'অন্যান্য',
        roll: eduRoll || 'N/A',
        reg: eduReg || 'N/A',
        year: eduYear,
        result: eduResult
      };
      const updated = {
        ...profile,
        education: [newEdu, ...(profile.education || [])]
      };
      if (!await syncProfileToServer(updated)) return;
      toast.fire({ icon: 'success', title: 'শিক্ষাগত যোগ্যতা যুক্ত করা হয়েছে' });
      setShowEduModal(false);
      setEduDegree('');
      setEduResult('');
    } finally {
      setIsSavingEdu(false);
    }
  };

  const handleDeleteEducation = async (idx: number) => {
    const confirmed = await showConfirm('আপনি কি সত্যিই এই শিক্ষাগত যোগ্যতা মুছে ফেলতে চান?');
    if (!confirmed) return;
    const updatedList = (profile.education || []).filter((_, i) => i !== idx);
    const updated = { ...profile, education: updatedList };
    if (!await syncProfileToServer(updated)) return;
    toast.fire({ icon: 'success', title: 'শিক্ষাগত তথ্য সফলভাবে মোছা হয়েছে' });
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setIsSavingSkill(true);
    try {
      const res = await fetchWithAuth('/api/user/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newSkillName.trim(), proficiency: newSkillProficiency })
      });
      if (res.ok) {
        const d = await res.json();
        const updatedSkills = d.skills || d.data || [...(profile.skills || []), { id: 'sk_' + Date.now(), name: newSkillName.trim(), proficiency: newSkillProficiency }];
        const updated = { ...profile, skills: updatedSkills };
        setProfile(updated);
        storage.updateUser(updated);
        window.dispatchEvent(new Event('cs_user_changed'));
        setNewSkillName('');
        setSavedSuccess(true);
        toast.fire({ icon: 'success', title: 'নতুন স্কিল যুক্ত করা হয়েছে' });
        setTimeout(() => setSavedSuccess(false), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        showError(errData.message || errData.error || 'স্কিল যুক্ত করতে সমস্যা হয়েছে');
      }
    } catch (err: any) {
      showError(err?.message || 'স্কিল যুক্ত করতে ব্যর্থ হয়েছে');
    } finally {
      setIsSavingSkill(false);
    }
  };

  const handleDeleteSkill = async (skillId: string) => {
    const confirmed = await showConfirm('আপনি কি সত্যিই এই স্কিলটি মুছে ফেলতে চান?');
    if (!confirmed) return;
    try {
      const response = await fetchWithAuth('/api/user/skills/' + encodeURIComponent(skillId), { method: 'DELETE' });
      if (!response.ok) throw new Error('Skill deletion failed');
      const d = await response.json();
      const updatedSkills = d.skills || (profile.skills || []).filter((s: any) => (typeof s === 'string' ? s !== skillId : s.id !== skillId && s.name !== skillId));
      const updated = { ...profile, skills: updatedSkills };
      setProfile(updated);
      storage.updateUser(updated);
      window.dispatchEvent(new Event('cs_user_changed'));
      toast.fire({ icon: 'success', title: 'স্কিল সফলভাবে মোছা হয়েছে' });
    } catch (err: any) {
      showError(err?.message || 'স্কিল মুছে ফেলতে ব্যর্থ হয়েছে');
    }
  };

  const handleAddExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpDesignation.trim() || !newExpOrg.trim()) return;
    setIsSavingExp(true);
    try {
      const res = await fetchWithAuth('/api/user/experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          designation: newExpDesignation.trim(),
          organization: newExpOrg.trim(),
          startDate: newExpStartDate,
          endDate: newExpIsCurrent ? '' : newExpEndDate,
          isCurrent: newExpIsCurrent,
          responsibilities: newExpResponsibilities.trim()
        })
      });
      if (res.ok) {
        const d = await res.json();
        const updatedExp = d.experiences || d.data || [...(profile.experiences || []), {
          id: 'exp_' + Date.now(),
          designation: newExpDesignation.trim(),
          organization: newExpOrg.trim(),
          startDate: newExpStartDate,
          endDate: newExpIsCurrent ? '' : newExpEndDate,
          isCurrent: newExpIsCurrent,
          responsibilities: newExpResponsibilities.trim()
        }];
        const updated = { ...profile, experiences: updatedExp };
        setProfile(updated);
        storage.updateUser(updated);
        window.dispatchEvent(new Event('cs_user_changed'));
        setNewExpDesignation('');
        setNewExpOrg('');
        setNewExpStartDate('');
        setNewExpEndDate('');
        setNewExpResponsibilities('');
        setSavedSuccess(true);
        toast.fire({ icon: 'success', title: 'কর্মঅভিজ্ঞতা যুক্ত করা হয়েছে' });
        setTimeout(() => setSavedSuccess(false), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        showError(errData.message || errData.error || 'কর্মঅভিজ্ঞতা যুক্ত করতে সমস্যা হয়েছে');
      }
    } catch (err: any) {
      showError(err?.message || 'কর্মঅভিজ্ঞতা যুক্ত করতে ব্যর্থ হয়েছে');
    } finally {
      setIsSavingExp(false);
    }
  };

  const handleDeleteExperience = async (expId: string) => {
    const confirmed = await showConfirm('আপনি কি সত্যিই এই কর্মঅভিজ্ঞতা মুছে ফেলতে চান?');
    if (!confirmed) return;
    try {
      const response = await fetchWithAuth('/api/user/experience/' + encodeURIComponent(expId), { method: 'DELETE' });
      if (!response.ok) throw new Error('Experience deletion failed');
      const d = await response.json();
      const updatedExp = d.experiences || (profile.experiences || []).filter((e: any) => e.id !== expId);
      const updated = { ...profile, experiences: updatedExp };
      setProfile(updated);
      storage.updateUser(updated);
      window.dispatchEvent(new Event('cs_user_changed'));
      toast.fire({ icon: 'success', title: 'অভিজ্ঞতা সফলভাবে মোছা হয়েছে' });
    } catch (err: any) {
      showError(err?.message || 'অভিজ্ঞতা মুছে ফেলতে ব্যর্থ হয়েছে');
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPrefs(true);
    try {
      const prefsPayload = {
        preferredCategories: prefCategories,
        preferredOrgTypes: prefOrgTypes,
        preferredDivisions: prefDivisions,
        preferredSalaryMin: prefSalaryMin ? Number(prefSalaryMin) : undefined
      };

      const updatedProfile: CandidateProfile = {
        ...profile,
        careerPreferences: prefsPayload as any,
        careerObjective: (profile.careerObjective || '').trim(),
        professionalSummary: (profile.professionalSummary || '').trim(),
        currentPosition: (profile.currentPosition || '').trim(),
        currentOrganization: (profile.currentOrganization || '').trim(),
      };

      const saved = await syncProfileToServer(updatedProfile);
      if (saved) {
        setSavedSuccess(true);
        toast.fire({
          icon: 'success',
          title: 'ক্যারিয়ার পছন্দ সফলভাবে সংরক্ষণ করা হয়েছে!'
        });
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Failed to save career preferences:', err);
      toast.fire({
        icon: 'error',
        title: 'ক্যারিয়ার পছন্দ সংরক্ষণ ব্যর্থ হয়েছে'
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };


  const handleQuotaSelect = async (quotaValue: string, clearDetails: boolean = false) => {
    setCustomQuotaMode(false);
    const updatedProfile: CandidateProfile = {
      ...profile,
      quota: quotaValue as any,
      ...(clearDetails ? { quotaDetails: '' } : {}),
    };
    const ok = await syncProfileToServer(updatedProfile);
    if (ok) {
      toast.fire({ icon: 'success', title: 'কোটা তথ্য সংরক্ষিত হয়েছে!' });
    }
  };

  if (!isLoaded) {
    return (
      <div className="space-y-6 w-full animate-pulse" suppressHydrationWarning>
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            স্মার্ট ক্যান্ডিডেট প্রোফাইল
          </h1>
        </div>

        {/* Profile Section Tabs Skeleton */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <div className="h-8 w-28 bg-slate-200 rounded-lg"></div>
          <div className="h-8 w-32 bg-slate-200 rounded-lg"></div>
          <div className="h-8 w-28 bg-slate-200 rounded-lg"></div>
        </div>

        {/* Form Grid Skeleton */}
        <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-32 bg-slate-200 rounded"></div>
                <div className="h-10 w-full bg-slate-100 rounded-lg"></div>
              </div>
            ))}
          </div>

          {/* Address Fields Skeleton */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <div className="h-5 w-56 bg-slate-200 rounded"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-36 bg-slate-200 rounded"></div>
                  <div className="h-10 w-full bg-slate-100 rounded-lg"></div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <div className="h-10 w-44 bg-slate-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  const PROFILE_TABS = [
    { id: 'personal', label: 'ব্যক্তিগত তথ্য' },
    { id: 'education', label: `শিক্ষাগত যোগ্যতা (${toBanglaNumber((profile.education || []).length)})` },
    { id: 'skills', label: `দক্ষতা ও স্কিলস (${toBanglaNumber((profile.skills || []).length)})` },
    { id: 'experience', label: `অভিজ্ঞতা (${toBanglaNumber((profile.experiences || []).length)})` },
    { id: 'preferences', label: 'ক্যারিয়ার পছন্দ' },
    { id: 'quota', label: 'কোটা সুবিধা' },
  ] as const;

  return (
    <div className="space-y-6 w-full" suppressHydrationWarning>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            স্মার্ট ক্যান্ডিডেট প্রোফাইল
          </h1>
        </div>

        {savedSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold shadow-xs animate-in fade-in self-start sm:self-auto">
            <span>তথ্য সফলভাবে সংরক্ষিত হয়েছে!</span>
          </div>
        )}
      </div>

      {/* Resume / CV PDF Import Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs transition-all duration-200">
        <div
          onClick={() => setIsResumeCardExpanded(!isResumeCardExpanded)}
          className="flex items-center justify-between gap-3 cursor-pointer select-none"
        >
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              বিদ্যমান সিভি (PDF) থেকে ১-ক্লিকে প্রোফাইল তৈরি করুন
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              আপনার সিভি বা রেজ্যুমে PDF আপলোড করলে শিক্ষাগত যোগ্যতা, অভিজ্ঞতা, ব্যক্তিগত বিবরণ ও স্কিল অটো-ফিল হয়ে যাবে।
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsResumeCardExpanded(!isResumeCardExpanded);
            }}
            aria-expanded={isResumeCardExpanded}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors shrink-0 cursor-pointer"
            title={isResumeCardExpanded ? 'সংকোচন করুন' : 'প্রসারিত করুন'}
          >
            {isResumeCardExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
            isResumeCardExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-3.5 pt-3.5 border-t border-slate-200/80 space-y-3">
              {/* Upload Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingResume(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDraggingResume(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingResume(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
                      toast.fire({ icon: 'warning', title: 'শুধুমাত্র PDF ফাইল আপলোড করা যাবে।' });
                      return;
                    }
                    setResumeFile(file);
                    setResumeImportError(null);
                    setResumeImportSuccess(null);
                  }
                }}
                className={`border border-dashed rounded-xl p-4 text-center transition-all duration-200 cursor-pointer ${
                  isDraggingResume
                    ? 'border-emerald-500 bg-emerald-50/70'
                    : resumeFile
                    ? 'border-emerald-400 bg-emerald-50/40'
                    : 'border-slate-300 hover:border-slate-400 bg-slate-50/70 hover:bg-slate-100/70'
                }`}
                onClick={() => {
                  const input = document.getElementById('resume-pdf-input');
                  if (input) input.click();
                }}
              >
                <input
                  id="resume-pdf-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
                        toast.fire({ icon: 'warning', title: 'শুধুমাত্র PDF ফাইল আপলোড করা যাবে।' });
                        return;
                      }
                      setResumeFile(file);
                      setResumeImportError(null);
                      setResumeImportSuccess(null);
                    }
                  }}
                />

                {resumeFile ? (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate max-w-xs sm:max-w-md">
                          {resumeFile.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          সাইজ: {(resumeFile.size / (1024 * 1024)).toFixed(2)} MB • PDF ফাইল নির্বাচিত
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setResumeFile(null);
                          setResumeImportError(null);
                          setResumeImportSuccess(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                      >
                        বাতিল
                      </button>
                      <button
                        type="button"
                        disabled={isImportingResume}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleImportResumePdf();
                        }}
                        className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isImportingResume ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>সিভি বিশ্লেষণ হচ্ছে...</span>
                          </>
                        ) : (
                          <span>সিভি থেকে তথ্য ইম্পোর্ট করুন</span>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1.5 py-1">
                    <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 shadow-2xs">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-800">
                        আপনার সিভি বা রেজ্যুমে PDF এখানে ড্র্যাগ করুন অথবা ক্লিক করে ফাইল সিলেক্ট করুন
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        (সর্বোচ্চ ১৫ MB, বাংলা বা ইংরেজি যেকোনো স্ট্যান্ডার্ড কারিকুলাম ভিটা / জীবনবৃত্তান্ত)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Status Feedback */}
              {resumeImportSuccess && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{resumeImportSuccess}</span>
                </div>
              )}
              {resumeImportError && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{resumeImportError}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Section Tabs (Responsive Scrollable Pill) */}
      <div className="w-full overflow-x-auto no-scrollbar">
        <div className="relative p-1.5 bg-slate-100/90 backdrop-blur-md rounded-xl border border-slate-200/80 inline-flex items-center gap-1 min-w-max">
          {tabPillStyle.width > 0 && (
            <span
              aria-hidden="true"
              className="hidden sm:block absolute top-1.5 bottom-1.5 bg-white rounded-lg shadow-[0_1px_4px_rgba(0,0,0,0.06)] border border-slate-200/80 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
              style={{ left: tabPillStyle.left, width: tabPillStyle.width }}
            />
          )}
          {PROFILE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => { tabButtonRefs.current[tab.id] = el; }}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative z-10 px-3.5 py-1.5 rounded-lg text-xs transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white sm:bg-transparent shadow-xs sm:shadow-none text-slate-950 font-semibold'
                    : 'text-slate-600 hover:text-slate-950 font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div key={activeTab} className="animate-fluid-tab">
      {/* Tab 1: Personal Information */}
      {activeTab === 'personal' && (
        <form onSubmit={handleSaveProfile} className="bg-white/90 backdrop-blur-md p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-6" suppressHydrationWarning>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="md:col-span-2">
              <UsernameAvailabilityInput
                value={profile.username ?? ''}
                initialUsername={candidateProfile?.username || ''}
                excludeId={profile.id || candidateProfile?.id}
                onChange={(nextUsername) => setProfile({ ...profile, username: nextUsername })}
                onValidityChange={setIsUsernameValid}
                label="ইউজারনেম (Username — অটো-জেনারেটেড, চাইলে পরিবর্তন করতে পারবেন)"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">পূর্ণ নাম (ইংরেজি ক্যাপিটাল লেটার)<RequiredStar /></label>
              <Input
                type="text"
                value={profile.name ?? ''}
                onChange={(e) => setProfile({ ...profile, name: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">পূর্ণ নাম (বাংলায়)<RequiredStar /></label>
              <Input
                type="text"
                value={profile.nameBn ?? ''}
                onChange={(e) => setProfile({ ...profile, nameBn: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">পিতার নাম (ইংরেজি ক্যাপিটাল)<RequiredStar /></label>
              <Input
                type="text"
                value={profile.fatherName ?? ''}
                onChange={(e) => setProfile({ ...profile, fatherName: e.target.value.toUpperCase() })}
                placeholder="MD. ABDUR RAHMAN"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">পিতার নাম (বাংলায়)</label>
              <Input
                type="text"
                value={profile.fatherNameBn || ''}
                onChange={(e) => setProfile({ ...profile, fatherNameBn: e.target.value })}
                placeholder="মোঃ আব্দুর রহমান"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">মাতার নাম (ইংরেজি ক্যাপিটাল)<RequiredStar /></label>
              <Input
                type="text"
                value={profile.motherName ?? ''}
                onChange={(e) => setProfile({ ...profile, motherName: e.target.value.toUpperCase() })}
                placeholder="FATEMA BEGUM"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">মাতার নাম (বাংলায়)</label>
              <Input
                type="text"
                value={profile.motherNameBn || ''}
                onChange={(e) => setProfile({ ...profile, motherNameBn: e.target.value })}
                placeholder="মোসাঃ ফাতেমা বেগম"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
              />
            </div>

            <div
              id="profile-field-dob"
              className={`space-y-1.5 rounded-xl transition-all duration-300 ${
                highlightedField === 'dob' ? 'ring-2 ring-emerald-500 bg-emerald-50/40 p-2 -m-2' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="font-bold text-slate-700">জন্ম তারিখ<RequiredStar /></label>
                <div className="flex items-center gap-1.5">
                  <span data-testid="profile-min-age-badge" className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    ন্যূনতম বয়স: ১৮ বছর
                  </span>
                  {profile.dob && (
                    <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/80">
                      বয়স: {calculateAge(profile.dob)}
                    </span>
                  )}
                </div>
              </div>
              <Input
                type="date"
                value={profile.dob ?? ''}
                onChange={(e) => setProfile({ ...profile, dob: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">প্রার্থীর জাতীয় পরিচয়পত্র (NID / Smart Card)<RequiredStar /></label>
              <Input
                type="text"
                value={profile.nid ?? ''}
                onChange={(e) => setProfile({ ...profile, nid: e.target.value })}
                placeholder="১০, ১৩ বা ১৭ ডিজিটের NID নম্বর"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none font-mono"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">পিতার NID নম্বর (ঐচ্ছিক / ভেরিফিকেশন সহায়ক)</label>
              <Input
                type="text"
                value={profile.fatherNid && !profile.fatherNid.startsWith('/') && !profile.fatherNid.startsWith('http') ? profile.fatherNid : ''}
                onChange={(e) => setProfile({ ...profile, fatherNid: e.target.value })}
                placeholder="১০, ১৩ বা ১৭ ডিজিটের NID নম্বর"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">মাতার NID নম্বর (ঐচ্ছিক / ভেরিফিকেশন সহায়ক)</label>
              <Input
                type="text"
                value={profile.motherNid && !profile.motherNid.startsWith('/') && !profile.motherNid.startsWith('http') ? profile.motherNid : ''}
                onChange={(e) => setProfile({ ...profile, motherNid: e.target.value })}
                placeholder="১০, ১৩ বা ১৭ ডিজিটের NID নম্বর"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">মোবাইল নম্বর (এসএমএস প্রাপ্তির জন্য)<RequiredStar /></label>
              <Input
                type="tel"
                value={profile.phone ?? ''}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">ইমেইল ঠিকানা<RequiredStar /></label>
              <Input
                type="email"
                value={profile.email ?? ''}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                required
              />
            </div>

            <div
              id="profile-field-district"
              className={`space-y-1.5 rounded-xl transition-all duration-300 ${
                highlightedField === 'district' ? 'ring-2 ring-emerald-500 bg-emerald-50/40 p-2 -m-2' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700">নিজ জেলা (Home District — কোটা ও যোগ্যতায় জরুরি)<RequiredStar /></label>
                <button
                  type="button"
                  onClick={() => setHomeDistrictCustomMode(!homeDistrictCustomMode)}
                  className="text-[11px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer"
                >
                  {homeDistrictCustomMode ? '৬৪ জেলার তালিকা থেকে বাছুন' : 'অন্যান্য / কাস্টম জেলা লিখুন'}
                </button>
              </div>
              {homeDistrictCustomMode ? (
                <Input
                  type="text"
                  value={profile.district ?? ''}
                  onChange={(e) => setProfile({ ...profile, district: e.target.value })}
                  placeholder="যেমন: ঢাকা, বগুড়া, নোয়াখালী..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                  required
                />
              ) : (
                <CustomSelect
                  value={(() => {
                    const raw = (profile.district || '').trim();
                    if (!raw) return '';
                    const enCode = normalizeToEnglishDistrict(raw);
                    const found = getAllDistrictsList().find(
                      (d) => d.bn === raw || d.en.toUpperCase() === enCode.toUpperCase() || d.en.toLowerCase() === raw.toLowerCase(),
                    );
                    return found ? found.bn : raw;
                  })()}
                  onChange={(val) => {
                    if (val === '__custom__') {
                      setHomeDistrictCustomMode(true);
                      setProfile({ ...profile, district: '' });
                    } else {
                      setProfile({ ...profile, district: val });
                    }
                  }}
                  placeholder="জেলা নির্বাচন করুন"
                  buttonClassName="bg-slate-50 border-slate-200 rounded-xl font-bold text-xs text-slate-900 py-2.5"
                  options={[
                    ...getAllDistrictsList().map((d) => ({
                      value: d.bn,
                      label: `${d.bn} (${d.en}) — ${d.division}`,
                    })),
                    { value: '__custom__', label: 'অন্যান্য (কাস্টম জেলা লিখুন)...' },
                  ]}
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">লিঙ্গ (Gender)</label>
              <CustomSelect
                value={profile.gender || 'male'}
                onChange={(val) => setProfile({ ...profile, gender: val as any })}
                buttonClassName="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs text-slate-900 py-2.5"
                options={[
                  { value: 'male', label: 'পুরুষ (Male)' },
                  { value: 'female', label: 'নারী (Female)' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">বৈবাহিক অবস্থা (Marital Status)</label>
              <CustomSelect
                value={profile.maritalStatus || 'single'}
                onChange={(val) => setProfile({ ...profile, maritalStatus: val as any })}
                buttonClassName="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs text-slate-900 py-2.5"
                options={[
                  { value: 'single', label: 'অবিবাহিত (Single)' },
                  { value: 'married', label: 'বিবাহিত (Married)' },
                  { value: 'other', label: 'অন্যান্য (Other)' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">ধর্ম (Religion)</label>
              <CustomSelect
                value={(profile as any).religion || 'ইসলাম'}
                onChange={(val) => setProfile({ ...profile, religion: val } as any)}
                buttonClassName="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs text-slate-900 py-2.5"
                options={[
                  { value: 'ইসলাম', label: 'ইসলাম (Islam)' },
                  { value: 'হিন্দু', label: 'হিন্দু (Hinduism)' },
                  { value: 'বৌদ্ধ', label: 'বৌদ্ধ (Buddhism)' },
                  { value: 'খ্রিস্টান', label: 'খ্রিস্টান (Christianity)' },
                  { value: 'অন্যান্য', label: 'অন্যান্য (Other)' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">জাতীয়তা (Nationality)</label>
              <Input
                type="text"
                value={profile.nationality || 'বাংলাদেশি (Bangladeshi)'}
                onChange={(e) => setProfile({ ...profile, nationality: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
              />
            </div>

            {/* STRUCTURED PRESENT & PERMANENT ADDRESS SECTION (TELETALK & GOVT/BANK ENGLISH STANDARD) */}
            <div className="col-span-1 md:col-span-2 space-y-5 pt-3">
              
              {/* 1. Present Address Card (Clean Header without Icons or Subtitle) */}
              <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
                <div className="pb-3 border-b border-slate-200/80">
                  <h4 className="font-bold text-sm text-slate-900">বর্তমান ঠিকানা (Present Address — English Standard)</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Row 1 */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700">অভিভাবক / পিতা (Care Of — English)</label>
                    <Input
                      type="text"
                      value={presentCareOf}
                      onChange={(e) => setPresentCareOf(e.target.value.toUpperCase())}
                      placeholder="e.g. MD. RAFIQUL ISLAM"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700">গ্রাম / রোড / বাসা (Village / Road — English)<RequiredStar /></label>
                    <Input
                      type="text"
                      value={presentVillageRoad}
                      onChange={(e) => setPresentVillageRoad(e.target.value.toUpperCase())}
                      placeholder="e.g. HOUSE 12, ROAD 5, MIRPUR-10"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                      required
                    />
                  </div>

                  {/* Row 2: Division & District */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700">বিভাগ (Division — English)<RequiredStar /></label>
                      <button
                        type="button"
                        onClick={() => setPresentCustomDivisionMode(!presentCustomDivisionMode)}
                        className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer"
                      >
                        {presentCustomDivisionMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম বিভাগ'}
                      </button>
                    </div>
                    {presentCustomDivisionMode ? (
                      <Input
                        type="text"
                        value={presentDivision}
                        onChange={(e) => setPresentDivision(e.target.value.toUpperCase())}
                        placeholder="e.g. DHAKA"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase text-xs text-slate-900 font-bold focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                      />
                    ) : (
                      <CustomSelect
                        value={presentDivision}
                        onChange={(val) => {
                          if (val === '__custom__') {
                            setPresentCustomDivisionMode(true);
                          } else {
                            handlePresentDivisionChange(val);
                          }
                        }}
                        buttonClassName="bg-white border-slate-200 rounded-xl text-xs text-slate-900 font-bold py-2.5"
                        options={[
                          ...BD_DIVISIONS_EN.map((div) => ({
                            value: div,
                            label: `${div} (${BD_DIVISIONS_MAP[div]?.bn || div})`,
                          })),
                          { value: '__custom__', label: 'OTHER (TYPE CUSTOM DIVISION)...' },
                        ]}
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700">জেলা (District — English)<RequiredStar /></label>
                      <button
                        type="button"
                        onClick={() => setPresentCustomDistrictMode(!presentCustomDistrictMode)}
                        className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer"
                      >
                        {presentCustomDistrictMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম জেলা'}
                      </button>
                    </div>
                    {presentCustomDistrictMode ? (
                      <Input
                        type="text"
                        value={presentDistrict}
                        onChange={(e) => setPresentDistrict(e.target.value.toUpperCase())}
                        placeholder="e.g. DHAKA"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase text-xs text-slate-900 font-bold focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                      />
                    ) : (
                      <CustomSelect
                        value={presentDistrict}
                        onChange={(val) => {
                          if (val === '__custom__') {
                            setPresentCustomDistrictMode(true);
                          } else {
                            handlePresentDistrictChange(val);
                          }
                        }}
                        buttonClassName="bg-white border-slate-200 rounded-xl text-xs text-slate-900 font-bold py-2.5"
                        options={[
                          ...getDistrictsForDivision(presentDivision).map((d) => ({
                            value: d.en,
                            label: `${d.en} (${d.bn})`,
                          })),
                          { value: '__custom__', label: 'OTHER (TYPE CUSTOM DISTRICT)...' },
                        ]}
                      />
                    )}
                  </div>

                  {/* Row 3: Upazila / Thana & Post Office / Code */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700">উপজেলা / থানা (Upazila / Thana — English)<RequiredStar /></label>
                      <button
                        type="button"
                        onClick={() => setPresentCustomThanaMode(!presentCustomThanaMode)}
                        className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer"
                      >
                        {presentCustomThanaMode ? 'তালিকা থেকে বাছুন' : 'অন্যান্য / কাস্টম লিখুন'}
                      </button>
                    </div>

                    {presentCustomThanaMode ? (
                      <Input
                        type="text"
                        value={presentThana}
                        onChange={(e) => setPresentThana(e.target.value.toUpperCase())}
                        placeholder="e.g. MIRPUR"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                        required
                      />
                    ) : (
                      <CustomSelect
                        value={presentThana}
                        onChange={(val) => {
                          if (val === '__custom__') {
                            setPresentCustomThanaMode(true);
                          } else {
                            setPresentThana(val);
                          }
                        }}
                        buttonClassName="bg-white border-slate-200 rounded-xl text-xs text-slate-900 font-bold py-2.5"
                        options={[
                          ...getUpazilasForDistrict(presentDistrict).map((u) => ({
                            value: u,
                            label: u,
                          })),
                          { value: '__custom__', label: 'OTHER (TYPE CUSTOM)...' },
                        ]}
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700">ডাকঘর ও পোস্ট কোড (Post Office & Code)</label>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="text"
                        value={presentPostOffice}
                        onChange={(e) => setPresentPostOffice(e.target.value.toUpperCase())}
                        placeholder="e.g. MIRPUR"
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                      />
                      <Input
                        type="text"
                        value={presentPostCode}
                        onChange={(e) => setPresentPostCode(e.target.value)}
                        placeholder="e.g. 1216"
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Permanent Address Card (Clean Header without Icons or Subtitle) */}
              <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">স্থায়ী ঠিকানা (Permanent Address — English Standard)</h4>
                  </div>

                  {/* 1-Click Same as Present Checkbox */}
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100/90 hover:bg-slate-200/80 border border-slate-200/90 rounded-lg cursor-pointer transition-colors select-none">
                    <input
                      type="checkbox"
                      checked={sameAsPresent}
                      onChange={(e) => setSameAsPresent(e.target.checked)}
                      className="w-3.5 h-3.5 text-slate-800 rounded border-slate-300 focus:ring-slate-400 cursor-pointer accent-slate-800"
                    />
                    <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <span>বর্তমান ঠিকানার মতোই একই (Same as Present)</span>
                    </span>
                  </label>
                </div>

                {sameAsPresent ? (
                  <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-lg text-xs text-slate-700 flex items-center gap-2 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0"></span>
                    <span className="font-medium">
                      স্থায়ী ঠিকানা হিসেবে বর্তমান ঠিকানা স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে:{' '}
                      <strong className="font-semibold text-slate-900 font-mono">
                        {[
                          presentVillageRoad || 'VILLAGE/ROAD',
                          presentPostOffice,
                          presentThana || 'THANA',
                          presentDistrict,
                          `${presentDivision}-${presentPostCode || 'CODE'}`,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </strong>
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs animate-fadeIn">
                    {/* Row 1 */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700">অভিভাবক / পিতা (Care Of — English)</label>
                      <Input
                        type="text"
                        value={permanentCareOf}
                        onChange={(e) => setPermanentCareOf(e.target.value.toUpperCase())}
                        placeholder="e.g. MD. RAFIQUL ISLAM"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700">গ্রাম / রোড / বাসা (Village / Road — English)</label>
                      <Input
                        type="text"
                        value={permanentVillageRoad}
                        onChange={(e) => setPermanentVillageRoad(e.target.value.toUpperCase())}
                        placeholder="e.g. PERMANENT VILLAGE / ROAD"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                      />
                    </div>

                    {/* Row 2: Division & District */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-700">স্থায়ী বিভাগ (Division — English)</label>
                        <button
                          type="button"
                          onClick={() => setPermanentCustomDivisionMode(!permanentCustomDivisionMode)}
                          className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer"
                        >
                          {permanentCustomDivisionMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম বিভাগ'}
                        </button>
                      </div>
                      {permanentCustomDivisionMode ? (
                        <Input
                          type="text"
                          value={permanentDivision}
                          onChange={(e) => setPermanentDivision(e.target.value.toUpperCase())}
                          placeholder="e.g. DHAKA"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase text-xs text-slate-900 font-bold focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                        />
                      ) : (
                        <CustomSelect
                          value={permanentDivision}
                          onChange={(val) => {
                            if (val === '__custom__') {
                              setPermanentCustomDivisionMode(true);
                            } else {
                              handlePermanentDivisionChange(val);
                            }
                          }}
                          buttonClassName="bg-white border-slate-200 rounded-xl text-xs text-slate-900 font-bold py-2.5"
                          options={[
                            ...BD_DIVISIONS_EN.map((div) => ({
                              value: div,
                              label: `${div} (${BD_DIVISIONS_MAP[div]?.bn || div})`,
                            })),
                            { value: '__custom__', label: 'OTHER (TYPE CUSTOM DIVISION)...' },
                          ]}
                        />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-700">স্থায়ী জেলা (District — English)</label>
                        <button
                          type="button"
                          onClick={() => setPermanentCustomDistrictMode(!permanentCustomDistrictMode)}
                          className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer"
                        >
                          {permanentCustomDistrictMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম জেলা'}
                        </button>
                      </div>
                      {permanentCustomDistrictMode ? (
                        <Input
                          type="text"
                          value={permanentDistrict}
                          onChange={(e) => setPermanentDistrict(e.target.value.toUpperCase())}
                          placeholder="e.g. DHAKA"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase text-xs text-slate-900 font-bold focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                        />
                      ) : (
                        <CustomSelect
                          value={permanentDistrict}
                          onChange={(val) => {
                            if (val === '__custom__') {
                              setPermanentCustomDistrictMode(true);
                            } else {
                              handlePermanentDistrictChange(val);
                            }
                          }}
                          buttonClassName="bg-white border-slate-200 rounded-xl text-xs text-slate-900 font-bold py-2.5"
                          options={[
                            ...getDistrictsForDivision(permanentDivision).map((d) => ({
                              value: d.en,
                              label: `${d.en} (${d.bn})`,
                            })),
                            { value: '__custom__', label: 'OTHER (TYPE CUSTOM DISTRICT)...' },
                          ]}
                        />
                      )}
                    </div>

                    {/* Row 3: Auto-selected Upazila & Post Office / Code */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-700">স্থায়ী উপজেলা / থানা (Upazila / Thana — English)</label>
                        <button
                          type="button"
                          onClick={() => setPermanentCustomThanaMode(!permanentCustomThanaMode)}
                          className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-bold cursor-pointer"
                        >
                          {permanentCustomThanaMode ? 'তালিকা থেকে বাছুন' : 'অন্যান্য / কাস্টম লিখুন'}
                        </button>
                      </div>

                      {permanentCustomThanaMode ? (
                        <Input
                          type="text"
                          value={permanentThana}
                          onChange={(e) => setPermanentThana(e.target.value.toUpperCase())}
                          placeholder="e.g. MIRPUR"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                        />
                      ) : (
                        <CustomSelect
                          value={permanentThana}
                          onChange={(val) => {
                            if (val === '__custom__') {
                              setPermanentCustomThanaMode(true);
                            } else {
                              setPermanentThana(val);
                            }
                          }}
                          buttonClassName="bg-white border-slate-200 rounded-xl text-xs text-slate-900 font-bold py-2.5"
                          options={[
                            ...getUpazilasForDistrict(permanentDistrict).map((u) => ({
                              value: u,
                              label: u,
                            })),
                            { value: '__custom__', label: 'OTHER (TYPE CUSTOM)...' },
                          ]}
                        />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700">ডাকঘর ও পোস্ট কোড (Post Office & Code)</label>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="text"
                          value={permanentPostOffice}
                          onChange={(e) => setPermanentPostOffice(e.target.value.toUpperCase())}
                          placeholder="e.g. MIRPUR"
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 uppercase font-mono"
                        />
                        <Input
                          type="text"
                          value={permanentPostCode}
                          onChange={(e) => setPermanentPostCode(e.target.value)}
                          placeholder="e.g. 1216"
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs text-slate-900 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon={<Save className="w-4 h-4" />}
            >
              প্রোফাইল তথ্য সেভ করুন
            </Button>
          </div>
        </form>
      )}

      {/* Tab 2: Education CRUD */}
      {activeTab === 'education' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500 font-semibold">
              সর্বনিম্ন এসএসসি থেকে শুরু করে আপনার সর্বোচ্চ ডিগ্রি যুক্ত করুন:
            </span>
            <Button
              type="button"
              onClick={() => setShowEduModal(!showEduModal)}
              variant="primary"
              size="sm"
              className="self-start sm:self-auto"
            >
              {showEduModal ? 'ফর্ম বন্ধ করুন' : 'নতুন শিক্ষাগত যোগ্যতা যোগ করুন'}
            </Button>
          </div>

          {/* Inline Fluid Expand/Collapse Education Form */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
              showEduModal ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
            }`}
          >
            <div className="overflow-hidden">
              <div className="bg-white rounded-2xl p-4 sm:p-6 space-y-4 border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">শিক্ষাগত রেকর্ড যুক্ত করুন</h3>
                  <button
                    type="button"
                    onClick={() => setShowEduModal(false)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    বন্ধ করুন
                  </button>
                </div>

                <form onSubmit={handleAddEducation} className="space-y-3.5 text-xs">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-bold text-slate-700">পর্যায় (Level)<RequiredStar /></label>
                      <button
                        type="button"
                        onClick={() => setEduCustomLevelMode(!eduCustomLevelMode)}
                        className="text-[11px] text-slate-600 hover:text-slate-900 hover:underline font-semibold cursor-pointer"
                      >
                        {eduCustomLevelMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম পর্যায় লিখুন'}
                      </button>
                    </div>
                    {eduCustomLevelMode ? (
                      <Input
                        type="text"
                        value={eduLevel}
                        onChange={(e) => setEduLevel(e.target.value)}
                        placeholder="যেমন: ও-লেভেল, এ-লেভেল, ডিপ্লোমা ইন নার্সিং..."
                        className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                        required={showEduModal}
                      />
                    ) : (
                      <CustomSelect
                        value={eduLevel}
                        onChange={(val) => {
                          if (val === '__custom__') {
                            setEduCustomLevelMode(true);
                            setEduLevel('');
                          } else {
                            setEduLevel(val);
                          }
                        }}
                        options={[
                          { value: 'জেএসসি (JSC) / জেডিসি (JDC)', label: 'জেএসসি (JSC) / জেডিসি (JDC) / ৮ম শ্রেণি' },
                          { value: 'মাধ্যমিক (SSC)', label: 'মাধ্যমিক (SSC) / দাখিল' },
                          { value: 'উচ্চ মাধ্যমিক (HSC)', label: 'উচ্চ মাধ্যমিক (HSC) / আলিম' },
                          { value: 'ডিপ্লোমা ইন ইঞ্জিনিয়ারিং', label: 'ডিপ্লোমা ইন ইঞ্জিনিয়ারিং / কারিগরি / মেডিকেল' },
                          { value: 'ডিগ্রি (পাস কোর্স)', label: 'ডিগ্রি (পাস কোর্স) - ৩ বছর মেয়াদী' },
                          { value: 'স্নাতক (অনার্স)', label: 'স্নাতক (অনার্স) / সমমান - ৪ বছর মেয়াদী' },
                          { value: 'স্নাতকোত্তর (মাস্টার্স)', label: 'স্নাতকোত্তর (মাস্টার্স) / কামিল' },
                          { value: 'উচ্চতর গবেষণা (এমফিল / পিএইচডি)', label: 'উচ্চতর গবেষণা (এমফিল / পিএইচডি)' },
                          { value: '__custom__', label: 'অন্যান্য / কাস্টম শিক্ষাগত পর্যায় লিখুন...' },
                        ]}
                        buttonClassName="bg-slate-50 border-slate-200 rounded-xl text-xs font-medium py-2.5"
                      />
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">ডিগ্রির নাম ও বিষয় (যেমন: বিএসসি ইন সিএসই)<RequiredStar /></label>
                    <Input
                      type="text"
                      placeholder="যেমন: বিএসসি ইন কম্পিউটার সায়েন্স"
                      value={eduDegree}
                      onChange={(e) => setEduDegree(e.target.value)}
                      className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                      required={showEduModal}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-slate-700">বোর্ড (Board)</label>
                        <button
                          type="button"
                          onClick={() => setEduCustomBoardMode(!eduCustomBoardMode)}
                          className="text-[10px] text-slate-600 hover:text-slate-900 hover:underline font-semibold cursor-pointer"
                        >
                          {eduCustomBoardMode ? 'তালিকা থেকে বাছুন' : 'কাস্টম বোর্ড'}
                        </button>
                      </div>
                      {eduCustomBoardMode ? (
                        <Input
                          type="text"
                          placeholder="যেমন: ঢাকা বোর্ড বা কাস্টম বোর্ড"
                          value={eduBoard}
                          onChange={(e) => setEduBoard(e.target.value)}
                          className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                        />
                      ) : (
                        <CustomSelect
                          value={eduBoard}
                          onChange={(val) => {
                            if (val === '__custom__') {
                              setEduCustomBoardMode(true);
                              setEduBoard('');
                            } else {
                              setEduBoard(val);
                            }
                          }}
                          options={[
                            ...BD_EDUCATION_BOARDS,
                            { value: '__custom__', label: 'অন্যান্য / কাস্টম বোর্ড লিখুন...' },
                          ]}
                          buttonClassName="bg-slate-50 border-slate-200 rounded-xl text-xs font-medium py-2.5"
                        />
                      )}
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">বিশ্ববিদ্যালয় / প্রতিষ্ঠান (University)</label>
                      <Input
                        type="text"
                        placeholder="যেমন: ঢাকা বিশ্ববিদ্যালয়"
                        value={eduUniversity}
                        onChange={(e) => setEduUniversity(e.target.value)}
                        className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">পাসের বছর</label>
                      <Input
                        type="text"
                        value={eduYear}
                        onChange={(e) => setEduYear(e.target.value)}
                        className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">রোল নম্বর</label>
                      <Input
                        type="text"
                        placeholder="180214"
                        value={eduRoll}
                        onChange={(e) => setEduRoll(e.target.value)}
                        className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">রেজিস্ট্রেশন</label>
                      <Input
                        type="text"
                        placeholder="201755123"
                        value={eduReg}
                        onChange={(e) => setEduReg(e.target.value)}
                        className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">GPA / CGPA<RequiredStar /></label>
                      <Input
                        type="text"
                        placeholder="৩.৫০"
                        value={eduResult}
                        onChange={(e) => setEduResult(e.target.value)}
                        className="bg-slate-50 border-slate-200 rounded-xl font-medium text-xs"
                        required={showEduModal}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowEduModal(false)}
                    >
                      বাতিল
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      loading={isSavingEdu}
                      loadingText="সংরক্ষণ হচ্ছে..."
                    >
                      সংরক্ষণ করুন
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {(profile.education || []).map((edu, idx) => (
              <div
                key={idx}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200/80">
                      {edu.level}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">{edu.degree}</span>
                    {edu.verificationStatus === 'VERIFIED' && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-900 text-white border border-slate-900 inline-flex items-center gap-1">
                        <Check className="w-3 h-3" /> যাচাইকৃত
                      </span>
                    )}
                    {edu.verificationStatus === 'NEEDS_CORRECTION' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                        সংশোধন প্রয়োজন
                      </span>
                    )}
                    {edu.verificationStatus === 'REJECTED' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                        বাতিল
                      </span>
                    )}
                    {edu.verificationStatus === 'PENDING_REVIEW' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                        যাচাই অপেক্ষমান
                      </span>
                    )}
                  </div>
                  {edu.verificationRemarks && (
                    <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 mt-1 inline-block">
                      ভেরিফিকেশন মন্তব্য: {edu.verificationRemarks}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3 pt-1">
                    {edu.board && <span>বোর্ড: <strong>{edu.board}</strong></span>}
                    {edu.university && <span>বিশ্ববিদ্যালয়: <strong>{edu.university}</strong></span>}
                    {!edu.board && !edu.university && <span>প্রতিষ্ঠান/বোর্ড: <strong>{edu.boardOrUni}</strong></span>}
                    <span>•</span>
                    <span>রোল: {edu.roll}</span>
                    <span>•</span>
                    <span>পাস: {edu.year}</span>
                    <span>•</span>
                    <span className="text-slate-800 font-semibold">ফলাফল: {edu.result}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteEducation(idx)}
                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors self-end sm:self-center"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Quota Information */}
      {activeTab === 'quota' && (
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
                onChange={() => handleQuotaSelect('none', true)}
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
                onChange={() => handleQuotaSelect('freedom_fighter')}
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
                onChange={() => handleQuotaSelect('disabled')}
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
                onChange={() => handleQuotaSelect('tribal')}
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
                onChange={() => handleQuotaSelect('ansar')}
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
      )}

      {/* Tab: Skills Management */}
      {activeTab === 'skills' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">
                প্রফেশনাল ও টেকনিক্যাল স্কিলস (Skills & Competencies)
              </h3>
              <p className="text-xs text-slate-500">
                স্মার্ট জব ম্যাচিংয়ে নির্ভুল রিকমেন্ডেশন পেতে আপনার অর্জিত দক্ষতা ও দক্ষতা স্তর নির্বাচন করুন।
              </p>
            </div>
            <button
              type="button"
              data-testid="toggle-add-skill-btn"
              onClick={() => setShowAddSkillForm((v) => !v)}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 cursor-pointer"
            >
              {showAddSkillForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showAddSkillForm ? 'ফর্ম বন্ধ করুন' : 'নতুন স্কিল যুক্ত করুন'}</span>
            </button>
          </div>

          {/* Add Skill Form */}
          {showAddSkillForm && (
          <form onSubmit={handleAddSkill} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-4">
            <h4 className="text-xs font-bold text-slate-800">নতুন স্কিল যুক্ত করুন</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-slate-700">দক্ষতার নাম<RequiredStar /></label>
                <Input
                  type="text"
                  placeholder="যেমন: এমএস এক্সেল, পাইথন, জাভাস্ক্রিপ্ট, অ্যাকাউন্টিং..."
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">দক্ষতা স্তর (Proficiency)</label>
                <CustomSelect
                  value={newSkillProficiency}
                  onChange={(val) => setNewSkillProficiency(val as any)}
                  buttonClassName="bg-white border-slate-200 rounded-xl text-xs font-bold text-slate-700 py-2.5"
                  options={[
                    { value: 'BEGINNER', label: 'প্রাথমিক (Beginner)' },
                    { value: 'INTERMEDIATE', label: 'মাঝারি (Intermediate)' },
                    { value: 'ADVANCED', label: 'উন্নত (Advanced)' },
                    { value: 'EXPERT', label: 'বিশেষজ্ঞ (Expert)' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                <span className="font-bold">জনপ্রিয় স্কিল:</span>
                {['এমএস এক্সেল', 'জাভাস্ক্রিপ্ট', 'পাইথন', 'অ্যাকাউন্টিং', 'ইংরেজি টাইপিং', 'গ্রাফিক ডিজাইন'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setNewSkillName(s)}
                    className="px-2 py-0.5 bg-white border border-slate-200 hover:border-slate-400 rounded-lg text-slate-700 font-semibold"
                  >
                    + {s}
                  </button>
                ))}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!newSkillName.trim()}
                loading={isSavingSkill}
                loadingText="যোগ হচ্ছে..."
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                className="ml-auto"
              >
                স্কিল যোগ করুন
              </Button>
            </div>
          </form>
          )}

          {/* Current Skills List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800">সংরক্ষিত দক্ষতা তালিকা ({toBanglaNumber((profile.skills || []).length)} টি)</h4>
            {(profile.skills || []).length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
                এখনও কোনো স্কিল যোগ করা হয়নি। উপরের ফরম থেকে আপনার দক্ষতা যোগ করুন।
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {(profile.skills || []).map((s: any, idx: number) => {
                  const sName = typeof s === 'string' ? s : s.name;
                  const sId = typeof s === 'string' ? s : (s.id || s.name);
                  const sProf = typeof s === 'string' ? 'INTERMEDIATE' : (s.proficiency || 'INTERMEDIATE');

                  let profBadge = 'bg-slate-100 text-slate-700';
                  let profLabel = 'মাঝারি';
                  if (sProf === 'EXPERT') { profBadge = 'bg-purple-50 text-purple-700 border-purple-200'; profLabel = 'বিশেষজ্ঞ'; }
                  else if (sProf === 'ADVANCED') { profBadge = 'bg-slate-100 text-slate-800 border-slate-200'; profLabel = 'উন্নত'; }
                  else if (sProf === 'BEGINNER') { profBadge = 'bg-amber-50 text-amber-700 border-amber-200'; profLabel = 'প্রাথমিক'; }

                  return (
                    <div key={idx} className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2">
                      <div className="space-y-1 truncate">
                        <div className="font-bold text-xs text-slate-900 truncate">{sName}</div>
                        <span className={`inline-block px-2 py-0.2 rounded-full text-[10px] font-bold border ${profBadge}`}>
                          {profLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(sId)}
                        title="মুছুন"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Language Proficiency Section */}
          <div className="space-y-3 pt-5 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-800">ভাষা পারদর্শিতা (Languages)</h4>
                <p className="text-[11px] text-slate-500">আপনার জানা ভাষাগুলো যুক্ত করুন (যেমন: বাংলা, English, আরবি)।</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {['বাংলা', 'English', 'আরবি', 'হিন্দি'].map((lang) => {
                  const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                  const exists = currentLangs.some((l: any) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === lang.toLowerCase());
                  if (exists) return null;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        const next = [...currentLangs, lang];
                        void syncProfileToServer({ ...profile, languages: next } as any);
                      }}
                      className="px-2 py-0.5 bg-slate-50 border border-slate-200 hover:border-emerald-400 rounded-lg text-slate-700 font-semibold cursor-pointer"
                    >
                      + {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap min-h-12 p-3 bg-slate-50 rounded-2xl border border-slate-200">
              {(!Array.isArray((profile as any).languages) || (profile as any).languages.length === 0) ? (
                <span className="text-xs text-slate-400">এখনও কোনো ভাষা যোগ করা হয়নি।</span>
              ) : (
                (profile as any).languages.map((lang: any, lIdx: number) => {
                  const label = typeof lang === 'string' ? lang : (lang?.name || lang?.label || '');
                  if (!label) return null;
                  return (
                    <span key={lIdx} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-slate-900 border border-slate-200 rounded-xl text-xs font-bold shadow-2xs">
                      <span>{label}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                          const next = currentLangs.filter((_: any, i: number) => i !== lIdx);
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
                    const clean = newLanguage.trim();
                    if (!clean) return;
                    const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                    if (!currentLangs.some((l: any) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === clean.toLowerCase())) {
                      void syncProfileToServer({ ...profile, languages: [...currentLangs, clean] } as any);
                    }
                    setNewLanguage('');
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
                onClick={() => {
                  const clean = newLanguage.trim();
                  if (!clean) return;
                  const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                  if (!currentLangs.some((l: any) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === clean.toLowerCase())) {
                    void syncProfileToServer({ ...profile, languages: [...currentLangs, clean] } as any);
                  }
                  setNewLanguage('');
                }}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                যুক্ত করুন
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Work Experience */}
      {activeTab === 'experience' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">
                কাজের অভিজ্ঞতা (Employment & Work Experience)
              </h3>
              <p className="text-xs text-slate-500">
                আপনার পূর্ববর্তী বা বর্তমান চাকরির তথ্য যোগ করুন। ফ্রেশার প্রার্থীদের ক্ষেত্রে এটি পূরণ করা বাধ্যতামূলক নয়।
              </p>
            </div>
            <button
              type="button"
              data-testid="toggle-add-exp-btn"
              onClick={() => setShowAddExpForm((v) => !v)}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 cursor-pointer"
            >
              {showAddExpForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showAddExpForm ? 'ফর্ম বন্ধ করুন' : 'নতুন কাজের অভিজ্ঞতা যুক্ত করুন'}</span>
            </button>
          </div>

          {/* Add Experience Form */}
          {showAddExpForm && (
          <form onSubmit={handleAddExperience} className="p-5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-4">
            <h4 className="text-xs font-bold text-slate-800">নতুন কাজের অভিজ্ঞতা যুক্ত করুন</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">পদবী (Designation)<RequiredStar /></label>
                <Input
                  type="text"
                  placeholder="যেমন: সহকারী কর্মকর্তা, সফটওয়্যার ডেভেলপার..."
                  value={newExpDesignation}
                  onChange={(e) => setNewExpDesignation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">প্রতিষ্ঠান বা কোম্পানির নাম<RequiredStar /></label>
                <Input
                  type="text"
                  placeholder="যেমন: রূপালী ব্যাংক লিমিটেড, গ্রামীণফোন..."
                  value={newExpOrg}
                  onChange={(e) => setNewExpOrg(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">শুরুর তারিখ (Start Date)</label>
                <Input
                  type="date"
                  value={newExpStartDate}
                  onChange={(e) => setNewExpStartDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">শেষের তারিখ (End Date)</label>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newExpIsCurrent}
                      onChange={(e) => setNewExpIsCurrent(e.target.checked)}
                      className="accent-slate-800 rounded"
                    />
                    <span>বর্তমানে কর্মরত</span>
                  </label>
                </div>
                <Input
                  type="date"
                  disabled={newExpIsCurrent}
                  value={newExpEndDate}
                  onChange={(e) => setNewExpEndDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white disabled:bg-slate-100 border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-slate-700">সংক্ষিপ্ত দায়িত্ব বা ভূমিকা (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="আপনার প্রধান কাজ বা দায়িত্ব সংক্ষেপে লিখুন..."
                  value={newExpResponsibilities}
                  onChange={(e) => setNewExpResponsibilities(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!newExpDesignation.trim() || !newExpOrg.trim()}
                loading={isSavingExp}
                loadingText="সংরক্ষণ হচ্ছে..."
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                অভিজ্ঞতা যোগ করুন
              </Button>
            </div>
          </form>
          )}

          {/* Current Experience List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800">সংরক্ষিত অভিজ্ঞতার তালিকা ({(profile.experiences || []).length} টি)</h4>
            {(profile.experiences || []).length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
                কোনো কাজের অভিজ্ঞতা যুক্ত নেই। প্রযোজ্য হলে উপরের ফর্ম ব্যবহার করে অভিজ্ঞতা যোগ করুন।
              </div>
            ) : (
              <div className="space-y-3">
                {(profile.experiences || []).map((exp: any) => (
                  <div key={exp.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="font-bold text-sm text-slate-900">{exp.designation}</div>
                      <div className="text-xs font-semibold text-slate-600 flex items-center gap-2">
                        <span>{exp.organization}</span>
                        <span>•</span>
                        <span className="text-slate-800 font-semibold">
                          {exp.startDate || 'N/A'} হতে {exp.isCurrent ? 'বর্তমান পর্যন্ত' : (exp.endDate || 'N/A')}
                        </span>
                      </div>
                      {exp.responsibilities && (
                        <p className="text-xs text-slate-500 pt-1 leading-relaxed">{exp.responsibilities}</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteExperience(exp.id)}
                      title="মুছুন"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Language Proficiency Section */}
          <div className="space-y-3 pt-5 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-800">ভাষা পারদর্শিতা (Languages)</h4>
                <p className="text-[11px] text-slate-500">আপনার জানা ভাষাগুলো যুক্ত করুন (যেমন: বাংলা, English, আরবি)।</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {['বাংলা', 'English', 'আরবি', 'হিন্দি'].map((lang) => {
                  const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                  const exists = currentLangs.some((l: any) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === lang.toLowerCase());
                  if (exists) return null;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        const next = [...currentLangs, lang];
                        void syncProfileToServer({ ...profile, languages: next } as any);
                      }}
                      className="px-2 py-0.5 bg-slate-50 border border-slate-200 hover:border-emerald-400 rounded-lg text-slate-700 font-semibold cursor-pointer"
                    >
                      + {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap min-h-12 p-3 bg-slate-50 rounded-2xl border border-slate-200">
              {(!Array.isArray((profile as any).languages) || (profile as any).languages.length === 0) ? (
                <span className="text-xs text-slate-400">এখনও কোনো ভাষা যোগ করা হয়নি।</span>
              ) : (
                (profile as any).languages.map((lang: any, lIdx: number) => {
                  const label = typeof lang === 'string' ? lang : (lang?.name || lang?.label || '');
                  if (!label) return null;
                  return (
                    <span key={lIdx} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-slate-900 border border-slate-200 rounded-xl text-xs font-bold shadow-2xs">
                      <span>{label}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                          const next = currentLangs.filter((_: any, i: number) => i !== lIdx);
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
                    const clean = newLanguage.trim();
                    if (!clean) return;
                    const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                    if (!currentLangs.some((l: any) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === clean.toLowerCase())) {
                      void syncProfileToServer({ ...profile, languages: [...currentLangs, clean] } as any);
                    }
                    setNewLanguage('');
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
                onClick={() => {
                  const clean = newLanguage.trim();
                  if (!clean) return;
                  const currentLangs = Array.isArray((profile as any).languages) ? (profile as any).languages : [];
                  if (!currentLangs.some((l: any) => String(typeof l === 'string' ? l : l?.name || '').toLowerCase() === clean.toLowerCase())) {
                    void syncProfileToServer({ ...profile, languages: [...currentLangs, clean] } as any);
                  }
                  setNewLanguage('');
                }}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                যুক্ত করুন
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Career Preferences */}
      {activeTab === 'preferences' && (
        <form onSubmit={handleSavePreferences} className="bg-white/90 backdrop-blur-md p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="space-y-1">
            <h3 className="font-bold text-slate-900 text-base">
              ক্যারিয়ার ও কর্মসংস্থান অগ্রাধিকার (Career Preferences)
            </h3>
            <p className="text-xs text-slate-500">
              আপনার পছন্দের ক্যাটাগরি, প্রতিষ্ঠানের ধরন এবং প্রত্যাশিত বেতন নির্ধারণ করুন যাতে স্মার্ট ম্যাচিং ইঞ্জিন প্রাসঙ্গিক চাকরিগুলোকে তালিকার শীর্ষে প্রদর্শন করতে পারে।
            </p>
          </div>

          <div className="space-y-5 text-xs">
            {/* Preferred Categories */}
            <div className="space-y-2">
              <label className="font-bold text-slate-800 block">পছন্দের চাকরির ক্ষেত্র বা ক্যাটাগরি (একাধিক নির্বাচনযোগ্য)</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'govt', label: 'সরকারি চাকরি' },
                  { id: 'bank', label: 'ব্যাংক ও আর্থিক' },
                  { id: 'teacher', label: 'শিক্ষক নিয়োগ' },
                  { id: 'defense', label: 'প্রতিরক্ষা ও বাহিনী' },
                  { id: 'railway', label: 'বাংলাদেশ রেলওয়ে' },
                  { id: 'ngo', label: 'এনজিও ও উন্নয়ন' },
                  { id: 'private', label: 'প্রাইভেট ও কর্পোরেট' },
                  { id: 'engineer', label: 'প্রকৌশল ও কারিগরি' }
                ].map((cat) => {
                  const isChecked = prefCategories.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`p-3 rounded-xl border cursor-pointer font-bold transition-all flex items-center gap-2 ${
                        isChecked ? 'bg-white border-slate-400 text-slate-950 shadow-xs ring-1 ring-slate-900/5' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) setPrefCategories([...prefCategories, cat.id]);
                          else setPrefCategories(prefCategories.filter(c => c !== cat.id));
                        }}
                        className="accent-slate-800 rounded"
                      />
                      <span>{cat.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Preferred Org Types */}
            <div className="space-y-2">
              <label className="font-bold text-slate-800 block">পছন্দের প্রতিষ্ঠানের ধরন</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'government', label: 'সরকারি প্রতিষ্ঠান' },
                  { id: 'bank', label: 'ব্যাংক ও আর্থিক প্রতিষ্ঠান' },
                  { id: 'autonomous', label: 'স্বায়ত্তশাসিত সংস্থা' },
                  { id: 'ngo', label: 'এনজিও ও আন্তর্জাতিক সংস্থা' },
                  { id: 'private_company', label: 'প্রাইভেট ও করপোরেট কোম্পানি' },
                  { id: 'multinational', label: 'মাল্টিন্যাশনাল কোম্পানি' }
                ].map((org) => {
                  const isChecked = prefOrgTypes.includes(org.id);
                  return (
                    <label
                      key={org.id}
                      className={`p-3 rounded-xl border cursor-pointer font-bold transition-all flex items-center gap-2 ${
                        isChecked ? 'bg-white border-slate-400 text-slate-950 shadow-xs ring-1 ring-slate-900/5' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) setPrefOrgTypes([...prefOrgTypes, org.id]);
                          else setPrefOrgTypes(prefOrgTypes.filter(o => o !== org.id));
                        }}
                        className="accent-slate-800 rounded"
                      />
                      <span>{org.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Preferred Divisions & Minimum Salary */}
            {/* Professional Summary & Career Objectives (Matches Admin 360 Workspace) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="space-y-1.5 md:col-span-2">
                <label className="font-bold text-slate-800 block">ক্যারিয়ার উদ্দেশ্য (Career Objective)</label>
                <textarea
                  rows={2}
                  placeholder="যেমন: সরকারি বা স্বায়ত্তশাসিত প্রতিষ্ঠানে আইসিটি বা সাধারণ প্রশাসনিক পদে দায়িত্বশীল ভূমিকা পালন করা..."
                  value={profile.careerObjective || ''}
                  onChange={(e) => setProfile({ ...profile, careerObjective: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="font-bold text-slate-800 block">পেশাগত সারসংক্ষেপ (Professional Summary)</label>
                <textarea
                  rows={2}
                  placeholder="আপনার পূর্ববর্তী কাজের অভিজ্ঞতা বা সামগ্রিক দক্ষতার সংক্ষিপ্ত বিবরণ..."
                  value={profile.professionalSummary || ''}
                  onChange={(e) => setProfile({ ...profile, professionalSummary: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">বর্তমান পদবি (Current Position — যদি থাকে)</label>
                <Input
                  type="text"
                  placeholder="যেমন: কম্পিউটার অপারেটর / ডাটা এন্ট্রি অ্যাসিস্ট্যান্ট"
                  value={profile.currentPosition || ''}
                  onChange={(e) => setProfile({ ...profile, currentPosition: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">বর্তমান প্রতিষ্ঠান (Current Organization — যদি থাকে)</label>
                <Input
                  type="text"
                  placeholder="যেমন: বাংলাদেশ কম্পিউটার কাউন্সিল / ফ্রিল্যান্সার"
                  value={profile.currentOrganization || ''}
                  onChange={(e) => setProfile({ ...profile, currentOrganization: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="font-bold text-slate-800 block">পছন্দের কর্মসংস্থান বিভাগ</label>
                <div className="grid grid-cols-2 gap-2">
                  {['DHAKA', 'CHITTAGONG', 'RAJSHAHI', 'KHULNA', 'BARISAL', 'SYLHET', 'RANGPUR', 'MYMENSINGH'].map((div) => {
                    const isChecked = prefDivisions.includes(div);
                    return (
                      <label
                        key={div}
                        className={`p-2.5 rounded-xl border cursor-pointer font-bold transition-all flex items-center gap-2 text-[11px] ${
                          isChecked ? 'bg-white border-slate-400 text-slate-950 shadow-xs ring-1 ring-slate-900/5' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) setPrefDivisions([...prefDivisions, div]);
                            else setPrefDivisions(prefDivisions.filter(d => d !== div));
                          }}
                          className="accent-slate-800 rounded"
                        />
                        <span>{BD_DIVISIONS_MAP[div]?.bn || div}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 block">প্রত্যাশিত সর্বনিম্ন মাসিক মূল বেতন (BDT)</label>
                  <Input
                    type="number"
                    placeholder="যেমন: ২৫০০০"
                    value={prefSalaryMin}
                    onChange={(e) => setPrefSalaryMin(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15 focus:bg-white outline-none"
                  />
                  <p className="text-[11px] text-slate-400">সরকারি চাকরির ক্ষেত্রে স্কেল অনুযায়ী স্বয়ংক্রিয়ভাবে গণনা হবে।</p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-700 leading-relaxed">
                  <strong>টিপস:</strong> আপনি যে ক্যাটাগরি ও বিভাগগুলো নির্বাচন করবেন, সেই ফিল্ডের নতুন সার্কুলার প্রকাশিত হওয়ামাত্রই আপনার ড্যাশবোর্ডে অগ্রাধিকার ভিত্তিতে নোটিফিকেশন পৌঁছাবে।
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={isSavingPrefs}
              loadingText="সংরক্ষণ হচ্ছে..."
              leftIcon={<Save className="w-4 h-4" />}
            >
              পছন্দসমূহ সংরক্ষণ করুন
            </Button>
          </div>
        </form>
      )}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-xs font-semibold text-slate-500">
          প্রোফাইল লোড হচ্ছে...
        </div>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}
