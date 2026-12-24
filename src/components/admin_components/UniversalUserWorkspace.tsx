'use client';


import { showAlert, showConfirm } from '@/lib/sweetalert';
import UsernameAvailabilityInput from '@/components/shared/UsernameAvailabilityInput';
import CareerPreferencesSection from '@/components/shared/CareerPreferencesSection';
import AddressLocationFields from '@/components/shared/AddressLocationFields';
import EducationFormFields from '@/components/shared/EducationFormFields';
import { QUOTA_SELECT_OPTIONS } from '@/constants';
import { useUrlTab } from '@/hooks/useUrlTab';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  User,
  Briefcase,
  GraduationCap,
  Award,
  Sliders,
  Heart,
  FileText,
  Bookmark,
  Bell,
  Shield,
  FileEdit,
  History,
  Save,
  Check,
  X,
  AlertTriangle,
  Trash2,
  Plus,
  ExternalLink,
  Eye,
  RefreshCw,
  Copy,
  Sparkles,
  Clock,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  CheckCircle2,
  Lock,
  KeyRound,
  Send,
  Building,
  Layers,
  ChevronRight,
  ShieldAlert,
  AlertCircle,
  CreditCard,
  LogIn,
  ArrowLeft,
  Upload
} from 'lucide-react';
import { CandidateProfile, EducationRecord, ExperienceRecord, CandidateDocument } from '@/types';
import {
  BD_DIVISIONS_EN,
  BD_DIVISIONS_MAP,
  BD_EDUCATION_BOARDS,
  EDUCATION_LEVEL_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  RELIGION_OPTIONS,
  RESULT_TYPE_OPTIONS,
  SKILL_PROFICIENCY_OPTIONS,
  getDistrictsForDivision,
  getDivisionForDistrict,
  getSkillProficiencyLabel,
  getUpazilasForDistrict,
  normalizeToEnglishDistrict,
  normalizeToEnglishDivision,
  sortEducationsHighestFirst,
} from '@/constants';
import FluidTabBar from './layout/FluidTabBar';
import { CustomSelect } from '@/components/ui/Select';
import { toBanglaNumber } from '@/lib/utils';
import { fetchAdmin } from '@/lib/axios';

const formatFileSize = (size: any): string => {
  if (size === null || size === undefined || size === '') return 'PDF/JPG';
  if (typeof size === 'string' && /[a-zA-Z]/.test(size) && isNaN(Number(size))) {
    return size;
  }
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes <= 0) return 'PDF/JPG';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatSafeDate = (val: any, withTime = false): string => {
  if (!val) return 'তারিখ নেই';
  const d = new Date(val);
  if (isNaN(d.getTime())) {
    return typeof val === 'string' && val.trim() ? val : 'তারিখ নেই';
  }
  return withTime ? d.toLocaleString('bn-BD') : d.toLocaleDateString('bn-BD');
};

const normalizeEduLevel = (raw?: string): string => {
  const val = String(raw || '').trim();
  if (!val) return 'স্নাতক (অনার্স)';
  if (EDUCATION_LEVEL_OPTIONS.some((o) => o.value === val)) return val;
  const low = val.toLowerCase();
  if (low.includes('jsc') || low.includes('jdc') || low.includes('জেএসসি') || low.includes('৮ম')) return 'জেএসসি (JSC) / জেডিসি (JDC)';
  if (low === 'ssc' || low.includes('ssc') || low.includes('dakhil') || low.includes('এসএসসি') || low.includes('মাধ্যমিক')) {
    if (!low.includes('উচ্চ') && !low.includes('hsc')) return 'মাধ্যমিক (SSC)';
  }
  if (low === 'hsc' || low.includes('hsc') || low.includes('alim') || low.includes('এইচএসসি') || low.includes('উচ্চ মাধ্যমিক')) return 'উচ্চ মাধ্যমিক (HSC)';
  if (low.includes('diploma') || low.includes('ডিপ্লোমা')) return 'ডিপ্লোমা ইন ইঞ্জিনিয়ারিং';
  if (low.includes('পাস কোর্স') || low.includes('pass course') || low === 'degree') return 'ডিগ্রি (পাস কোর্স)';
  if (low.includes('master') || low.includes('msc') || low.includes('ma') || low.includes('mba') || low.includes('মাস্টার্স') || low.includes('স্নাতকোত্তর') || low.includes('কামিল')) return 'স্নাতকোত্তর (মাস্টার্স)';
  if (low.includes('phd') || low.includes('mphil') || low.includes('doctor') || low.includes('পিএইচডি') || low.includes('এমফিল')) return 'উচ্চতর গবেষণা (এমফিল / পিএইচডি)';
  if (low.includes('honour') || low.includes('graduation') || low.includes('bachelor') || low.includes('bsc') || low.includes('bba') || low.includes('ba') || low.includes('অনার্স') || low.includes('স্নাতক')) return 'স্নাতক (অনার্স)';
  return val;
};

const VALID_RESULT_TYPES = new Set(['CGPA', 'GPA', 'DIVISION', 'CLASS', 'PASS_FAIL']);

const normalizeEducationRecord = (edu: any): EducationRecord => {
  const rawResultType = String(edu?.resultType || edu?.gpaType || '').trim();
  const isNumericResultType = rawResultType !== '' && !isNaN(Number(rawResultType));
  const normalizedResultType = VALID_RESULT_TYPES.has(rawResultType.toUpperCase())
    ? rawResultType.toUpperCase()
    : (edu?.cgpa ? 'CGPA' : 'GPA');

  const resolvedResult =
    edu?.result ??
    edu?.gpaCgpa ??
    edu?.gpa ??
    edu?.cgpa ??
    edu?.grade ??
    edu?.marks ??
    (isNumericResultType ? rawResultType : '');

  const rawBoardOrUni =
    edu?.boardOrUni ||
    edu?.boardUniversity ||
    edu?.boardOrUniversity ||
    edu?.institution ||
    '';

  return {
    ...edu,
    level: normalizeEduLevel(edu?.level || edu?.degreeLevel || edu?.examLevel || edu?.exam || edu?.degree),
    degree: edu?.degree || edu?.examTitle || edu?.degreeName || edu?.examName || edu?.level || '',
    board: edu?.board || '',
    university: edu?.university || edu?.institute || '',
    boardOrUni: rawBoardOrUni || [edu?.board, edu?.university || edu?.institute].filter(Boolean).join(' / '),
    year: String(edu?.year || edu?.passingYear || edu?.passYear || ''),
    result: resolvedResult !== undefined && resolvedResult !== null ? String(resolvedResult) : '',
    resultType: normalizedResultType as any,
    roll: String(edu?.roll || edu?.rollNo || edu?.rollNumber || ''),
    reg: String(edu?.reg || edu?.regNo || edu?.registrationNumber || edu?.registrationNo || ''),
  };
};

const normalizeQuotaValue = (q?: string | null): string => {
  const raw = String(q || 'none').trim();
  const val = raw.toLowerCase();
  if (!val || val === 'none') return 'none';
  if (val === 'ethnic_minority') return 'tribal';
  if (QUOTA_SELECT_OPTIONS.some((o) => o.value === val)) return val;
  return 'other';
};

const getQuotaLabel = (q?: string | null): string => {
  const raw = String(q || 'none').trim();
  const norm = normalizeQuotaValue(raw);
  if (norm === 'other' && raw && raw.toLowerCase() !== 'other') {
    return raw;
  }
  return QUOTA_SELECT_OPTIONS.find((o) => o.value === norm)?.label || 'সাধারণ প্রার্থী (কোনো কোটা প্রযোজ্য নয়)';
};

const getEntryLabel = (entry: any): string => {
  if (typeof entry === 'string') return entry;
  if (entry && typeof entry === 'object') {
    return String(entry.name || entry.title || entry.label || entry.skill || entry.language || '');
  }
  return '';
};

const normalizeSkillOrLangList = (list: any): string[] => {
  if (!Array.isArray(list)) return [];
  return list.map(getEntryLabel).filter((s) => s.trim().length > 0);
};

const serializeSkillEntries = (list: any): Array<{ id: string; name: string; proficiency: string }> => {
  if (!Array.isArray(list)) return [];
  return list
    .map((entry: any, idx: number) => {
      const name = getEntryLabel(entry).trim();
      if (!name) return null;
      const prof =
        entry && typeof entry === 'object' && entry.proficiency
          ? String(entry.proficiency).trim()
          : 'INTERMEDIATE';
      const id =
        entry && typeof entry === 'object' && entry.id
          ? String(entry.id)
          : `sk_${Date.now()}_${idx}`;
      return { id, name, proficiency: prof };
    })
    .filter(Boolean) as Array<{ id: string; name: string; proficiency: string }>;
};

const getPrimaryJobDesignation = (experiences: any[] | undefined, currentPosition?: string): string => {
  const explicit = String(currentPosition || '').trim();
  if (explicit) return explicit;
  const list = Array.isArray(experiences) ? experiences : [];
  if (list.length === 0) return 'ফ্রেশার';
  const currentExp = list.find((e) => Boolean(e?.isCurrent));
  if (currentExp?.designation) return String(currentExp.designation);
  const sortedByStart = [...list].sort((a, b) =>
    String(b?.startDate || '').localeCompare(String(a?.startDate || '')),
  );
  return String(sortedByStart[0]?.designation || list[list.length - 1]?.designation || 'ফ্রেশার');
};

export interface UniversalUserWorkspaceProps {
  candidateId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveSuccess: (updatedCandidate: any) => void;
  onOpenSmsModal?: (candidate: any) => void;
}

type UserWorkspaceTab =
  | 'overview'
  | 'personal'
  | 'professional'
  | 'education'
  | 'experience'
  | 'skills'
  | 'preferences'
  | 'documents'
  | 'applications'
  | 'wallet'
  | 'saved_jobs'
  | 'notifications'
  | 'security'
  | 'admin_notes'
  | 'audit_log';

