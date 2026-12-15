'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  Briefcase,
  AlertCircle,
  RefreshCw, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  CheckCircle2, 
  Building2, 
  Clock, 
  BookOpen,
  ArrowRight,
  Flame,
  Layers,
  GraduationCap,
  Award,
  SlidersHorizontal,
  RotateCcw,
  Banknote,
  MapPin,
  X
} from 'lucide-react';
import { JobCircular } from '@/types';
import { storage } from '@/lib/store';
import JobCard from '@/components/shared/JobCard';
import { CustomSelect } from '@/components/ui/Select';
import { getAllDistrictsList } from '@/constants';
import { matchJobQuery, matchGradeComprehensive, matchDistrictComprehensive, normalizeBangla, parseSalaryRange, toBn } from '@/lib/search-helper';
import { useQuery } from '@tanstack/react-query';
import { fetchPublicJobs, jobsService } from '@/services/jobs.service';
import { CentralDeadlineEngine } from '@/lib/deadlines/engine';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface JobListingViewProps {
  title: string;
  subtitle: string;
  badge?: string;
  breadcrumbs: BreadcrumbItem[];
  filterType?: string;
  defaultDistrict?: string;
  initialJobs?: JobCircular[];
  seoDescription?: string;
  seoTextContent?: {
    heading: string;
    paragraphs: string[];
    tips?: string[];
  };
  canonicalUrl?: string;
}

const JOBS_PER_PAGE = 9;

