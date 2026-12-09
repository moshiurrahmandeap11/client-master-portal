'use client';


import { showAlert } from '@/lib/sweetalert';
import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Check,
  Plus,
  Trash2,
  Calendar,
  Building2,
  Briefcase,
  Layers,
  GraduationCap,
  MapPin,
  ExternalLink,
  Eye,
  FileText,
  DollarSign,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Search,
  Smartphone,
  Award,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
  LayoutTemplate,
  Globe,
  Calculator,
  Upload
} from 'lucide-react';
import { JobCircular, JobPosition } from '@/types';
import { inferPositionGradeAndSalary } from '@/lib/pay-scale';
import { getAdminHeaders } from '@/lib/axios';
import FluidTabBar from './layout/FluidTabBar';

export interface UniversalJobWorkspaceProps {
  job: JobCircular | null;
  isOpen: boolean;
  isNew?: boolean;
  onClose: () => void;
  onSaveSuccess: (savedJob: JobCircular) => void;
  onDelete?: (jobId: string, title: string) => void;
  onOpenContentStudio?: (jobId: string) => void;
}

const CATEGORY_OPTIONS = [
  { value: 'govt', label: 'সরকারি চাকরি' },
  { value: 'bank', label: 'ব্যাংক ও আর্থিক প্রতিষ্ঠান' },
  { value: 'railway', label: 'বাংলাদেশ রেলওয়ে' },
  { value: 'defense', label: 'প্রতিরক্ষা ও সেনাবাহিনী' },
  { value: 'teacher', label: 'শিক্ষক নিয়োগ ও প্রাথমিক' },
  { value: 'ngo', label: 'এনজিও ও উন্নয়ন সংস্থা' },
  { value: 'health', label: 'স্বাস্থ্য ও পরিবার পরিকল্পনা' },
  { value: 'engineer', label: 'ইঞ্জিনিয়ারিং ও টেকনিক্যাল' },
  { value: 'private', label: 'বেসরকারি প্রতিষ্ঠান' },
  { value: 'company', label: 'কোম্পানি ও স্বায়ত্তশাসিত' },
  { value: 'international', label: 'প্রবাসী ও আন্তর্জাতিক চাকরি (Overseas)' },
];

const GRADE_OPTIONS = [
  '১ম গ্রেড', '২য় গ্রেড', '৩য় গ্রেড', '৪র্থ গ্রেড', '৫ম গ্রেড',
  '৬ষ্ঠ গ্রেড', '৭ম গ্রেড', '৮ম গ্রেড', '৯ম গ্রেড', '১০ম গ্রেড',
  '১১তম গ্রেড', '১২তম গ্রেড', '১৩তম গ্রেড', '১৪তম গ্রেড', '১৫তম গ্রেড',
  '১৬তম গ্রেড', '১৭তম গ্রেড', '১৮তম গ্রেড', '১৯তম গ্রেড', '২০তম গ্রেড',
  '৯ম - ২০তম গ্রেড', '১০ম - ১৬তম গ্রেড', '১৩তম - ২০তম গ্রেড', '১৬তম - ২০তম গ্রেড'
];

type BuilderTab = 'ai_auto' | 'basic' | 'content' | 'requirements' | 'application' | 'faqs' | 'seo';

// Bengali numeral converter
const toBn = (n: number | string | undefined | null) => {
  if (n === undefined || n === null) return '';
  return String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]);
};

