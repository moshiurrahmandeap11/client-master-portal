'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUrlTab } from '@/hooks/useUrlTab';
import {
  ArrowLeft,
  Check,
  Plus,
  Trash2,
  Calendar,
  Building2,
  Layers,
  ExternalLink,
  FileText,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Search,
  Smartphone,
  Award,
  CheckCircle2,
  Globe,
  Upload,
  Clock,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Loader2,
  Eye,
} from 'lucide-react';
import { JobCircular, JobPosition } from '@/types';
import { inferPositionGradeAndSalary } from '@/lib/pay-scale';
import { fetchAdmin, getAdminHeaders, axiosInstance } from '@/lib/axios';
import FluidTabBar from './layout/FluidTabBar';
import RichTextEditor from '@/components/common/RichTextEditor';
import { CustomSelect } from '@/components/ui/Select';
import { getAllDistrictsList } from '@/constants';

export interface JobEditorWorkspaceProps {
  job?: JobCircular | null;
  isNew?: boolean;
}

const CATEGORY_OPTIONS = [
  { value: 'govt', label: 'সরকারি চাকরি' },
  { value: 'bank', label: 'ব্যাংক ও আর্থিক প্রতিষ্ঠান' },
  { value: 'railway', label: 'বাংলাদেশ রেলওয়ে' },
  { value: 'defense', label: 'প্রতিরক্ষা ও সেনাবাহিনী' },
  { value: 'teacher', label: 'শিক্ষক নিয়োগ ও প্রাথমিক' },
  { value: 'health', label: 'স্বাস্থ্য ও চিকিৎসা' },
  { value: 'engineer', label: 'প্রকৌশল ও কারিগরি' },
  { value: 'ngo', label: 'এনজিও ও উন্নয়ন সংস্থা' },
  { value: 'private', label: 'বেসরকারি ও কর্পোরেট' },
  { value: 'company', label: 'কোম্পানি ও মাল্টিন্যাশনাল' },
];

const DRIVING_LICENSE_OPTIONS = [
  { value: 'NONE', label: 'প্রয়োজন নেই' },
  { value: 'LIGHT', label: 'হালকা ড্রাইভিং লাইসেন্স' },
  { value: 'HEAVY', label: 'ভারী ড্রাইভিং লাইসেন্স' },
  { value: 'LIGHT_HEAVY', label: 'হালকা/ভারী ড্রাইভিং লাইসেন্স' },
  { value: 'MOTORCYCLE', label: 'মোটরসাইকেল চালনা লাইসেন্স' },
];

const normalizeJobCategory = (raw?: string | null): string => {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return 'govt';
  if (val === 'government' || val === 'government-jobs' || val === 'cat-govt' || val === 'সরকারি চাকরি' || val === 'সরকারি' || val === 'bcs') return 'govt';
  if (val === 'banking' || val === 'ব্যাংক' || val === 'ব্যাংক ও আর্থিক প্রতিষ্ঠান') return 'bank';
  if (val.includes('rail') || val.includes('রেল')) return 'railway';
  if (val.includes('defen') || val.includes('প্রতিরক্ষা') || val.includes('সেনা')) return 'defense';
  if (val.includes('teach') || val.includes('primary') || val.includes('শিক্ষক')) return 'teacher';
  if (val.includes('health') || val.includes('medical') || val.includes('স্বাস্থ্য')) return 'health';
  if (val.includes('engin') || val.includes('প্রকৌশল')) return 'engineer';
  if (val.includes('ngo') || val.includes('এনজিও')) return 'ngo';
  if (val.includes('priv') || val.includes('বেসরকারি')) return 'private';
  if (val.includes('comp') || val.includes('কোম্পানি')) return 'company';
  return val;
};

const cleanGradeText = (raw?: string | null): string => {
  const str = String(raw || '').trim();
  if (!str || /\?{2,}|\uFFFD/.test(str)) return '';
  return str;
};

const toBn = (val: string | number): string => {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(val).replace(/\d/g, (d) => digits[Number(d)]);
};

type BuilderTab = 'ai_auto' | 'basic' | 'content' | 'requirements' | 'application' | 'faqs' | 'seo';

const createEmptyPosition = (defaultFee = 200): JobPosition => ({
  title: '',
  grade: '১০ম গ্রেড',
  posts: 1,
  salary: '১৬,০০০ - ৩৮,৬৪০ টাকা',
  minEducation: 'স্নাতক বা সমমানের ডিগ্রি',
  govtFee: defaultFee,
  heightMale: '',
  heightFemale: '',
  chest: '',
  skillRequirements: '',
  drivingLicense: 'NONE',
  minAge: undefined,
  maxAge: undefined,
  departmentalMaxAge: undefined,
  ageRelaxationNote: '',
  districts: '',
});