export default function UniversalUserWorkspace({
  candidateId,
  isOpen,
  onClose,
  onSaveSuccess,
  onOpenSmsModal
}: UniversalUserWorkspaceProps) {
  // Navigation tab
  const [activeTab, setActiveTab] = useUrlTab<UserWorkspaceTab>('overview');

  // Candidate Data State
  const [formData, setFormData] = useState<Partial<CandidateProfile>>({});
  const [initialData, setInitialData] = useState<Partial<CandidateProfile>>({});
  const [documents, setDocuments] = useState<CandidateDocument[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [savedJobs, setSavedJobs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [adjAmount, setAdjAmount] = useState<string>('');
  const [adjType, setAdjType] = useState<'credit' | 'debit'>('credit');
  const [adjReason, setAdjReason] = useState<string>('');
  const [isAdjustingBalance, setIsAdjustingBalance] = useState<boolean>(false);
  
  // UI Loading & Save States
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUsernameValid, setIsUsernameValid] = useState(true);
  const [autoSavedNotice, setAutoSavedNotice] = useState(false);
  const autoSaveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestSnapshotRef = React.useRef<string>('');
  const [saveSuccessToast, setSaveSuccessToast] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Sub-forms & Modals
  const [editingEduIndex, setEditingEduIndex] = useState<number | null>(null);
  const [showEduModal, setShowEduModal] = useState(false);
  const [eduCustomLevelMode, setEduCustomLevelMode] = useState(false);
  const [eduCustomBoardMode, setEduCustomBoardMode] = useState(false);
  const [tempEdu, setTempEdu] = useState<Partial<EducationRecord>>({});

  const [editingExpIndex, setEditingExpIndex] = useState<number | null>(null);
  const [showExpModal, setShowExpModal] = useState(false);
  const [tempExp, setTempExp] = useState<Partial<ExperienceRecord>>({});

  // Temporary skill & language inputs
  const [newSkill, setNewSkill] = useState('');
  const [newSkillProficiency, setNewSkillProficiency] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'>('INTERMEDIATE');
  const [newLanguage, setNewLanguage] = useState('');

  // Admin note input
  const [newAdminNote, setNewAdminNote] = useState('');

  // Password reset modal state
  const [tempPasswordGenerated, setTempPasswordGenerated] = useState<string | null>(null);
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  // Document preview & upload/replace/approve state
  const [previewDocumentUrl, setPreviewDocumentUrl] = useState<string | null>(null);
  const [docActionId, setDocActionId] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [newDocType, setNewDocType] = useState('NID_CARD');
  const [newDocTitle, setNewDocTitle] = useState('');
  const uploadInputRef = React.useRef<HTMLInputElement | null>(null);
  const replaceInputRef = React.useRef<HTMLInputElement | null>(null);
  const [replaceTargetDoc, setReplaceTargetDoc] = useState<any | null>(null);

  // Load candidate full details on open
  useEffect(() => {
    if (isOpen && candidateId) {
      loadCandidateData(candidateId);
      setSaveError(null);
      setSaveSuccessToast(null);
      setTempPasswordGenerated(null);
    }
  }, [isOpen, candidateId]);

  const loadCandidateData = async (id: string) => {
    try {
      setLoading(true);
      const res = await fetchAdmin(`/api/admin/candidates/${id}`);
      const data = await res.json();
      if (data.success && data.candidate) {
        const rawEdu = Array.isArray(data.candidate.education) && data.candidate.education.length > 0
          ? data.candidate.education
          : Array.isArray(data.candidate.educations)
          ? data.candidate.educations
          : [];
        const pDetails = data.candidate.presentAddressDetails && typeof data.candidate.presentAddressDetails === 'object'
          ? data.candidate.presentAddressDetails
          : {};
        const permDetails = data.candidate.permanentAddressDetails && typeof data.candidate.permanentAddressDetails === 'object'
          ? data.candidate.permanentAddressDetails
          : {};
        const rawDistrict = data.candidate.district || pDetails.district || 'Dhaka';
        const rawDivision = data.candidate.division || pDetails.division || 'Dhaka';
        const normDist = normalizeToEnglishDistrict(rawDistrict) || rawDistrict;
        const expectedDivForDist = getDivisionForDistrict(normDist);
        let normDiv = normalizeToEnglishDivision(rawDivision) || rawDivision;
        const validDistrictsForDiv = getDistrictsForDivision(normDiv).map((d) => d.en);
        if (expectedDivForDist && !validDistrictsForDiv.includes(normDist)) {
          normDiv = expectedDivForDist;
        }
        const prefsObj =
          data.candidate.careerPreferences && typeof data.candidate.careerPreferences === 'object'
            ? data.candidate.careerPreferences
            : {};
        const resolvedSalary =
          (data.candidate as any).expectedSalary ||
          (prefsObj.preferredSalaryMin !== undefined && prefsObj.preferredSalaryMin !== null && prefsObj.preferredSalaryMin !== ''
            ? String(prefsObj.preferredSalaryMin)
            : '') ||
          (prefsObj.expectedSalary !== undefined && prefsObj.expectedSalary !== null
            ? String(prefsObj.expectedSalary)
            : '');
        const resolvedUpazila =
          (data.candidate as any).upazila ||
          pDetails.upazilaThana ||
          pDetails.upazila ||
          pDetails.thana ||
          '';
        const normalizedCandidate = {
          ...data.candidate,
          nid: data.candidate.nid || (data.candidate as any).nidNumber || '',
          religion: data.candidate.religion || 'ইসলাম',
          nationality: data.candidate.nationality || 'বাংলাদেশি (Bangladeshi)',
          quota: (() => {
            const q = String(data.candidate.quota || 'none').trim();
            return q.toLowerCase() === 'ethnic_minority' ? 'tribal' : (q || 'none');
          })(),
          district: normDist,
          division: normDiv,
          upazila: resolvedUpazila,
          postOffice: (data.candidate as any).postOffice || pDetails.postOffice || '',
          postCode: (data.candidate as any).postCode || pDetails.postCode || '',
          presentAddressDetails: {
            ...pDetails,
            division: normDiv,
            district: normDist,
            upazilaThana: pDetails.upazilaThana || resolvedUpazila,
          },
          permanentAddressDetails: {
            ...permDetails,
          },
          expectedSalary: String(resolvedSalary || ''),
          address: data.candidate.address || data.candidate.presentAddress || '',
          experiences: data.candidate.experiences || data.candidate.workExperiences || [],
          skills: Array.isArray(data.candidate.skills) ? data.candidate.skills : [],
          languages: Array.isArray(data.candidate.languages) ? data.candidate.languages : [],
          education: sortEducationsHighestFirst(rawEdu.map(normalizeEducationRecord)),
        };
        setFormData(normalizedCandidate);
        setInitialData(normalizedCandidate);
        setDocuments(data.documents || data.candidate.documents || []);
        setApplications(data.applications || data.candidate.applications || []);
        setSavedJobs(data.savedJobs || data.candidate.savedJobs || []);
        setNotifications(data.notifications || data.candidate.notifications || []);
        setTransactions(data.transactions || data.candidate.transactions || []);
      } else {
        setSaveError(data.error || 'প্রার্থীর তথ্য লোড করা যায়নি');
      }
    } catch (err: any) {
      setSaveError(err.message || 'নেটওয়ার্ক এরর');
    } finally {
      setLoading(false);
    }
  };

  // Track dirty changes
  const formSnapshot = useMemo(() => JSON.stringify(formData), [formData]);
  latestSnapshotRef.current = formSnapshot;

  const isDirty = useMemo(() => {
    return formSnapshot !== JSON.stringify(initialData);
  }, [formSnapshot, initialData]);

  // Auto-save any change after a short 650ms debounce (manual Save remains optional)
  useEffect(() => {
    if (loading || !candidateId || !isDirty || !isUsernameValid || isSaving) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setTimeout(() => {
      void handleSave(undefined, undefined, true);
    }, 650);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [formSnapshot, loading, candidateId, isDirty, isUsernameValid, isSaving]);

  // Window beforeunload warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const updateField = (field: keyof CandidateProfile, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Safe Close
  const handleSafeClose = async () => {
    if (isDirty) {
      if (await showConfirm('আপনার কিছু পরিবর্তন এখনো সংরক্ষিত হয়নি। আপনি কি নিশ্চিত যে উইন্ডো বন্ধ করতে চান?')) {
        onClose();
      }
    } else {
      onClose();
    }
  };

  const handleRejectDocument = async (doc: any) => {
    if (!doc?.id) return;
    setDocActionId(doc.id);
    try {
      const res = await fetchAdmin(`/api/admin/documents/${doc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'REJECTED', isVerified: false, verificationStatus: 'rejected' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || 'ডকুমেন্ট প্রত্যাখ্যান ব্যর্থ হয়েছে');
      }
      setDocuments((prev) =>
        prev.map((d: any) =>
          d.id === doc.id ? { ...d, status: 'REJECTED', isVerified: false, verificationStatus: 'rejected' } : d
        )
      );
      setSaveSuccessToast('ডকুমেন্ট প্রত্যাখ্যান করা হয়েছে।');
      setTimeout(() => setSaveSuccessToast(null), 3500);
    } catch (err: any) {
      showAlert(err.message || 'ডকুমেন্ট প্রত্যাখ্যান ব্যর্থ হয়েছে');
    } finally {
      setDocActionId(null);
    }
  };

  const handleDeleteDocument = async (doc: any) => {
    if (!doc?.id) return;
    if (!await showConfirm(`আপনি কি নিশ্চিত যে "${doc.title || doc.fileName || doc.type}" ডকুমেন্টটি মুছে ফেলতে চান?`)) return;
    setDocActionId(doc.id);
    try {
      let res = await fetchAdmin(`/api/admin/documents/${doc.id}`, { method: 'DELETE' });
      if (res.status === 404) {
        res = await fetchAdmin(`/api/candidate/documents/${doc.id}`, { method: 'DELETE' });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || 'ডকুমেন্ট মুছে ফেলা সম্ভব হয়নি');
      }
      setDocuments((prev) => prev.filter((d: any) => d.id !== doc.id));
      setSaveSuccessToast('ডকুমেন্ট সফলভাবে মুছে ফেলা হয়েছে!');
      setTimeout(() => setSaveSuccessToast(null), 3500);
    } catch (err: any) {
      showAlert(err.message || 'ডকুমেন্ট মুছে ফেলা ব্যর্থ হয়েছে');
    } finally {
      setDocActionId(null);
    }
  };

  const handleApproveDocument = async (doc: any) => {
    if (!doc?.id) return;
    setDocActionId(doc.id);
    try {
      const res = await fetchAdmin(`/api/admin/documents/${doc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'VERIFIED', isVerified: true, verificationStatus: 'VERIFIED' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || 'ডকুমেন্ট অনুমোদন ব্যর্থ হয়েছে');
      }
      setDocuments((prev) =>
        prev.map((d: any) => (d.id === doc.id ? { ...d, status: 'VERIFIED', isVerified: true, verificationStatus: 'VERIFIED' } : d))
      );
      setSaveSuccessToast('ডকুমেন্ট সফলভাবে অনুমোদিত হয়েছে!');
      setTimeout(() => setSaveSuccessToast(null), 3500);
    } catch (err: any) {
      showAlert(err.message || 'ডকুমেন্ট অনুমোদন ব্যর্থ হয়েছে');
    } finally {
      setDocActionId(null);
    }
  };

  const handleUploadOrReplaceDocument = async (file: File, targetDoc?: any) => {
    if (!candidateId || !file) return;
    setIsUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('docType', targetDoc?.type || newDocType);
      fd.append('docTitle', targetDoc?.title || newDocTitle.trim() || file.name);
      if (targetDoc?.id) fd.append('replaceDocumentId', targetDoc.id);

      const uploadRes = await fetchAdmin(`/api/admin/candidates/${candidateId}/documents`, {
        method: 'POST',
        body: fd,
      });
      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || uploadData.success === false) {
        throw new Error(uploadData.error || uploadData.message || 'ফাইল আপলোড ব্যর্থ হয়েছে');
      }

      await loadCandidateData(candidateId);
      setNewDocTitle('');
      setSaveSuccessToast(targetDoc ? 'ডকুমেন্ট সফলভাবে প্রতিস্থাপিত হয়েছে!' : 'নতুন ডকুমেন্ট সফলভাবে আপলোড হয়েছে!');
      setTimeout(() => setSaveSuccessToast(null), 3500);
    } catch (err: any) {
      showAlert(err.message || 'ডকুমেন্ট আপলোড ব্যর্থ হয়েছে');
    } finally {
      setIsUploadingDoc(false);
      setReplaceTargetDoc(null);
    }
  };

  const handleDeleteCandidate = async () => {
    if (!candidateId) return;
    if (!await showConfirm(`সতর্কবার্তা: আপনি কি নিশ্চিত যে "${formData.name || 'প্রার্থী'}" সম্পূর্ণভাবে মুছে ফেলতে চান?`)) return;
    try {
      const res = await fetchAdmin(`/api/admin/candidates/${candidateId}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'প্রার্থী মুছে ফেলা সম্ভব হয়নি');
      }
      onClose();
    } catch (err: any) {
      showAlert(err.message || 'প্রার্থী মুছে ফেলা ব্যর্থ হয়েছে');
    }
  };

  // Save Candidate Changes (auto-triggered on edits or optional manual flush)
  const handleSave = async (extraPayload?: any, customSuccessMsg?: string, isAutoSave = false) => {
    if (!candidateId) return;
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (!extraPayload && !isUsernameValid) {
      setSaveError('অনুগ্রহ করে একটি সঠিক ও ব্যবহারযোগ্য ইউজারনেম দিন।');
      return;
    }
    const sentSnapshot = latestSnapshotRef.current;
    setIsSaving(true);
    setSaveError(null);
    if (!isAutoSave) {
      setSaveSuccessToast(null);
    }

    try {
      const upazilaVal = (formData as any).upazila || (formData.presentAddressDetails as any)?.upazilaThana || '';
      const presentDetailsPayload = {
        ...(formData.presentAddressDetails || {}),
        division: formData.division || (formData.presentAddressDetails as any)?.division || '',
        district: formData.district || (formData.presentAddressDetails as any)?.district || '',
        upazilaThana: upazilaVal,
        upazila: upazilaVal,
        thana: upazilaVal,
        postOffice: (formData as any).postOffice || (formData.presentAddressDetails as any)?.postOffice || '',
        postCode: (formData as any).postCode || (formData.presentAddressDetails as any)?.postCode || '',
      };
      const prefsObj = ((formData as any).careerPreferences && typeof (formData as any).careerPreferences === 'object')
        ? { ...(formData as any).careerPreferences }
        : {};
      if (formData.expectedSalary !== undefined && String(formData.expectedSalary).trim() !== '') {
        const parsedSal = Number(String(formData.expectedSalary).replace(/[^0-9.]/g, ''));
        if (Number.isFinite(parsedSal) && parsedSal > 0) {
          prefsObj.preferredSalaryMin = parsedSal;
        }
      }
      const payload = {
        ...formData,
        nid: formData.nid || (formData as any).nidNumber || '',
        nidNumber: formData.nid || (formData as any).nidNumber || '',
        quota: (() => {
          const rawQ = String(formData.quota || 'none').trim();
          return rawQ.toLowerCase() === 'ethnic_minority' ? 'tribal' : (rawQ || 'none');
        })(),
        presentAddress: formData.address || (formData as any).presentAddress || '',
        presentAddressDetails: presentDetailsPayload,
        careerPreferences: prefsObj,
        workExperiences: formData.experiences || (formData as any).workExperiences || [],
        skills: serializeSkillEntries(formData.skills),
        languages: normalizeSkillOrLangList(formData.languages),
        ...(extraPayload || {})
      };

      const res = await fetchAdmin(`/api/admin/candidates/${candidateId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'তথ্য সংরক্ষণ করা সম্ভব হয়নি।');
      }

      const returnedEduRaw = Array.isArray(data.candidate?.education) && data.candidate.education.length > 0
        ? data.candidate.education
        : Array.isArray(data.candidate?.educations) && data.candidate.educations.length > 0
        ? data.candidate.educations
        : null;
      const mergedPDetails = data.candidate?.presentAddressDetails && typeof data.candidate.presentAddressDetails === 'object'
        ? data.candidate.presentAddressDetails
        : (formData.presentAddressDetails || {});
      const mergedUpazila =
        (data.candidate as any)?.upazila ||
        (mergedPDetails as any).upazilaThana ||
        (mergedPDetails as any).upazila ||
        (mergedPDetails as any).thana ||
        (formData as any).upazila ||
        '';
      const mergedPrefs =
        data.candidate?.careerPreferences && typeof data.candidate.careerPreferences === 'object'
          ? data.candidate.careerPreferences
          : (formData.careerPreferences || {});
      const mergedSalary =
        (data.candidate as any)?.expectedSalary ||
        ((mergedPrefs as any)?.preferredSalaryMin ? String((mergedPrefs as any).preferredSalaryMin) : '') ||
        formData.expectedSalary ||
        '';
      const mergedCandidate = {
        ...formData,
        ...data.candidate,
        upazila: mergedUpazila,
        expectedSalary: mergedSalary,
        education: returnedEduRaw
          ? sortEducationsHighestFirst(returnedEduRaw.map(normalizeEducationRecord))
          : (formData.education || []),
      };
      // Avoid overwriting newer keystrokes typed while the auto-save request was in flight
      if (latestSnapshotRef.current === sentSnapshot || extraPayload) {
        setFormData(mergedCandidate);
        setInitialData(mergedCandidate);
      } else {
        setInitialData(mergedCandidate);
      }
      if (isAutoSave) {
        setAutoSavedNotice(true);
        setTimeout(() => setAutoSavedNotice(false), 3000);
      } else {
        setSaveSuccessToast(customSuccessMsg || 'প্রার্থীর সকল তথ্য সফলভাবে ডাটাবেজে সংরক্ষিত হয়েছে!');
        setTimeout(() => setSaveSuccessToast(null), 4000);
      }
      onSaveSuccess(mergedCandidate);
    } catch (err: any) {
      setSaveError(err.message || 'সার্ভার এরর ঘটেছে।');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Save Admin Note
  const handleAddAdminNote = async () => {
    if (!newAdminNote.trim()) return;
    await handleSave({ adminNote: newAdminNote.trim() }, 'প্রশাসনিক নোট সফলভাবে যুক্ত হয়েছে!');
    setNewAdminNote('');
  };

  // Handle Secure Password Reset
  const handleGeneratePassword = async () => {
    const tempPass = 'CS' + Math.floor(100000 + Math.random() * 900000);
    if (!await showConfirm(`আপনি কি নিশ্চিত যে "${formData.name}" এর জন্য একটি নতুন রেন্ডম পাসওয়ার্ড (${tempPass}) তৈরি ও রিসেট করতে চান?`)) return;

    setIsResettingPassword(true);
    try {
      const res = await fetchAdmin(`/api/admin/candidates/${candidateId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          newPassword: tempPass,
          reason: 'অ্যাডমিন কর্তৃক সিকিউর টেম্পোরারি পাসওয়ার্ড রিসেট'
        })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setTempPasswordGenerated(tempPass);
      setSaveSuccessToast('পাসওয়ার্ড সফলভাবে রিসেট ও এনক্রিপ্ট করা হয়েছে!');
    } catch (err: any) {
      showAlert('পাসওয়ার্ড রিসেট ব্যর্থ: ' + err.message);
    } finally {
      setIsResettingPassword(false);
    }
  };

  // Handle 1-Click Candidate Impersonation (Login as Candidate)
  const [isImpersonating, setIsImpersonating] = useState(false);
  const handleImpersonate = async () => {
    if (!candidateId) return;
    setIsImpersonating(true);
    try {
      const res = await fetchAdmin('/api/admin/impersonate', {
        method: 'POST',
        body: JSON.stringify({ candidateId })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'ইমপারসোনেশন ব্যর্থ হয়েছে');
      }
      window.location.href = data.redirectUrl || '/dashboard';
    } catch (err: any) {
      showAlert(err.message || 'ইমপারসোনেশন ব্যর্থ হয়েছে');
      setIsImpersonating(false);
    }
  };

  // Unified 8-pillar weighted profile completeness matching backend computeProfileCompleteness & user dashboard
  const profileScore = useMemo(() => {
    const isRealAsset = (url?: string | null, placeholder?: string) => {
      const s = String(url || '').trim();
      if (!s || s.length < 15) return false;
      if (s.includes('data:image/svg+xml')) return false;
      if (placeholder && s.includes(placeholder)) return false;
      return true;
    };

    const prefs = ((formData as any).careerPreferences || {}) as Record<string, any>;
    const prefCats = Array.isArray(prefs.preferredCategories || prefs.categories)
      ? (prefs.preferredCategories || prefs.categories)
      : [];
    const hasDob = Boolean(formData.dob && String(formData.dob).trim());
    const hasDistrict = Boolean(formData.district && String(formData.district).trim());
    const hasNid =
      String(formData.nid || '').trim().length >= 10 ||
      documents.some((d: any) => ['nid', 'nid_front', 'nid_back', 'nid_card'].includes(String(d?.slotType || d?.type || '').toLowerCase()));
    const hasPhoto =
      isRealAsset(formData.photoUrl, 'avatar-placeholder') ||
      isRealAsset((formData as any).avatarUrl, 'avatar-placeholder') ||
      documents.some((d: any) => ['photo', 'photo_300x300'].includes(String(d?.slotType || d?.type || '').toLowerCase()));
    const hasSignature =
      isRealAsset(formData.signatureUrl, 'signature-placeholder') ||
      documents.some((d: any) => ['signature', 'signature_300x80'].includes(String(d?.slotType || d?.type || '').toLowerCase()));
    const hasEdu = Array.isArray(formData.education) && formData.education.length > 0;
    const hasSkills = Array.isArray(formData.skills) && formData.skills.length > 0;
    const hasPrefs = prefCats.length > 0;

    let score = 0;
    if (hasDob) score += 15;
    if (hasDistrict) score += 10;
    if (hasNid) score += 15;
    if (hasPhoto) score += 15;
    if (hasSignature) score += 15;
    if (hasEdu) score += 20;
    if (hasSkills) score += 5;
    if (hasPrefs) score += 5;

    return Math.min(100, Math.max(0, Math.round(score)));
  }, [formData, documents]);

  if (!isOpen) return null;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl w-full flex flex-col shadow-xs border border-slate-200 overflow-hidden">

        {/* ============================================================== */}
        {/* 1. CLEAN WHITE TOP HEADER & CANDIDATE IDENTITY BAR */}
        {/* ============================================================== */}
        <header className="px-4 sm:px-6 py-4 sm:py-5 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <Link
              href="/admin?tab=candidate-directory"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0"
              title="প্রার্থী ডিরেক্টরিতে ফিরুন"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center overflow-hidden shrink-0">
              {formData.photoUrl ? (
                <img src={formData.photoUrl} alt={formData.name || 'User'} className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6 text-emerald-700" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-lg border border-slate-200">
                  @{String(formData.username || initialData?.username || 'candidate').replace(/^@+/, '')}
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                  formData.accountStatus === 'active' || !formData.accountStatus ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                  formData.accountStatus === 'suspended' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                  'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  {formData.accountStatus === 'suspended' ? 'স্থগিত' : formData.accountStatus === 'banned' ? 'নিষিদ্ধ' : 'সক্রিয়'}
                </span>
                {formData.isVerified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    ভেরিফাইড
                  </span>
                ) : (
                  <span className="text-[11px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg">
                    অযাচাইকৃত
                  </span>
                )}
                {isSaving ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    স্বয়ংক্রিয় সংরক্ষণ হচ্ছে...
                  </span>
                ) : autoSavedNotice && !isDirty ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    স্বয়ংক্রিয়ভাবে সংরক্ষিত
                  </span>
                ) : isDirty ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    অটো-সেভ অপেক্ষমাণ...
                  </span>
                ) : null}
              </div>
              <h1 className="text-lg font-black text-slate-900 truncate mt-1">
                {formData.name || 'অনির্ধারিত প্রার্থী'} {formData.nameBn ? `(${formData.nameBn})` : ''}
              </h1>
            </div>
          </div>

          {/* Header Action Controls */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
            {/* 1-Click Candidate Impersonation */}
            <button
              type="button"
              onClick={handleImpersonate}
              disabled={isImpersonating}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="প্রার্থীর ড্যাশবোর্ডে সরাসরি লগইন করুন ও দেখুন"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-700" />
              <span>{isImpersonating ? 'প্রবেশ হচ্ছে...' : 'প্রার্থী মোড'}</span>
            </button>

            {/* Direct SMS Modal Trigger */}
            {onOpenSmsModal && (
              <button
                type="button"
                onClick={() => onOpenSmsModal(formData)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5 cursor-pointer"
                title="প্রার্থীকে সরাসরি এসএমএস পাঠান"
              >
                <Send className="w-3.5 h-3.5 text-blue-600" />
                <span>এসএমএস</span>
              </button>
            )}

            {/* Save Button */}
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isSaving}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteCandidate}
              className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="প্রার্থী অ্যাকাউন্ট ডিলিট করুন"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ডিলিট</span>
            </button>
          </div>
        </header>

        {/* Save Notifications */}
        {saveSuccessToast && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 flex items-center justify-between text-xs font-bold text-emerald-800 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{saveSuccessToast}</span>
            </div>
            <button onClick={() => setSaveSuccessToast(null)} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {saveError && (
          <div className="bg-rose-50 border-b border-rose-200 px-6 py-2.5 flex items-center justify-between text-xs font-bold text-rose-800 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>{saveError}</span>
            </div>
            <button onClick={() => setSaveError(null)} className="text-rose-600 hover:text-rose-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* 2. TAB NAVIGATION BAR (13 ORGANIZED WORKSPACE TABS) */}
        {/* ============================================================== */}
        <div className="px-3 sm:px-6 py-2 bg-slate-100 border-b border-slate-200 overflow-x-auto shrink-0 scrollbar-none text-xs">
          <FluidTabBar
            tabs={[
              { id: 'overview', label: 'সারসংক্ষেপ', icon: LayoutDashboard },
              { id: 'personal', label: 'ব্যক্তিগত তথ্য', icon: User },
              { id: 'professional', label: 'পেশাগত তথ্য', icon: Briefcase },
              { id: 'education', label: 'শিক্ষাগত যোগ্যতা', icon: GraduationCap, badge: (formData.education || []).length },
              { id: 'experience', label: 'চাকরির অভিজ্ঞতা', icon: Award, badge: (formData.experiences || []).length },
              { id: 'skills', label: 'দক্ষতা ও ভাষা', icon: Sliders },
              { id: 'preferences', label: 'ক্যারিয়ার পছন্দ', icon: Heart },
              { id: 'documents', label: 'সার্টিফিকেট ও ফাইল', icon: FileText, badge: documents.length },
              { id: 'applications', label: 'চাকরির আবেদনসমূহ', icon: Briefcase, badge: applications.length },
              { id: 'wallet', label: 'ওয়ালেট ও লেনদেন', icon: CreditCard, badge: transactions.length },
              { id: 'saved_jobs', label: 'সংরক্ষিত চাকরি', icon: Bookmark, badge: savedJobs.length },
              { id: 'notifications', label: 'নোটিফিকেশন', icon: Bell, badge: notifications.length },
              { id: 'security', label: 'অ্যাকাউন্ট সিকিউরিটি', icon: Shield },
              { id: 'admin_notes', label: 'গোপন নোট', icon: FileEdit, badge: (formData.adminNotes || []).length },
              { id: 'audit_log', label: 'অডিট হিস্ট্রি', icon: History }
            ]}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(id as UserWorkspaceTab)}
            variant="slate"
            size="sm"
          />
        </div>

        {/* ============================================================== */}
        {/* 3. SCROLLABLE TAB CONTENT AREA */}
        {/* ============================================================== */}
        <div className="p-4 sm:p-6 lg:p-8 bg-slate-50/50 space-y-6">

          {/* ------------------------------------------------------------ */}
          {/* TAB 1: OVERVIEW */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Profile Completion Bar */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>প্রোফাইল পূর্ণাঙ্গতা স্কোর (Profile Completion Meter)</span>
                  </span>
                  <span className="text-emerald-700 font-black">{toBanglaNumber(profileScore)}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                    style={{ width: `${profileScore}%` }}
                  ></div>
                </div>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">শিক্ষাগত ডিগ্রি</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{toBanglaNumber((formData.education || []).length)} টি</div>
                  <span className="text-[11px] text-emerald-700 font-semibold mt-0.5 block">
                    সর্বোচ্চ: {(() => {
                      const highest = sortEducationsHighestFirst(formData.education || [])[0];
                      return highest?.degree || highest?.level || 'অনির্ধারিত';
                    })()}
                  </span>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">চাকরির অভিজ্ঞতা</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{toBanglaNumber((formData.experiences || []).length)} টি</div>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">পদবী: {getPrimaryJobDesignation(formData.experiences, formData.currentPosition)}</span>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">আপলোডকৃত ডকুমেন্ট</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{toBanglaNumber(documents.length)} টি</div>
                  <span className="text-[11px] text-blue-600 font-semibold mt-0.5 block">সার্টিফিকেট ও এনআইডি</span>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">সংরক্ষিত সার্কুলার</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{toBanglaNumber(savedJobs.length)} টি</div>
                  <span className="text-[11px] text-slate-500 font-semibold mt-0.5 block">আবেদন করেছেন: {toBanglaNumber(applications.length)} টি</span>
                </div>
              </div>

              {/* Contact & Personal Highlights */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                  <User className="w-4 h-4 text-emerald-600" />
                  <span>প্রার্থীর মৌলিক পরিচিতি (Candidate Snapshot)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">ফোন নম্বর</span>
                    <span className="text-slate-900 font-bold text-sm mt-0.5 block">{formData.phone || 'দেওয়া হয়নি'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">ইমেইল অ্যাড্রেস</span>
                    <span className="text-slate-900 font-bold text-sm mt-0.5 block truncate">{formData.email || 'দেওয়া হয়নি'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">নিজ জেলা ও বিভাগ</span>
                    <span className="text-slate-900 font-bold text-sm mt-0.5 block">{formData.district || 'অনির্ধারিত'} ({formData.division || 'বাংলাদেশ'})</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">জাতীয় পরিচয়পত্র (NID)</span>
                    <span className="text-slate-900 font-mono font-bold text-xs mt-0.5 block">{formData.nid || 'তথ্য নেই'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">জন্ম তারিখ ও লিঙ্গ</span>
                    <span className="text-slate-900 font-bold text-xs mt-0.5 block">{formData.dob || 'অনির্ধারিত'} • {formData.gender === 'female' ? 'নারী' : 'পুরুষ'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">বিশেষ কোটা</span>
                    <span className="text-emerald-800 font-bold text-xs mt-0.5 block">{getQuotaLabel(formData.quota)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 2: PERSONAL INFORMATION */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'personal' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                  <User className="w-4 h-4 text-emerald-600" />
                  <span>ব্যক্তিগত ও পরিচিতিমূলক তথ্য (Personal Details)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">পূর্ণ নাম (ইংরেজি) *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="যেমন: MD. RAHIM UDDIN"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">পূর্ণ নাম (বাংলায়)</label>
                    <input
                      type="text"
                      value={formData.nameBn || ''}
                      onChange={(e) => updateField('nameBn', e.target.value)}
                      placeholder="যেমন: মোঃ রহিম উদ্দিন"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <UsernameAvailabilityInput
                    value={formData.username || ''}
                    initialUsername={initialData?.username || ''}
                    excludeId={candidateId || undefined}
                    onChange={(nextUsername) => updateField('username', nextUsername)}
                    onValidityChange={setIsUsernameValid}
                    label="ইউজারনেম (Username)"
                    inputClassName="bg-white border-slate-300 py-2"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">পিতার নাম (Father's Name — English)</label>
                    <input
                      type="text"
                      value={formData.fatherName || ''}
                      onChange={(e) => updateField('fatherName', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">মাতার নাম (Mother's Name — English)</label>
                    <input
                      type="text"
                      value={formData.motherName || ''}
                      onChange={(e) => updateField('motherName', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">পিতার নাম (বাংলায়)</label>
                    <input
                      type="text"
                      value={formData.fatherNameBn || ''}
                      onChange={(e) => updateField('fatherNameBn', e.target.value)}
                      placeholder="পিতার নাম বাংলায়"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">মাতার নাম (বাংলায়)</label>
                    <input
                      type="text"
                      value={formData.motherNameBn || ''}
                      onChange={(e) => updateField('motherNameBn', e.target.value)}
                      placeholder="মাতার নাম বাংলায়"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">পিতার এনআইডি (Father's NID)</label>
                    <input
                      type="text"
                      value={formData.fatherNid || ''}
                      onChange={(e) => updateField('fatherNid', e.target.value)}
                      placeholder="পিতার জাতীয় পরিচয়পত্র নম্বর"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">মাতার এনআইডি (Mother's NID)</label>
                    <input
                      type="text"
                      value={formData.motherNid || ''}
                      onChange={(e) => updateField('motherNid', e.target.value)}
                      placeholder="মাতার জাতীয় পরিচয়পত্র নম্বর"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">মোবাইল নম্বর (Phone) *</label>
                    <input
                      type="text"
                      required
                      value={formData.phone || ''}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="01712345678"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">ইমেইল অ্যাড্রেস (Email) *</label>
                    <input
                      type="email"
                      required
                      value={formData.email || ''}
                      onChange={(e) => updateField('email', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">জাতীয় পরিচয়পত্র (NID)</label>
                    <input
                      type="text"
                      value={formData.nid || ''}
                      onChange={(e) => updateField('nid', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">জন্ম তারিখ (DOB)</label>
                    <input
                      type="date"
                      value={formData.dob || ''}
                      onChange={(e) => updateField('dob', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">লিঙ্গ (Gender)</label>
                    <CustomSelect
                      value={formData.gender || 'male'}
                      onChange={(val: string) => updateField('gender', val)}
                      options={[...GENDER_OPTIONS]}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">বৈবাহিক অবস্থা</label>
                    <CustomSelect
                      value={formData.maritalStatus || 'single'}
                      onChange={(val: string) => updateField('maritalStatus', val)}
                      options={[...MARITAL_STATUS_OPTIONS]}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">ধর্ম (Religion)</label>
                    <CustomSelect
                      value={formData.religion || 'ইসলাম'}
                      onChange={(val: string) => updateField('religion', val)}
                      options={[...RELIGION_OPTIONS]}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">জাতীয়তা (Nationality)</label>
                    <input
                      type="text"
                      value={formData.nationality || 'বাংলাদেশি (Bangladeshi)'}
                      onChange={(e) => updateField('nationality', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">বিশেষ কোটা (Quota)</label>
                    <CustomSelect
                      value={normalizeQuotaValue(formData.quota)}
                      onChange={(val: string) => updateField('quota', val)}
                      options={QUOTA_SELECT_OPTIONS}
                    />
                    {normalizeQuotaValue(formData.quota) === 'other' && (
                      <input
                        type="text"
                        value={formData.quota && String(formData.quota) !== 'other' ? formData.quota : ''}
                        onChange={(e) => updateField('quota', e.target.value || 'other')}
                        placeholder="কাস্টম কোটার নাম লিখুন..."
                        className="mt-2 w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                {/* Present Address Structured Section */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h4 className="text-xs font-black text-slate-800">বর্তমান ঠিকানা (Present Address)</h4>
                  </div>

                  <AddressLocationFields
                    division={formData.division || ''}
                    district={formData.district || ''}
                    upazila={(formData as any).upazila || ''}
                    onLocationChange={({ division, district, upazila }) => {
                      setFormData((prev) => ({
                        ...prev,
                        division,
                        district,
                        upazila,
                        presentAddressDetails: {
                          ...(prev.presentAddressDetails || {}),
                          division,
                          district,
                          upazilaThana: upazila,
                          upazila,
                          thana: upazila,
                        },
                      } as any));
                    }}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">অভিভাবক (Care Of)</label>
                      <input
                        type="text"
                        value={formData.presentAddressDetails?.careOf || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            presentAddressDetails: { ...(prev.presentAddressDetails || {}), careOf: e.target.value.toUpperCase() },
                          }))
                        }
                        placeholder="e.g. FATHER NAME"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none uppercase font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">গ্রাম / রোড / বাসা</label>
                      <input
                        type="text"
                        value={formData.presentAddressDetails?.villageRoad || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            presentAddressDetails: { ...(prev.presentAddressDetails || {}), villageRoad: e.target.value.toUpperCase() },
                          }))
                        }
                        placeholder="e.g. HOUSE 12, ROAD 5"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none uppercase font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">ডাকঘর (Post Office)</label>
                      <input
                        type="text"
                        value={(formData as any).postOffice || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            postOffice: e.target.value.toUpperCase(),
                            presentAddressDetails: { ...(prev.presentAddressDetails || {}), postOffice: e.target.value.toUpperCase() },
                          } as any))
                        }
                        placeholder="যেমন: MIRPUR"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none uppercase font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">পোস্ট কোড (Post Code)</label>
                      <input
                        type="text"
                        value={(formData as any).postCode || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            postCode: e.target.value,
                            presentAddressDetails: { ...(prev.presentAddressDetails || {}), postCode: e.target.value },
                          } as any))
                        }
                        placeholder="যেমন: 1216"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-mono focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">পূর্ণ বর্তমান ঠিকানা (Text Summary)</label>
                    <textarea
                      rows={2}
                      value={formData.address || ''}
                      onChange={(e) => updateField('address', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Permanent Address Structured Section */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <h4 className="text-xs font-black text-slate-800">স্থায়ী ঠিকানা (Permanent Address)</h4>
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.sameAsPresentAddress)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormData((prev) => {
                            if (!checked) return { ...prev, sameAsPresentAddress: false };
                            const p = prev.presentAddressDetails || {};
                            return {
                              ...prev,
                              sameAsPresentAddress: true,
                              permanentAddress: prev.address || '',
                              permanentAddressDetails: {
                                careOf: p.careOf || '',
                                villageRoad: p.villageRoad || '',
                                division: prev.division || p.division || '',
                                district: prev.district || p.district || '',
                                upazilaThana: (prev as any).upazila || p.upazilaThana || '',
                                postOffice: (prev as any).postOffice || p.postOffice || '',
                                postCode: (prev as any).postCode || p.postCode || '',
                              },
                            };
                          });
                        }}
                        className="w-3.5 h-3.5 accent-emerald-600 rounded"
                      />
                      <span>বর্তমান ঠিকানার অনুরূপ</span>
                    </label>
                  </div>

                  {!formData.sameAsPresentAddress && (
                    <>
                      <AddressLocationFields
                        division={formData.permanentAddressDetails?.division || formData.division || ''}
                        district={formData.permanentAddressDetails?.district || formData.district || ''}
                        upazila={formData.permanentAddressDetails?.upazilaThana || ''}
                        onLocationChange={({ division, district, upazila }) => {
                          setFormData((prev) => ({
                            ...prev,
                            permanentAddressDetails: {
                              ...(prev.permanentAddressDetails || {}),
                              division,
                              district,
                              upazilaThana: upazila,
                            },
                          }));
                        }}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="text-xs font-bold text-slate-700 block mb-1">স্থায়ী অভিভাবক (Care Of)</label>
                          <input
                            type="text"
                            value={formData.permanentAddressDetails?.careOf || ''}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                permanentAddressDetails: { ...(prev.permanentAddressDetails || {}), careOf: e.target.value.toUpperCase() },
                              }))
                            }
                            placeholder="e.g. FATHER NAME"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none uppercase font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-700 block mb-1">স্থায়ী গ্রাম / রোড / বাসা</label>
                          <input
                            type="text"
                            value={formData.permanentAddressDetails?.villageRoad || ''}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                permanentAddressDetails: { ...(prev.permanentAddressDetails || {}), villageRoad: e.target.value.toUpperCase() },
                              }))
                            }
                            placeholder="e.g. VILLAGE / ROAD"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none uppercase font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-700 block mb-1">স্থায়ী ডাকঘর (Post Office)</label>
                          <input
                            type="text"
                            value={formData.permanentAddressDetails?.postOffice || ''}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                permanentAddressDetails: { ...(prev.permanentAddressDetails || {}), postOffice: e.target.value.toUpperCase() },
                              }))
                            }
                            placeholder="যেমন: MIRPUR"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none uppercase font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-700 block mb-1">স্থায়ী পোস্ট কোড</label>
                          <input
                            type="text"
                            value={formData.permanentAddressDetails?.postCode || ''}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                permanentAddressDetails: { ...(prev.permanentAddressDetails || {}), postCode: e.target.value },
                              }))
                            }
                            placeholder="যেমন: 1216"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-mono focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">পূর্ণ স্থায়ী ঠিকানা (Permanent Address)</label>
                    <textarea
                      rows={2}
                      value={formData.permanentAddress || ''}
                      onChange={(e) => updateField('permanentAddress', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 3: PROFESSIONAL PROFILE */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'professional' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Briefcase className="w-4 h-4 text-emerald-600" />
                  <span>পেশাগত পরিচিতি ও উদ্দেশ্য (Professional Profile)</span>
                </h3>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">ক্যারিয়ার অবজেক্টিভ (Career Objective)</label>
                  <textarea
                    rows={3}
                    value={formData.careerObjective || ''}
                    onChange={(e) => updateField('careerObjective', e.target.value)}
                    placeholder="প্রার্থীর ভবিষ্যৎ পেশাগত লক্ষ্য ও উদ্দেশ্য..."
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">পেশাগত সামারি (Professional Summary)</label>
                  <textarea
                    rows={3}
                    value={formData.professionalSummary || ''}
                    onChange={(e) => updateField('professionalSummary', e.target.value)}
                    placeholder="অভিজ্ঞতা ও দক্ষতার সারসংক্ষেপ..."
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">বর্তমান পদবী (Current Position)</label>
                    <input
                      type="text"
                      value={formData.currentPosition || ''}
                      onChange={(e) => updateField('currentPosition', e.target.value)}
                      placeholder="যেমন: এক্সিকিউটিভ"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">বর্তমান প্রতিষ্ঠান (Current Org)</label>
                    <input
                      type="text"
                      value={formData.currentOrganization || ''}
                      onChange={(e) => updateField('currentOrganization', e.target.value)}
                      placeholder="যেমন: গ্রামীণফোন"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">প্রত্যাশিত বেতন (Expected Salary)</label>
                    <input
                      type="text"
                      value={formData.expectedSalary || ''}
                      onChange={(e) => {
                        const rawVal = e.target.value;
                        const num = Number(rawVal.replace(/[^0-9.]/g, ''));
                        setFormData((prev) => ({
                          ...prev,
                          expectedSalary: rawVal,
                          careerPreferences: {
                            ...((prev as any).careerPreferences || {}),
                            preferredSalaryMin: Number.isFinite(num) && num > 0 ? num : undefined,
                          },
                        }));
                      }}
                      placeholder="যেমন: 35000"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 4: EDUCATION MANAGEMENT */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'education' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-emerald-600" />
                      <span>শিক্ষাগত যোগ্যতার রেকর্ডসমূহ (Education Records)</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      প্রার্থীর সকল একাডেমিক রেকর্ড সংশোধন, নতুন ডিগ্রি সংযোজন বা গ্রেড পরিবর্তন করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (showEduModal && editingEduIndex === null) {
                        setShowEduModal(false);
                        return;
                      }
                      setEditingEduIndex(null);
                      setEduCustomLevelMode(false);
                      setEduCustomBoardMode(false);
                      setTempEdu({
                        level: 'স্নাতক (অনার্স)',
                        degree: '',
                        board: '',
                        university: '',
                        boardOrUni: '',
                        resultType: 'CGPA',
                        result: '',
                        year: '2024',
                        verificationStatus: 'VERIFIED'
                      });
                      setShowEduModal(true);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    {showEduModal && editingEduIndex === null ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{showEduModal && editingEduIndex === null ? 'ফর্ম বন্ধ করুন' : 'নতুন শিক্ষা যোগ করুন'}</span>
                  </button>
                </div>

                {/* Inline Clean Education Add/Edit Form */}
                {showEduModal && (
                  <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-emerald-200/80 space-y-4 animate-in fade-in">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80">
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                        {editingEduIndex !== null ? 'শিক্ষাগত যোগ্যতা সম্পাদনা' : 'নতুন শিক্ষাগত যোগ্যতা সংযোজন'}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowEduModal(false)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <EducationFormFields
                      value={tempEdu}
                      onChange={(next) => setTempEdu((prev) => ({ ...prev, ...next } as any))}
                    />

                    <div className="pt-2 border-t border-slate-200/80 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEduModal(false)}
                        className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold"
                      >
                        বাতিল
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const cleanBoard = String(tempEdu.board || '').trim();
                          const cleanUni = String(tempEdu.university || '').trim();
                          if (!tempEdu.degree?.trim() || (!cleanBoard && !cleanUni && !tempEdu.boardOrUni?.trim())) {
                            showAlert('ডিগ্রির নাম এবং বোর্ড অথবা বিশ্ববিদ্যালয়ের নাম আবশ্যক!');
                            return;
                          }
                          const combinedBoardUni = [cleanBoard, cleanUni].filter(Boolean).join(' / ') || tempEdu.boardOrUni || '';
                          const currentList = [...(formData.education || [])];
                          const normalizedEdu = {
                            ...tempEdu,
                            examTitle: tempEdu.degree,
                            board: cleanBoard || undefined,
                            university: cleanUni || undefined,
                            boardOrUni: combinedBoardUni,
                            boardUniversity: combinedBoardUni,
                            boardOrUniversity: combinedBoardUni,
                            institute: cleanUni || undefined,
                            institutionName: cleanUni || undefined,
                            passingYear: tempEdu.year,
                            gpa: tempEdu.result,
                            gpaCgpa: tempEdu.result ? Number(tempEdu.result) || tempEdu.result : undefined,
                            rollNo: tempEdu.roll,
                            rollNumber: tempEdu.roll,
                            regNo: tempEdu.reg,
                            registrationNumber: tempEdu.reg,
                            regNumber: tempEdu.reg,
                          } as EducationRecord;
                          if (editingEduIndex !== null) {
                            currentList[editingEduIndex] = normalizedEdu;
                          } else {
                            currentList.push(normalizedEdu);
                          }
                          updateField('education', currentList);
                          setShowEduModal(false);
                        }}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        {editingEduIndex !== null ? 'আপডেট করুন' : 'যোগ করুন'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Education List */}
                {(formData.education && formData.education.length > 0) ? (
                  <div className="space-y-3">
                    {formData.education.map((edu, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 text-sm">{edu.degree || edu.level}</span>
                            <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[10px]">
                              {edu.level}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              edu.verificationStatus === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {edu.verificationStatus || 'PENDING'}
                            </span>
                          </div>
                          <div className="text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {edu.board && <span><strong>বোর্ড:</strong> {edu.board}</span>}
                            {edu.university && <span>{edu.board ? '| ' : ''}<strong>বিশ্ববিদ্যালয়:</strong> {edu.university}</span>}
                            {!edu.board && !edu.university && <span><strong>বোর্ড/বিশ্ববিদ্যালয়:</strong> {edu.boardOrUni}</span>}
                            <span>| <strong>পাসের সন:</strong> {edu.year || 'চলমান'}</span>
                          </div>
                          <div className="text-slate-600">
                            <strong>ফলাফল:</strong> {edu.result || 'অনির্ধারিত'} ({edu.resultType || 'CGPA'}) {edu.roll ? `| রোল: ${edu.roll}` : ''} {edu.reg ? `| রেজি: ${edu.reg}` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => {
                              const normalized = normalizeEducationRecord(edu);
                              setEditingEduIndex(idx);
                              setEduCustomLevelMode(!EDUCATION_LEVEL_OPTIONS.some((o) => o.value === normalized.level));
                              setEduCustomBoardMode(
                                Boolean(normalized.board) && !BD_EDUCATION_BOARDS.some((b) => b.value === normalized.board),
                              );
                              setTempEdu(normalized);
                              setShowEduModal(true);
                            }}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 rounded-lg border border-slate-200 font-bold transition-colors"
                          >
                            এডিট
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (await showConfirm('আপনি কি এই শিক্ষাগত রেকর্ডটি মুছে ফেলতে চান?')) {
                                const updated = formData.education!.filter((_, i) => i !== idx);
                                updateField('education', updated);
                              }
                            }}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                    কোনো শিক্ষাগত তথ্য এন্ট্রি নেই। উপরে "নতুন শিক্ষা যোগ করুন" বাটনে ক্লিক করুন।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 5: WORK EXPERIENCE */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'experience' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-600" />
                      <span>চাকরির অভিজ্ঞতা (Work Experience Records)</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      প্রার্থীর পূর্ববর্তী ও বর্তমান চাকরির রেকর্ড ও পদবী পরিচালনা করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (showExpModal && editingExpIndex === null) {
                        setShowExpModal(false);
                        return;
                      }
                      setEditingExpIndex(null);
                      setTempExp({
                        id: 'exp-' + Date.now().toString().slice(-4),
                        designation: '',
                        organization: '',
                        startDate: '2023-01-01',
                        endDate: '2025-01-01',
                        isCurrent: false
                      });
                      setShowExpModal(true);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    {showExpModal && editingExpIndex === null ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{showExpModal && editingExpIndex === null ? 'ফর্ম বন্ধ করুন' : 'নতুন অভিজ্ঞতা যোগ করুন'}</span>
                  </button>
                </div>

                {/* Inline Clean Experience Add/Edit Form */}
                {showExpModal && (
                  <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-emerald-200/80 space-y-4 animate-in fade-in">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80">
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                        {editingExpIndex !== null ? 'অভিজ্ঞতার রেকর্ড সম্পাদনা' : 'নতুন চাকরির অভিজ্ঞতা সংযোজন'}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowExpModal(false)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">পদবী (Designation) *</label>
                        <input
                          type="text"
                          value={tempExp.designation || ''}
                          onChange={(e) => setTempExp({ ...tempExp, designation: e.target.value })}
                          placeholder="যেমন: সহকারী কর্মকর্তা, সফটওয়্যার ইঞ্জিনিয়ার"
                          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">প্রতিষ্ঠান (Organization) *</label>
                        <input
                          type="text"
                          value={tempExp.organization || ''}
                          onChange={(e) => setTempExp({ ...tempExp, organization: e.target.value })}
                          placeholder="যেমন: রূপালী ব্যাংক লিমিটেড"
                          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">শুরুর তারিখ</label>
                        <input
                          type="date"
                          value={tempExp.startDate || ''}
                          onChange={(e) => setTempExp({ ...tempExp, startDate: e.target.value })}
                          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">শেষের তারিখ</label>
                        <input
                          type="date"
                          disabled={tempExp.isCurrent}
                          value={tempExp.endDate || ''}
                          onChange={(e) => setTempExp({ ...tempExp, endDate: e.target.value })}
                          className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none disabled:opacity-50"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center pt-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(tempExp.isCurrent)}
                            onChange={(e) => setTempExp({ ...tempExp, isCurrent: e.target.checked })}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                          />
                          <span className="font-bold text-slate-800">বর্তমানে এই পদে কর্মরত আছেন</span>
                        </label>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowExpModal(false)}
                        className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold"
                      >
                        বাতিল
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!tempExp.designation?.trim() || !tempExp.organization?.trim()) {
                            showAlert('পদবী ও প্রতিষ্ঠানের নাম আবশ্যক!');
                            return;
                          }
                          const currentList = [...(formData.experiences || [])];
                          if (editingExpIndex !== null) {
                            currentList[editingExpIndex] = tempExp as ExperienceRecord;
                          } else {
                            currentList.push(tempExp as ExperienceRecord);
                          }
                          updateField('experiences', currentList);
                          setShowExpModal(false);
                        }}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        {editingExpIndex !== null ? 'আপডেট করুন' : 'যোগ করুন'}
                      </button>
                    </div>
                  </div>
                )}

                {(formData.experiences && formData.experiences.length > 0) ? (
                  <div className="space-y-3">
                    {formData.experiences.map((exp, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                            <span>{exp.designation}</span>
                            {exp.isCurrent && (
                              <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded font-bold">বর্তমান চাকরি</span>
                            )}
                          </div>
                          <div className="text-slate-600 mt-0.5">
                            <strong>প্রতিষ্ঠান:</strong> {exp.organization} | <strong>মেয়াদ:</strong> {exp.startDate} হতে {exp.isCurrent ? 'বর্তমান' : exp.endDate}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExpIndex(idx);
                              setTempExp({ ...exp });
                              setShowExpModal(true);
                            }}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 rounded-lg border border-slate-200 font-bold transition-colors"
                          >
                            এডিট
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (await showConfirm('এই অভিজ্ঞতার রেকর্ডটি মুছে ফেলতে চান?')) {
                                const updated = formData.experiences!.filter((_, i) => i !== idx);
                                updateField('experiences', updated);
                              }
                            }}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                    কোনো অভিজ্ঞতার রেকর্ড নেই।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 6: SKILLS & LANGUAGES */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'skills' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <span>দক্ষতা ও ভাষা পারদর্শিতা (Skills & Languages)</span>
                </h3>

                {/* Skills Section */}
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-700 block">প্রফেশনাল স্কিলস (Technical & Professional Skills)</label>
                  <div className="flex items-center gap-2 flex-wrap min-h-12 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                    {(formData.skills || []).map((sk: any, sIdx: number) => {
                      const label = getEntryLabel(sk);
                      if (!label) return null;
                      const prof = sk && typeof sk === 'object' ? (sk.proficiency || 'INTERMEDIATE') : 'INTERMEDIATE';
                      const profLabel = getSkillProficiencyLabel(prof);
                      return (
                      <span key={sk?.id || sIdx} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-emerald-900 border border-emerald-200 rounded-xl text-xs font-bold shadow-2xs">
                        <span>{label}</span>
                        <select
                          aria-label={`${label} দক্ষতার স্তর`}
                          value={prof}
                          onChange={(e) => {
                            const nextProf = e.target.value;
                            const updated = (formData.skills || []).map((item: any, idx: number) => {
                              if (idx !== sIdx) return item;
                              if (typeof item === 'string') {
                                return { id: `sk_${Date.now()}_${idx}`, name: item, proficiency: nextProf };
                              }
                              return { ...item, proficiency: nextProf };
                            });
                            updateField('skills', updated);
                          }}
                          title={profLabel}
                          className="text-[10px] font-semibold px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200 focus:outline-none cursor-pointer"
                        >
                          {SKILL_PROFICIENCY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {getSkillProficiencyLabel(opt.value)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (formData.skills || []).filter((_, i) => i !== sIdx);
                            updateField('skills', updated);
                          }}
                          className="hover:text-rose-600 transition-colors"
                          aria-label={`${label} মুছুন`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                      );
                    })}
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="নতুন স্কিল লিখুন (যেমন: Accounting, React.js, MS Excel)"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newSkill.trim()) {
                            updateField('skills', [
                              ...(formData.skills || []),
                              { id: `sk_${Date.now()}`, name: newSkill.trim(), proficiency: newSkillProficiency },
                            ]);
                            setNewSkill('');
                          }
                        }
                      }}
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                    <div className="w-full sm:w-44">
                      <CustomSelect
                        value={newSkillProficiency}
                        onChange={(val: string) => setNewSkillProficiency(val as any)}
                        buttonClassName="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-bold text-slate-700"
                        options={[...SKILL_PROFICIENCY_OPTIONS]}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (newSkill.trim()) {
                          updateField('skills', [
                            ...(formData.skills || []),
                            { id: `sk_${Date.now()}`, name: newSkill.trim(), proficiency: newSkillProficiency },
                          ]);
                          setNewSkill('');
                        }
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shrink-0"
                    >
                      যুক্ত করুন
                    </button>
                  </div>
                </div>

                {/* Languages Section */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-700 block">ভাষা পারদর্শিতা (Languages)</label>
                  <div className="flex items-center gap-2 flex-wrap min-h-12 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                    {(!formData.languages || formData.languages.length === 0) ? (
                      <span className="text-xs text-slate-400">এখনও কোনো ভাষা যুক্ত করা হয়নি।</span>
                    ) : (
                      formData.languages.map((lang: any, lIdx: number) => {
                      const label = getEntryLabel(lang);
                      if (!label) return null;
                      const prof = lang && typeof lang === 'object' ? lang.proficiency : '';
                      return (
                      <span key={lang?.id || lIdx} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-slate-900 border border-slate-300 rounded-xl text-xs font-bold shadow-2xs">
                        <span>{label}</span>
                        {prof && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded">
                            {prof}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (formData.languages || []).filter((_, i) => i !== lIdx);
                            updateField('languages', updated);
                          }}
                          className="hover:text-rose-600 transition-colors"
                          aria-label={`${label} মুছুন`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                      );
                    }))}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      placeholder="নতুন ভাষা (যেমন: আরবি / ফরাসি)"
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newLanguage.trim()) {
                          updateField('languages', [...(formData.languages || []), newLanguage.trim()]);
                          setNewLanguage('');
                        }
                      }}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs"
                    >
                      যুক্ত করুন
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 7: CAREER PREFERENCES */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'preferences' && (() => {
            const prefs = ((formData as any).careerPreferences && typeof (formData as any).careerPreferences === 'object')
              ? (formData as any).careerPreferences
              : {};
            const prefCategories: string[] = Array.isArray(prefs.preferredCategories)
              ? prefs.preferredCategories
              : Array.isArray(prefs.categories)
              ? prefs.categories
              : [];
            const prefOrgTypes: string[] = Array.isArray(prefs.preferredOrgTypes)
              ? prefs.preferredOrgTypes
              : Array.isArray(prefs.jobTypes)
              ? prefs.jobTypes
              : [];
            const prefDivisions: string[] = Array.isArray(prefs.preferredDivisions)
              ? prefs.preferredDivisions
              : Array.isArray(prefs.preferredLocations)
              ? prefs.preferredLocations
              : [];
            const prefSalaryMin =
              prefs.preferredSalaryMin !== undefined && prefs.preferredSalaryMin !== null && prefs.preferredSalaryMin !== ''
                ? String(prefs.preferredSalaryMin)
                : prefs.expectedSalary !== undefined && prefs.expectedSalary !== null
                ? String(prefs.expectedSalary)
                : '';

            const updatePrefs = (patch: Record<string, any>) => {
              const nextPrefs = {
                ...prefs,
                preferredCategories: prefCategories,
                preferredOrgTypes: prefOrgTypes,
                preferredDivisions: prefDivisions,
                preferredSalaryMin: prefSalaryMin ? Number(prefSalaryMin) : undefined,
                ...patch,
              };
              setFormData((prev) => ({
                ...prev,
                careerPreferences: nextPrefs,
                ...(patch.preferredSalaryMin !== undefined
                  ? { expectedSalary: patch.preferredSalaryMin ? String(patch.preferredSalaryMin) : '' }
                  : {}),
              }));
            };

            return (
              <div className="space-y-6 w-full">
                <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
                  <div className="space-y-1 pb-3 border-b border-slate-100">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Heart className="w-4 h-4 text-emerald-600" />
                      <span>ক্যারিয়ার ও কর্মসংস্থান অগ্রাধিকার (Career Preferences)</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      প্রার্থীর পছন্দের ক্যাটাগরি, প্রতিষ্ঠানের ধরন এবং প্রত্যাশিত বেতন নির্ধারণ করুন যাতে স্মার্ট ম্যাচিং ইঞ্জিন প্রাসঙ্গিক চাকরিগুলোকে তালিকার শীর্ষে প্রদর্শন করতে পারে।
                    </p>
                  </div>

                  <CareerPreferencesSection
                    preferredCategories={prefCategories}
                    onChangeCategories={(next) => updatePrefs({ preferredCategories: next })}
                    preferredOrgTypes={prefOrgTypes}
                    onChangeOrgTypes={(next) => updatePrefs({ preferredOrgTypes: next })}
                    preferredDivisions={prefDivisions}
                    onChangeDivisions={(next) => updatePrefs({ preferredDivisions: next })}
                    preferredSalaryMin={prefSalaryMin}
                    onChangeSalaryMin={(val) => updatePrefs({ preferredSalaryMin: val ? Number(val) : undefined })}
                    careerObjective={formData.careerObjective || ''}
                    onChangeCareerObjective={(val) => updateField('careerObjective', val)}
                    professionalSummary={formData.professionalSummary || ''}
                    onChangeProfessionalSummary={(val) => updateField('professionalSummary', val)}
                    currentPosition={formData.currentPosition || ''}
                    onChangeCurrentPosition={(val) => updateField('currentPosition', val)}
                    currentOrganization={formData.currentOrganization || ''}
                    onChangeCurrentOrganization={(val) => updateField('currentOrganization', val)}
                    isAdminView={true}
                  />
                </div>
              </div>
            );
          })()}

          {/* ------------------------------------------------------------ */}
          {/* TAB 8: DOCUMENTS & CERTIFICATES */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'documents' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <span>আপলোডকৃত সার্টিফিকেট ও নথিপত্র (Document Vault)</span>
                    </h3>
                    <span className="text-xs font-bold text-slate-500">({documents.length} টি ফাইল)</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-[175px]">
                      <CustomSelect
                        value={newDocType}
                        onChange={(val) => setNewDocType(val)}
                        options={[
                          { value: 'PHOTO_300x300', label: 'ছবি (300x300)' },
                          { value: 'SIGNATURE_300x80', label: 'স্বাক্ষর (300x80)' },
                          { value: 'NID_CARD', label: 'জাতীয় পরিচয়পত্র (NID)' },
                          { value: 'SSC_CERT', label: 'SSC সনদ' },
                          { value: 'HSC_CERT', label: 'HSC সনদ' },
                          { value: 'HONOURS_CERT', label: 'স্নাতক/অনার্স সনদ' },
                          { value: 'NOC_EXPERIENCE', label: 'NOC / অভিজ্ঞতা সনদ' },
                          { value: 'OTHER', label: 'অন্যান্য' },
                        ]}
                        buttonClassName="h-8 rounded-xl border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
                      />
                    </div>
                    <input
                      type="text"
                      value={newDocTitle}
                      onChange={(e) => setNewDocTitle(e.target.value)}
                      placeholder="ডকুমেন্টের শিরোনাম..."
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs w-40"
                    />
                    <input
                      ref={uploadInputRef}
                      type="file"
                      className="hidden"
                      accept="image/*,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadOrReplaceDocument(file);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={replaceInputRef}
                      type="file"
                      className="hidden"
                      accept="image/*,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && replaceTargetDoc) handleUploadOrReplaceDocument(file, replaceTargetDoc);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploadingDoc}
                      onClick={() => uploadInputRef.current?.click()}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingDoc ? 'আপলোড হচ্ছে...' : 'নতুন আপলোড'}</span>
                    </button>
                  </div>
                </div>

                {documents.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {documents.map((doc: any, dIdx) => {
                      const isDocVerified = doc.isVerified || doc.status === 'VERIFIED' || doc.verificationStatus === 'VERIFIED' || doc.verificationStatus === 'verified';
                      const isDocRejected = doc.status === 'REJECTED' || doc.verificationStatus === 'rejected';
                      const rawUploadDate = doc.uploadDate || doc.uploadedAt || doc.createdAt || doc.updatedAt;
                      return (
                      <div key={doc.id || dIdx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 text-sm truncate">{doc.title || doc.fileName || doc.type}</span>
                          <span className="bg-slate-200 text-slate-700 font-mono text-[10px] px-2 py-0.5 rounded font-bold shrink-0">
                            {formatFileSize(doc.fileSize ?? doc.size)}
                          </span>
                        </div>
                        <div className="text-slate-500 text-[11px] flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>ধরন: <strong>{doc.type}</strong></span>
                          <span>| আপলোড: {formatSafeDate(rawUploadDate)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 flex-wrap">
                          <span className={`font-bold flex items-center gap-1 ${isDocVerified ? 'text-emerald-700' : isDocRejected ? 'text-rose-700' : 'text-amber-700'}`}>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isDocVerified ? 'অনুমোদিত' : isDocRejected ? 'প্রত্যাখ্যাত' : 'যাচাইয়ের অপেক্ষায়'}</span>
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {(doc.fileUrl || doc.dataUrl) && (
                              <button
                                type="button"
                                onClick={() => setPreviewDocumentUrl(doc.fileUrl || doc.dataUrl || null)}
                                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-blue-700 rounded-lg border font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>প্রিভিউ</span>
                              </button>
                            )}
                            {doc.id && !isDocVerified && (
                              <button
                                type="button"
                                disabled={docActionId === doc.id}
                                onClick={() => handleApproveDocument(doc)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>অনুমোদন</span>
                              </button>
                            )}
                            {doc.id && !isDocRejected && (
                              <button
                                type="button"
                                disabled={docActionId === doc.id}
                                onClick={() => handleRejectDocument(doc)}
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-800 border border-amber-200 rounded-lg font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                <span>প্রত্যাখ্যান</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isUploadingDoc}
                              onClick={() => {
                                setReplaceTargetDoc(doc);
                                replaceInputRef.current?.click();
                              }}
                              className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>প্রতিস্থাপন</span>
                            </button>
                            {doc.id && (
                              <button
                                type="button"
                                disabled={docActionId === doc.id}
                                onClick={() => handleDeleteDocument(doc)}
                                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200 rounded-lg font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>মুছে ফেলুন</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                    কোনো নথি আপলোড করা নেই।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 9: SAVED JOBS & ACTIVITY */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'saved_jobs' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Bookmark className="w-4 h-4 text-emerald-600" />
                  <span>সংরক্ষিত চাকরির তালিকা (Saved Jobs)</span>
                </h3>

                {savedJobs.length > 0 ? (
                  <div className="space-y-2">
                    {savedJobs.map((sj: any, i) => {
                      const jobObj = sj.job || {};
                      const jobTitle = jobObj.title || sj.title || 'বিজ্ঞপ্তি';
                      const jobOrg = jobObj.organization || sj.organization || '';
                      const jobDeadline = formatSafeDate(jobObj.deadline || sj.deadline);
                      const jobHref = `/jobs/${jobObj.slug || sj.slug || sj.jobId || jobObj.id || sj.id}`;
                      return (
                      <div key={sj.id || i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 truncate">{jobTitle}</h4>
                          <span className="text-slate-500 text-[11px]">
                            {jobOrg ? `${jobOrg} • ` : ''}শেষ সময়: {jobDeadline}
                          </span>
                        </div>
                        <Link
                          href={jobHref}
                          target="_blank"
                          className="px-2.5 py-1 bg-white hover:bg-slate-100 text-emerald-700 font-bold rounded-lg border flex items-center gap-1 text-[11px] shrink-0"
                        >
                          <span>বিজ্ঞপ্তি দেখুন</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                    প্রার্থী এখনো কোনো সার্কুলার বুকমার্ক করেননি।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 10: NOTIFICATIONS */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Bell className="w-4 h-4 text-emerald-600" />
                    <span>নোটিফিকেশন ও এসএমএস হিস্ট্রি (Communication Logs)</span>
                  </h3>
                  {onOpenSmsModal && (
                    <button
                      type="button"
                      onClick={() => onOpenSmsModal(formData)}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>নতুন এসএমএস পাঠান</span>
                    </button>
                  )}
                </div>

                {notifications.length > 0 ? (
                  <div className="space-y-2">
                    {notifications.map((n, i) => (
                      <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{n.title}</span>
                          <span className="text-[10px] text-slate-400">{n.date || 'সম্প্রতি'}</span>
                        </div>
                        <p className="text-slate-600 text-[11px]">{n.message}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                    কোনো নোটিফিকেশন রেকর্ড পাওয়া যায়নি।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 11: ACCOUNT SECURITY & RECOVERY */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'security' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Shield className="w-4 h-4 text-emerald-600" />
                  <span>অ্যাকাউন্ট স্ট্যাটাস ও রিকভারি কন্ট্রোল (Account Governance)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">অ্যাকাউন্ট স্ট্যাটাস</label>
                    <CustomSelect
                      value={formData.accountStatus || 'active'}
                      onChange={(val: string) => updateField('accountStatus', val)}
                      options={[
                        { value: 'active', label: 'Active (সক্রিয়)' },
                        { value: 'suspended', label: 'Suspended (স্থগিত)' },
                        { value: 'banned', label: 'Banned (নিষিদ্ধ)' }
                      ]}
                    />
                  </div>
                  <div className="flex items-center pt-3 sm:pt-4">
                    <label className="relative flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isVerified)}
                        onChange={(e) => updateField('isVerified', e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        ভেরিফাইড ক্যান্ডিডেট (Verified User Badge)
                      </span>
                    </label>
                  </div>
                </div>

                {/* Password Reset Section */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                        <span>সিকিউর পাসওয়ার্ড রিসেট (Password Reset Generator)</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        প্রার্থী পাসওয়ার্ড ভুলে গেলে অ্যাডমিন কর্তৃক একটি তাৎক্ষণিক রেন্ডম পাসওয়ার্ড সেট করতে পারেন।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      disabled={isResettingPassword}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isResettingPassword ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>পাসওয়ার্ড রিসেট করুন</span>
                    </button>
                  </div>

                  {tempPasswordGenerated && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs font-bold text-amber-900">
                      <div>
                        <span>নতুন তৈরি করা পাসওয়ার্ড:</span>
                        <code className="ml-2 font-mono text-sm bg-white px-2 py-0.5 rounded border border-amber-300 text-slate-900">
                          {tempPasswordGenerated}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(tempPasswordGenerated);
                          showAlert('পাসওয়ার্ড কপি করা হয়েছে!');
                        }}
                        className="px-3 py-1 bg-amber-200 hover:bg-amber-300 text-amber-900 rounded-lg text-xs"
                      >
                        কপি করুন
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 12: ADMIN NOTES */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'admin_notes' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <FileEdit className="w-4 h-4 text-emerald-600" />
                    <span>প্রশাসনিক গোপন নোট (Private Admin Notes)</span>
                  </h3>
                  <span className="text-[11px] font-bold text-slate-400">শুধুমাত্র অ্যাডমিনদের জন্য দৃশ্যমান</span>
                </div>

                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={newAdminNote}
                    onChange={(e) => setNewAdminNote(e.target.value)}
                    placeholder="প্রার্থী সম্পর্কে কোনো গোপন প্রশাসনিক তথ্য বা মন্তব্য লিখুন..."
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddAdminNote}
                      disabled={isSaving || !newAdminNote.trim()}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold disabled:opacity-50 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নোট যুক্ত করুন</span>
                    </button>
                  </div>
                </div>

                {/* Notes List */}
                {(formData.adminNotes && formData.adminNotes.length > 0) ? (
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    {formData.adminNotes.map((note, nIdx) => (
                      <div key={nIdx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{note.authorName || 'সুপার অ্যাডমিন'}</span>
                          <span className="text-[10px] text-slate-400">{formatSafeDate(note.createdAt, true)}</span>
                        </div>
                        <p className="text-slate-700">{note.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    এখনো কোনো প্রশাসনিক নোট যুক্ত করা হয়নি।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB: CANDIDATE APPLICATIONS (SUB-FEATURE 5) */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'applications' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-600" />
                    <span>চাকরির আবেদনসমূহ ({applications.length})</span>
                  </h3>
                  <span className="text-xs text-slate-500">মোট আবেদন: {applications.length} টি</span>
                </div>

                {applications.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold">
                          <th className="py-2.5 px-3">পদের নাম / বিজ্ঞপ্তি</th>
                          <th className="py-2.5 px-3">আবেদনের তারিখ</th>
                          <th className="py-2.5 px-3">সার্ভিস ফি</th>
                          <th className="py-2.5 px-3">অবস্থা</th>
                          <th className="py-2.5 px-3">ট্রানজেকশন আইডি</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {applications.map((app, aIdx) => {
                          const appTitle = app.job?.titleBn || app.job?.title || app.jobTitle || app.title || app.positionName || 'সরকারি পদ';
                          const appOrg = app.job?.organization || app.organization || 'সরকারি দপ্তর';
                          const appPos = app.positionName && app.positionName !== appTitle ? app.positionName : '';
                          const appDate = app.submittedAt || app.appliedAt || app.createdAt;
                          const appFee = Number(
                            app.totalPaid ??
                              ((Number(app.govtFee || 0) + Number(app.serviceFee || 0)) ||
                                app.financialSnapshot?.payableTotal ||
                                app.financialSnapshot?.finalServiceCharge ||
                                app.serviceCharge ||
                                0),
                          );
                          const stLower = String(app.status || '').trim().toLowerCase();
                          const isDone = stLower === 'completed' || stLower === 'admit_issued';
                          const isProc = stLower === 'processing' || stLower === 'payment_completed' || stLower === 'submitted';
                          const isPend = stLower === 'pending' || stLower === 'pending_payment';
                          const trxOrTrack = app.transactionId || app.paymentDetails?.transactionId || app.trxId || app.trackingNumber || 'N/A';

                          return (
                          <tr key={app.id || aIdx} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-3 font-bold text-slate-900">
                              {appTitle}
                              {appPos && (
                                <span className="block text-[11px] font-semibold text-emerald-700">{appPos}</span>
                              )}
                              <span className="block text-[11px] font-normal text-slate-500">{appOrg}</span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {formatSafeDate(appDate)}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">
                              ৳{toBanglaNumber(appFee)}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isDone
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : isProc
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : isPend
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                                {isDone ? 'সম্পন্ন' : isProc ? 'প্রক্রিয়াধীন' : isPend ? 'অপেক্ষমাণ' : 'বাতিল'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                              {trxOrTrack}
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400 text-xs">
                    এই প্রার্থীর এখনো কোনো চাকরির আবেদন জমা নেই।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB: CANDIDATE WALLET & LEDGER (SUB-FEATURE 7) */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'wallet' && (
            <div className="space-y-6 w-full">
              {/* Balance Card, Total Spent & Manual Adjustment */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Balance & Total Spent Display */}
                <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-sm space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-200">
                    <span>বর্তমান ওয়ালেট ব্যালেন্স</span>
                    <CreditCard className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="text-3xl font-black">
                    ৳{toBanglaNumber(formData.walletBalance || 0)}
                  </div>
                  <div className="pt-2.5 border-t border-slate-700/80 flex items-center justify-between text-xs">
                    <span className="text-slate-300">মোট ব্যয় (Total Spent):</span>
                    <span className="font-black text-amber-300">৳{toBanglaNumber((formData as any).totalSpent || 0)}</span>
                  </div>
                  <p className="text-[11px] text-emerald-300/80">
                    চাকরি সেবা অ্যাকাউন্ট ওয়ালেট (সার্ভিস ও আবেদন ফি সমন্বয়ের জন্য)
                  </p>
                </div>

                {/* Manual Adjustment Card */}
                <div className="md:col-span-2 bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
                  <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>প্রশাসনিক ব্যালেন্স সমন্বয় (Admin Manual Adjustment)</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">সমন্বয়ের ধরন</label>
                      <CustomSelect
                        value={adjType}
                        onChange={(val: string) => setAdjType(val as any)}
                        options={[
                          { value: 'credit', label: 'জমা / ক্রেডিট (+)' },
                          { value: 'debit', label: 'কর্তন / ডেবিট (-)' }
                        ]}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">টাকার পরিমাণ (৳)</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="যেমন: ১০০"
                        value={adjAmount}
                        onChange={(e) => setAdjAmount(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">বাধ্যতামূলক কারণ</label>
                      <input
                        type="text"
                        placeholder="কারণ লিখুন..."
                        value={adjReason}
                        onChange={(e) => setAdjReason(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      disabled={isAdjustingBalance || !adjAmount || Number(adjAmount) <= 0 || !adjReason.trim()}
                      onClick={async () => {
                        const parsedAdj = Number(adjAmount);
                        if (!candidateId || !Number.isFinite(parsedAdj) || parsedAdj <= 0 || !adjReason.trim()) {
                          setSaveError('সঠিক পরিমাণ (০-এর বেশি) এবং কারণ প্রদান করুন।');
                          return;
                        }
                        setIsAdjustingBalance(true);
                        try {
                          const res = await fetchAdmin(`/api/admin/candidates/${candidateId}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              balanceAdjustment: {
                                amount: Number(adjAmount),
                                type: adjType,
                                reason: adjReason.trim()
                              }
                            })
                          });
                          const d = await res.json();
                          if (d.success) {
                            setSaveSuccessToast(`ব্যালেন্স সফলভাবে সমন্বয় করা হয়েছে! নতুন ব্যালেন্স: ৳${d.candidate.walletBalance}`);
                            setFormData(prev => ({ ...prev, walletBalance: d.candidate.walletBalance }));
                            setAdjAmount('');
                            setAdjReason('');
                            loadCandidateData(candidateId);
                            setTimeout(() => setSaveSuccessToast(null), 3500);
                          } else {
                            setSaveError(d.error || 'সমন্বয় ব্যর্থ হয়েছে');
                          }
                        } catch (err: any) {
                          setSaveError(err.message || 'নেটওয়ার্ক এরর');
                        } finally {
                          setIsAdjustingBalance(false);
                        }
                      }}
                      className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {isAdjustingBalance ? 'প্রক্রিয়াধীন...' : 'সমন্বয় নিশ্চিত করুন'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Transactions Ledger Table */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    <span>লেনদেন ও লেজার হিস্ট্রি ({transactions.length})</span>
                  </h3>
                  <span className="text-xs text-slate-500">মোট লেনদেন: {transactions.length} টি</span>
                </div>

                {transactions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold">
                          <th className="py-2.5 px-3">ট্রানজেকশন আইডি</th>
                          <th className="py-2.5 px-3">তারিখ</th>
                          <th className="py-2.5 px-3">ধরন</th>
                          <th className="py-2.5 px-3">বিবরণ / কারণ</th>
                          <th className="py-2.5 px-3">মাধ্যম</th>
                          <th className="py-2.5 px-3 text-right">পরিমাণ (৳)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {transactions.map((tx, tIdx) => {
                          const txType = String(tx.type || '').toLowerCase();
                          const txDesc = String(tx.description || tx.purpose || '');
                          const isCredit =
                            txType === 'recharge' ||
                            txType === 'deposit' ||
                            txType === 'refund' ||
                            txType === 'cashback' ||
                            (txType === 'adjustment' && (txDesc.includes('(+') || !txDesc.includes('(-')));
                          const txDate = tx.date || tx.createdAt;
                          return (
                          <tr key={tx.id || tIdx} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                              {tx.trxId || tx.id}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {formatSafeDate(txDate)}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isCredit
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                                {isCredit ? 'জমা (+)' : 'কর্তন (-)'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 max-w-xs truncate">
                              {txDesc || 'সাধারণ লেনদেন'}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {tx.method || 'Wallet'}
                            </td>
                            <td className={`py-2.5 px-3 text-right font-black ${
                              isCredit ? 'text-emerald-600' : 'text-slate-800'
                            }`}>
                              {isCredit ? '+' : '-'}৳{toBanglaNumber(tx.amount)}
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400 text-xs">
                    কোনো পূর্ববর্তী লেনদেন রেকর্ড পাওয়া যায়নি।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* TAB 13: AUDIT HISTORY */}
          {/* ------------------------------------------------------------ */}
          {activeTab === 'audit_log' && (
            <div className="space-y-6 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-600" />
                    <span>প্রশাসনিক পরিবর্তন ও অডিট ট্রেইল (Admin Audit Trail)</span>
                  </h3>
                  <span className="text-[11px] font-bold text-slate-500">
                    {(formData.adminAuditHistory || []).length} টি অডিট রেকর্ড
                  </span>
                </div>

                {(formData.adminAuditHistory && formData.adminAuditHistory.length > 0) ? (
                  <div className="space-y-3">
                    {formData.adminAuditHistory.map((log, lIdx) => (
                      <div key={lIdx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                            <span>অ্যাডমিন: {log.adminId}</span>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatSafeDate(log.timestamp, true)}
                          </span>
                        </div>
                        <p className="text-slate-700 font-semibold">{log.notes}</p>
                        {log.changedFields && log.changedFields.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap pt-1">
                            <span className="text-[10px] text-slate-400">পরিবর্তিত ফিল্ডসমূহ:</span>
                            {log.changedFields.map((f, fi) => (
                              <span key={fi} className="text-[10px] font-mono bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    এখনো কোনো অডিট রেকর্ড নেই। তথ্য পরিবর্তন ও সংরক্ষণের সাথে সাথে স্বয়ংক্রিয়ভাবে অডিট হিস্ট্রি তৈরি হবে।
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* ============================================================== */}
        {/* 4. BOTTOM FOOTER STATUS BAR */}
        {/* ============================================================== */}
        <footer className="px-4 sm:px-6 py-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>প্রার্থী: <strong className="text-slate-800">{formData.name}</strong></span>
            <span>•</span>
            <span>ফোন: <strong className="text-slate-800">{formData.phone}</strong></span>
            <span>•</span>
            <span>স্ট্যাটাস: <strong className="text-emerald-700">{formData.accountStatus || 'active'}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSafeClose}
              className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
            >
              ডিরেক্টরিতে ফিরুন
            </button>
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isSaving}
              className="px-5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold transition-colors flex items-center gap-1 disabled:opacity-50"
            >
              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>সংরক্ষণ করুন</span>
            </button>
          </div>
        </footer>

      </div>

      {/* ============================================================== */}
      {/* DOCUMENT PREVIEW MODAL */}
      {/* ============================================================== */}
      {previewDocumentUrl && (
        <div className="fixed inset-0 z-70 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="font-bold text-xs">ডকুমেন্ট প্রিভিউ</span>
              <button onClick={() => setPreviewDocumentUrl(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-100">
              {previewDocumentUrl.startsWith('data:application/pdf') || previewDocumentUrl.endsWith('.pdf') ? (
                <iframe src={previewDocumentUrl} className="w-full h-96 border-none" title="PDF Document" />
              ) : (
                <img src={previewDocumentUrl} alt="Document" className="max-w-full max-h-96 object-contain" />
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