export default function UniversalJobWorkspace({
  job,
  isOpen,
  isNew = false,
  onClose,
  onSaveSuccess,
  onDelete
}: UniversalJobWorkspaceProps) {
  // Active Builder Tab
  const [activeTab, setActiveTab] = useState<BuilderTab>(isNew ? 'ai_auto' : 'basic');
  const [previewMode, setPreviewMode] = useState<'card' | 'full_page'>('full_page');

  // AI Auto-Fill Mode & Inputs
  const [aiInputMode, setAiInputMode] = useState<'file' | 'url' | 'text'>('file');
  const [uploadedPdfFile, setUploadedPdfFile] = useState<File | null>(null);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const [aiInputUrl, setAiInputUrl] = useState('');
  const [aiInputText, setAiInputText] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);

  // Form States (All Essential Fields)
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [category, setCategory] = useState('govt');
  const [grade, setGrade] = useState('১০ম গ্রেড');
  const [salary, setSalary] = useState('জাতীয় বেতন স্কেল ২০১৫ অনুযায়ী');
  const [minEducation, setMinEducation] = useState('স্নাতক বা সমমানের ডিগ্রি');
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(32);
  const [ageCutOffDate, setAgeCutOffDate] = useState('');
  const [districts, setDistricts] = useState('সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন');
  const [deadline, setDeadline] = useState('');
  const [applicationStartDate, setApplicationStartDate] = useState('');
  const [govtFee, setGovtFee] = useState(200);
  const [serviceFee, setServiceFee] = useState(50);
  const [feeRange, setFeeRange] = useState('৳২০০');
  const [officialLink, setOfficialLink] = useState('https://alljobs.teletalk.com.bd');
  const [circularPdfUrl, setCircularPdfUrl] = useState('');
  const [circularImage, setCircularImage] = useState('');
  const [smsPrefix, setSmsPrefix] = useState('');
  const [smsFormat, setSmsFormat] = useState('');
  
  // Rich Human-Grade Editorial Content
  const [bengaliDescription, setBengaliDescription] = useState('');
  const [positions, setPositions] = useState<JobPosition[]>([]);
  const [requirements, setRequirements] = useState<string[]>([]);
  const [documentsRequired, setDocumentsRequired] = useState<string[]>([]);
  const [applicationInstructions, setApplicationInstructions] = useState('');
  const [selectionProcess, setSelectionProcess] = useState('');
  const [faqItems, setFaqItems] = useState<Array<{ question: string; answer: string }>>([]);
  
  // SEO Meta & URL
  const [slug, setSlug] = useState('');
  const [logo, setLogo] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Initialize or Reset form on job change or modal open
  useEffect(() => {
    if (isOpen) {
      if (job && !isNew) {
        setTitle(job.title || '');
        setOrganization(job.organization || '');
        setCategory(job.category || 'govt');
        setGrade(job.grade || '১০ম গ্রেড');
        setSalary(job.salary || 'জাতীয় বেতন স্কেল ২০১৫ অনুযায়ী');
        setMinEducation(job.minEducation || 'স্নাতক বা সমমানের ডিগ্রি');
        setMinAge(job.minAge || 18);
        setMaxAge(job.maxAge || 32);
        setAgeCutOffDate(job.ageCutOffDate || '');
        setDistricts(job.districts || 'সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন');
        setDeadline(job.deadline || '');
        setApplicationStartDate(job.applicationStartDate || '');
        setGovtFee(job.govtFee ?? 200);
        setServiceFee(job.serviceFee ?? 50);
        setFeeRange(job.feeRange || `৳${job.govtFee ?? 200}`);
        setOfficialLink(job.officialLink || 'https://alljobs.teletalk.com.bd');
        setCircularPdfUrl(job.circularPdfUrl || job.pdfUrl || '');
        setCircularImage(job.circularImage || '');
        setSmsPrefix(job.smsPrefix || '');
        setSmsFormat((job as any).smsFormat || (job.smsPrefix ? `১ম এসএমএস: ${job.smsPrefix} <Space> User_ID পাঠিয়ে দিন 16222 নম্বরে।` : ''));
        setBengaliDescription(job.bengaliDescription || '');
        setPositions(Array.isArray(job.positions) && job.positions.length > 0 ? job.positions : [
          {
            title: job.title || 'প্রধান পদবি',
            grade: job.grade || '১০ম গ্রেড',
            posts: Number(job.totalPosts) || 1,
            salary: job.salary || 'জাতীয় বেতন স্কেল ২০১৫ অনুযায়ী',
            minEducation: job.minEducation || 'স্নাতক বা সমমানের ডিগ্রি',
            govtFee: job.govtFee ?? 200
          }
        ]);
        setRequirements(Array.isArray(job.requirements) && job.requirements.length > 0 ? job.requirements : [
          'প্রার্থীকে অবশ্যই বাংলাদেশের স্থায়ী নাগরিক হতে হবে।',
          'আবেদনের শেষ তারিখে প্রার্থীর বয়স ১৮ থেকে ৩২ বছরের মধ্যে হতে হবে।',
          'অনলাইনে আবেদনের সময় সকল শিক্ষাগত যোগ্যতার তথ্য নির্ভুলভাবে প্রদান করতে হবে।'
        ]);
        setDocumentsRequired(Array.isArray(job.documentsRequired) && job.documentsRequired.length > 0 ? job.documentsRequired : [
          'সকল শিক্ষাগত যোগ্যতার মূল সনদপত্র ও একাডেমিক মার্কশিটের মূলকপি ও সত্যায়িত ফটোকপি',
          'ইউনিয়ন পরিষদ চেয়ারম্যান / পৌর মেয়র / কাউন্সিলর কর্তৃক নাগরিকত্ব সনদ',
          'জাতীয় পরিচয়পত্র (NID) অথবা অনলাইন জন্ম নিবন্ধন সনদের মূল ও সত্যায়িত কপি'
        ]);
        setApplicationInstructions(job.applicationInstructions || '১. অনলাইনে নির্ধারিত পোর্টালে ফর্ম পূরণ করুন।\n২. ছবি (৩০০x৩০০) ও স্বাক্ষর (৩০০x৮০) আপলোড করুন।\n৩. ৭২ ঘণ্টার মধ্যে টেলিটক প্রিপেইড সিম থেকে দুটি এসএমএস পাঠিয়ে ফি পরিশোধ করুন।');
        setSelectionProcess(job.selectionProcess || '১. প্রিলিমিনারি/লিখিত পরীক্ষা (এমসিকিউ/রচনামূলক), ২. ব্যবহারিক পরীক্ষা (প্রযোজ্য ক্ষেত্রে), এবং ৩. মৌখিক পরীক্ষা (ভাইভা)।');
        setFaqItems(Array.isArray(job.faqItems) && job.faqItems.length > 0 ? job.faqItems : [
          { question: `${job.organization}-এ আবেদনের শেষ তারিখ কখন?`, answer: `অনলাইনে আবেদনের শেষ তারিখ ${job.deadline || 'বিজ্ঞপ্তি অনুযায়ী'}।` },
          { question: 'আবেদন ফি কত এবং কীভাবে পরিশোধ করতে হবে?', answer: 'নির্ধারিত পরীক্ষার ফি টেলিটক প্রিপেইড সিম থেকে এসএমএস পাঠিয়ে ৭২ ঘণ্টার মধ্যে পরিশোধ করতে হবে।' }
        ]);
        setSlug(job.slug || '');
        setLogo(job.logo || '');
        setSeoTitle(job.seoTitle || '');
        setSeoDescription(job.seoDescription || '');
        setSeoKeywords(Array.isArray(job.seoKeywords) ? job.seoKeywords.join(', ') : (job.seoKeywords || ''));
        setActiveTab('basic');
      } else {
        // Blank New Job
        setTitle('');
        setOrganization('');
        setCategory('govt');
        setGrade('১০ম গ্রেড');
        setSalary('জাতীয় বেতন স্কেল ২০১৫ অনুযায়ী');
        setMinEducation('স্নাতক বা সমমানের ডিগ্রি');
        setMinAge(18);
        setMaxAge(32);
        setAgeCutOffDate('');
        setDistricts('সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন');
        setDeadline('');
        setApplicationStartDate('');
        setGovtFee(200);
        setServiceFee(50);
        setFeeRange('৳২০০');
        setOfficialLink('https://alljobs.teletalk.com.bd');
        setCircularPdfUrl('');
        setCircularImage('');
        setSmsPrefix('');
        setSmsFormat('');
        setBengaliDescription('');
        setPositions([
          {
            title: '',
            grade: '১০ম গ্রেড',
            posts: 1,
            salary: '১৬,০০০ - ৩৮,৬৪০ টাকা',
            minEducation: 'স্বীকৃত বিশ্ববিদ্যালয় হতে স্নাতক ডিগ্রি',
            govtFee: 200
          }
        ]);
        setRequirements([
          'প্রার্থীকে অবশ্যই বাংলাদেশের স্থায়ী নাগরিক হতে হবে।',
          'আবেদনের শেষ তারিখে প্রার্থীর বয়স ১৮ থেকে ৩২ বছরের মধ্যে হতে হবে (বীর মুক্তিযোদ্ধা কোটায় ৩২ বছর)।',
          'অনলাইনে আবেদনের সময় সকল শিক্ষাগত যোগ্যতার তথ্য নির্ভুলভাবে প্রদান করতে হবে।'
        ]);
        setDocumentsRequired([
          'সকল শিক্ষাগত যোগ্যতার মূল সনদপত্র ও একাডেমিক মার্কশিটের মূলকপি এবং ১ সেট সত্যায়িত ফটোকপি।',
          'নাগরিকত্ব সনদপত্র ও চারিত্রিক সনদপত্র।',
          'জাতীয় পরিচয়পত্র (NID) অথবা অনলাইন জন্ম নিবন্ধন সনদের মূল ও সত্যায়িত কপি।',
          '১ম শ্রেণির গেজেটেড কর্মকর্তা কর্তৃক সত্যায়িত ৩ কপি পাসপোর্ট সাইজ রঙিন ছবি।'
        ]);
        setApplicationInstructions('১. অনলাইনে নির্ধারিত পোর্টালে ফর্ম পূরণ করুন।\n২. ছবি (৩০০x৩০০) ও স্বাক্ষর (৩০০x৮০) আপলোড করুন।\n৩. ৭২ ঘণ্টার মধ্যে টেলিটক প্রিপেইড সিম থেকে দুটি এসএমএস পাঠিয়ে ফি পরিশোধ করুন।');
        setSelectionProcess('১. প্রিলিমিনারি/লিখিত পরীক্ষা (এমসিকিউ/রচনামূলক), ২. ব্যবহারিক পরীক্ষা (প্রযোজ্য ক্ষেত্রে), এবং ৩. মৌখিক পরীক্ষা (ভাইভা)।');
        setFaqItems([
          {
            question: 'অনলাইনে আবেদনের শেষ সময় কখন?',
            answer: 'অনলাইনে নির্ধারিত শেষ তারিখের পূর্বেই আবেদনপত্র সাবমিট করে টেলিটকের মাধ্যমে ফি জমা দিতে হবে।'
          },
          {
            question: 'আবেদন ফি কত এবং কীভাবে পরিশোধ করতে হবে?',
            answer: 'নির্ধারিত পরীক্ষার ফি টেলিটক প্রিপেইড সিম থেকে দুটি এসএমএস পাঠিয়ে ৭২ ঘণ্টার মধ্যে পরিশোধ করতে হবে।'
          }
        ]);
        setSlug('');
        setLogo('');
        setSeoTitle('');
        setSeoDescription('');
        setSeoKeywords('');
        setActiveTab('ai_auto');
      }
      setFormError(null);
      setAiSuccessMessage(null);
    }
  }, [isOpen, job, isNew]);

  // Calculate total posts automatically from positions list
  const totalPostsCount = useMemo(() => {
    if (positions.length === 0) return 1;
    return positions.reduce((sum, p) => sum + (Number(p.posts) || 0), 0) || 1;
  }, [positions]);

  const applyExtractedJobData = (ext: any, sourcePdf?: string) => {
    // Populate Basic Identity
    if (ext.title) setTitle(ext.title);
    if (ext.organization) setOrganization(ext.organization);
    if (ext.category) setCategory(ext.category);
    if (ext.grade || (ext.positions && ext.positions[0]?.grade)) {
      setGrade(ext.grade || ext.positions[0].grade);
    }
    if (ext.salary || (ext.positions && ext.positions[0]?.salary)) {
      setSalary(ext.salary || ext.positions[0].salary);
    }
    if (ext.minEducation || (ext.positions && ext.positions[0]?.minEducation)) {
      setMinEducation(ext.minEducation || ext.positions[0].minEducation);
    }
    if (ext.minAge) setMinAge(Number(ext.minAge) || 18);
    if (ext.maxAge) setMaxAge(Number(ext.maxAge) || 32);
    if (ext.ageCutOffDate || ext.deadline) setAgeCutOffDate(ext.ageCutOffDate || ext.deadline);
    if (ext.districts) setDistricts(ext.districts);
    if (ext.deadline) setDeadline(ext.deadline);
    if (ext.applicationStartDate || ext.startDate) {
      setApplicationStartDate(ext.applicationStartDate || ext.startDate);
    }
    if (ext.govtFee || (ext.positions && ext.positions[0]?.govtFee)) {
      setGovtFee(Number(ext.govtFee || ext.positions[0].govtFee));
    }
    if (ext.serviceFee) setServiceFee(Number(ext.serviceFee) || 50);
    if (ext.feeRange) setFeeRange(ext.feeRange);
    if (ext.officialLink) setOfficialLink(ext.officialLink);
    if (ext.officialPdfUrl || sourcePdf) {
      setCircularPdfUrl(ext.officialPdfUrl || sourcePdf || '');
    }
    if (ext.circularImage) setCircularImage(ext.circularImage);
    if (ext.instructions?.smsPrefix || ext.smsPrefix) {
      setSmsPrefix(ext.instructions?.smsPrefix || ext.smsPrefix);
    }
    if (ext.instructions?.smsFormat || ext.smsFormat) {
      setSmsFormat(ext.instructions?.smsFormat || ext.smsFormat);
    } else if (ext.smsPrefix) {
      setSmsFormat(`১ম এসএমএস: ${ext.smsPrefix} <Space> User_ID পাঠিয়ে দিন 16222 নম্বরে।`);
    }

    // Content & Guidelines
    if (ext.bengaliDescription || ext.editorialOverview) {
      setBengaliDescription(ext.bengaliDescription || ext.editorialOverview);
    }
    if (Array.isArray(ext.positions) && ext.positions.length > 0) {
      setPositions(ext.positions.map((p: any) => {
        const inf = inferPositionGradeAndSalary(p.title || '');
        return {
          title: p.title || '',
          grade: p.grade || inf.grade,
          posts: Number(p.posts) || 1,
          salary: p.salary || inf.salary,
          minEducation: p.minEducation || inf.minEducation,
          govtFee: p.govtFee ?? inf.govtFee
        };
      }));
    }
    if (Array.isArray(ext.requirements) && ext.requirements.length > 0) {
      setRequirements(ext.requirements);
    }
    if (Array.isArray(ext.documentsRequired) && ext.documentsRequired.length > 0) {
      setDocumentsRequired(ext.documentsRequired);
    }
    if (ext.applicationInstructions) {
      setApplicationInstructions(ext.applicationInstructions);
    } else if (ext.instructions?.steps && Array.isArray(ext.instructions.steps)) {
      setApplicationInstructions(ext.instructions.steps.join('\n'));
    }
    if (ext.selectionProcess) setSelectionProcess(ext.selectionProcess);
    if (Array.isArray(ext.faqItems) && ext.faqItems.length > 0) {
      setFaqItems(ext.faqItems);
    } else if (Array.isArray(ext.faqs) && ext.faqs.length > 0) {
      setFaqItems(ext.faqs.map((f: any) => ({
        question: f.q || f.question || '',
        answer: f.a || f.answer || ''
      })));
    }
    if (ext.slug) setSlug(String(ext.slug));
    if (ext.logo) setLogo(String(ext.logo));
    if (ext.seoTitle) setSeoTitle(ext.seoTitle);
    if (ext.seoDescription) setSeoDescription(ext.seoDescription);
    if (Array.isArray(ext.seoKeywords)) {
      setSeoKeywords(ext.seoKeywords.join(', '));
    } else if (typeof ext.seoKeywords === 'string') {
      setSeoKeywords(ext.seoKeywords);
    }

    const count = ext.positions?.length || 1;
    setAiSuccessMessage(`জেমিনি এআই সফলভাবে ${count}টি পদবি, বেতন স্কেল, জেলাভিত্তিক যোগ্যতা, আবেদন ফি ও এসএমএস ফরম্যাট নির্ভুলভাবে এক্সট্র্যাক্ট করেছে!`);
    setActiveTab('basic');
  };

  // Handler: Call Gemini AI to Auto-Fill All Blocks
  const handleAiAutoFill = async () => {
    if (aiInputMode === 'file') {
      if (!uploadedPdfFile) {
        setFormError('অনুগ্রহ করে কম্পিউটার থেকে একটি সার্কুলার PDF ফাইল নির্বাচন বা ড্রপ করুন।');
        return;
      }
      setIsAiGenerating(true);
      setFormError(null);
      setAiSuccessMessage(null);

      try {
        const formData = new FormData();
        formData.append('file', uploadedPdfFile);

        const adminHeaders: Record<string, string> = {};
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('cs_access_token') || localStorage.getItem('accessToken');
          if (token) adminHeaders['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch('/api/admin/spider/upload-pdf-parse', {
          method: 'POST',
          credentials: 'include',
          headers: adminHeaders,
          body: formData,
        });

        const rawText = await res.text();
        let data: any = {};
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(rawText.slice(0, 150) || 'সার্ভার থেকে সঠিক ফরম্যাটে উত্তর পাওয়া যায়নি।');
        }

        if (!res.ok || !data.success || !data.extracted) {
          throw new Error(data.message || data.error || 'PDF ফাইল স্ক্যান করতে সমস্যা হয়েছে।');
        }

        applyExtractedJobData(data.extracted, uploadedPdfFile.name);
      } catch (err: any) {
        setFormError(`PDF পার্সিং ব্যর্থ: ${err.message}`);
      } finally {
        setIsAiGenerating(false);
      }
      return;
    }

    const inputContent = aiInputMode === 'url' ? aiInputUrl.trim() : aiInputText.trim();
    if (!inputContent) {
      setFormError(aiInputMode === 'url' 
        ? 'অনুগ্রহ করে সার্কুলারের একটি PDF লিঙ্ক বা অফিশিয়াল ওয়েবসাইটের URL প্রদান করুন।'
        : 'অনুগ্রহ করে সার্কুলারের টেক্সট বা নোটিশের বিবরণ পেস্ট করুন।');
      return;
    }

    setIsAiGenerating(true);
    setFormError(null);
    setAiSuccessMessage(null);

    try {
      const payload: any = { autoSave: false };
      if (aiInputMode === 'url') {
        payload.pdfUrl = inputContent;
      } else {
        payload.rawText = inputContent;
      }

      const res = await fetch('/api/admin/gemini/parse-circular', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.extracted) {
        throw new Error(data.error || 'জেমিনি এআই সার্কুলার বিশ্লেষণ করতে পারেনি।');
      }

      applyExtractedJobData(data.extracted, aiInputMode === 'url' ? inputContent : undefined);
    } catch (err: any) {
      setFormError(`এআই অটো-ফিল ব্যর্থ: ${err.message}`);
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Positions handlers
  const handleAddPosition = () => {
    setPositions(prev => [
      ...prev,
      {
        title: '',
        grade: '১৬তম গ্রেড',
        posts: 1,
        salary: '৯,৩০০ - ২২,৪৯০/- টাকা',
        minEducation: 'উচ্চ মাধ্যমিক (এইচএসসি) বা সমমান পরীক্ষায় উত্তীর্ণ',
        govtFee: 112
      }
    ]);
  };

  const handleRemovePosition = (index: number) => {
    if (positions.length <= 1) {
      showAlert('কমপক্ষে একটি পদের বিবরণ থাকা আবশ্যক।');
      return;
    }
    setPositions(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdatePosition = (index: number, field: keyof JobPosition, value: any) => {
    setPositions(prev => prev.map((p, i) => {
      if (i !== index) return p;
      const updated = { ...p, [field]: value };
      if (field === 'title' && typeof value === 'string' && value.trim().length >= 3) {
        const inf = inferPositionGradeAndSalary(value);
        if (!p.grade || p.grade === '১৬তম গ্রেড' || p.grade === '১০ম গ্রেড' || p.grade === '১১তম গ্রেড') {
          updated.grade = inf.grade;
        }
        if (!p.salary || p.salary.includes('জাতীয় বেতন') || p.salary === '৯,৩০০ - ২২,৪৯০/- টাকা' || p.salary === '১২,৫০০ - ৩০,২৩০ টাকা') {
          updated.salary = inf.salary;
        }
        if (!p.minEducation || p.minEducation === 'স্নাতক বা সমমান' || p.minEducation.includes('এইচএসসি')) {
          updated.minEducation = inf.minEducation;
        }
        if (p.govtFee === undefined || p.govtFee === 200 || p.govtFee === 112) {
          updated.govtFee = inf.govtFee;
        }
      }
      return updated;
    }));
  };

  // Requirements handlers
  const handleAddRequirement = () => setRequirements(prev => [...prev, '']);
  const handleUpdateRequirement = (idx: number, val: string) => setRequirements(prev => prev.map((r, i) => i === idx ? val : r));
  const handleRemoveRequirement = (idx: number) => setRequirements(prev => prev.filter((_, i) => i !== idx));

  // Documents handlers
  const handleAddDocument = () => setDocumentsRequired(prev => [...prev, '']);
  const handleUpdateDocument = (idx: number, val: string) => setDocumentsRequired(prev => prev.map((d, i) => i === idx ? val : d));
  const handleRemoveDocument = (idx: number) => setDocumentsRequired(prev => prev.filter((_, i) => i !== idx));

  // FAQs handlers
  const handleAddFaq = () => setFaqItems(prev => [...prev, { question: '', answer: '' }]);
  const handleUpdateFaq = (idx: number, field: 'question' | 'answer', val: string) => {
    setFaqItems(prev => prev.map((f, i) => i === idx ? { ...f, [field]: val } : f));
  };
  const handleRemoveFaq = (idx: number) => setFaqItems(prev => prev.filter((_, i) => i !== idx));

  // Save handler (Draft or Live Publish)
  const handleSave = async (publishImmediately: boolean) => {
    setFormError(null);

    // Basic Validation
    if (!title.trim()) {
      setFormError('সার্কুলারের শিরোনাম লিখুন।');
      setActiveTab('basic');
      return;
    }
    if (!organization.trim()) {
      setFormError('প্রতিষ্ঠানের নাম লিখুন।');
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
      const selectedCategoryObj = CATEGORY_OPTIONS.find(c => c.value === category);
      const categoryLabel = selectedCategoryObj?.label || 'সরকারি চাকরি';

      const validPositions = positions.filter(p => p.title.trim().length > 0);
      const validRequirements = requirements.filter(r => r.trim().length > 0);
      const validDocuments = documentsRequired.filter(d => d.trim().length > 0);
      const validFaqs = faqItems.filter(f => f.question.trim().length > 0 && f.answer.trim().length > 0);
      const parsedKeywords = seoKeywords.split(',').map(k => k.trim()).filter(Boolean);

      const cleanedSlug = slug
        .trim()
        .replace(/^\/?(jobs\/)?/i, '')
        .replace(/\s+/g, '-')
        .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();

      const payload: Partial<JobCircular> = {
        ...(cleanedSlug ? { slug: cleanedSlug } : {}),
        ...(logo.trim() ? { logo: logo.trim() } : {}),
        title: title.trim(),
        organization: organization.trim(),
        category: category as any,
        categoryLabel,
        grade: grade.trim() || '১০ম গ্রেড',
        totalPosts: totalPostsCount,
        salary: salary.trim() || 'জাতীয় বেতন স্কেল ২০১৫ অনুযায়ী',
        minEducation: minEducation.trim() || 'বিজ্ঞপ্তি অনুযায়ী',
        minAge: Number(minAge) || 18,
        maxAge: Number(maxAge) || 32,
        ageCutOffDate: ageCutOffDate.trim() || deadline.trim(),
        districts: districts.trim() || 'সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন',
        deadline: deadline.trim(),
        applicationStartDate: applicationStartDate.trim(),
        govtFee: Number(govtFee) || 200,
        serviceFee: Number(serviceFee) || 50,
        feeRange: feeRange.trim() || `৳${govtFee || 200}`,
        officialLink: officialLink.trim() || 'https://alljobs.teletalk.com.bd',
        circularPdfUrl: circularPdfUrl.trim(),
        circularImage: circularImage.trim() || job?.circularImage || 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=600&q=80',
        smsPrefix: smsPrefix.trim(),
        smsFormat: smsFormat.trim() || (smsPrefix.trim() ? `১ম এসএমএস: ${smsPrefix.trim()} <Space> User_ID পাঠিয়ে দিন 16222 নম্বরে।` : undefined),
        bengaliDescription: bengaliDescription.trim() || `${organization} নিয়োগ বিজ্ঞপ্তি ২০২৬।`,
        requirements: validRequirements.length > 0 ? validRequirements : ['বিজ্ঞপ্তি অনুযায়ী প্রয়োজনীয় শিক্ষাগত যোগ্যতা ও বয়সসীমা প্রযোজ্য।'],
        documentsRequired: validDocuments.length > 0 ? validDocuments : undefined,
        applicationInstructions: applicationInstructions.trim() || undefined,
        selectionProcess: selectionProcess.trim() || undefined,
        faqItems: validFaqs.length > 0 ? validFaqs : undefined,
        seoTitle: seoTitle.trim() || `${title} - ${organization} নিয়োগ বিজ্ঞপ্তি ২০২৬`,
        seoDescription: seoDescription.trim() || `${organization}-এ মোট ${totalPostsCount} পদে নতুন নিয়োগ বিজ্ঞপ্তি ২০২৬।`,
        seoKeywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
        status: publishImmediately ? ('OPEN' as any) : ('DRAFT' as any),
        positions: validPositions.length > 0 ? validPositions : [{
          title: title.trim(),
          grade: grade.trim() || '১০ম গ্রেড',
          posts: totalPostsCount,
          salary: salary.trim(),
          minEducation: minEducation.trim(),
          govtFee: Number(govtFee) || 200
        }],
        daysRemaining: 25,
        featured: true,
        isHot: false,
        audioSummary: `${title} - ${organization}-এ নতুন নিয়োগ বিজ্ঞপ্তি।`
      };

      const url = (!isNew && job?.id) ? `/api/admin/jobs/${job.id}` : '/api/admin/jobs';
      const method = (!isNew && job?.id) ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAdminHeaders(),
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok && (data.success || data.job)) {
        const saved = data.job || { ...payload, id: job?.id || 'job-new' };
        onSaveSuccess(saved);
        onClose();
      } else {
        setFormError(data.error || 'সার্কুলার সংরক্ষণ করতে সমস্যা হয়েছে।');
      }
    } catch (err: any) {
      setFormError(`সংরক্ষণ ব্যর্থ: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white w-full max-w-7xl h-[95vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
        
        {/* 1. TOP HEADER BAR */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-700 flex items-center justify-center text-white shadow-md shrink-0">
              <LayoutTemplate className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black tracking-tight">
                  {isNew ? 'স্মার্ট সার্কুলার পেজ বিল্ডার ও এডিটর' : 'সার্কুলার এডিটর ও পেজ বিল্ডার'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {isNew ? 'NEW CIRCULAR' : (job?.id || 'EDIT')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                বামপাশের প্রতিটি ব্লকে তথ্য পূরণ করে ডানপাশে রিয়েল-টাইম প্রিভিউ দেখুন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Preview Mode Switcher */}
            <div className="hidden sm:flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setPreviewMode('card')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  previewMode === 'card' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                জব কার্ড
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('full_page')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  previewMode === 'full_page' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                পূর্ণাঙ্গ পেজ
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={isSubmitting}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              খসড়া (Draft)
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSubmitting}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'সেভ হচ্ছে...' : (isNew ? 'সরাসরি প্রকাশ' : 'আপডেট ও প্রকাশ')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors ml-1 cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. BLOCK NAVIGATION PILL BAR WITH LIVE DATA BADGES */}
        <div className="px-5 py-2 bg-slate-950/95 border-b border-slate-800 overflow-x-auto text-xs shrink-0 scrollbar-none">
          <FluidTabBar
            tabs={[
              { id: 'ai_auto', label: 'AI অটো-ফিল', icon: Sparkles },
              { id: 'basic', label: 'মৌলিক ও পদবি', icon: Building2, badge: positions.length ? `${positions.length} পদবি` : null },
              { id: 'content', label: 'সম্পাদকীয় বিবরণ', icon: FileText, badge: bengaliDescription ? 'রেডি' : null },
              { id: 'requirements', label: 'শর্ত ও কাগজপত্র', icon: ShieldCheck, badge: `${requirements.length + documentsRequired.length}` },
              { id: 'application', label: 'আবেদন ও এসএমএস', icon: Smartphone, badge: smsPrefix || null },
              { id: 'faqs', label: 'এফএকিউ বিল্ডার', icon: HelpCircle, badge: faqItems.length ? `${faqItems.length}` : null },
              { id: 'seo', label: 'গুগল এসইও', icon: Search, badge: seoTitle ? 'এসইও' : null }
            ]}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(id as BuilderTab)}
            variant="dark"
            size="sm"
          />
        </div>

        {/* Form Error or Success Banner */}
        {formError && (
          <div className="px-6 py-2.5 bg-rose-50 border-b border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        {aiSuccessMessage && (
          <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{aiSuccessMessage}</span>
          </div>
        )}

        {/* 3. MAIN SPLIT: BUILDER WORKSPACE (LEFT 7 COLS) & LIVE PREVIEW (RIGHT 5 COLS) */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50">
          
          {/* LEFT COLUMN: ACTIVE BLOCK BUILDER */}
          <div className="lg:col-span-7 p-6 overflow-y-auto bg-white space-y-6">

            {/* TAB 1: AI AUTO-FILL BLOCK (DUAL MODE: URL OR RAW TEXT) */}
            {activeTab === 'ai_auto' && (
              <div className="space-y-5 animate-fadeIn">
                <div className="p-5 bg-slate-50 rounded-3xl border border-amber-200/80 shadow-xs space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        জেমিনি এআই অটো-জেনারেটর (One-Click Auto Builder)
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                        সার্কুলারের অফিশিয়াল PDF লিঙ্ক, Alljobs লিঙ্ক অথবা সার্কুলারের টেক্সট পেস্ট করুন। এআই এক ক্লিকে পদবি, বেতন স্কেল, সম্পাদকীয় বিবরণ, শর্তাবলী, এসএমএস নির্দেশিকা ও এসইও স্বয়ংক্রিয়ভাবে তৈরি করবে!
                      </p>
                    </div>
                  </div>

                  {/* Mode Selector */}
                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-amber-100/60 rounded-xl border border-amber-200/80 w-fit text-xs">
                    <button
                      type="button"
                      onClick={() => setAiInputMode('file')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        aiInputMode === 'file' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>কম্পিউটার থেকে PDF আপলোড (Drag & Drop)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiInputMode('url')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        aiInputMode === 'url' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>অনলাইন PDF বা নোটিশ লিংক</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiInputMode('text')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        aiInputMode === 'text' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>টেক্সট পেস্ট করুন</span>
                    </button>
                  </div>

                  {aiInputMode === 'file' ? (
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
                          if (file && (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) {
                            setUploadedPdfFile(file);
                            setFormError(null);
                          } else {
                            setFormError('শুধুমাত্র PDF (.pdf) ফাইল আপলোড করা যাবে।');
                          }
                        }}
                        className={`p-6 border-2 border-dashed rounded-2xl text-center transition-all ${
                          isDraggingPdf
                            ? 'border-emerald-500 bg-emerald-50/80'
                            : uploadedPdfFile
                            ? 'border-emerald-300 bg-emerald-50/30'
                            : 'border-slate-300 hover:border-emerald-400 bg-white'
                        }`}
                      >
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          id="universal-circular-pdf-upload"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setUploadedPdfFile(file);
                              setFormError(null);
                            }
                          }}
                        />

                        {uploadedPdfFile ? (
                          <div className="flex items-center justify-between p-3 bg-white border border-emerald-200 rounded-xl max-w-md mx-auto shadow-2xs">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div className="text-left min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">{uploadedPdfFile.name}</p>
                                <p className="text-[10px] text-slate-400">
                                  {(uploadedPdfFile.size / (1024 * 1024)).toFixed(2)} MB • PDF সার্কুলার ফাইল
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setUploadedPdfFile(null)}
                              className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                              title="ফাইল বাদ দিন"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="universal-circular-pdf-upload"
                            className="flex flex-col items-center justify-center gap-2 cursor-pointer"
                          >
                            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-xs">
                              <Upload className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-800">
                                কম্পিউটার থেকে সার্কুলার PDF ফাইলটি এখানে ড্র্যাগ করে ছাড়ুন অথবা ক্লিক করে নির্বাচন করুন
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                যেকোনো পেজ সংখ্যা ও স্ক্যান করা PDF (সর্বোচ্চ ২৫ মেগাবাইট) সমর্থিত
                              </p>
                            </div>
                          </label>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleAiAutoFill}
                        disabled={isAiGenerating || !uploadedPdfFile}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className={`w-4 h-4 ${isAiGenerating ? 'animate-spin' : ''}`} />
                        <span>{isAiGenerating ? 'জেমিনি এআই দিয়ে সম্পূর্ণ সার্কুলার PDF বিশ্লেষণ ও পদবিসমূহ সাজানো হচ্ছে...' : 'সার্কুলার PDF স্ক্যান ও সম্পূর্ণ পেজ তৈরি করুন'}</span>
                      </button>
                    </div>
                  ) : aiInputMode === 'url' ? (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-800">
                        সার্কুলার PDF লিঙ্ক বা টেলিটক URL দিন:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={aiInputUrl}
                          onChange={(e) => setAiInputUrl(e.target.value)}
                          placeholder="যেমন: https://alljobs.teletalk.com.bd/... অথবা http://dcbagerhat.teletalk.com.bd"
                          className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-mono"
                        />
                        <button
                          type="button"
                          onClick={handleAiAutoFill}
                          disabled={isAiGenerating || !aiInputUrl.trim()}
                          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <Sparkles className={`w-4 h-4 ${isAiGenerating ? 'animate-spin' : ''}`} />
                          <span>{isAiGenerating ? 'বিশ্লেষণ হচ্ছে...' : 'সম্পূর্ণ পেজ বানান'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-800">
                        সার্কুলার বা নোটিশের টেক্সট এখানে পেস্ট করুন:
                      </label>
                      <textarea
                        rows={6}
                        value={aiInputText}
                        onChange={(e) => setAiInputText(e.target.value)}
                        placeholder="ফেসবুক, পত্রিকা বা নোটিশ থেকে কপি করা সার্কুলারের লেখা এখানে পেস্ট করুন..."
                        className="w-full p-3.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-normal"
                      />
                      <button
                        type="button"
                        onClick={handleAiAutoFill}
                        disabled={isAiGenerating || !aiInputText.trim()}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className={`w-4 h-4 ${isAiGenerating ? 'animate-spin' : ''}`} />
                        <span>{isAiGenerating ? 'এআই দিয়ে বিশ্লেষণ ও পেজ তৈরি হচ্ছে...' : 'টেক্সট দিয়ে সম্পূর্ণ পেজ বানান'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-2">
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>এআই অটো-ফিল যা যা স্বয়ংক্রিয়ভাবে সম্পন্ন করবে:</span>
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
                    <li>প্রতিটি পদের সঠিক বাংলা নাম, গ্রেড, শূন্যপদ সংখ্যা ও জাতীয় বেতন স্কেল ২০১৫ অনুযায়ী বেতন।</li>
                    <li>৩-৪ প্যারার প্রমিত বাংলা সম্পাদকীয় ওভারভিউ ও নিয়োগের পটভূমি।</li>
                    <li>আবেদন শুরু ও শেষ তারিখ, সরকারি ফি এবং ৭২ ঘণ্টার টেলিটক এসএমএস কোড ও ফরম্যাট।</li>
                    <li>সাধারণ ও কোটা প্রার্থীদের বয়সসীমা ও বয়স গণনার কাট-অফ ডেট।</li>
                    <li>প্রার্থীদের সাধারণ জিজ্ঞাসার এফএকিউ (FAQs) ও গুগল এসইও মেটাট্যাগ।</li>
                  </ul>
                </div>
              </div>
            )}

            {/* TAB 2: BASIC INFO & POSITIONS BUILDER */}
            {activeTab === 'basic' && (
              <div className="space-y-6 animate-fadeIn">
                {/* 1. Primary Identity */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-emerald-700" />
                    <span>১. প্রাথমিক পরিচিতি, সার্বিক গ্রেড ও বেতন স্কেল</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্কুলারের শিরোনাম *</label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="যেমন: বাংলাদেশ রেলওয়ে নতুন নিয়োগ বিজ্ঞপ্তি ২০২৬"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50/50 focus:bg-white font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">প্রতিষ্ঠানের নাম *</label>
                      <input
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="যেমন: বাংলাদেশ পল্লী বিদ্যুতায়ন বোর্ড (BREB)"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50/50 focus:bg-white font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">চাকরির ক্যাটাগরি *</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50/50 focus:bg-white font-semibold text-slate-700"
                      >
                        {CATEGORY_OPTIONS.map(c => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্বিক গ্রেড (Overall Grade)</label>
                      <input
                        type="text"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        placeholder="যেমন: ১০ম গ্রেড অথবা ১০ম - ১৬তম গ্রেড"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50/50 focus:bg-white font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্বিক বেতন স্কেল</label>
                      <input
                        type="text"
                        value={salary}
                        onChange={(e) => setSalary(e.target.value)}
                        placeholder="যেমন: ৯,৩০০ - ৫৩,০৬০/- টাকা"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50/50 focus:bg-white font-semibold"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্বিক ন্যূনতম শিক্ষাগত যোগ্যতা</label>
                      <input
                        type="text"
                        value={minEducation}
                        onChange={(e) => setMinEducation(e.target.value)}
                        placeholder="যেমন: উচ্চ মাধ্যমিক সার্টিফিকেট (এইচএসসি) বা স্নাতক বা সমমান পরীক্ষায় উত্তীর্ণ"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50/50 focus:bg-white font-medium"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Positions Builder */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-emerald-700" />
                      <span>২. পদ ও শূন্যপদের বিবরণ ({positions.length}টি পদবি, মোট {totalPostsCount}টি পদ)</span>
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddPosition}
                      className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>পদ যোগ করুন</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {positions.map((pos, idx) => (
                      <div key={idx} className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between pb-1.5 border-b border-slate-200">
                          <span className="text-[11px] font-black text-slate-600">পদ #{toBn(idx + 1)}</span>
                          {positions.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemovePosition(idx)}
                              className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                              title="এই পদটি মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">পদের নাম *</label>
                            <input
                              type="text"
                              value={pos.title}
                              onChange={(e) => handleUpdatePosition(idx, 'title', e.target.value)}
                              placeholder="যেমন: সহকারী পরিচালক"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium focus:ring-1 focus:ring-emerald-500"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">শূন্যপদ সংখ্যা *</label>
                            <input
                              type="number"
                              min={1}
                              value={pos.posts || 1}
                              onChange={(e) => handleUpdatePosition(idx, 'posts', Number(e.target.value))}
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-bold"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">গ্রেড</label>
                            <input
                              type="text"
                              value={pos.grade || '১০ম গ্রেড'}
                              onChange={(e) => handleUpdatePosition(idx, 'grade', e.target.value)}
                              placeholder="১০ম গ্রেড"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-semibold text-slate-700"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">বেতন স্কেল</label>
                            <input
                              type="text"
                              value={pos.salary || ''}
                              onChange={(e) => handleUpdatePosition(idx, 'salary', e.target.value)}
                              placeholder="১৬,০০০ - ৩৮,৬৪০ টাকা"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">এই পদের সরকারি ফি (টাকা)</label>
                            <input
                              type="number"
                              value={pos.govtFee ?? govtFee ?? 200}
                              onChange={(e) => handleUpdatePosition(idx, 'govtFee', Number(e.target.value))}
                              placeholder="200"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-bold"
                            />
                          </div>

                          <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">শিক্ষাগত যোগ্যতা ও অভিজ্ঞতা</label>
                            <input
                              type="text"
                              value={pos.minEducation || ''}
                              onChange={(e) => handleUpdatePosition(idx, 'minEducation', e.target.value)}
                              placeholder="স্নাতক বা সমমানের ডিগ্রি / সংশ্লিষ্ট বিষয়ে বাস্তব অভিজ্ঞতা"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Deadlines, Ages & Fees */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-emerald-700" />
                    <span>৩. সময়সীমা, ফি ও বয়স শর্ত</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">আবেদন শুরুর তারিখ</label>
                      <input
                        type="text"
                        value={applicationStartDate}
                        onChange={(e) => setApplicationStartDate(e.target.value)}
                        placeholder="যেমন: ০১ নভেম্বর ২০২৬"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">আবেদনের শেষ তারিখ *</label>
                      <input
                        type="text"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        placeholder="যেমন: ৩০ নভেম্বর ২০২৬"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">বয়স কাট-অফ তারিখ</label>
                      <input
                        type="text"
                        value={ageCutOffDate}
                        onChange={(e) => setAgeCutOffDate(e.target.value)}
                        placeholder="যেমন: ০১ নভেম্বর ২০২৬"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">বয়সসীমা (বছর)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={minAge}
                          onChange={(e) => setMinAge(Number(e.target.value))}
                          placeholder="১৮"
                          className="w-16 px-2.5 py-2.5 text-xs rounded-xl border border-slate-300 text-center font-bold"
                        />
                        <span className="text-xs text-slate-400">হতে</span>
                        <input
                          type="number"
                          value={maxAge}
                          onChange={(e) => setMaxAge(Number(e.target.value))}
                          placeholder="৩২"
                          className="w-16 px-2.5 py-2.5 text-xs rounded-xl border border-slate-300 text-center font-bold"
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
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">আবেদন ফি রেঞ্জ</label>
                      <input
                        type="text"
                        value={feeRange}
                        onChange={(e) => setFeeRange(e.target.value)}
                        placeholder="যেমন: ৳১০০ - ৳২০০"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">সার্ভিস ফি (টাকা)</label>
                      <input
                        type="number"
                        min={0}
                        value={serviceFee}
                        onChange={(e) => setServiceFee(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-bold text-slate-600"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-slate-700">প্রযোজ্য জেলা</label>
                      <input
                        type="text"
                        value={districts}
                        onChange={(e) => setDistricts(e.target.value)}
                        placeholder="সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-semibold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: EDITORIAL BENGALI OVERVIEW */}
            {activeTab === 'content' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-emerald-700" />
                      <span>সম্পাদকীয় বিবরণ ও পটভূমি (Editorial Overview)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      প্রার্থীদের জন্য আকর্ষণীয় ও মার্জিত বাংলায় লেখা ৩-৪ প্যারার সারসংক্ষেপ
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!organization) {
                        showAlert('অনুগ্রহ করে আগে প্রতিষ্ঠানের নাম লিখুন।');
                        return;
                      }
                      setBengaliDescription(`${organization} সম্প্রতি ২০২৬ সালের জন্য রাজস্ব খাতভুক্ত শূন্যপদে দক্ষ ও যোগ্য জনবল নিয়োগের লক্ষ্যে অফিশিয়াল নিয়োগ বিজ্ঞপ্তি প্রকাশ করেছে। উক্ত প্রতিষ্ঠানে বিভিন্ন ক্যাটাগরিতে মোট ${toBn(totalPostsCount)} টি শূন্যপদে দরখাস্ত আহ্বান করা হয়েছে। জাতীয় বেতন স্কেল ২০১৫ এর আওতায় আকর্ষণীয় বেতন কাঠামো ও সরকারি সুযোগ-সুবিধা সহ উক্ত পদে বাংলাদেশের স্থায়ী নাগরিকদের নিকট থেকে আবেদন আহ্বান করা যাচ্ছে।\n\nবিজ্ঞপ্তি অনুযায়ী আগ্রহী ও যোগ্য প্রার্থীদের অনলাইনের মাধ্যমে নির্ধারিত সময়ের মধ্যে আবেদন সম্পন্ন করতে হবে। পদভেদে ন্যূনতম শিক্ষাগত যোগ্যতা ${minEducation || 'এইচএসসি বা স্নাতক সমমান'} চাওয়া হয়েছে এবং বয়সসীমা ১৮ হতে ${toBn(maxAge)} বছরের মধ্যে হতে হবে (বীর মুক্তিযোদ্ধা কোটা ও অন্যান্য সংরক্ষিত কোটায় সরকারি বিধি অনুযায়ী শিথিলযোগ্য)।\n\nনির্বাচিত প্রার্থীরা সরকারি বিধি মোতাবেক মূল বেতনের পাশাপাশি বাড়িভাড়া ভাতা, চিকিৎসা ভাতা, যাতায়াত ভাতা ও উৎসব ভাতা প্রাপ্য হবেন। সকল জেলার যোগ্য প্রার্থীদের সময় থাকতে সতর্কতার সাথে অনলাইনে ফরম পূরণ করে নির্ধারিত টেলিটক ফি জমা দেওয়ার পরামর্শ প্রদান করা যাচ্ছে।`);
                    }}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>ম্যাজিক ড্রাফট তৈরি করুন</span>
                  </button>
                </div>

                <div className="space-y-1">
                  <textarea
                    rows={12}
                    value={bengaliDescription}
                    onChange={(e) => setBengaliDescription(e.target.value)}
                    placeholder="প্রতিষ্ঠানের পরিচিতি, সার্কুলারের পটভূমি, সুযোগ-সুবিধা ও শেষ তারিখের সারসংক্ষেপ বাংলায় লিখুন..."
                    className="w-full p-4 text-sm rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50/40 focus:bg-white leading-relaxed font-normal"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                    <span>প্যারাগ্রাফ আলাদা করতে Enter চাপুন</span>
                    <span>অক্ষর সংখ্যা: {toBn(bengaliDescription.length)} টি</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: REQUIREMENTS & DOCUMENTS CHECKLIST */}
            {activeTab === 'requirements' && (
              <div className="space-y-6 animate-fadeIn">
                {/* Requirements */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>ক. আবশ্যিক শর্ত ও শিক্ষাগত যোগ্যতা ({requirements.length}টি শর্ত)</span>
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddRequirement}
                      className="px-3 py-1 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>শর্ত যোগ করুন</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {requirements.map((req, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                          {toBn(idx + 1)}
                        </span>
                        <input
                          type="text"
                          value={req}
                          onChange={(e) => handleUpdateRequirement(idx, e.target.value)}
                          placeholder="শর্ত বা আবশ্যিক যোগ্যতা লিখুন..."
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-purple-500 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveRequirement(idx)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                          title="মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Documents Checklist */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-emerald-700" />
                      <span>খ. ভাইভায় প্রয়োজনীয় মূল সনদপত্র চেকলিস্ট ({documentsRequired.length}টি সনদ)</span>
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddDocument}
                      className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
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
                          onChange={(e) => handleUpdateDocument(idx, e.target.value)}
                          placeholder="সনদ বা ডকুমেন্টের নাম লিখুন..."
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-1 focus:ring-emerald-500 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveDocument(idx)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                          title="মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: APPLICATION & SMS GUIDE */}
            {activeTab === 'application' && (
              <div className="space-y-5 animate-fadeIn">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">টেলিটক SMS কোড (SMS Prefix)</label>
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
                      placeholder="যেমন: BREB বা BADC"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-mono font-bold text-emerald-700 uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">অনলাইন আবেদন পোর্টাল URL</label>
                    <input
                      type="text"
                      value={officialLink}
                      onChange={(e) => setOfficialLink(e.target.value)}
                      placeholder="https://...teletalk.com.bd"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700">টেলিটক SMS ফরম্যাট নির্দেশিকা</label>
                    <input
                      type="text"
                      value={smsFormat}
                      onChange={(e) => setSmsFormat(e.target.value)}
                      placeholder="১ম এসএমএস: PREFIX <Space> User_ID পাঠিয়ে দিন 16222 নম্বরে।"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-medium"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700">মূল সার্কুলার গেজেট PDF URL</label>
                    <input
                      type="text"
                      value={circularPdfUrl}
                      onChange={(e) => setCircularPdfUrl(e.target.value)}
                      placeholder="https://...pdf"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <label className="text-xs font-bold text-slate-700">
                    ধাপে ধাপে আবেদন ফরম পূরণ ও ছবি-স্বাক্ষর নির্দেশিকা
                  </label>
                  <textarea
                    rows={6}
                    value={applicationInstructions}
                    onChange={(e) => setApplicationInstructions(e.target.value)}
                    placeholder="১. অনলাইনে আবেদন...\n২. রঙিন ছবি ৩০০x৩০০ ও স্বাক্ষর ৩০০x৮০ পিক্সেল...\n৩. ফি জমার সময়সীমা ৭২ ঘণ্টা..."
                    className="w-full p-3.5 text-xs rounded-2xl border border-slate-300 leading-relaxed font-normal bg-slate-50/50"
                  />
                </div>

                <div className="space-y-1 pt-2">
                  <label className="text-xs font-bold text-slate-700">
                    পরীক্ষা পদ্ধতি ও মানবন্টন নির্দেশিকা (Selection Process)
                  </label>
                  <textarea
                    rows={4}
                    value={selectionProcess}
                    onChange={(e) => setSelectionProcess(e.target.value)}
                    placeholder="নিয়োগ কার্যক্রমের ধাপসমূহ (MCQ, লিখিত, ব্যবহারিক, ভাইভা)..."
                    className="w-full p-3.5 text-xs rounded-2xl border border-slate-300 leading-relaxed font-normal bg-slate-50/50"
                  />
                </div>
              </div>
            )}

            {/* TAB 6: FAQS BUILDER */}
            {activeTab === 'faqs' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-emerald-700" />
                      <span>সচরাচর জিজ্ঞাসিত প্রশ্ন ও উত্তর ({faqItems.length}টি এফএকিউ)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      প্রার্থীদের সবচেয়ে বেশি জিজ্ঞাসিত প্রশ্নের তালিকা তৈরি করুন
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddFaq}
                    className="px-3 py-1 bg-pink-50 hover:bg-pink-100 text-pink-800 border border-pink-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>প্রশ্ন যোগ করুন</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {faqItems.map((faq, idx) => (
                    <div key={idx} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-500">প্রশ্ন #{toBn(idx + 1)}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFaq(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => handleUpdateFaq(idx, 'question', e.target.value)}
                        placeholder="প্রশ্নটি লিখুন (যেমন: আবেদনের শেষ সময় কখন?)"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-bold"
                      />
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) => handleUpdateFaq(idx, 'answer', e.target.value)}
                        placeholder="উত্তরটি লিখুন..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-normal"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 7: SEO META */}
            {activeTab === 'seo' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">চাকরির URL স্লাগ (Permalink / Slug)</label>
                    <button
                      type="button"
                      onClick={() => {
                        const raw = `${organization} ${title}`
                          .toLowerCase()
                          .replace(/[^a-z0-9\s-]/g, ' ')
                          .trim()
                          .replace(/\s+/g, '-')
                          .replace(/-+/g, '-')
                          .slice(0, 65);
                        setSlug(raw || `job-${Date.now().toString(36)}`);
                      }}
                      className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                    >
                      + অটো জেনারেট করুন
                    </button>
                  </div>
                  <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-emerald-500">
                    <span className="px-3 py-2.5 bg-slate-100 text-[11px] font-mono text-slate-500 border-r border-slate-200 select-none">
                      /jobs/
                    </span>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="bresc-job-circular-2026"
                      className="w-full px-3 py-2.5 text-xs font-mono text-slate-900 focus:outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono truncate">
                    লাইভ URL: https://job-portal.moshiur.pro/jobs/{slug.trim().replace(/^\/?(jobs\/)?/i, '') || job?.slug || 'auto-generated-id'}
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">প্রতিষ্ঠানের লোগো URL (Organization Logo - ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={logo}
                    onChange={(e) => setLogo(e.target.value)}
                    placeholder="https://job-portal.moshiur.pro/og-image.png অথবা প্রতিষ্ঠানের লোগো লিংক"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-mono text-[11px]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">গুগল এসইও শিরোনাম (SEO Title)</label>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={`${organization} নিয়োগ বিজ্ঞপ্তি ২০২৬ - অনলাইন আবেদন ও বিস্তারিত`}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">গুগল মেটা বিবরণ (Meta Description)</label>
                  <textarea
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder={`${organization}-এ মোট ${totalPostsCount}টি শূন্যপদে নতুন নিয়োগ বিজ্ঞপ্তি প্রকাশ। আবেদনের নিয়ম ও পরীক্ষার বিস্তারিত জানুন।`}
                    className="w-full p-3 text-xs rounded-xl border border-slate-300 font-normal"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">সার্চ কিওয়ার্ড (Keywords - কমা দিয়ে আলাদা করুন)</label>
                  <input
                    type="text"
                    value={seoKeywords}
                    onChange={(e) => setSeoKeywords(e.target.value)}
                    placeholder="job circular 2026, নিয়োগ বিজ্ঞপ্তি ২০২৬, teletalk apply"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-mono text-[11px]"
                  />
                </div>
              </div>
            )}

          </div>

          {/* RIGHT COLUMN: REAL-TIME ELEMENTOR LIVE PREVIEW */}
          <div className="lg:col-span-5 p-5 bg-slate-100 flex flex-col justify-start space-y-4 overflow-y-auto">
            
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-emerald-700" />
                <span>{previewMode === 'card' ? 'লাইভ জব কার্ড প্রিভিউ' : 'লাইভ পূর্ণ পেজ প্রিভিউ'}</span>
              </span>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                LIVE 2026
              </span>
            </div>

            {/* PREVIEW MODE 1: THE JOB CARD */}
            {previewMode === 'card' && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-md space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                    <Building2 className="w-6 h-6 text-emerald-700" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-emerald-700 block truncate">
                      {organization || 'প্রতিষ্ঠানের নাম'}
                    </span>
                    <h4 className="text-sm font-black text-slate-900 leading-snug line-clamp-2">
                      {title || 'সার্কুলারের শিরোনাম'}
                    </h4>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] py-2 border-y border-slate-100">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    <span>পদসংখ্যা: <strong className="text-slate-900">{toBn(totalPostsCount)} টি</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">ফি: <strong className="text-slate-900">{feeRange || `৳${govtFee}`}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{grade || '১০ম গ্রেড'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{districts || 'সকল জেলা'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2">
                  <span className="text-rose-600 font-bold text-[11px]">
                    শেষ সময়: {deadline || 'শীঘ্রই'}
                  </span>
                  <span className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center gap-1">
                    <span>বিস্তারিত দেখুন</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            )}

            {/* PREVIEW MODE 2: FULL JOB DETAIL PAGE SIMULATOR */}
            {previewMode === 'full_page' && (
              <div className="space-y-4">
                {/* 1. Page Header Summary */}
                <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      অফিশিয়াল নিয়োগ বিজ্ঞপ্তি ২০২৬
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">{organization || 'সংস্থা'}</span>
                  </div>
                  <h3 className="font-black text-base text-slate-900 leading-snug">
                    {title || 'সার্কুলারের শিরোনাম'}
                  </h3>

                  {/* Editorial Description Preview */}
                  <div className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200 whitespace-pre-line font-normal">
                    {bengaliDescription.trim() || 'এখানে সম্পাদকীয় বিবরণ ও পটভূমি প্রদর্শিত হবে...'}
                  </div>
                </div>

                {/* 2. Positions Table Simulation */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-2.5">
                  <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span>পদ ও শূন্যপদের ছক ({positions.length}টি পদবি, মোট {toBn(totalPostsCount)}টি পদ)</span>
                  </span>
                  <div className="divide-y divide-slate-100 text-xs">
                    {positions.map((p, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-900 block">{p.title || `পদ #${idx + 1}`}</span>
                          <span className="text-[11px] text-slate-500">{p.grade || grade} • {p.salary || salary}</span>
                        </div>
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-bold rounded-lg border border-emerald-200 shrink-0">
                          {toBn(p.posts)} টি
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Timeline & Dates */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-2 text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    <span>আবেদনের সময়সূচি ও ডেডলাইন</span>
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-slate-700">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-500 block font-semibold">আবেদন শুরু:</span>
                      <strong className="text-slate-900">{applicationStartDate || 'চলমান / বিজ্ঞপ্তি দেখুন'}</strong>
                    </div>
                    <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100">
                      <span className="text-[10px] text-rose-600 block font-semibold">আবেদনের শেষ তারিখ:</span>
                      <strong className="text-rose-900">{deadline || 'শীঘ্রই'}</strong>
                    </div>
                  </div>
                </div>

                {/* 4. Live Age Checker Simulation */}
                <div className="bg-amber-50/70 border border-amber-200/90 rounded-3xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5 text-amber-700" />
                      <span>বয়সসীমা ও কাট-অফ ডেট</span>
                    </span>
                    <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                      কাট-অফ: {ageCutOffDate || deadline || 'বিজ্ঞপ্তি দেখুন'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-amber-200 text-emerald-800 font-bold flex items-center justify-between">
                    <span>প্রার্থীদের বয়সসীমা: {toBn(minAge)} - {toBn(maxAge)} বছর</span>
                    <span className="text-emerald-700">যোগ্য</span>
                  </div>
                </div>

                {/* 5. Fees & SMS Guide */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-2.5 text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-teal-600" />
                    <span>টেলিটক এসএমএস আবেদন ও ফি নির্দেশিকা</span>
                  </span>
                  <div className="p-2.5 bg-teal-50 rounded-xl border border-teal-100 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-teal-900">এসএমএস কোড: {smsPrefix || 'N/A'}</span>
                      <span className="font-bold text-teal-800">ফি: {feeRange || `৳${govtFee}`}</span>
                    </div>
                    <p className="text-[11px] text-teal-700 font-mono font-medium">
                      {smsFormat || (smsPrefix ? `১ম এসএমএস: ${smsPrefix} <Space> User_ID পাঠিয়ে দিন 16222 নম্বরে।` : 'টেলিটক প্রিপেইড সিমের মাধ্যমে এসএমএস করে ফি জমা দিন।')}
                    </p>
                  </div>
                </div>

                {/* 6. Requirements & Documents Preview */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-2.5 text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-600" />
                    <span>আবশ্যিক শর্ত ও ভাইভার কাগজপত্র ({requirements.length + documentsRequired.length}টি)</span>
                  </span>
                  <div className="space-y-1.5">
                    {requirements.map((r, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </div>
                    ))}
                    {documentsRequired.slice(0, 3).map((d, i) => (
                      <div key={`d-${i}`} className="flex items-start gap-1.5 text-slate-600">
                        <Check className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 7. FAQs Preview */}
                {faqItems.length > 0 && (
                  <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-2 text-xs">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-pink-600" />
                      <span>প্রার্থীদের এফএকিউ ({faqItems.length}টি প্রশ্ন)</span>
                    </span>
                    <div className="space-y-1.5">
                      {faqItems.map((f, i) => (
                        <div key={i} className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                          <span className="font-bold text-slate-900 block">প্রশ্ন: {f.question}</span>
                          <span className="text-slate-600 text-[11px]">{f.answer}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 8. Google SEO Snippet Preview */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-1.5 text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-blue-600" />
                    <span>গুগল সার্চ স্নsnippet প্রিভিউ</span>
                  </span>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-0.5 font-sans">
                    <span className="text-[10px] text-slate-500 block truncate">
                      https://job-portal.moshiur.pro/jobs/{slug.trim().replace(/^\/?(jobs\/)?/i, '') || job?.slug || ((title || 'circular').toLowerCase().replace(/[^a-z0-9]/g, '') || 'circular')}
                    </span>
                    <span className="text-sm font-semibold text-blue-700 hover:underline block truncate cursor-pointer">
                      {seoTitle || `${title || 'নিয়োগ বিজ্ঞপ্তি ২০২৬'} - ${organization || 'চাকরি সেবা'}`}
                    </span>
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                      {seoDescription || (bengaliDescription ? bengaliDescription.slice(0, 150) + '...' : `${organization}-এ নতুন নিয়োগ বিজ্ঞপ্তি প্রকাশ হয়েছে।`)}
                    </p>
                  </div>
                </div>

              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