export default function JobEditorWorkspace({ job, isNew = false }: JobEditorWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useUrlTab<BuilderTab>('basic');

  // Core Identity & Meta
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [organizationSlug, setOrganizationSlug] = useState('');
  const [organizationsList, setOrganizationsList] = useState<
    Array<{ id: string; name: string; nameBn?: string | null; slug: string; activeJobsCount?: number }>
  >([]);
  const [isCustomOrg, setIsCustomOrg] = useState(false);
  const [category, setCategory] = useState('govt');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [grade, setGrade] = useState('');
  const [salary, setSalary] = useState('');
  const [minEducation, setMinEducation] = useState('');
  const [minAge, setMinAge] = useState<number>(18);
  const [maxAge, setMaxAge] = useState<number>(32);
  const [ageCutOffDate, setAgeCutOffDate] = useState('');
  const [allowThirdDivision, setAllowThirdDivision] = useState<boolean>(false);
  const [districts, setDistricts] = useState('সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন');
  const allDistricts = useMemo(() => getAllDistrictsList(), []);
  const overallDistrictOptions = useMemo(() => {
    const base = [
      { value: 'সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন', label: 'সকল জেলা (All Districts)' },
      ...allDistricts.map((d) => ({ value: d.bn, label: `${d.bn} (${d.en})` })),
    ];
    if (districts && !base.some((o) => o.value === districts)) {
      base.splice(1, 0, { value: districts, label: districts });
    }
    return base;
  }, [allDistricts, districts]);

  const [jobType, setJobType] = useState<'GOVERNMENT' | 'PRIVATE'>('GOVERNMENT');
  const [jobLocation, setJobLocation] = useState('');
  const [submissionChannel, setSubmissionChannel] = useState<'teletalk' | 'external' | 'assisted' | 'email'>('teletalk');
  const [externalApplyUrl, setExternalApplyUrl] = useState('');

  // Dates, Times & Fees
  const [deadline, setDeadline] = useState('');
  const [deadlineTime, setDeadlineTime] = useState('রাত ৮:০০ ঘটিকা');
  const [applicationStartDate, setApplicationStartDate] = useState('');
  const [applicationStartTime, setApplicationStartTime] = useState('রাত ৮:০০ ঘটিকা');
  const [feePaymentDeadline, setFeePaymentDeadline] = useState('');
  const [govtFee, setGovtFee] = useState<number>(200);
  const [serviceFee, setServiceFee] = useState<number>(50);
  const [feeRange, setFeeRange] = useState('');

  // Links & Media
  const [officialLink, setOfficialLink] = useState('https://alljobs.teletalk.com.bd');
  const [circularPdfUrl, setCircularPdfUrl] = useState('');
  const [circularImage, setCircularImage] = useState('');
  const [smsPrefix, setSmsPrefix] = useState('');
  const [smsFormat, setSmsFormat] = useState('');
  const [logo, setLogo] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetchAdmin('/api/admin/media', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      const url = data?.item?.fileUrl || data?.data?.fileUrl || data?.fileUrl;
      if (res.ok && url) {
        setLogo(url);
      } else {
        setFormError(data?.error || data?.message || 'লোগো আপলোড ব্যর্থ হয়েছে।');
      }
    } catch {
      setFormError('লোগো আপলোড করার সময় নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setIsUploadingLogo(false);
      e.target.value = '';
    }
  };

  // Rich Editorial & Details
  const [bengaliDescription, setBengaliDescription] = useState('');
  const [requirements, setRequirements] = useState<string[]>(['']);
  const [documentsRequired, setDocumentsRequired] = useState<string[]>([
    'সকল শিক্ষাগত যোগ্যতার মূল/সাময়িক সনদপত্র',
    'জাতীয় পরিচয়পত্র (NID) বা জন্ম নিবন্ধন সনদ',
    'নাগরিকত্ব সনদ ও সদ্য তোলা রঙিন ছবি',
  ]);
  const [quotaRules, setQuotaRules] = useState('');
  const [applicationInstructions, setApplicationInstructions] = useState('');
  const [selectionProcess, setSelectionProcess] = useState(
    'প্রার্থীদের লিখিত (MCQ / রচনামূলক), প্রয়োজনীয় ক্ষেত্রে ব্যবহারিক ও মৌখিক (ভাইভা) পরীক্ষার মাধ্যমে চূড়ান্তভাবে নির্বাচন করা হবে।'
  );
  const [faqItems, setFaqItems] = useState<Array<{ question: string; answer: string }>>([]);

  // SEO
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');
  const [slug, setSlug] = useState('');

  // Multi-Positions
  const [positions, setPositions] = useState<JobPosition[]>([createEmptyPosition(200)]);
  const [expandedPositions, setExpandedPositions] = useState<Record<number, boolean>>({});

  // AI Auto-Fill State
  const [aiInputMode, setAiInputMode] = useState<'file' | 'url' | 'text'>('file');
  const [aiInputUrl, setAiInputUrl] = useState('');
  const [aiInputText, setAiInputText] = useState('');
  const [uploadedPdfFile, setUploadedPdfFile] = useState<File | null>(null);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);

  // Direct Upload States
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [isUploadingCircularImg, setIsUploadingCircularImg] = useState(false);

  // Save State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Load existing organizations for quick selection & consistent grouping
  useEffect(() => {
    let cancelled = false;
    fetch('/api/jobs/organizations')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d?.organizations)) {
          setOrganizationsList(d.organizations);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate when editing an existing job
  useEffect(() => {
    if (job && !isNew) {
      setTitle(job.title || '');
      setOrganization(job.organization || '');
      setOrganizationSlug(job.organizationSlug || '');
      const rawCat = job.category || (job as any).categorySlug || (job as any).categoryName || 'govt';
      setCategory(normalizeJobCategory(rawCat));
      setReferenceNumber(job.referenceNumber || job.refNo || '');
      const cleanGrade = cleanGradeText(job.grade) || cleanGradeText(job.positions?.[0]?.grade) || '';
      setGrade(cleanGrade);
      setSalary(job.salary || '');
      setMinEducation(job.minEducation || '');
      setMinAge(job.minAge ?? 18);
      setMaxAge(job.maxAge ?? 32);
      setAgeCutOffDate(job.ageCutOffDate || '');
      setAllowThirdDivision(Boolean(job.allowThirdDivision));
      setDistricts(job.districts || 'সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন');
      setJobType((job as any).jobType === 'PRIVATE' ? 'PRIVATE' : 'GOVERNMENT');
      setJobLocation((job as any).jobLocation || '');
      setSubmissionChannel((job as any).submissionChannel || ((job as any).jobType === 'PRIVATE' ? 'assisted' : 'teletalk'));
      setExternalApplyUrl((job as any).externalApplyUrl || '');
      setDeadline(job.deadline || '');
      setDeadlineTime(job.deadlineTime || '');
      setApplicationStartDate(job.applicationStartDate || '');
      setApplicationStartTime(job.applicationStartTime || '');
      setFeePaymentDeadline(job.feePaymentDeadline || '');
      const resolvedGovtFee =
        job.govtFee ??
        (job as any).governmentFee ??
        (job as any).governmentApplicationFee ??
        job.positions?.[0]?.govtFee ??
        200;
      const resolvedServiceFee =
        job.serviceFee ??
        (job as any).serviceCharge ??
        50;
      setGovtFee(Number(resolvedGovtFee) || 0);
      setServiceFee(Number(resolvedServiceFee) || 0);
      setFeeRange(job.feeRange || '');
      setOfficialLink(job.officialLink || 'https://alljobs.teletalk.com.bd');
      setCircularPdfUrl(job.circularPdfUrl || '');
      setCircularImage(job.circularImage || '');
      setSmsPrefix(job.smsPrefix || '');
      setSmsFormat(job.smsFormat || '');
      setBengaliDescription(job.bengaliDescription || '');
      setRequirements(job.requirements && job.requirements.length > 0 ? job.requirements : ['']);
      setDocumentsRequired(
        job.documentsRequired && job.documentsRequired.length > 0
          ? job.documentsRequired
          : ['সকল শিক্ষাগত যোগ্যতার সনদপত্র', 'জাতীয় পরিচয়পত্র ও নাগরিকত্ব সনদ']
      );
      setQuotaRules(job.quotaRules || '');
      setApplicationInstructions((job as any).applicationInstructions || '');
      setSelectionProcess((job as any).selectionProcess || '');
      setFaqItems(job.faqItems && job.faqItems.length > 0 ? job.faqItems : []);
      setSeoTitle(job.seoTitle || '');
      setSeoDescription(job.seoDescription || '');
      setSeoKeywords(Array.isArray(job.seoKeywords) ? job.seoKeywords.join(', ') : '');
      setSlug(job.slug || '');
      setLogo(job.logo || '');

      if (job.positions && job.positions.length > 0) {
        const normalizedPos = job.positions.map((p: any) => ({
          ...createEmptyPosition(job.govtFee ?? 200),
          ...p,
          title: p.title || p.name || '',
          posts: Number(p.posts) || 1,
          govtFee: p.govtFee ?? job.govtFee ?? 200,
        }));
        setPositions(normalizedPos);
      } else {
        setPositions([
          {
            ...createEmptyPosition(job.govtFee ?? 200),
            title: job.title || '',
            grade: job.grade || '১০ম গ্রেড',
            posts: job.totalPosts || 1,
            salary: job.salary || 'জাতীয় বেতন স্কেল অনুযায়ী',
            minEducation: job.minEducation || 'স্নাতক বা সমমান',
            govtFee: job.govtFee ?? 200,
          },
        ]);
      }
    }
  }, [job, isNew]);

  const totalPostsCount = useMemo(
    () => positions.reduce((sum, p) => sum + (Number(p.posts) || 0), 0),
    [positions]
  );

  // Position Handlers
  const handleAddPosition = () => {
    setPositions((prev) => [...prev, createEmptyPosition(govtFee || 200)]);
  };

  const handleRemovePosition = (idx: number) => {
    setPositions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdatePosition = (idx: number, field: keyof JobPosition, value: any) => {
    setPositions((prev) =>
      prev.map((pos, i) => {
        if (i !== idx) return pos;
        const updated = { ...pos, [field]: value };
        if (field === 'title' && typeof value === 'string') {
          const inferred = inferPositionGradeAndSalary(value);
          if (inferred) {
            if (!pos.grade || pos.grade === '১০ম গ্রেড' || pos.grade === 'নবম গ্রেড' || pos.grade === '') {
              updated.grade = inferred.grade;
            }
            if (!pos.salary || pos.salary === '১৬,০০০ - ৩৮,৬৪০ টাকা' || pos.salary === '') {
              updated.salary = inferred.salary;
            }
          }
        }
        return updated;
      })
    );
  };

  const togglePositionAdvanced = (idx: number) => {
    setExpandedPositions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const hasAdvancedData = (pos: JobPosition) =>
    Boolean(
      pos.heightMale ||
        pos.heightFemale ||
        pos.chest ||
        pos.skillRequirements ||
        (pos.drivingLicense && pos.drivingLicense !== 'NONE') ||
        pos.minAge ||
        pos.maxAge ||
        pos.departmentalMaxAge ||
        pos.ageRelaxationNote ||
        pos.districts
    );

  // Direct Upload Helper for Circular PDF / Image
  const handleDirectMediaUpload = async (
    file: File | undefined,
    target: 'pdf' | 'image'
  ) => {
    if (!file) return;
    setFormError(null);
    if (target === 'pdf') setIsUploadingPdf(true);
    else setIsUploadingCircularImg(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', target === 'pdf' ? 'circular-pdf' : 'circular-image');
      formData.append('altText', file.name);

      const res = await axiosInstance.post('/api/admin/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = res.data?.item?.fileUrl || res.data?.data?.fileUrl;
      if (!uploadedUrl) throw new Error('আপলোডকৃত ফাইলের লিংক পাওয়া যায়নি।');

      if (target === 'pdf') {
        setCircularPdfUrl(uploadedUrl);
      } else {
        setCircularImage(uploadedUrl);
      }
    } catch (err: any) {
      setFormError(err?.response?.data?.message || err?.message || 'ফাইল আপলোড ব্যর্থ হয়েছে।');
    } finally {
      if (target === 'pdf') setIsUploadingPdf(false);
      else setIsUploadingCircularImg(false);
    }
  };

  // AI Auto-Fill
  const handleAiAutoFill = async () => {
    setFormError(null);
    setAiSuccessMessage(null);

    if (aiInputMode === 'file' && !uploadedPdfFile) {
      setFormError('অনুগ্রহ করে সার্কুলারের মূল PDF ফাইলটি নির্বাচন বা ড্র্যাগ করে আপলোড করুন।');
      return;
    }
    if (aiInputMode === 'url' && !aiInputUrl.trim()) {
      setFormError('অনুগ্রহ করে সার্কুলার PDF লিঙ্ক বা ওয়েব URL দিন।');
      return;
    }
    if (aiInputMode === 'text' && !aiInputText.trim()) {
      setFormError('অনুগ্রহ করে সার্কুলারের টেক্সট পেস্ট করুন।');
      return;
    }

    setIsAiGenerating(true);
    try {
      let data: any = null;
      if (aiInputMode === 'file' && uploadedPdfFile) {
        const formData = new FormData();
        formData.append('file', uploadedPdfFile);
        const authHeaders = getAdminHeaders();
        const res = await fetch('/api/admin/spider/upload-pdf-parse', {
          method: 'POST',
          headers: authHeaders.Authorization ? { Authorization: authHeaders.Authorization } : undefined,
          credentials: 'include',
          body: formData,
        });
        data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || data.error || 'PDF পার্স করতে ব্যর্থ হয়েছে');
        }
      } else {
        const res = await fetch('/api/admin/gemini/parse-circular', {
          method: 'POST',
          headers: getAdminHeaders(),
          body: JSON.stringify({
            sourceUrl: aiInputMode === 'url' ? aiInputUrl.trim() : undefined,
            rawText: aiInputMode === 'text' ? aiInputText.trim() : undefined,
          }),
        });
        data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || data.error || 'এআই দিয়ে সার্কুলার বিশ্লেষণ করতে ব্যর্থ হয়েছে');
        }
      }

      const parsed = data.jobData || data.data || data;
      if (parsed) {
        if (parsed.title) setTitle(parsed.title);
        if (parsed.organization) setOrganization(parsed.organization);
        if (parsed.category) setCategory(parsed.category);
        if (parsed.referenceNumber) setReferenceNumber(parsed.referenceNumber);
        if (parsed.grade) setGrade(parsed.grade);
        if (parsed.salary) setSalary(parsed.salary);
        if (parsed.minEducation) setMinEducation(parsed.minEducation);
        if (parsed.minAge) setMinAge(Number(parsed.minAge));
        if (parsed.maxAge) setMaxAge(Number(parsed.maxAge));
        if (parsed.ageCutOffDate) setAgeCutOffDate(parsed.ageCutOffDate);
        if (parsed.districts) setDistricts(parsed.districts);
        if (parsed.deadline) setDeadline(parsed.deadline);
        if (parsed.applicationStartDate) setApplicationStartDate(parsed.applicationStartDate);
        if (parsed.govtFee) setGovtFee(Number(parsed.govtFee));
        if (parsed.feeRange) setFeeRange(parsed.feeRange);
        if (parsed.officialLink) setOfficialLink(parsed.officialLink);
        if (parsed.circularPdfUrl) setCircularPdfUrl(parsed.circularPdfUrl);
        if (parsed.smsPrefix) setSmsPrefix(parsed.smsPrefix);
        if (parsed.smsFormat) setSmsFormat(parsed.smsFormat);
        if (parsed.bengaliDescription) setBengaliDescription(parsed.bengaliDescription);
        if (Array.isArray(parsed.requirements) && parsed.requirements.length > 0) {
          setRequirements(parsed.requirements);
        }
        if (Array.isArray(parsed.documentsRequired) && parsed.documentsRequired.length > 0) {
          setDocumentsRequired(parsed.documentsRequired);
        }
        if (parsed.applicationInstructions) setApplicationInstructions(parsed.applicationInstructions);
        if (parsed.selectionProcess) setSelectionProcess(parsed.selectionProcess);
        if (Array.isArray(parsed.faqItems) && parsed.faqItems.length > 0) {
          setFaqItems(parsed.faqItems);
        }
        if (parsed.seoTitle) setSeoTitle(parsed.seoTitle);
        if (parsed.seoDescription) setSeoDescription(parsed.seoDescription);
        if (Array.isArray(parsed.seoKeywords)) setSeoKeywords(parsed.seoKeywords.join(', '));

        if (Array.isArray(parsed.positions) && parsed.positions.length > 0) {
          setPositions(
            parsed.positions.map((p: any) => ({
              ...createEmptyPosition(Number(parsed.govtFee) || 200),
              ...p,
              title: p.title || p.name || '',
              posts: Number(p.posts) || 1,
            }))
          );
        }

        setAiSuccessMessage('এআই সফলভাবে সার্কুলারের তথ্য ও পদসমূহ সাজিয়েছে! এখন নিচে যাচাই করে প্রকাশ করুন।');
        setActiveTab('basic');
      }
    } catch (err: any) {
      setFormError(err.message || 'নেটওয়ার্ক ত্রুটি, অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Requirements / Docs / FAQ helpers
  const updateListItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    idx: number,
    val: string
  ) => setter((prev) => prev.map((item, i) => (i === idx ? val : item)));

  const removeListItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, idx: number) =>
    setter((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (publishImmediately: boolean) => {
    setFormError(null);
    setSaveSuccessMsg(null);

    if (!title.trim()) {
      setFormError('সার্কুলারের শিরোনাম লেখা আবশ্যক।');
      setActiveTab('basic');
      return;
    }
    if (!organization.trim()) {
      setFormError('প্রতিষ্ঠানের নাম লেখা আবশ্যক।');
      setActiveTab('basic');
      return;
    }
    if (!deadline.trim()) {
      setFormError('আবেদনের শেষ তারিখ নির্ধারণ করুন।');
      setActiveTab('basic');
      return;
    }

    setIsSubmitting(true);
    try {
      const validPositions = positions
        .filter((p) => p.title.trim())
        .map((p) => ({
          ...p,
          title: p.title.trim(),
          name: p.title.trim(),
          posts: Number(p.posts) || 1,
          govtFee: p.govtFee !== undefined ? Number(p.govtFee) : Number(govtFee) || 200,
        }));

      const validRequirements = requirements.map((r) => r.trim()).filter(Boolean);
      const validDocuments = documentsRequired.map((d) => d.trim()).filter(Boolean);
      const validFaqs = faqItems.filter((f) => f.question.trim() && f.answer.trim());
      const parsedKeywords = seoKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const payload: Record<string, any> = {
        title: title.trim(),
        organization: organization.trim(),
        organizationSlug: organizationSlug.trim() || undefined,
        category,
        referenceNumber: referenceNumber.trim() || undefined,
        grade: grade.trim() || validPositions[0]?.grade || 'জাতীয় বেতন স্কেল',
        salary: salary.trim() || validPositions[0]?.salary || 'সরকারি বেতন স্কেল',
        minEducation: minEducation.trim() || validPositions[0]?.minEducation || 'বিজ্ঞপ্তি অনুযায়ী',
        totalPosts: totalPostsCount || 1,
        minAge: Number(minAge) || 18,
        maxAge: Number(maxAge) || 32,
        ageCutOffDate: ageCutOffDate.trim() || deadline.trim(),
        allowThirdDivision,
        districts: districts.trim() || 'সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন',
        jobType,
        jobLocation: jobLocation.trim() || undefined,
        submissionChannel,
        externalApplyUrl: externalApplyUrl.trim() || undefined,
        deadline: deadline.trim(),
        deadlineTime: deadlineTime.trim() || undefined,
        applicationStartDate: applicationStartDate.trim() || undefined,
        applicationStartTime: applicationStartTime.trim() || undefined,
        feePaymentDeadline: feePaymentDeadline.trim() || undefined,
        govtFee: Number(govtFee) || 0,
        governmentFee: Number(govtFee) || 0,
        serviceFee: Number(serviceFee) || 0,
        serviceCharge: Number(serviceFee) || 0,
        feeRange: feeRange.trim() || `৳${govtFee || 200}`,
        officialLink: officialLink.trim() || 'https://alljobs.teletalk.com.bd',
        circularPdfUrl: circularPdfUrl.trim() || undefined,
        circularImage: circularImage.trim() || undefined,
        logo: logo.trim() || undefined,
        smsPrefix: smsPrefix.trim() || undefined,
        smsFormat:
          smsFormat.trim() ||
          (smsPrefix.trim()
            ? `১ম এসএমএস: ${smsPrefix.trim()} <Space> User_ID পাঠিয়ে দিন 16222 নম্বরে।`
            : undefined),
        bengaliDescription: bengaliDescription.trim() || `<p>${organization} নিয়োগ বিজ্ঞপ্তি।</p>`,
        requirements:
          validRequirements.length > 0
            ? validRequirements
            : ['বিজ্ঞপ্তি অনুযায়ী প্রয়োজনীয় শিক্ষাগত যোগ্যতা ও বয়সসীমা প্রযোজ্য।'],
        documentsRequired: validDocuments.length > 0 ? validDocuments : undefined,
        quotaRules: quotaRules.trim() || undefined,
        applicationInstructions: applicationInstructions.trim() || undefined,
        selectionProcess: selectionProcess.trim() || undefined,
        faqItems: validFaqs.length > 0 ? validFaqs : undefined,
        seoTitle: seoTitle.trim() || `${title} - ${organization} নিয়োগ বিজ্ঞপ্তি`,
        seoDescription:
          seoDescription.trim() || `${organization}-এ মোট ${totalPostsCount} পদে নতুন নিয়োগ বিজ্ঞপ্তি।`,
        seoKeywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
        slug: slug.trim() || undefined,
        status: publishImmediately ? 'OPEN' : 'DRAFT',
        positions:
          validPositions.length > 0
            ? validPositions.map((p, idx) =>
                idx === 0
                  ? {
                      ...p,
                      govtFee: p.govtFee !== undefined ? Number(p.govtFee) : Number(govtFee) || 0,
                      serviceFee: Number(serviceFee) || 0,
                    }
                  : p
              )
            : [
                {
                  title: title.trim(),
                  name: title.trim(),
                  grade: grade.trim() || '১০ম গ্রেড',
                  posts: totalPostsCount || 1,
                  salary: salary.trim(),
                  minEducation: minEducation.trim(),
                  govtFee: Number(govtFee) || 0,
                  serviceFee: Number(serviceFee) || 0,
                },
              ],
      };

      const url = !isNew && job?.id ? `/api/admin/jobs/${job.id}` : '/api/admin/jobs';
      const method = !isNew && job?.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'সার্কুলার সংরক্ষণ ব্যর্থ হয়েছে।');
      }

      fetch('/api/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paths: [
            '/',
            '/jobs',
            '/latest-jobs',
            '/todays-jobs',
            '/rss.xml',
            '/sitemap.xml',
            data.job?.slug ? `/jobs/${data.job.slug}` : '',
            data.job?.id ? `/jobs/${data.job.id}` : job?.id ? `/jobs/${job.id}` : '',
          ].filter(Boolean),
        }),
      }).catch(() => {});

      setSaveSuccessMsg(
        isNew
          ? publishImmediately
            ? 'নতুন সার্কুলার সফলভাবে প্রকাশিত হয়েছে!'
            : 'সার্কুলারটি খসড়া হিসেবে সংরক্ষিত হয়েছে!'
          : 'সার্কুলারের সব তথ্য সফলভাবে আপডেট করা হয়েছে!'
      );

      if (isNew && data.job?.id) {
        setTimeout(() => {
          router.push(`/admin/jobs/${data.job.id}/edit`);
        }, 700);
      }
    } catch (err: any) {
      setFormError(err.message || 'সার্ভারে সংযোগে সমস্যা হয়েছে।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Sticky Action Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="w-full lg:w-10/12 mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/admin?tab=circulars"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>অ্যাডমিন প্যানেল</span>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {isNew ? 'নতুন চাকরির সার্কুলার তৈরি করুন' : `এডিট: ${title || job?.title || 'সার্কুলার'}`}
                </h1>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                    isNew
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : job?.status === 'DRAFT'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200'
                  }`}
                >
                  {isNew ? 'নতুন পোস্ট' : job?.status === 'DRAFT' ? 'খসড়া (Draft)' : 'প্রকাশিত (Published)'}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {organization || 'প্রতিষ্ঠানের নাম'} • {toBn(positions.length)}টি পদবি • মোট {toBn(totalPostsCount)}টি শূন্যপদ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!isNew && (job?.slug || job?.id) && (
              <Link
                href={`/jobs/${job?.slug || job?.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">লাইভ দেখুন</span>
              </Link>
            )}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              খসড়া সংরক্ষণ
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{isSubmitting ? 'সেভ হচ্ছে...' : isNew ? 'প্রকাশ করুন' : 'আপডেট ও প্রকাশ'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="w-full lg:w-10/12 mx-auto px-4 sm:px-6 py-2 overflow-x-auto scrollbar-none">
            <FluidTabBar
              tabs={[
                { id: 'basic', label: 'মৌলিক ও পদবি', icon: Building2, badge: positions.length ? `${toBn(positions.length)} পদ` : null },
                { id: 'content', label: 'বিস্তারিত বিবরণ', icon: FileText, badge: bengaliDescription ? 'রেডি' : null },
                { id: 'requirements', label: 'শর্ত, কোটা ও সনদ', icon: ShieldCheck, badge: `${toBn(requirements.length + documentsRequired.length)}` },
                { id: 'application', label: 'আবেদন, ফাইল ও SMS', icon: Smartphone, badge: smsPrefix || null },
                { id: 'faqs', label: 'এফএকিউ', icon: HelpCircle, badge: faqItems.length ? `${toBn(faqItems.length)}` : null },
                { id: 'seo', label: 'গুগল এসইও', icon: Search, badge: seoTitle ? 'এসইও' : null },
                { id: 'ai_auto', label: 'AI অটো-ফিল', icon: Sparkles },
              ]}
              activeTab={activeTab}
              onChange={(id) => setActiveTab(id as BuilderTab)}
              variant="white"
              size="sm"
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full lg:w-10/12 mx-auto px-4 sm:px-6 py-6">
        {formError && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        {saveSuccessMsg && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}
        {aiSuccessMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0 text-sky-600" />
            <span>{aiSuccessMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* TAB: BASIC & POSITIONS */}
            {activeTab === 'basic' && (
              <div className="space-y-6">
                {/* Primary Card */}
                <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                  <h2 className="text-sm font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    <span>১. সার্কুলারের প্রাথমিক পরিচিতি</span>
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্কুলারের শিরোনাম *</label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="যেমন: প্রধানমন্ত্রীর কার্যালয়ের অধীন অধিদপ্তরে বিশাল নিয়োগ বিজ্ঞপ্তি ২০২৬"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-semibold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-700">প্রতিষ্ঠানের নাম *</label>
                        {organizationsList.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsCustomOrg((prev) => !prev);
                              if (!isCustomOrg) {
                                setOrganizationSlug('');
                              }
                            }}
                            className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            {isCustomOrg ? 'তালিকা থেকে নির্বাচন করুন' : '+ নতুন প্রতিষ্ঠান লিখুন'}
                          </button>
                        )}
                      </div>

                      {!isCustomOrg && organizationsList.length > 0 ? (
                        <CustomSelect
                          value={
                            organizationSlug ||
                            organizationsList.find(
                              (o) =>
                                o.name.toLowerCase() === organization.trim().toLowerCase() ||
                                (o.nameBn && o.nameBn.trim() === organization.trim())
                            )?.slug ||
                            (organization ? '__CUSTOM__' : '')
                          }
                          onChange={(val: string) => {
                            if (val === '__NEW__') {
                              setIsCustomOrg(true);
                              setOrganization('');
                              setOrganizationSlug('');
                              return;
                            }
                            const matched = organizationsList.find((o) => o.slug === val);
                            if (matched) {
                              setOrganization(matched.nameBn || matched.name);
                              setOrganizationSlug(matched.slug);
                              const matchedLogo = (matched as any).logo || (matched as any).logoUrl || '';
                              if (matchedLogo && !logo) {
                                setLogo(matchedLogo);
                              }
                            }
                          }}
                          options={[
                            ...organizationsList.map((o) => ({
                              value: o.slug,
                              label: o.nameBn && o.nameBn !== o.name ? `${o.nameBn} (${o.name})` : o.nameBn || o.name,
                            })),
                            ...(organization &&
                            !organizationSlug &&
                            !organizationsList.some(
                              (o) =>
                                o.name.toLowerCase() === organization.trim().toLowerCase() ||
                                (o.nameBn && o.nameBn.trim() === organization.trim())
                            )
                              ? [{ value: '__CUSTOM__', label: organization }]
                              : []),
                            { value: '__NEW__', label: '+ নতুন প্রতিষ্ঠান যুক্ত করুন...' },
                          ]}
                          placeholder="প্রতিষ্ঠান নির্বাচন করুন বা নতুন লিখুন"
                        />
                      ) : (
                        <input
                          type="text"
                          value={organization}
                          onChange={(e) => {
                            setOrganization(e.target.value);
                            setOrganizationSlug('');
                          }}
                          placeholder="যেমন: জাতীয় নিরাপত্তা গোয়েন্দা (NSI) বা moshiur.org"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                        />
                      )}

                      <div className="pt-1.5 space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 block">প্রতিষ্ঠানের লোগো (আপলোড বা URL)</label>
                        <div className="flex items-center gap-2">
                          {logo && (
                            <img
                              src={logo}
                              alt="Org Logo"
                              className="w-9 h-9 rounded-lg border border-slate-200 object-cover bg-white shrink-0"
                            />
                          )}
                          <input
                            type="text"
                            value={logo}
                            onChange={(e) => setLogo(e.target.value)}
                            placeholder="https://... বা /uploads/..."
                            className="flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                          />
                          <label className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs cursor-pointer inline-flex items-center gap-1.5 shrink-0">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isUploadingLogo ? 'আপলোড হচ্ছে...' : 'লোগো আপলোড'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleLogoFileUpload}
                              disabled={isUploadingLogo}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                      {organization && !isCustomOrg && organizationsList.length > 0 && (
                        <p className="text-[10px] text-slate-500">
                          নির্বাচিত: <span className="font-bold text-slate-700">{organization}</span>
                          {organizationSlug ? ` (${organizationSlug})` : ''}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">চাকরির ক্যাটাগরি *</label>
                      <CustomSelect
                        value={category}
                        onChange={(val: string) => setCategory(val)}
                        options={
                          CATEGORY_OPTIONS.some((o) => o.value === category)
                            ? CATEGORY_OPTIONS
                            : [...CATEGORY_OPTIONS, { value: category, label: category }]
                        }
                        placeholder="ক্যাটাগরি নির্বাচন করুন"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">স্মারক / রেফারেন্স নম্বর</label>
                      <input
                        type="text"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        placeholder="যেমন: ডিজি-১৭৪০/২৬"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্বিক গ্রেড (Overall Grade)</label>
                      <input
                        type="text"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        placeholder="যেমন: ৯ম - ২০তম গ্রেড"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্বিক বেতন স্কেল</label>
                      <input
                        type="text"
                        value={salary}
                        onChange={(e) => setSalary(e.target.value)}
                        placeholder="যেমন: ৮,২৫০ - ৫৩০৬০/- টাকা"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">ন্যূনতম শিক্ষাগত যোগ্যতা</label>
                      <input
                        type="text"
                        value={minEducation}
                        onChange={(e) => setMinEducation(e.target.value)}
                        placeholder="যেমন: এসএসসি / এইচএসসি / স্নাতক / স্নাতকোত্তর"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div>
                        <p className="text-xs font-bold text-slate-800">৩য় বিভাগ / সমমান গ্রহণযোগ্য?</p>
                        <p className="text-[11px] text-slate-500">
                          প্রার্থীর শিক্ষাগত যোগ্যতায় ৩য় বিভাগ থাকলে আবেদন যোগ্য হবে কি না
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={allowThirdDivision}
                          onChange={(e) => setAllowThirdDivision(e.target.checked)}
                          className="w-4 h-4 accent-emerald-600 rounded"
                        />
                        <span className="text-xs font-bold text-slate-700">
                          {allowThirdDivision ? 'হ্যাঁ, গ্রহণযোগ্য' : 'না, গ্রহণযোগ্য নয়'}
                        </span>
                      </label>
                    </div>
                  </div>
                </section>

                {/* Dates, Times & Fees Card */}
                <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                  <h2 className="text-sm font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <span>২. সময়সীমা, ৭২ ঘণ্টার ফি উইন্ডো ও বয়স শর্ত</span>
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">আবেদন শুরুর তারিখ</label>
                      <input
                        type="text"
                        value={applicationStartDate}
                        onChange={(e) => setApplicationStartDate(e.target.value)}
                        placeholder="যেমন: ০৩/১১/২০২৬"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>শুরুর সময়</span>
                      </label>
                      <input
                        type="text"
                        value={applicationStartTime}
                        onChange={(e) => setApplicationStartTime(e.target.value)}
                        placeholder="যেমন: রাত ৮:০০ ঘটিকা"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">বয়স কাট-অফ তারিখ</label>
                      <input
                        type="text"
                        value={ageCutOffDate}
                        onChange={(e) => setAgeCutOffDate(e.target.value)}
                        placeholder="যেমন: ০১/১১/২০২৬"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">আবেদনের শেষ তারিখ *</label>
                      <input
                        type="text"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        placeholder="যেমন: ২৩/১১/২০২৬"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>শেষ সময়</span>
                      </label>
                      <input
                        type="text"
                        value={deadlineTime}
                        onChange={(e) => setDeadlineTime(e.target.value)}
                        placeholder="যেমন: রাত ৮:০০ ঘটিকা"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">৭২ ঘণ্টার ফি জমার শেষ সময়</label>
                      <input
                        type="text"
                        value={feePaymentDeadline}
                        onChange={(e) => setFeePaymentDeadline(e.target.value)}
                        placeholder="যেমন: ২৬/১১/২০২৬ রাত ৮:০০ ঘটিকা"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সাধারণ বয়সসীমা (বছর)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={minAge}
                          onChange={(e) => setMinAge(Number(e.target.value))}
                          className="w-16 px-2.5 py-2 text-xs rounded-xl border border-slate-300 text-center font-bold"
                        />
                        <span className="text-xs text-slate-400">হতে</span>
                        <input
                          type="number"
                          value={maxAge}
                          onChange={(e) => setMaxAge(Number(e.target.value))}
                          className="w-16 px-2.5 py-2 text-xs rounded-xl border border-slate-300 text-center font-bold"
                        />
                        <span className="text-xs text-slate-500">বছর</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">মূল সরকারি ফি (টাকা) *</label>
                      <input
                        type="number"
                        min={0}
                        value={govtFee}
                        onChange={(e) => setGovtFee(Number(e.target.value))}
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্ভিস চার্জ (টাকা)</label>
                      <input
                        type="number"
                        min={0}
                        value={serviceFee}
                        onChange={(e) => setServiceFee(Number(e.target.value))}
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">আবেদন ফি রেঞ্জ</label>
                      <input
                        type="text"
                        value={feeRange}
                        onChange={(e) => setFeeRange(e.target.value)}
                        placeholder="যেমন: ৳৫০ - ৳২০০"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্বিক প্রযোজ্য জেলা</label>
                      <CustomSelect
                        value={districts || 'সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন'}
                        onChange={(val: string) => setDistricts(val)}
                        options={overallDistrictOptions}
                        placeholder="সকল জেলা (All Districts)"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">চাকরির ধরন (Job Type)</label>
                      <CustomSelect
                        value={jobType}
                        onChange={(val: string) => setJobType(val === 'PRIVATE' ? 'PRIVATE' : 'GOVERNMENT')}
                        options={[
                          { value: 'GOVERNMENT', label: 'সরকারি (GOVERNMENT)' },
                          { value: 'PRIVATE', label: 'বেসরকারি (PRIVATE / BDJobs)' },
                        ]}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সাবমিশন চ্যানেল</label>
                      <CustomSelect
                        value={submissionChannel}
                        onChange={(val: string) => setSubmissionChannel(val as any)}
                        options={[
                          { value: 'teletalk', label: 'টেলিটক (Teletalk)' },
                          { value: 'assisted', label: 'অ্যাসিস্টেড অ্যাপ্লাই (Assisted)' },
                          { value: 'external', label: 'এক্সটার্নাল লিংক (External)' },
                          { value: 'email', label: 'ইমেইল আবেদন (HR Email)' },
                        ]}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">কর্মস্থল (Job Location)</label>
                      <input
                        type="text"
                        value={jobLocation}
                        onChange={(e) => setJobLocation(e.target.value)}
                        placeholder="যেমন: ঢাকা / সারা বাংলাদেশ"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">External Apply URL (প্রাইভেট লিংক)</label>
                      <input
                        type="url"
                        value={externalApplyUrl}
                        onChange={(e) => setExternalApplyUrl(e.target.value)}
                        placeholder="https://jobs.bdjobs.com/..."
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono"
                      />
                    </div>
                  </div>
                </section>

                {/* Positions Builder Card */}
                <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-emerald-600" />
                        <span>৩. পদ ও শূন্যপদের তালিকা ({toBn(positions.length)}টি পদবি, মোট {toBn(totalPostsCount)}টি পদ)</span>
                      </h2>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        প্রতিটি পদের জন্য আলাদা ফি, শারীরিক মাপ, ড্রাইভিং লাইসেন্স, টাইপিং ও বিভাগীয় বয়স ছাড় যোগ করা যাবে।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddPosition}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>পদ যোগ করুন</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {positions.map((pos, idx) => {
                      const isExpanded = !!expandedPositions[idx];
                      const hasAdv = hasAdvancedData(pos);
                      return (
                        <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-black text-slate-700">
                                পদ #{toBn(idx + 1)}
                              </span>
                              {hasAdv && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  বিশেষ শর্ত যুক্ত
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => togglePositionAdvanced(idx)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 text-[11px] font-bold text-slate-700 cursor-pointer transition-colors"
                              >
                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                <span>{isExpanded ? 'বিশেষ শর্ত লুকান' : 'শারীরিক / স্কিল / বয়স ছাড়'}</span>
                              </button>
                              {positions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemovePosition(idx)}
                                  className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="পদটি মুছুন"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="sm:col-span-2 space-y-1">
                              <label className="text-[11px] font-bold text-slate-600">পদের নাম *</label>
                              <input
                                type="text"
                                value={pos.title}
                                onChange={(e) => handleUpdatePosition(idx, 'title', e.target.value)}
                                placeholder="যেমন: সহকারী পরিচালক / ফিল্ড অফিসার"
                                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-semibold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-slate-600">শূন্যপদ *</label>
                              <input
                                type="number"
                                min={1}
                                value={pos.posts || 1}
                                onChange={(e) => handleUpdatePosition(idx, 'posts', Number(e.target.value))}
                                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-bold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-slate-600">গ্রেড</label>
                              <input
                                type="text"
                                value={pos.grade || ''}
                                onChange={(e) => handleUpdatePosition(idx, 'grade', e.target.value)}
                                placeholder="যেমন: ৯ম গ্রেড"
                                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-slate-600">বেতন স্কেল</label>
                              <input
                                type="text"
                                value={pos.salary || ''}
                                onChange={(e) => handleUpdatePosition(idx, 'salary', e.target.value)}
                                placeholder="২২,০০০ - ৫৩,০৬০/-"
                                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-slate-600">সরকারি ফি (টাকা)</label>
                              <input
                                type="number"
                                min={0}
                                value={pos.govtFee ?? govtFee ?? 200}
                                onChange={(e) => handleUpdatePosition(idx, 'govtFee', Number(e.target.value))}
                                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-bold"
                              />
                            </div>
                            <div className="sm:col-span-3 space-y-1">
                              <label className="text-[11px] font-bold text-slate-600">শিক্ষাগত যোগ্যতা ও অভিজ্ঞতা</label>
                              <input
                                type="text"
                                value={pos.minEducation || ''}
                                onChange={(e) => handleUpdatePosition(idx, 'minEducation', e.target.value)}
                                placeholder="যেমন: ১ম শ্রেণি বা সমমান স্নাতকোত্তর / ৪ বছর মেয়াদি স্নাতক"
                                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium"
                              />
                            </div>
                          </div>

                          {/* Collapsible Per-Position Structured Constraints */}
                          {isExpanded && (
                            <div className="pt-3 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3.5 rounded-xl">
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">উচ্চতা (পুরুষ)</label>
                                <input
                                  type="text"
                                  value={pos.heightMale || ''}
                                  onChange={(e) => handleUpdatePosition(idx, 'heightMale', e.target.value)}
                                  placeholder="যেমন: ৫ ফুট ৩ ইঞ্চি"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">উচ্চতা (মহিলা)</label>
                                <input
                                  type="text"
                                  value={pos.heightFemale || ''}
                                  onChange={(e) => handleUpdatePosition(idx, 'heightFemale', e.target.value)}
                                  placeholder="যেমন: ৫ ফুট ০ ইঞ্চি"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">বুকের মাপ (ইঞ্চি)</label>
                                <input
                                  type="text"
                                  value={pos.chest || ''}
                                  onChange={(e) => handleUpdatePosition(idx, 'chest', e.target.value)}
                                  placeholder="যেমন: ৩০-৩২ ইঞ্চি"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="sm:col-span-2 space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">স্কিল / টাইপিং / ট্রেড কোর্স / মোর্স কোড</label>
                                <input
                                  type="text"
                                  value={pos.skillRequirements || ''}
                                  onChange={(e) => handleUpdatePosition(idx, 'skillRequirements', e.target.value)}
                                  placeholder="যেমন: সাঁটলিপি ৮০/৫০, টাইপিং ৩০/২৫ শব্দ অথবা ২ বছর মেয়াদি ট্রেড কোর্স"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">ড্রাইভিং লাইসেন্স</label>
                                <CustomSelect
                                  value={pos.drivingLicense || 'NONE'}
                                  onChange={(val) => handleUpdatePosition(idx, 'drivingLicense', val)}
                                  options={DRIVING_LICENSE_OPTIONS.map((opt) => ({
                                    value: opt.value,
                                    label: opt.label
                                  }))}
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">পদের সর্বনিম্ন বয়স</label>
                                <input
                                  type="number"
                                  value={pos.minAge ?? ''}
                                  onChange={(e) =>
                                    handleUpdatePosition(idx, 'minAge', e.target.value ? Number(e.target.value) : undefined)
                                  }
                                  placeholder="১৮"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">পদের সর্বোচ্চ বয়স</label>
                                <input
                                  type="number"
                                  value={pos.maxAge ?? ''}
                                  onChange={(e) =>
                                    handleUpdatePosition(idx, 'maxAge', e.target.value ? Number(e.target.value) : undefined)
                                  }
                                  placeholder="৩২"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">বিভাগীয় সর্বোচ্চ বয়স</label>
                                <input
                                  type="number"
                                  value={pos.departmentalMaxAge ?? ''}
                                  onChange={(e) =>
                                    handleUpdatePosition(
                                      idx,
                                      'departmentalMaxAge',
                                      e.target.value ? Number(e.target.value) : undefined
                                    )
                                  }
                                  placeholder="যেমন: ৪০"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="sm:col-span-2 space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">বয়স/শিক্ষা ছাড় নোট</label>
                                <input
                                  type="text"
                                  value={pos.ageRelaxationNote || ''}
                                  onChange={(e) => handleUpdatePosition(idx, 'ageRelaxationNote', e.target.value)}
                                  placeholder="যেমন: বিভাগীয় প্রার্থীর বয়স ৪০ বছর পর্যন্ত / সশস্ত্র বাহিনী ও পুলিশের জন্য শিথিলযোগ্য"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">পদভিত্তিক জেলা কোটা</label>
                                <CustomSelect
                                  value={pos.districts || ''}
                                  onChange={(val: string) => handleUpdatePosition(idx, 'districts', val)}
                                  options={[
                                    { value: '', label: 'সার্কুলারের সাধারণ জেলা প্রযোজ্য' },
                                    ...allDistricts.map((d) => ({ value: d.bn, label: `${d.bn} (${d.en})` })),
                                    ...(pos.districts && !allDistricts.some((d) => d.bn === pos.districts)
                                      ? [{ value: pos.districts, label: pos.districts }]
                                      : []),
                                  ]}
                                  placeholder="সার্কুলারের সাধারণ জেলা প্রযোজ্য"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* TAB: CONTENT (REACT QUILL RICH TEXT EDITOR) */}
            {activeTab === 'content' && (
              <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <span>বিস্তারিত বিবরণ (Rich Text Editor — ছবি ও টেবিলসহ)</span>
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      পোস্টের ভেতরে ছবি আপলোড এবং পদ/শর্তের টেবিল যুক্ত করতে পারবেন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!organization) {
                        setFormError('ম্যাজিক ড্রাফট তৈরি করতে আগে প্রতিষ্ঠানের নাম লিখুন।');
                        return;
                      }
                      setBengaliDescription(
                        `<p><strong>${organization}</strong> সম্প্রতি রাজস্ব খাতভুক্ত শূন্যপদে দক্ষ ও যোগ্য জনবল নিয়োগের লক্ষ্যে অফিশিয়াল নিয়োগ বিজ্ঞপ্তি প্রকাশ করেছে। উক্ত প্রতিষ্ঠানে মোট <strong>${toBn(
                          positions.length
                        )}টি</strong> ক্যাটাগরিতে <strong>${toBn(
                          totalPostsCount
                        )}টি</strong> শূন্যপদে যোগ্য বাংলাদেশি নাগরিকদের নিকট থেকে আবেদন আহ্বান করা হয়েছে।</p><p>আগ্রহী প্রার্থীরা নির্ধারিত তারিখের মধ্যে অনলাইনের মাধ্যমে আবেদন সম্পন্ন করতে পারবেন। সাধারণ প্রার্থীদের বয়সসীমা ${toBn(
                          minAge
                        )} হতে ${toBn(maxAge)} বছর (বিভাগীয় ও সংরক্ষিত কোটায় সরকারি বিধি অনুযায়ী শিথিলযোগ্য)।</p>`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>ম্যাজিক ড্রাফট তৈরি করুন</span>
                  </button>
                </div>

                <RichTextEditor
                  value={bengaliDescription}
                  onChange={setBengaliDescription}
                  minHeight={360}
                />
              </section>
            )}

            {/* TAB: REQUIREMENTS, QUOTA & DOCUMENTS */}
            {activeTab === 'requirements' && (
              <div className="space-y-6">
                <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
                  <h2 className="text-sm font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>কোটা, বিভাগীয় ছাড় ও বিশেষ নিয়মাবলী</span>
                  </h2>
                  <textarea
                    rows={4}
                    value={quotaRules}
                    onChange={(e) => setQuotaRules(e.target.value)}
                    placeholder="যেমন: মুক্তিযোদ্ধা, প্রতিবন্ধী ও ক্ষুদ্র নৃ-গোষ্ঠী কোটায় বয়স ও পদ সংরক্ষণ; বিভাগীয় প্রার্থীদের বয়স ৪০ বছর পর্যন্ত শিথিলযোগ্য; একজন প্রার্থী একটি বা একাধিক পদে আবেদন করতে পারবেন কি না..."
                    className="w-full p-3.5 text-xs rounded-xl border border-slate-300 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </section>

                <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-black text-slate-800">
                      আবশ্যিক শর্তাবলী ({toBn(requirements.length)}টি)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRequirements((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>শর্ত যোগ করুন</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {requirements.map((req, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                          {toBn(idx + 1)}
                        </span>
                        <input
                          type="text"
                          value={req}
                          onChange={(e) => updateListItem(setRequirements, idx, e.target.value)}
                          placeholder="আবশ্যিক শর্ত লিখুন..."
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem(setRequirements, idx)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-600" />
                      <span>ভাইভায় প্রয়োজনীয় কাগজপত্র ({toBn(documentsRequired.length)}টি)</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setDocumentsRequired((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>সনদ যোগ করুন</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {documentsRequired.map((doc, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0">
                          {toBn(idx + 1)}
                        </span>
                        <input
                          type="text"
                          value={doc}
                          onChange={(e) => updateListItem(setDocumentsRequired, idx, e.target.value)}
                          placeholder="সনদ বা ডকুমেন্টের নাম লিখুন..."
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem(setDocumentsRequired, idx)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB: APPLICATION, FILES & SMS */}
            {activeTab === 'application' && (
              <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
                <h2 className="text-sm font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>আবেদন পোর্টাল, টেলিটক SMS এবং মূল সার্কুলার ফাইল</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">টেলিটক SMS কোড (Prefix)</label>
                    <input
                      type="text"
                      value={smsPrefix}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setSmsPrefix(val);
                        if (!smsFormat || smsFormat.includes('PREFIX') || smsFormat.includes(smsPrefix)) {
                          setSmsFormat(`১ম এসএমএস: ${val || 'PREFIX'} <Space> User_ID পাঠিয়ে দিন 16222 নম্বরে।`);
                        }
                      }}
                      placeholder="যেমন: NDR বা BREB"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono font-bold text-emerald-700 uppercase"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">অনলাইন আবেদন পোর্টাল URL</label>
                    <input
                      type="text"
                      value={officialLink}
                      onChange={(e) => setOfficialLink(e.target.value)}
                      placeholder="http://ndr.teletalk.com.bd"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700">টেলিটক SMS ফরম্যাট নির্দেশিকা</label>
                    <input
                      type="text"
                      value={smsFormat}
                      onChange={(e) => setSmsFormat(e.target.value)}
                      placeholder="১ম এসএমএস: NDR <Space> User ID পাঠিয়ে দিন 16222 নম্বরে।"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300"
                    />
                  </div>

                  {/* Direct PDF Upload + URL */}
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">মূল সার্কুলার PDF (URL বা সরাসরি আপলোড)</label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={circularPdfUrl}
                        onChange={(e) => setCircularPdfUrl(e.target.value)}
                        placeholder="https://...pdf অথবা আপলোড বাটন ব্যবহার করুন"
                        className="flex-1 min-w-[220px] px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono"
                      />
                      <input
                        ref={pdfFileInputRef}
                        type="file"
                        accept=".pdf,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleDirectMediaUpload(file, 'pdf');
                        }}
                      />
                      <button
                        type="button"
                        disabled={isUploadingPdf}
                        onClick={() => pdfFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{isUploadingPdf ? 'আপলোড হচ্ছে...' : 'PDF আপলোড'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Direct Circular Image Upload + URL */}
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">সার্কুলার ইমেজ / ব্যানার (URL বা সরাসরি আপলোড)</label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={circularImage}
                        onChange={(e) => setCircularImage(e.target.value)}
                        placeholder="https://...jpg অথবা আপলোড বাটন ব্যবহার করুন"
                        className="flex-1 min-w-[220px] px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono"
                      />
                      <input
                        ref={imageFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleDirectMediaUpload(file, 'image');
                        }}
                      />
                      <button
                        type="button"
                        disabled={isUploadingCircularImg}
                        onClick={() => imageFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingCircularImg ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5" />
                        )}
                        <span>{isUploadingCircularImg ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড'}</span>
                      </button>
                    </div>
                    {circularImage && (
                      <div className="mt-2 p-2 rounded-xl border border-slate-200 bg-slate-50 w-fit">
                        <img
                          src={circularImage}
                          alt="Circular preview"
                          className="max-h-36 rounded-lg object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">ধাপে ধাপে আবেদন ও ছবি-স্বাক্ষর নির্দেশিকা</label>
                  <textarea
                    rows={5}
                    value={applicationInstructions}
                    onChange={(e) => setApplicationInstructions(e.target.value)}
                    placeholder="১. অনলাইনে আবেদন...\n২. রঙিন ছবি ৩০০x৩০০ ও স্বাক্ষর ৩০০x৮০ পিক্সেল...\n৩. ৭২ ঘণ্টার মধ্যে ফি পরিশোধ..."
                    className="w-full p-3.5 text-xs rounded-xl border border-slate-300 leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">পরীক্ষা পদ্ধতি ও মানবন্টন (Selection Process)</label>
                  <textarea
                    rows={3}
                    value={selectionProcess}
                    onChange={(e) => setSelectionProcess(e.target.value)}
                    className="w-full p-3.5 text-xs rounded-xl border border-slate-300 leading-relaxed"
                  />
                </div>
              </section>
            )}

            {/* TAB: FAQS */}
            {activeTab === 'faqs' && (
              <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-emerald-600" />
                    <span>সচরাচর জিজ্ঞাসিত প্রশ্ন ও উত্তর ({toBn(faqItems.length)}টি)</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setFaqItems((prev) => [...prev, { question: '', answer: '' }])}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>প্রশ্ন যোগ করুন</span>
                  </button>
                </div>

                {faqItems.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    এখনো কোনো FAQ যোগ করা হয়নি। "+ প্রশ্ন যোগ করুন" বাটনে ক্লিক করে শুরু করুন।
                  </p>
                ) : (
                  <div className="space-y-3">
                    {faqItems.map((faq, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-600">প্রশ্ন #{toBn(idx + 1)}</span>
                          <button
                            type="button"
                            onClick={() => setFaqItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) =>
                            setFaqItems((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item))
                            )
                          }
                          placeholder="প্রশ্ন লিখুন..."
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) =>
                            setFaqItems((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, answer: e.target.value } : item))
                            )
                          }
                          placeholder="উত্তর লিখুন..."
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* TAB: SEO */}
            {activeTab === 'seo' && (
              <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <h2 className="text-sm font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Search className="w-4 h-4 text-emerald-600" />
                  <span>গুগল এসইও ও কাস্টম URL Slug</span>
                </h2>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">কাস্টম URL Slug</label>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="যেমন: nsi-job-circular-2026 (ফাঁকা রাখলে অটো তৈরি হবে)"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">SEO Title</label>
                    <input
                      type="text"
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder="সার্চ রেজাল্টে প্রদর্শিত শিরোনাম..."
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">SEO Meta Description</label>
                    <textarea
                      rows={3}
                      value={seoDescription}
                      onChange={(e) => setSeoDescription(e.target.value)}
                      placeholder="গুগল সার্চে সংক্ষিপ্ত বিবরণ..."
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">SEO Keywords (কমা দিয়ে আলাদা করুন)</label>
                    <input
                      type="text"
                      value={seoKeywords}
                      onChange={(e) => setSeoKeywords(e.target.value)}
                      placeholder="govt job circular 2026, teletalk apply, ndr circular"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* TAB: AI AUTO-FILL */}
            {activeTab === 'ai_auto' && (
              <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-900">জেমিনি এআই অটো-জেনারেটর</h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      PDF, লিংক অথবা সার্কুলারের টেক্সট দিলে এআই স্বয়ংক্রিয়ভাবে পদসমূহ, ফি ও তারিখ ফর্মে বসিয়ে দেবে।
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl w-fit text-xs">
                  <button
                    type="button"
                    onClick={() => setAiInputMode('file')}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      aiInputMode === 'file' ? 'bg-emerald-600 text-white' : 'text-slate-700'
                    }`}
                  >
                    PDF আপলোড
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiInputMode('url')}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      aiInputMode === 'url' ? 'bg-emerald-600 text-white' : 'text-slate-700'
                    }`}
                  >
                    লিংক / URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiInputMode('text')}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      aiInputMode === 'text' ? 'bg-emerald-600 text-white' : 'text-slate-700'
                    }`}
                  >
                    টেক্সট পেস্ট
                  </button>
                </div>

                {aiInputMode === 'file' && (
                  <div className="space-y-3">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingPdf(true);
                      }}
                      onDragLeave={() => setIsDraggingPdf(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingPdf(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file && file.name.toLowerCase().endsWith('.pdf')) setUploadedPdfFile(file);
                      }}
                      className={`p-6 border-2 border-dashed rounded-2xl text-center ${
                        isDraggingPdf ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 bg-slate-50/50'
                      }`}
                    >
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        id="ai-pdf-upload-input"
                        className="hidden"
                        onChange={(e) => setUploadedPdfFile(e.target.files?.[0] || null)}
                      />
                      <label htmlFor="ai-pdf-upload-input" className="cursor-pointer block space-y-1.5">
                        <Upload className="w-7 h-7 mx-auto text-emerald-600" />
                        <p className="text-xs font-bold text-slate-800">
                          {uploadedPdfFile ? uploadedPdfFile.name : 'PDF ফাইল নির্বাচন বা ড্র্যাগ করুন'}
                        </p>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={handleAiAutoFill}
                      disabled={isAiGenerating || !uploadedPdfFile}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isAiGenerating ? 'এআই বিশ্লেষণ করছে...' : 'PDF থেকে অটো-ফিল করুন'}
                    </button>
                  </div>
                )}

                {aiInputMode === 'url' && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={aiInputUrl}
                      onChange={(e) => setAiInputUrl(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAiAutoFill}
                      disabled={isAiGenerating || !aiInputUrl.trim()}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isAiGenerating ? 'বিশ্লেষণ হচ্ছে...' : 'অটো-ফিল'}
                    </button>
                  </div>
                )}

                {aiInputMode === 'text' && (
                  <div className="space-y-2">
                    <textarea
                      rows={6}
                      value={aiInputText}
                      onChange={(e) => setAiInputText(e.target.value)}
                      placeholder="সার্কুলারের টেক্সট এখানে পেস্ট করুন..."
                      className="w-full p-3.5 text-xs rounded-xl border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={handleAiAutoFill}
                      disabled={isAiGenerating || !aiInputText.trim()}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isAiGenerating ? 'বিশ্লেষণ হচ্ছে...' : 'টেক্সট থেকে অটো-ফিল করুন'}
                    </button>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right Live Summary Sidebar (4 cols) */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-32">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">সার্কুলার সারসংক্ষেপ</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  লাইভ প্রিভিউ
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold text-emerald-700">
                  {organization || 'প্রতিষ্ঠানের নাম'}
                </p>
                <h4 className="text-sm font-black text-slate-900 leading-snug">
                  {title || 'সার্কুলারের শিরোনাম এখানে দেখা যাবে'}
                </h4>
                {referenceNumber && (
                  <p className="text-[11px] text-slate-500">স্মারক: {referenceNumber}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-500">পদবি ও শূন্যপদ</p>
                  <p className="font-black text-slate-800 mt-0.5">
                    {toBn(positions.length)}টি / {toBn(totalPostsCount)} পদ
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-500">আবেদন ফি</p>
                  <p className="font-black text-slate-800 mt-0.5">
                    {feeRange || `৳${toBn(govtFee)}`}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-500">শেষ তারিখ</p>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {deadline || 'নির্ধারিত নয়'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-500">বয়স কাট-অফ</p>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {ageCutOffDate || 'নির্ধারিত নয়'}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>৩য় বিভাগ গ্রহণযোগ্য:</span>
                  <span className="font-bold text-slate-800">{allowThirdDivision ? 'হ্যাঁ' : 'না'}</span>
                </div>
                {feePaymentDeadline && (
                  <div className="flex items-center justify-between gap-2">
                    <span>৭২ ঘণ্টা ফি শেষ:</span>
                    <span className="font-bold text-slate-800 text-right">{feePaymentDeadline}</span>
                  </div>
                )}
                {smsPrefix && (
                  <div className="flex items-center justify-between">
                    <span>টেলিটক কোড:</span>
                    <span className="font-mono font-bold text-emerald-700">{smsPrefix}</span>
                  </div>
                )}
                {circularPdfUrl && (
                  <a
                    href={circularPdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline pt-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>আপলোডকৃত PDF দেখুন</span>
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