function JobListingViewContent({
  title,
  subtitle,
  badge = 'চলমান নিয়োগ',
  breadcrumbs,
  filterType = 'all',
  defaultDistrict,
  initialJobs,
  seoDescription,
  seoTextContent,
  canonicalUrl
}: JobListingViewProps) {
  const searchParams = useSearchParams();
  const initialQ = searchParams?.get('q') || searchParams?.get('search') || '';
  const initialCat = searchParams?.get('category') || 'all';
  const initialGrade = searchParams?.get('grade') || 'all';
  const initialDistrict = searchParams?.get('district') || defaultDistrict || 'all';
  const initialSalary = searchParams?.get('salary') || 'all';

  const [jobs, setJobs] = useState<JobCircular[]>(Array.isArray(initialJobs) ? initialJobs : []);
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [selectedGrade, setSelectedGrade] = useState(initialGrade);
  const [selectedDistrict, setSelectedDistrict] = useState(initialDistrict);
  const [selectedSalary, setSelectedSalary] = useState(initialSalary);
  const [sortBy, setSortBy] = useState<'deadline' | 'recent' | 'posts'>('deadline');
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(!(Array.isArray(initialJobs) && initialJobs.length > 0));
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchCanonicalJobs = async () => {
    try {
      setIsLoading(true);
      setFetchError(null);
      const data = { success: true, jobs: await fetchPublicJobs() };
      if (data && data.success && Array.isArray(data.jobs)) {
        // Enforce published canonical jobs only (zero mock jobs, zero drafts)
        const validCanonicalJobs: JobCircular[] = data.jobs.filter((j: any) => 
          !j.id?.startsWith('draft-') && 
          j.status !== 'UNPUBLISHED' && 
          j.status !== 'DRAFT'
        );
        setJobs(validCanonicalJobs);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('cs_jobs_data', JSON.stringify(validCanonicalJobs));
          } catch {}
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch canonical jobs:', err);
      setFetchError(err.message || 'বিজ্ঞপ্তি লোড করতে সমস্যা হয়েছে');
      const cached = storage.getJobs();
      if (cached && cached.length > 0) {
        setJobs(cached.filter((j: any) => !j.id?.startsWith('draft-')));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCanonicalJobs();
    const handleJobsChanged = () => fetchCanonicalJobs();
    window.addEventListener('cs_jobs_changed', handleJobsChanged);
    return () => window.removeEventListener('cs_jobs_changed', handleJobsChanged);
  }, []);

  // Sync interactive filters to URL query parameters for shareable/bookmarkable searches
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const setOrDel = (key: string, val: string, def = 'all') => {
      if (val && val !== def) url.searchParams.set(key, val);
      else url.searchParams.delete(key);
    };
    setOrDel('q', searchQuery.trim(), '');
    url.searchParams.delete('search');
    setOrDel('category', selectedCategory);
    setOrDel('grade', selectedGrade);
    setOrDel('district', selectedDistrict);
    setOrDel('salary', selectedSalary);
    const nextUrl = `${url.pathname}${url.search}`;
    const currUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [searchQuery, selectedCategory, selectedGrade, selectedDistrict, selectedSalary]);

  const { data: liveCategories = [] } = useQuery({
    queryKey: ['job-categories'],
    queryFn: () => jobsService.getCategories(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const GOVT_EXCLUDED_SLUGS = new Set([
    'private',
    'private-jobs',
    'private-bank',
    'private-commercial-bank',
    'ngo',
    'ngo-jobs',
    'it',
    'it-jobs',
    'corporate',
    'company',
    'marketing',
    'part-time',
    'internship',
    'tutoring',
    'international',
    'fresher',
  ]);

  const isGovtJobRecord = (job: JobCircular): boolean => {
    const jobTypeUpper = String((job as any).jobType || '').toUpperCase();
    if (jobTypeUpper === 'PRIVATE' || jobTypeUpper === 'NGO') return false;
    const cat = normalizeBangla(job.category);
    const catLbl = normalizeBangla(job.categoryLabel);
    if (['private', 'ngo', 'it', 'marketing', 'internship', 'part-time', 'tutoring'].includes(cat)) {
      return false;
    }
    const org = normalizeBangla(job.organization || '');
    const titleN = normalizeBangla(job.title || '');
    return (
      jobTypeUpper === 'GOVERNMENT' ||
      ['govt', 'railway', 'defense', 'bcs', 'ministry', 'directorate', 'autonomous'].includes(cat) ||
      catLbl.includes('সরকারি') ||
      catLbl.includes('বিসিএস') ||
      catLbl.includes('মন্ত্রণালয়') ||
      catLbl.includes('অধিদপ্তর') ||
      catLbl.includes('স্বায়ত্তশাসিত') ||
      org.includes('মন্ত্রণালয়') ||
      org.includes('অধিদপ্তর') ||
      org.includes('পরিদপ্তর') ||
      org.includes('কমিশন') ||
      org.includes('সচিবালয়') ||
      org.includes('রেলওয়ে') ||
      org.includes('জেলা প্রশাসক') ||
      org.includes('বাংলাদেশ ব্যাংক') ||
      titleN.includes('সরকারি') ||
      titleN.includes('বিসিএস')
    );
  };

  const isNonGovtPage = new Set([
    'private',
    'ngo',
    'it',
    'marketing',
    'accounting',
    'internship',
    'part-time',
    'tutoring',
    'international',
  ]).has(String(filterType || '').toLowerCase());

  const NON_GOVT_EXCLUDED_SLUGS = new Set([
    'govt',
    'government',
    'government-jobs',
    'bcs',
    'ministry',
    'directorate',
    'autonomous',
    'defense',
    'railway',
    'psc',
    'bpsc',
  ]);

  const dynamicCategoryOptions = useMemo(() => {
    const defaults =
      filterType === 'govt'
        ? [
            { value: 'govt', label: 'সরকারি চাকরি' },
            { value: 'bcs', label: 'বিসিএস নিয়োগ (BCS)' },
            { value: 'ministry', label: 'মন্ত্রণালয় ও বিভাগীয় চাকরি' },
            { value: 'directorate', label: 'অধিদপ্তর ও পরিদপ্তর' },
            { value: 'autonomous', label: 'স্বায়ত্তশাসিত ও রাষ্ট্রীয় প্রতিষ্ঠান' },
            { value: 'defense', label: 'প্রতিরক্ষা ও বাহিনী' },
            { value: 'railway', label: 'বাংলাদেশ রেলওয়ে' },
            { value: 'teacher', label: 'সরকারি শিক্ষক নিয়োগ' },
            { value: 'health', label: 'স্বাস্থ্য ও চিকিৎসা' },
            { value: 'engineer', label: 'প্রকৌশল ও কারিগরি' },
          ]
        : isNonGovtPage
        ? [
            { value: 'private', label: 'বেসরকারি ও কর্পোরেট' },
            { value: 'it', label: 'আইটি ও সফটওয়্যার' },
            { value: 'bank', label: 'বেসরকারি ব্যাংক ও আর্থিক' },
            { value: 'ngo', label: 'এনজিও ও উন্নয়ন' },
            { value: 'marketing', label: 'মার্কেটিং ও সেলস' },
            { value: 'accounting', label: 'অ্যাকাউন্টিং ও ফিন্যান্স' },
            { value: 'engineer', label: 'প্রকৌশল ও কারিগরি' },
            { value: 'health', label: 'স্বাস্থ্য ও চিকিৎসা' },
            { value: 'teacher', label: 'বেসরকারি শিক্ষক নিয়োগ' },
            { value: 'internship', label: 'ইন্টার্নশিপ' },
            { value: 'part-time', label: 'পার্ট-টাইম' },
            { value: 'international', label: 'বিদেশি ও আন্তর্জাতিক' },
          ]
        : [
            { value: 'govt', label: 'সরকারি চাকরি' },
            { value: 'private', label: 'বেসরকারি ও কর্পোরেট' },
            { value: 'bank', label: 'ব্যাংক ও আর্থিক' },
            { value: 'it', label: 'আইটি ও সফটওয়্যার' },
            { value: 'ngo', label: 'এনজিও ও উন্নয়ন' },
            { value: 'health', label: 'স্বাস্থ্য ও চিকিৎসা' },
            { value: 'engineer', label: 'প্রকৌশল ও টেকনিক্যাল' },
            { value: 'teacher', label: 'শিক্ষক নিয়োগ' },
            { value: 'defense', label: 'প্রতিরক্ষা ও পুলিশ' },
            { value: 'railway', label: 'বাংলাদেশ রেলওয়ে' },
          ];

    const active = Array.isArray(liveCategories)
      ? liveCategories.filter((c: any) => c.is_active !== false && c.isActive !== false)
      : [];
    if (active.length === 0) return defaults;

    const mapped = active.map((c: any) => ({
      value: String(c.slug || ''),
      label: String(c.name_bn || c.titleBn || c.name_en || c.slug || ''),
    }));

    if (filterType === 'govt') {
      const govtOnly = mapped.filter((opt) => {
        const slugLower = opt.value.toLowerCase();
        const labelN = normalizeBangla(opt.label);
        if (GOVT_EXCLUDED_SLUGS.has(slugLower)) return false;
        if (
          labelN.includes('বেসরকারি') ||
          labelN.includes('প্রাইভেট') ||
          labelN.includes('এনজিও') ||
          labelN.includes('কর্পোরেট') ||
          labelN.includes('ইন্টার্ন') ||
          labelN.includes('পার্ট-টাইম') ||
          labelN.includes('টিউটরিং') ||
          labelN.includes('আইটি')
        ) {
          return false;
        }
        return true;
      });
      return govtOnly.length > 0 ? govtOnly : defaults;
    }

    if (isNonGovtPage) {
      const nonGovtOnly = mapped.filter((opt) => {
        const slugLower = opt.value.toLowerCase();
        const labelN = normalizeBangla(opt.label);
        if (NON_GOVT_EXCLUDED_SLUGS.has(slugLower)) return false;
        if (
          labelN.includes('সরকারি') ||
          labelN.includes('বিসিএস') ||
          labelN.includes('মন্ত্রণালয়') ||
          labelN.includes('অধিদপ্তর') ||
          labelN.includes('পরিদপ্তর') ||
          labelN.includes('স্বায়ত্তশাসিত') ||
          labelN.includes('প্রতিরক্ষা') ||
          labelN.includes('রেলওয়ে') ||
          labelN.includes('ক্যাডার')
        ) {
          return false;
        }
        return true;
      });
      return nonGovtOnly.length > 0 ? nonGovtOnly : defaults;
    }

    return mapped;
  }, [liveCategories, filterType, isNonGovtPage]);

  // Filter jobs based on filterType and active interactive selectors
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      // 1. Initial Page-level FilterType (e.g. ssc, hsc, bachelor, etc.)
      switch (filterType) {
        case 'latest': {
          const evalRes = CentralDeadlineEngine.evaluateDeadline(job);
          if (evalRes.isClosed) return false;
          break;
        }
        case 'deadline': {
          const evalRes = CentralDeadlineEngine.evaluateDeadline(job);
          if (evalRes.isClosed) return false;
          if (evalRes.daysRemaining > 5 || evalRes.daysRemaining < 0) return false;
          break;
        }
        case 'govt': {
          if (!isGovtJobRecord(job)) return false;
          break;
        }
        case 'private': {
          const jobTypeUpper = String((job as any).jobType || '').toUpperCase();
          if (jobTypeUpper === 'GOVERNMENT') return false;
          const texts = [job.title || '', job.organization || '', job.category || '', job.categoryLabel || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || ''));
          const str = texts.join(' ').toLowerCase();
          const isAutonomousGovt = /biwtc|বিআইডব্লিউটিসি|পেট্রোবাংলা|ওয়াসা|ওয়াসা|রাজউক|কোল পাওয়ার|আশুগঞ্জ পাওয়ার|মন্ত্রণালয়|অধিদপ্তর|পরিদপ্তর|সরকারি/.test(str);
          if (isAutonomousGovt && jobTypeUpper !== 'PRIVATE') return false;
          const isPrivateOrCompany = jobTypeUpper === 'PRIVATE' ||
            ['private', 'company', 'ngo', 'it'].includes(job.category) ||
            str.includes('বেসরকারি') ||
            str.includes('কর্পোরেট') ||
            str.includes('লিমিটেড') ||
            str.includes('লিঃ');
          if (!isPrivateOrCompany) return false;
          break;
        }
        case 'bank': {
          const texts = [job.title || '', job.organization || '', job.category || '', job.categoryLabel || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || ''));
          const str = texts.join(' ').toLowerCase();
          const isBank = job.category === 'bank' ||
            str.includes('ব্যাংক') ||
            str.includes('bank') ||
            str.includes('বিএসসিএস') ||
            str.includes('bscs') ||
            str.includes('ব্যাংকার্স সিলেকশন') ||
            str.includes('বাংলাদেশ ব্যাংক');
          if (!isBank) return false;
          break;
        }
        case 'engineering': {
          const texts = [job.title || '', job.organization || '', job.eligibility || '', job.category || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || '', p.minEducation || ''));
          const str = texts.join(' ').toLowerCase();
          const isEngineering = job.category === 'engineer' ||
            str.includes('প্রকৌশলী') ||
            str.includes('ইঞ্জিনিয়ার') ||
            str.includes('ইঞ্জিনিয়ারিং') ||
            str.includes('engineer') ||
            str.includes('উপসহকারী') ||
            str.includes('সহকারী প্রকৌশলী') ||
            str.includes('উপ-সহকারী প্রকৌশলী') ||
            str.includes('পুর') ||
            str.includes('তড়িৎ') ||
            str.includes('যান্ত্রিক') ||
            str.includes('সিভিল') ||
            str.includes('ইলেকট্রিক্যাল') ||
            str.includes('মেকানিক্যাল');
          if (!isEngineering) return false;
          break;
        }
        case 'it': {
          const texts = [job.title || '', job.organization || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || '', p.minEducation || ''));
          const str = texts.join(' ').toLowerCase();
          const isIt = str.includes('আইটি') ||
            str.includes('কম্পিউটার') ||
            str.includes('সফটওয়্যার') ||
            str.includes('software') ||
            str.includes('প্রোগ্রামার') ||
            str.includes('programmer') ||
            str.includes('ডাটা') ||
            str.includes('data') ||
            str.includes('নেটওয়ার্ক') ||
            str.includes('network') ||
            str.includes('ডাটাবেজ') ||
            str.includes('database') ||
            str.includes('সিস্টেম অ্যানালিস্ট') ||
            str.includes('তথ্য প্রযুক্তি') ||
            str.includes('মুদ্রাক্ষরিক') ||
            str.includes('টাইপিস্ট') ||
            str.includes('হার্ডওয়্যার');
          if (!isIt) return false;
          break;
        }
        case 'medical': {
          const texts = [job.title || '', job.organization || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || '', p.minEducation || ''));
          const str = texts.join(' ').toLowerCase();
          const isMedical = job.category === 'health' ||
            str.includes('মেডিকেল') ||
            str.includes('medical') ||
            str.includes('ডাক্তার') ||
            str.includes('চিকিৎসক') ||
            str.includes('নার্স') ||
            str.includes('nurse') ||
            str.includes('ফার্মাসিস্ট') ||
            str.includes('স্বাস্থ্য সহকারী') ||
            str.includes('স্বাস্থ্য') ||
            str.includes('হাসপাতাল') ||
            str.includes('স্বাস্থ্য অধিদপ্তর') ||
            str.includes('dghs');
          if (!isMedical) return false;
          break;
        }
        case 'teacher':
        case 'tutoring': {
          const texts = [job.title || '', job.organization || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || '', p.minEducation || ''));
          const str = texts.join(' ').toLowerCase();
          const isTeacher = job.category === 'teacher' ||
            str.includes('শিক্ষক') ||
            str.includes('প্রভাষক') ||
            str.includes('অধ্যাপক') ||
            str.includes('এনটিআরসিএ') ||
            str.includes('ntrca') ||
            str.includes('সহকারী শিক্ষক') ||
            str.includes('টিউটর') ||
            str.includes('টিউশন') ||
            str.includes('প্রাথমিক বিদ্যালয়') ||
            str.includes('মাদ্রাসা') ||
            str.includes('কলেজ') ||
            str.includes('বিশ্ববিদ্যালয়');
          if (!isTeacher) return false;
          break;
        }
        case 'ngo': {
          const texts = [job.title || '', job.organization || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || ''));
          const str = texts.join(' ').toLowerCase();
          const isNgo = job.category === 'ngo' ||
            str.includes('এনজিও') ||
            str.includes('ngo') ||
            str.includes('ব্র্যাক') ||
            str.includes('brac') ||
            str.includes('আশা') ||
            str.includes('asa') ||
            str.includes('টিএমএসএস') ||
            str.includes('tmss') ||
            str.includes('গ্রামীণ ব্যাংক') ||
            str.includes('উন্নয়ন সংস্থা') ||
            str.includes('ফাউন্ডেশন') ||
            str.includes('foundation');
          if (!isNgo) return false;
          break;
        }
        case 'accounting-finance': {
          const texts = [job.title || '', job.organization || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || '', p.minEducation || ''));
          const str = texts.join(' ').toLowerCase();
          const isAccounting = str.includes('হিসাব') ||
            str.includes('হিসাবরক্ষক') ||
            str.includes('অডিটর') ||
            str.includes('ক্যাশিয়ার') ||
            str.includes('ফিন্যান্স') ||
            str.includes('ফাইন্যান্স') ||
            str.includes('অর্থ') ||
            str.includes('একাউন্টস') ||
            str.includes('accounts') ||
            str.includes('audit') ||
            str.includes('সঞ্চয়') ||
            str.includes('জাতীয় সঞ্চয়') ||
            str.includes('হিসাব মহানিয়ন্ত্রক') ||
            str.includes('cag') ||
            str.includes('ক্রেডিট চেকার');
          if (!isAccounting) return false;
          break;
        }
        case 'marketing': {
          const texts = [job.title || '', job.organization || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || '', p.minEducation || ''));
          const str = texts.join(' ').toLowerCase();
          const isMarketing = str.includes('মার্কেটিং') ||
            str.includes('সেলস') ||
            str.includes('sales') ||
            str.includes('marketing') ||
            str.includes('ব্র্যান্ড') ||
            str.includes('টেরিটরি') ||
            str.includes('বিজ্ঞাপন') ||
            str.includes('জনসংযোগ') ||
            str.includes('প্রচার') ||
            str.includes('business development') ||
            str.includes('ব্যবসা উন্নয়ন');
          if (!isMarketing) return false;
          break;
        }
        case 'international':
        case 'overseas': {
          const texts = [job.title || '', job.organization || '', job.eligibility || '', job.districts || ''];
          if (job.positions) job.positions.forEach(p => texts.push(p.title || '', p.minEducation || ''));
          const str = texts.join(' ').toLowerCase();
          const isOverseas = job.category === 'international' ||
            str.includes('প্রবাসী') ||
            str.includes('বৈদেশিক') ||
            str.includes('আন্তর্জাতিক') ||
            str.includes('বোয়েসেল') ||
            str.includes('boesl') ||
            str.includes('ওভারসিজ') ||
            str.includes('overseas') ||
            str.includes('বিদেশের চাকরি') ||
            str.includes('বিদেশে') ||
            str.includes('জর্ডান') ||
            str.includes('জাপান') ||
            str.includes('কোরিয়া') ||
            str.includes('সৌদি') ||
            str.includes('কাতার') ||
            str.includes('কুয়েত') ||
            str.includes('দুবাই') ||
            str.includes('মালয়েশিয়া') ||
            str.includes('কানাডা') ||
            str.includes('জার্মানি') ||
            str.includes('international');
          if (!isOverseas) return false;
          break;
        }
        case 'jsc': {
          const texts = [job.minEducation || '', job.title || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => { texts.push(p.minEducation || '', p.title || ''); });
          const str = texts.join(' ').toLowerCase();
          const matchesJsc = (
            str.includes('জেএসসি') || 
            str.includes('jsc') || 
            str.includes('অষ্টম') || 
            str.includes('৮ম') || 
            str.includes('জুনিয়র স্কুল') ||
            job.grade.includes('২০তম') || 
            job.grade.includes('১৯তম') ||
            job.title.includes('অফিস সহায়ক') ||
            job.title.includes('নিরাপত্তা প্রহরী') ||
            job.title.includes('পরিচ্ছন্নতাকর্মী') ||
            job.title.includes('মালি')
          );
          if (!matchesJsc) return false;
          break;
        }
        case 'ssc': {
          const texts = [job.minEducation || '', job.title || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => { texts.push(p.minEducation || '', p.title || ''); });
          const str = texts.join(' ').toLowerCase();
          const matchesSsc = (
            str.includes('এসএসসি') || 
            str.includes('ssc') || 
            str.includes('দাখিল') || 
            str.includes('মাধ্যমিক') || 
            str.includes('ভোকেশনাল') ||
            job.grade.includes('১৬তম') ||
            job.grade.includes('১৭তম') ||
            job.grade.includes('১৮তম')
          );
          if (!matchesSsc) return false;
          break;
        }
        case 'hsc': {
          const texts = [job.minEducation || '', job.title || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => { texts.push(p.minEducation || '', p.title || ''); });
          const str = texts.join(' ').toLowerCase();
          const matchesHsc = (
            str.includes('এইচএসসি') || 
            str.includes('hsc') || 
            str.includes('উচ্চ মাধ্যমিক') || 
            str.includes('উচ্চমাধ্যমিক') || 
            str.includes('আলিম') ||
            job.grade.includes('১১তম') ||
            job.grade.includes('১২তম') ||
            job.grade.includes('১৩তম') ||
            job.grade.includes('১৪তম') ||
            job.grade.includes('১৫তম')
          );
          if (!matchesHsc) return false;
          break;
        }
        case 'diploma': {
          const texts = [job.minEducation || '', job.title || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => { texts.push(p.minEducation || '', p.title || ''); });
          const str = texts.join(' ').toLowerCase();
          const matchesDiploma = (
            str.includes('ডিপ্লোমা') || 
            str.includes('diploma') || 
            str.includes('পলিটেকনিক') ||
            str.includes('উপ-সহকারী প্রকৌশলী') ||
            job.title.includes('উপ-সহকারী প্রকৌশলী') ||
            job.title.includes('সার্ভেয়ার') ||
            job.title.includes('ড্রাফটসম্যান')
          );
          if (!matchesDiploma) return false;
          break;
        }
        case 'bachelor': {
          const texts = [job.minEducation || '', job.title || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => { texts.push(p.minEducation || '', p.title || ''); });
          const str = texts.join(' ').toLowerCase();
          const matchesBachelor = (
            str.includes('স্নাতক') || 
            str.includes('ডিগ্রি') || 
            str.includes('অনার্স') || 
            str.includes('bachelor') || 
            str.includes('ফাজিল') || 
            str.includes('বিএসসি') || 
            str.includes('b.sc') || 
            str.includes('bba') || 
            str.includes('বাণিজ্য/বিজ্ঞান/মানবিক') ||
            job.grade.includes('৯ম') ||
            job.grade.includes('১০ম')
          );
          if (!matchesBachelor) return false;
          break;
        }
        case 'masters': {
          const texts = [job.minEducation || '', job.title || '', job.eligibility || ''];
          if (job.positions) job.positions.forEach(p => { texts.push(p.minEducation || '', p.title || ''); });
          const str = texts.join(' ').toLowerCase();
          const matchesMasters = (
            str.includes('স্নাতকোত্তর') || 
            str.includes('মাস্টার্স') || 
            str.includes('masters') || 
            str.includes('কামিল') || 
            str.includes('এমবিএ') || 
            str.includes('mba') || 
            str.includes('m.sc') ||
            job.title.includes('প্রভাষক') ||
            job.title.includes('সহকারী পরিচালক')
          );
          if (!matchesMasters) return false;
          break;
        }
        case 'fresher':
        case 'no-experience': {
          const texts = [job.minEducation || '', job.title || '', job.eligibility || ''];
          if (job.requirements) texts.push(job.requirements.join(' '));
          const str = texts.join(' ').toLowerCase();

          // Exclude senior executive posts requiring extensive multi-year experience
          const isSenior = (
            str.includes('১০ বছরের বাস্তব অভিজ্ঞতা') ||
            str.includes('১২ বছরের বাস্তব অভিজ্ঞতা') ||
            str.includes('৮ বছরের বাস্তব অভিজ্ঞতা') ||
            str.includes('৭ বছরের বাস্তব অভিজ্ঞতা') ||
            str.includes('৫ বছরের বাস্তব অভিজ্ঞতা') ||
            str.includes('মহাব্যবস্থাপক') ||
            str.includes('প্রধান প্রকৌশলী') ||
            str.includes('নির্বাহী প্রকৌশলী') ||
            str.includes('উপ-মহাব্যবস্থাপক') ||
            str.includes('প্রকল্প পরিচালক') ||
            job.grade.includes('১ম গ্রেড') ||
            job.grade.includes('২য় গ্রেড') ||
            job.grade.includes('৩য় গ্রেড') ||
            job.grade.includes('৪র্থ গ্রেড') ||
            job.grade.includes('৫ম গ্রেড')
          );

          if (isSenior) return false;
          break;
        }
        case 'internship': {
          const texts = [job.title || '', job.bengaliDescription || '', job.categoryLabel || ''];
          const str = texts.join(' ').toLowerCase();
          const isInternship = (
            (job as any).employmentType === 'internship' ||
            str.includes('ইন্টার্ন') ||
            str.includes('intern')
          );
          if (!isInternship) return false;
          break;
        }
        case 'part-time': {
          const texts = [job.title || '', job.bengaliDescription || '', job.categoryLabel || ''];
          const str = texts.join(' ').toLowerCase();
          const isPartTime = (
            (job as any).employmentType === 'part_time' ||
            str.includes('পার্ট-টাইম') ||
            str.includes('খণ্ডকালীন') ||
            str.includes('part-time')
          );
          if (!isPartTime) return false;
          break;
        }
        case 'marketing':
          if (job.category !== 'private' && job.category !== 'bank') return false;
          break;
        case 'engineering':
          if (
            job.category !== 'engineer' && 
            !job.title.includes('প্রকৌশলী') && 
            !job.title.includes('ইঞ্জিনিয়ার') &&
            !(job.positions && job.positions.some(p => p.title?.includes('প্রকৌশলী') || p.title?.includes('ইঞ্জিনিয়ার')))
          ) return false;
          break;
        case 'accounting-finance':
          if (
            job.category !== 'bank' && 
            !job.title.includes('অফিসার') && 
            !job.title.includes('ক্যাশ') && 
            !job.title.includes('হিসাব') && 
            !job.title.includes('অডিট') && 
            !job.organization.includes('কর') && 
            !job.organization.includes('ট্যাক্স') &&
            !(job.positions && job.positions.some(p => p.title?.includes('হিসাব') || p.title?.includes('অডিট') || p.title?.includes('ক্যাশ')))
          ) return false;
          break;
        case 'org-bb':
          if (!job.organization.includes('বাংলাদেশ ব্যাংক')) return false;
          break;
        case 'org-bpsc':
          if (!job.organization.includes('বিসিএস') && !job.organization.includes('কর্ম কমিশন') && job.category !== 'govt') return false;
          break;
        case 'org-ministries':
          if (!job.organization.includes('মন্ত্রণালয়') && job.category !== 'govt') return false;
          break;
        case 'org-directorates':
          if (!job.organization.includes('অধিদপ্তর') && job.category !== 'govt') return false;
          break;
        case 'all':
        default:
          break;
      }

      // 2. Interactive Category Filter (Unicode-normalized)
      if (selectedCategory !== 'all') {
        const cat = normalizeBangla(job.category);
        const catLbl = normalizeBangla(job.categoryLabel);
        const orgN = normalizeBangla(job.organization);
        const titleN = normalizeBangla(job.title);
        if (selectedCategory === 'govt' && !(cat === 'govt' || cat === 'railway' || catLbl.includes('সরকারি') || catLbl.includes('বিসিএস'))) return false;
        else if (selectedCategory === 'company' && !(cat === 'company' || cat === 'private' || catLbl.includes('কোম্পানি') || catLbl.includes('স্বায়ত্তশাসিত'))) return false;
        else if (selectedCategory === 'bank' && !(cat === 'bank' || catLbl.includes('ব্যাংক') || orgN.includes('ব্যাংক'))) return false;
        else if (selectedCategory === 'defense' && !(cat === 'defense' || catLbl.includes('প্রতিরক্ষা') || catLbl.includes('নিরাপত্তা') || catLbl.includes('পুলিশ'))) return false;
        else if (selectedCategory === 'health' && !(cat === 'health' || catLbl.includes('স্বাস্থ্য') || titleN.includes('নার্স') || titleN.includes('মেডিকেল'))) return false;
        else if (selectedCategory === 'railway' && !(cat === 'railway' || catLbl.includes(normalizeBangla('রেলওয়ে')) || orgN.includes(normalizeBangla('রেলওয়ে')))) return false;
        else if (selectedCategory === 'teacher' && !(cat === 'teacher' || catLbl.includes('শিক্ষক') || titleN.includes('শিক্ষক'))) return false;
        else if (selectedCategory === 'engineer' && !(cat === 'engineer' || titleN.includes('প্রকৌশলী') || titleN.includes(normalizeBangla('ইঞ্জিনিয়ার')))) return false;
        else if (selectedCategory === 'ngo' && !(cat === 'ngo' || catLbl.includes('এনজিও'))) return false;
        else if (!['govt', 'company', 'bank', 'defense', 'health', 'railway', 'teacher', 'engineer', 'ngo'].includes(selectedCategory)) {
          const selN = normalizeBangla(selectedCategory);
          const matchedOpt = dynamicCategoryOptions.find((o) => o.value === selectedCategory);
          const labelN = matchedOpt ? normalizeBangla(matchedOpt.label) : selN;
          if (!(cat === selN || catLbl.includes(labelN) || catLbl.includes(selN) || titleN.includes(labelN))) return false;
        }
      }

      // 3. Interactive Grade Filter
      if (selectedGrade !== 'all' && !matchGradeComprehensive(job.grade, selectedGrade)) return false;

      // 4. Interactive District Filter (Unicode & Bilingual normalized)
      if (!matchDistrictComprehensive(job.districts, job.organization, selectedDistrict)) return false;

      // 5. Interactive Salary Range Filter
      if (selectedSalary !== 'all') {
        const { min, max } = parseSalaryRange(job.salary);
        const gradeN = normalizeBangla(job.grade || '');
        if (selectedSalary === 'govt_17_20' && !/(১৭|১৮|১৯|২০|17|18|19|20)/.test(gradeN) && (min === 0 || min > 21000)) return false;
        if (selectedSalary === 'govt_11_16' && !/(১১|১২|১৩|১৪|১৫|১৬|11|12|13|14|15|16)/.test(gradeN) && (max < 9300 || min > 31000)) return false;
        if (selectedSalary === 'govt_9_10' && !/(৯|১০|9|10)/.test(gradeN) && (max < 16000 || min > 54000)) return false;
        if (selectedSalary === 'under_25k' && (min === 0 || min > 25000)) return false;
        if (selectedSalary === '25k_50k' && (max < 25000 || min > 50000)) return false;
        if (selectedSalary === 'above_35k' && max < 35000) return false;
      }

      // 6. Interactive Search Query (Bilingual, Unicode & Position matching)
      if (searchQuery.trim()) {
        if (!matchJobQuery(job, searchQuery)) return false;
      }

      return true;
    }).sort((a, b) => {
      // Prioritize active/open jobs over closed/expired jobs
      const aEval = CentralDeadlineEngine.evaluateDeadline(a);
      const bEval = CentralDeadlineEngine.evaluateDeadline(b);
      const aClosed = aEval.isClosed;
      const bClosed = bEval.isClosed;
      if (aClosed && !bClosed) return 1;
      if (!aClosed && bClosed) return -1;

      if (sortBy === 'deadline') {
        const aDays = aEval.daysRemaining ?? a.daysRemaining ?? 999;
        const bDays = bEval.daysRemaining ?? b.daysRemaining ?? 999;
        return aDays - bDays;
      }
      if (sortBy === 'posts') return b.totalPosts - a.totalPosts;
      return (b.id > a.id ? 1 : -1);
    });
  }, [jobs, filterType, selectedCategory, selectedGrade, selectedDistrict, selectedSalary, searchQuery, sortBy]);

  // Reset pagination on any filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedGrade, selectedDistrict, selectedSalary, sortBy]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedGrade !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedSalary !== 'all'
  );

  const handleResetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedGrade('all');
    setSelectedDistrict('all');
    setSelectedSalary('all');
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(filteredJobs.length / JOBS_PER_PAGE);
  const paginatedJobs = useMemo(() => {
    const start = (currentPage - 1) * JOBS_PER_PAGE;
    return filteredJobs.slice(start, start + JOBS_PER_PAGE);
  }, [filteredJobs, currentPage]);

  // JSON-LD Breadcrumb Schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((b, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": b.label,
      "item": b.href ? `https://chakriseba.com${b.href}` : undefined
    }))
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-0 py-6 sm:py-8 space-y-8 text-slate-800">
      
      {/* JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* 1. Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        {breadcrumbs.map((b, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <span className="text-slate-300">/</span>}
            {b.href && idx < breadcrumbs.length - 1 ? (
              <Link href={b.href} className="hover:text-emerald-700 transition-colors">
                {b.label}
              </Link>
            ) : (
              <span className="text-slate-800 font-bold">{b.label}</span>
            )}
          </React.Fragment>
        ))}
      </nav>

      {/* Deadline Hub Navigator if on deadline view */}
      {filterType === 'deadline' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/deadline-today"
            className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            আজকের ডেডলাইন
          </Link>
          <Link
            href="/closing-soon"
            className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            জরুরি ডেডলাইন (৪৮-৭২ ঘণ্টা)
          </Link>
          <Link
            href="/deadline-approaching"
            className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-700 text-white shadow-xs flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>সকল সমাগত ডেডলাইন</span>
          </Link>
        </div>
      )}

      {/* Education & Experience Hub Navigator if on education/experience view */}
      {['jsc', 'ssc', 'hsc', 'diploma', 'bachelor', 'masters', 'no-experience', 'fresher', 'internship', 'part-time'].includes(filterType) && (
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
            <span className="flex items-center gap-1.5 text-emerald-800">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>শিক্ষাগত যোগ্যতা ও অভিজ্ঞতাকেন্দ্রিক হাব</span>
            </span>
            <span className="text-slate-400 font-normal hidden sm:inline">আপনার যোগ্যতা অনুযায়ী দ্রুত ফিল্টার করুন</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'jsc', label: 'জেএসসি / ৮ম শ্রেণি', href: '/jobs/jsc-pass' },
              { id: 'ssc', label: 'এসএসসি পাস', href: '/jobs/ssc-pass' },
              { id: 'hsc', label: 'এইচএসসি পাস', href: '/jobs/hsc-pass' },
              { id: 'diploma', label: 'ডিপ্লোমা প্রকৌশলী', href: '/jobs/diploma-pass' },
              { id: 'bachelor', label: 'স্নাতক পাস', href: '/jobs/bachelor-degree' },
              { id: 'masters', label: 'স্নাতকোত্তর পাস', href: '/jobs/masters-degree' },
              { id: 'no-experience', label: 'অভিজ্ঞতা ছাড়া', href: '/jobs/no-experience' },
              { id: 'fresher', label: 'ফ্রেশার চাকরি', href: '/fresher-jobs' },
              { id: 'internship', label: 'ইন্টার্নশিপ', href: '/internships' },
              { id: 'part-time', label: 'পার্ট-টাইম', href: '/part-time-jobs' }
            ].map((tab) => {
              const isActive = filterType === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Sector & Industry Hub Navigator if on sector view */}
      {['govt', 'bank', 'private', 'engineering', 'it', 'medical', 'teacher', 'tutoring', 'ngo', 'accounting-finance', 'marketing', 'international'].includes(filterType) && (
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
            <span className="flex items-center gap-1.5 text-emerald-800">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>সেক্টর ও পেশাভিত্তিক চাকরির হাবসমূহ</span>
            </span>
            <Link href="/job-categories" className="text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1 normal-case font-bold">
              <span>সকল ক্যাটাগরি</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'govt', label: 'সরকারি চাকরি', href: '/government-jobs' },
              { id: 'bank', label: 'ব্যাংক চাকরি', href: '/bank-jobs' },
              { id: 'private', label: 'বেসরকারি ও কোম্পানি', href: '/private-jobs' },
              { id: 'engineering', label: 'ইঞ্জিনিয়ারিং', href: '/engineering-jobs' },
              { id: 'it', label: 'আইটি ও সফটওয়্যার', href: '/it-jobs' },
              { id: 'medical', label: 'মেডিকেল ও স্বাস্থ্য', href: '/medical-jobs' },
              { id: 'teacher', label: 'শিক্ষক নিয়োগ', href: '/teacher-jobs' },
              { id: 'tutoring', label: 'টিউশন ও পার্টটাইম', href: '/tutoring-jobs' },
              { id: 'ngo', label: 'এনজিও চাকরি', href: '/ngo-jobs' },
              { id: 'accounting-finance', label: 'হিসাব ও অর্থ', href: '/accounting-finance-jobs' },
              { id: 'marketing', label: 'মার্কেটিং ও সেলস', href: '/marketing-jobs' },
              { id: 'international', label: 'প্রবাসী ও আন্তর্জাতিক (Overseas)', href: '/international-jobs' },
            ].map((tab) => {
              const isActive = filterType === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Clean Professional Header */}
      <div className="space-y-1.5 pb-3 border-b border-slate-200/80">
        <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
          {title}
        </h1>
        <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-3xl">
          {subtitle}
        </p>
      </div>

      {/* 3. Search & Multi-Level Filter Panel */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        {/* Top Row: Search Input + Sorting */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Real-time Bilingual Search Input */}
          <div className="relative w-full md:flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="পদ, প্রতিষ্ঠান, জেলা বা শিক্ষাগত যোগ্যতা দিয়ে খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600 transition-all placeholder:text-slate-400 font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs p-1"
                title="সার্চ মুছুন"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort By CustomSelect */}
          <div className="flex items-center gap-2 w-full md:w-64 justify-end">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap hidden sm:inline">সর্টিং:</span>
            <div className="w-full">
              <CustomSelect
                value={sortBy}
                onChange={(val) => setSortBy(val as any)}
                options={[
                  { value: 'deadline', label: 'আবেদনের শেষ সময় (নিকটবর্তী)' },
                  { value: 'recent', label: 'সর্বশেষ প্রকাশিত' },
                  { value: 'posts', label: 'সর্বোচ্চ পদসংখ্যা' },
                ]}
                buttonClassName="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-semibold text-slate-700"
              />
            </div>
          </div>
        </div>

        {/* Multi-Level Filter Controls (Category, Grade, District, Salary) */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isNonGovtPage ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-2.5 pt-3 border-t border-slate-100 text-xs`}>
          {/* 1. Category */}
          <div>
            <label className="text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Briefcase className="w-3 h-3 text-emerald-600" />
              <span>ক্যাটাগরি</span>
            </label>
            <CustomSelect
              value={selectedCategory}
              onChange={(val) => setSelectedCategory(val)}
              options={[
                { value: 'all', label: filterType === 'govt' ? 'সকল সরকারি ক্যাটাগরি' : isNonGovtPage ? 'সকল বেসরকারি ক্যাটাগরি' : 'সকল ক্যাটাগরি' },
                ...dynamicCategoryOptions,
              ]}
              buttonClassName="h-9 rounded-xl bg-slate-50 border-slate-200 text-xs font-semibold text-slate-700"
            />
          </div>

          {/* 2. Grade (Govt / General only — not applicable to non-govt jobs) */}
          {!isNonGovtPage && (
            <div>
              <label className="text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                <Award className="w-3 h-3 text-emerald-600" />
                <span>{filterType === 'govt' ? 'সরকারি বেতন স্কেল গ্রেড' : 'বেতন স্কেল গ্রেড'}</span>
              </label>
              <CustomSelect
                value={selectedGrade}
                onChange={(val) => setSelectedGrade(val)}
                options={
                  filterType === 'govt'
                    ? [
                        { value: 'all', label: 'সকল সরকারি গ্রেড' },
                        { value: '৯ম গ্রেড', label: '৯ম গ্রেড (১ম শ্রেণি)' },
                        { value: '১০ম গ্রেড', label: '১০ম গ্রেড (২য় শ্রেণি)' },
                        { value: '১১তম - ১৬তম', label: '১১তম - ১৬তম গ্রেড (৩য় শ্রেণি)' },
                        { value: '১৭তম - ২০তম', label: '১৭তম - ২০তম গ্রেড (৪র্থ শ্রেণি)' },
                      ]
                    : [
                        { value: 'all', label: 'সকল গ্রেড' },
                        { value: '৯ম গ্রেড', label: '৯ম গ্রেড (১ম শ্রেণি)' },
                        { value: '১০ম গ্রেড', label: '১০ম গ্রেড (২য় শ্রেণি)' },
                        { value: '১১তম - ১৬তম', label: '১১তম - ১৬তম গ্রেড' },
                        { value: '১৭তম - ২০তম', label: '১৭তম - ২০তম গ্রেড' },
                      ]
                }
                buttonClassName="h-9 rounded-xl bg-slate-50 border-slate-200 text-xs font-semibold text-slate-700"
              />
            </div>
          )}

          {/* 3. District */}
          <div>
            <label className="text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-600" />
              <span>কর্মস্থল / জেলা</span>
            </label>
            <CustomSelect
              value={selectedDistrict}
              onChange={(val) => setSelectedDistrict(val)}
              options={[
                { value: 'all', label: filterType === 'govt' ? 'সকল জেলা (জাতীয় ও কোটা)' : 'সকল জেলা' },
                ...getAllDistrictsList().map((d) => ({ value: d.bn, label: d.bn })),
              ]}
              buttonClassName="h-9 rounded-xl bg-slate-50 border-slate-200 text-xs font-semibold text-slate-700"
            />
          </div>

          {/* 4. Salary */}
          <div>
            <label className="text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Banknote className="w-3 h-3 text-emerald-600" />
              <span>{filterType === 'govt' ? 'সরকারি বেতন পরিসীমা' : 'বেতন পরিসীমা'}</span>
            </label>
            <CustomSelect
              value={selectedSalary}
              onChange={(val) => setSelectedSalary(val)}
              options={
                filterType === 'govt'
                  ? [
                      { value: 'all', label: 'সকল সরকারি বেতন স্কেল' },
                      { value: 'govt_9_10', label: '১৬,০০০ – ৫৩,০৬০ টাকা (৯ম–১০ম গ্রেড)' },
                      { value: 'govt_11_16', label: '৯,৩০০ – ৩০,২৩০ টাকা (১১তম–১৬তম গ্রেড)' },
                      { value: 'govt_17_20', label: '৮,২৫০ – ২০,০১০ টাকা (১৭তম–২০তম গ্রেড)' },
                      { value: 'above_35k', label: '৩৫,০০০ টাকার উপরে' },
                    ]
                  : [
                      { value: 'all', label: isNonGovtPage ? 'সকল বেতন পরিসীমা' : 'সকল বেতন স্কেল' },
                      { value: 'under_25k', label: '২৫,০০০ টাকার নিচে' },
                      { value: '25k_50k', label: '২৫,০০০ - ৫০,০০০ টাকা' },
                      { value: 'above_35k', label: '৩৫,০০০ টাকার উপরে' },
                    ]
              }
              buttonClassName="h-9 rounded-xl bg-slate-50 border-slate-200 text-xs font-semibold text-slate-700"
            />
          </div>
        </div>

        {/* Active Filters Pill Bar & One-Click Reset */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-xs animate-in fade-in duration-150">
            <div className="flex flex-wrap items-center gap-1.5 text-slate-600">
              <span className="font-bold text-slate-700">সক্রিয় ফিল্টার:</span>
              {selectedCategory !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-medium text-[11px]">
                  ক্যাটাগরি: {
                    selectedCategory === 'govt' ? 'সরকারি চাকরি' :
                    selectedCategory === 'company' ? 'কোম্পানি ও স্বায়ত্তশাসিত' :
                    selectedCategory === 'defense' ? 'প্রতিরক্ষা ও পুলিশ' :
                    selectedCategory === 'bank' ? 'ব্যাংক ও আর্থিক' :
                    selectedCategory === 'health' ? 'স্বাস্থ্য ও চিকিৎসা' :
                    selectedCategory === 'engineer' ? 'প্রকৌশল' :
                    selectedCategory === 'teacher' ? 'শিক্ষক নিয়োগ' :
                    selectedCategory === 'railway' ? 'বাংলাদেশ রেলওয়ে' :
                    selectedCategory === 'ngo' ? 'এনজিও' : selectedCategory
                  }
                  <button onClick={() => setSelectedCategory('all')} className="hover:text-rose-600 font-bold ml-0.5">×</button>
                </span>
              )}
              {selectedGrade !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-medium text-[11px]">
                  {selectedGrade}
                  <button onClick={() => setSelectedGrade('all')} className="hover:text-rose-600 font-bold ml-0.5">×</button>
                </span>
              )}
              {selectedDistrict !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-medium text-[11px]">
                  জেলা: {selectedDistrict}
                  <button onClick={() => setSelectedDistrict('all')} className="hover:text-rose-600 font-bold ml-0.5">×</button>
                </span>
              )}
              {selectedSalary !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-medium text-[11px]">
                  বেতন: {selectedSalary === 'under_25k' ? '<২৫k' : selectedSalary === '25k_50k' ? '২৫k-৫০k' : '>৩৫k'}
                  <button onClick={() => setSelectedSalary('all')} className="hover:text-rose-600 font-bold ml-0.5">×</button>
                </span>
              )}
              {searchQuery.trim() !== '' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-medium text-[11px]">
                  অনুসন্ধান: &quot;{searchQuery}&quot;
                  <button onClick={() => setSearchQuery('')} className="hover:text-rose-600 font-bold ml-0.5">×</button>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleResetAllFilters}
              className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg font-bold transition-colors inline-flex items-center gap-1 cursor-pointer text-[11px]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>সকল ফিল্টার রিসেট</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. Active Results Counter */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1 font-semibold">
        {isLoading && jobs.length === 0 ? (
          <span className="inline-flex items-center gap-2 text-slate-400">
            <span className="h-3 w-3 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
            বিজ্ঞপ্তি লোড হচ্ছে...
          </span>
        ) : (
          <span>
            মোট <strong className="text-emerald-700">{toBn(filteredJobs.length)}</strong> টি বিজ্ঞপ্তি পাওয়া গেছে
          </span>
        )}
        {!isLoading && filteredJobs.length > 0 && (
          <span>
            পৃষ্ঠা {toBn(currentPage)} / {toBn(totalPages || 1)}
          </span>
        )}
      </div>

      {/* 5. Job Cards Grid */}
      {isLoading && jobs.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex gap-2">
                <div className="h-6 w-24 bg-slate-200 rounded-md" />
                <div className="h-6 w-16 bg-slate-200 rounded-md" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-3/4 bg-slate-200 rounded" />
                <div className="h-6 w-full bg-slate-200 rounded" />
              </div>
              <div className="h-16 bg-slate-100 rounded-xl" />
              <div className="flex gap-2 pt-2">
                <div className="h-10 flex-1 bg-slate-200 rounded-xl" />
                <div className="h-10 flex-1 bg-slate-200 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : fetchError && jobs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-rose-200 p-12 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900">বিজ্ঞপ্তি লোড করা সম্ভব হয়নি</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{fetchError}</p>
          </div>
          <button
            onClick={() => fetchCanonicalJobs()}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>পুনরায় চেষ্টা করুন</span>
          </button>
        </div>
      ) : paginatedJobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : filterType === 'internship' ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
            <Briefcase className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-lg font-bold text-slate-900">বর্তমানে কোনো সক্রিয় পেইড ইন্টার্নশিপ নোটিশ নেই</h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              বাংলাদেশ ব্যাংক, বাণিজ্যিক ব্যাংক, জাতিসংঘ ও বহুজাতিক কর্পোরেট প্রতিষ্ঠানগুলো সাধারণত বিশ্ববিদ্যালয় সেমিস্টার শেষে (জানুয়ারি-মার্চ এবং জুলাই-সেপ্টেম্বর) ইন্টার্নশিপ আহ্বান করে থাকে। নতুন সার্কুলার আসা মাত্রই এখানে হালনাগাদ করা হবে।
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/fresher-jobs"
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs"
            >
              ফ্রেশার চাকরি দেখুন
            </Link>
            <Link
              href="/jobs/bachelor-degree"
              className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition-all"
            >
              স্নাতক পাসের সার্কুলার
            </Link>
          </div>
        </div>
      ) : filterType === 'part-time' ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-600 border border-teal-200 flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-lg font-bold text-slate-900">বর্তমানে কোনো খণ্ডকালীন সার্কুলার সক্রিয় নেই</h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              সরকারি ও স্বায়ত্তশাসিত সকল নিয়োগ মূলত স্থায়ী ও পূর্ণকালীন (Full-time) স্কেলের হয়ে থাকে। শিক্ষার্থীদের সুবিধাজনক শিফটের পার্ট-টাইম বা খণ্ডকালীন চাকরি আসা মাত্রই এখানে দেখতে পাবেন।
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/jobs/ssc-pass"
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs"
            >
              এসএসসি পাস চাকরি
            </Link>
            <Link
              href="/jobs/hsc-pass"
              className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition-all"
            >
              এইচএসসি পাস চাকরি
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-10 sm:p-12 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-inner">
            <Briefcase className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-lg font-bold text-slate-900">
              {searchQuery || selectedCategory !== 'all' || selectedGrade !== 'all' || selectedDistrict !== 'all' || selectedSalary !== 'all'
                ? 'কোনো বিজ্ঞপ্তি পাওয়া যায়নি'
                : 'এই সেক্টরে এই মুহূর্তে কোনো সক্রিয় বিজ্ঞপ্তি নেই'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              {searchQuery || selectedCategory !== 'all' || selectedGrade !== 'all' || selectedDistrict !== 'all' || selectedSalary !== 'all'
                ? 'আপনার নির্বাচিত ফিল্টার বা সার্চ কোয়েরির সাথে কোনো বিজ্ঞপ্তির মিল পাওয়া যায়নি। ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।'
                : 'এই ক্যাটাগরিতে নতুন সার্কুলার প্রকাশ হওয়া মাত্রই তাৎক্ষণিকভাবে এখানে স্বয়ংক্রিয়ভাবে তালিকাভুক্ত হবে। অন্যান্য সেক্টর বা সকল চাকরির তালিকা ঘুরে দেখতে পারেন।'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {searchQuery || selectedCategory !== 'all' || selectedGrade !== 'all' || selectedDistrict !== 'all' || selectedSalary !== 'all' ? (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm"
              >
                ফিল্টার রিসেট করুন
              </button>
            ) : (
              <>
                <Link
                  href="/job-categories"
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  সকল ক্যাটাগরি
                </Link>
                <Link
                  href="/jobs"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
                >
                  চলমান সকল চাকরি
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* 6. Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          {Array.from({ length: totalPages }, (_, index) => index + 1).filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1).map((pageNumber, index, pages) => (
            <React.Fragment key={pageNumber}>
            {index > 0 && pageNumber - pages[index - 1] > 1 && <span aria-hidden="true" className="text-slate-400">…</span>}
            <button
              onClick={() => setCurrentPage(pageNumber)}
              aria-label={'পৃষ্ঠা ' + toBn(pageNumber)}
              aria-current={currentPage === pageNumber ? 'page' : undefined}
              className={`w-9 h-9 rounded-xl text-xs font-bold transition-colors ${
                currentPage === pageNumber
                  ? 'bg-emerald-700 text-white shadow-md shadow-emerald-800/20'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {toBn(pageNumber)}
            </button>
            </React.Fragment>
          ))}

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 7. SEO Educational Content & Preparation Tips */}
      {seoTextContent && (
        <div className="bg-slate-50/80 rounded-3xl p-6 sm:p-8 border border-slate-200/90 space-y-5 text-slate-700">
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-700" />
              <span>{seoTextContent.heading}</span>
            </h2>
            <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {seoTextContent.paragraphs.map((para, idx) => (
                <p key={idx}>{para.replace(/^"|"$/g, '')}</p>
              ))}
            </div>
          </div>

          {seoTextContent.tips && seoTextContent.tips.length > 0 && (
            <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm space-y-2.5">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>সফল আবেদনের গুরুত্বপূর্ণ টিপস</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {seoTextContent.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

export default function JobListingView(props: JobListingViewProps) {
  return (
    <Suspense fallback={
      <div className="w-full px-4 sm:px-6 lg:px-0 py-20 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-slate-500 text-xs font-medium">চাকরির তালিকা প্রস্তুত হচ্ছে...</p>
      </div>
    }>
      <JobListingViewContent {...props} />
    </Suspense>
  );
}
