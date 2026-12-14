'use client';


import { showAlert, showConfirm, showPrompt } from '@/lib/sweetalert';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  Plus,
  Trash2,
  Wallet,
  Users, 
  UserCheck, 
  Shield, 
  Search, 
  Filter, 
  Download, 
  Copy, 
  Check, 
  X, 
  ExternalLink, 
  Edit3, 
  Eye, 
  Lock, 
  KeyRound, 
  Send, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  Award, 
  GraduationCap, 
  FileText, 
  FileBox, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  RefreshCw, 
  Sliders, 
  Building, 
  ShieldAlert,
  ShieldCheck,
  ArrowUpRight,
  Printer,
  LogIn,
  Lightbulb
} from 'lucide-react';
import { CandidateProfile, ApplicationRequest, CandidateDocument } from '@/types';
import { BD_DIVISIONS_EN } from '@/constants';
import { getAdminHeaders, fetchAdmin } from '@/lib/axios';
import { CustomSelect } from '@/components/ui/Select';
import { toBanglaNumber } from '@/components/admin_components/dashboard/AdminDashboardOverview';

interface CandidateManagementHubProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  candidates?: any[];
  applications?: any[];
  jobs?: any[];
  onRefreshCandidates?: () => void;
}

type CandidateSubTab = 'candidate-directory' | 'candidate-details' | 'account-status' | 'eligibility-rules';

export default function CandidateManagementHub({
  activeTab = 'candidate-directory',
  onTabChange,
  candidates = [],
  applications = [],
  jobs = [],
  onRefreshCandidates
}: CandidateManagementHubProps) {
  // Sync tab with parent
  const [currentSubTab, setCurrentSubTab] = useState<CandidateSubTab>(
    activeTab === 'candidate-details' ? 'candidate-details' :
    activeTab === 'account-status' ? 'account-status' :
    activeTab === 'eligibility-rules' ? 'eligibility-rules' : 'candidate-directory'
  );

  React.useEffect(() => {
    if (activeTab === 'candidate-directory' || activeTab === 'candidate-details' || activeTab === 'account-status' || activeTab === 'eligibility-rules') {
      setCurrentSubTab(activeTab as CandidateSubTab);
    }
  }, [activeTab]);

  const handleSubTabSwitch = (tab: CandidateSubTab) => {
    setCurrentSubTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  // Live Eligibility Simulator States
  const [simCandidateId, setSimCandidateId] = useState<string>('');
  const [simJobId, setSimJobId] = useState<string>('');
  const [simResult, setSimResult] = useState<any | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Directory Filters & Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [quotaFilter, setQuotaFilter] = useState('all');
  const [educationFilter, setEducationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selected candidate for Details view
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(
    candidates.length > 0 ? candidates[0].id : ''
  );

  // Cache of full fetched candidate details & documents
  const [loadedCandidateDetails, setLoadedCandidateDetails] = useState<Record<string, any>>({});
  const [loadedCandidateDocs, setLoadedCandidateDocs] = useState<Record<string, CandidateDocument[]>>({});
  const [verifyingDocId, setVerifyingDocId] = useState<string | null>(null);

  // Selected candidate object merged with full detail record when loaded
  const baseCandidate = useMemo(() => {
    return candidates.find(c => c.id === selectedCandidateId) || candidates[0] || null;
  }, [candidates, selectedCandidateId]);

  const currentCandidate = useMemo(() => {
    if (!baseCandidate) return null;
    const detailed = loadedCandidateDetails[baseCandidate.id];
    return detailed ? { ...baseCandidate, ...detailed } : baseCandidate;
  }, [baseCandidate, loadedCandidateDetails]);

  // Teletalk quick copier modal
  const [quickCopierCandidate, setQuickCopierCandidate] = useState<any | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Direct SMS modal
  const [smsCandidate, setSmsCandidate] = useState<any | null>(null);
  const [smsMessage, setSmsMessage] = useState('');
  const [isSendingSms, setIsSendingSms] = useState(false);
  const [smsSuccessToast, setSmsSuccessToast] = useState<string | null>(null);

  // Password reset state
  const [resetSuccessModal, setResetSuccessModal] = useState<{ candidateName: string; tempPass: string } | null>(null);
  const [isResettingPass, setIsResettingPass] = useState(false);

  // Verification & Status Action state
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Create Candidate Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    nameBn: '',
    phone: '',
    email: '',
    password: '',
    gender: 'male',
    dateOfBirth: '2000-01-01',
    nid: '',
    district: 'ঢাকা',
    division: 'Dhaka',
    educationLevel: 'স্নাতক / ডিগ্রি',
    quota: 'none',
    walletBalance: 0,
    accountStatus: 'active'
  });
  const [isCreatingCandidate, setIsCreatingCandidate] = useState(false);
  const [createCandidateError, setCreateCandidateError] = useState<string | null>(null);

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateCandidateError(null);
    if (!createForm.name.trim()) {
      setCreateCandidateError('প্রার্থীর পূর্ণ নাম আবশ্যক');
      return;
    }
    const cleanPhone = createForm.phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 11) {
      setCreateCandidateError('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন');
      return;
    }
    setIsCreatingCandidate(true);
    try {
      const res = await fetch('/api/admin/candidates', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify(createForm)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'নতুন প্রার্থী তৈরি করতে ব্যর্থ হয়েছে');
      }
      setIsCreateModalOpen(false);
      setActionFeedback(`নতুন প্রার্থী "${data.candidate.name}" সফলভাবে তৈরি হয়েছে!`);
      setTimeout(() => setActionFeedback(null), 4000);
      if (onRefreshCandidates) onRefreshCandidates();
    } catch (err: any) {
      setCreateCandidateError(err.message || 'সার্ভার এরর');
    } finally {
      setIsCreatingCandidate(false);
    }
  };

  const handleDeleteCandidate = async (candidate: any) => {
    if (!await showConfirm(`সতর্কবার্তা: আপনি কি নিশ্চিত যে প্রার্থী "${candidate.name}" (${candidate.phone}) সম্পূর্ণ মুছে ফেলতে চান?\n\nএর সাথে তার সমস্ত আবেদন ও ডকুমেন্টস মুছে যাবে!`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/candidates/${candidate.id}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'প্রার্থী মুছে ফেলা সম্ভব হয়নি');
      }
      setActionFeedback(`প্রার্থী "${candidate.name}" সফলভাবে মুছে ফেলা হয়েছে!`);
      setTimeout(() => setActionFeedback(null), 3500);
      if (onRefreshCandidates) onRefreshCandidates();
    } catch (err: any) {
      showAlert(err.message || 'অ্যাকশন ব্যর্থ হয়েছে');
    }
  };

  const handleQuickAdjustWallet = async (candidate: any) => {
    const current = Number(candidate.walletBalance) || 0;
    const amountStr = await showPrompt(`প্রার্থী "${candidate.name}" এর ওয়ালেটে কত টাকা যোগ বা বিয়োগ করতে চান?\nবর্তমান ব্যালেন্স: ৳${current}\n(যেমন: 200 যোগ করতে 200, অথবা 50 বিয়োগ করতে -50 লিখুন)`, '100');
    if (!amountStr) return;
    const delta = Number(amountStr);
    if (isNaN(delta) || delta === 0) {
      showAlert('অনুগ্রহ করে সঠিক সংখ্যা লিখুন');
      return;
    }
    const newBalance = Math.max(0, current + delta);
    try {
      const res = await fetch(`/api/admin/candidates/${candidate.id}`, {
        method: 'PATCH',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify({ walletBalance: newBalance, reason: `অ্যাডমিন ওয়ালেট এডজাস্টমেন্ট (${delta >= 0 ? '+' : ''}${delta} ৳)` })
      });
      if (res.ok) {
        candidate.walletBalance = newBalance;
        setActionFeedback(`"${candidate.name}" এর ওয়ালেট ব্যালেন্স সফলভাবে আপডেট হয়েছে: ৳${newBalance}`);
        setTimeout(() => setActionFeedback(null), 3500);
        if (onRefreshCandidates) onRefreshCandidates();
      }
    } catch {
      showAlert('ওয়ালেট ব্যালেন্স আপডেট ব্যর্থ হয়েছে');
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Filtered Candidates
  const filteredCandidates = useMemo(() => {
    const DISTRICT_ALIASES: Record<string, string[]> = {
      'ঢাকা': ['ঢাকা', 'dhaka'],
      'চট্টগ্রাম': ['চট্টগ্রাম', 'chattogram', 'chittagong'],
      'সিলেট': ['সিলেট', 'sylhet'],
      'রাজশাহী': ['রাজশাহী', 'rajshahi'],
      'খুলনা': ['খুলনা', 'khulna'],
      'বরিশাল': ['বরিশাল', 'barishal', 'barisal'],
      'রংপুর': ['রংপুর', 'rangpur'],
      'ময়মনসিংহ': ['ময়মনসিংহ', 'ময়মনসিংহ', 'mymensingh'],
      'কুমিল্লা': ['কুমিল্লা', 'cumilla', 'comilla']
    };
    const EDU_ALIASES: Record<string, string[]> = {
      'মাস্টার্স': ['মাস্টার্স', 'স্নাতকোত্তর', 'master', 'msc', 'mba', 'ma', 'mss'],
      'স্নাতক': ['স্নাতক', 'অনার্স', 'ডিগ্রি', 'bachelor', 'honours', 'hons', 'bsc', 'bba', 'ba', 'bss', 'degree'],
      'HSC': ['hsc', 'এইচএসসি', 'আলিম', 'alim'],
      'SSC': ['ssc', 'এসএসসি', 'দাখিল', 'dakhil']
    };

    return candidates.filter(c => {
      const q = searchTerm.trim().toLowerCase();
      const qClean = q.replace(/^@+/, '');
      const matchesSearch = 
        !qClean ||
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.nameBn && c.nameBn.includes(searchTerm.trim())) ||
        (c.phone && c.phone.includes(qClean)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.nid && c.nid.includes(qClean)) ||
        (c.username && c.username.toLowerCase().includes(qClean)) ||
        (c.district && c.district.toLowerCase().includes(q));

      const distLower = String(c.district || '').toLowerCase();
      const distTerms = DISTRICT_ALIASES[districtFilter] || [districtFilter.toLowerCase()];
      const matchesDistrict = districtFilter === 'all' || distTerms.some(t => distLower.includes(t));

      const normQuota = c.quota === 'ethnic_minority' ? 'tribal' : (c.quota || 'none');
      const matchesQuota = quotaFilter === 'all' || 
        normQuota === quotaFilter ||
        (quotaFilter === 'tribal' && c.quota === 'ethnic_minority') ||
        (quotaFilter === 'none' && (!c.quota || c.quota === 'none'));

      const eduTerms = EDU_ALIASES[educationFilter] || [educationFilter.toLowerCase()];
      const matchesEdu = educationFilter === 'all' || 
        (c.education && Array.isArray(c.education) && c.education.some((e: any) => {
          const text = `${e.level || ''} ${e.degree || ''}`.toLowerCase();
          return eduTerms.some(t => text.includes(t));
        }));

      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'verified' && c.isVerified) ||
        (statusFilter === 'active' && c.accountStatus !== 'suspended' && c.accountStatus !== 'banned') ||
        (statusFilter === 'suspended' && c.accountStatus === 'suspended');

      return matchesSearch && matchesDistrict && matchesQuota && matchesEdu && matchesStatus;
    });
  }, [candidates, searchTerm, districtFilter, quotaFilter, educationFilter, statusFilter]);

  // Export filtered candidates to CSV
  const handleExportCsv = () => {
    const headers = ['ID', 'Name (EN)', 'Name (BN)', 'Phone', 'Email', 'District', 'NID', 'Quota', 'Wallet (BDT)', 'Status'];
    const rows = filteredCandidates.map(c => [
      c.id,
      `"${c.name || ''}"`,
      `"${c.nameBn || ''}"`,
      `"${c.phone || ''}"`,
      `"${c.email || ''}"`,
      `"${c.district || 'ঢাকা'}"`,
      `"${c.nid || ''}"`,
      `"${c.quota || 'none'}"`,
      c.walletBalance || 0,
      c.accountStatus || 'active'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `chakrisheba_candidates_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Toggle Verification Badge
  const handleToggleVerification = async (candidate: any) => {
    const nextStatus = !candidate.isVerified;
    try {
      const res = await fetchAdmin(`/api/admin/candidates/${candidate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isVerified: nextStatus, isEmailVerified: nextStatus, reason: `ভেরিফিকেশন স্ট্যাটাস পরিবর্তন: ${nextStatus ? 'অনুমোদিত' : 'প্রত্যাহার'}` })
      });
      if (res.ok) {
        setActionFeedback(`${candidate.name} এর ভেরিফিকেশন ও ইমেইল স্ট্যাটাস সফলভাবে ${nextStatus ? 'অনুমোদিত' : 'প্রত্যাহার'} হয়েছে!`);
        setLoadedCandidateDetails(prev => ({
          ...prev,
          [candidate.id]: { ...(prev[candidate.id] || {}), isVerified: nextStatus, isEmailVerified: nextStatus }
        }));
        setTimeout(() => setActionFeedback(null), 3500);
        if (onRefreshCandidates) onRefreshCandidates();
      }
    } catch {
      showAlert('স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।');
    }
  };

  // Toggle Account Suspension
  const handleToggleSuspension = async (candidate: any) => {
    const isCurrentlySuspended = String(candidate.accountStatus || candidate.status || '').toUpperCase() === 'SUSPENDED';
    const nextStatus = isCurrentlySuspended ? 'ACTIVE' : 'SUSPENDED';
    if (!await showConfirm(`আপনি কি নিশ্চিত যে ${candidate.name} এর অ্যাকাউন্ট ${isCurrentlySuspended ? 'পুনরায় সক্রিয়' : 'সাময়িক স্থগিত (Suspend)'} করতে চান?`)) return;

    try {
      const res = await fetchAdmin(`/api/admin/candidates/${candidate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, reason: `অ্যাডমিন মডারেশন: ${nextStatus}` })
      });
      if (res.ok) {
        setLoadedCandidateDetails(prev => ({
          ...prev,
          [candidate.id]: { ...(prev[candidate.id] || {}), accountStatus: nextStatus.toLowerCase(), status: nextStatus }
        }));
        setActionFeedback(`${candidate.name} এর অ্যাকাউন্ট সফলভাবে ${nextStatus === 'ACTIVE' ? 'সক্রিয়' : 'স্থগিত'} করা হয়েছে!`);
        setTimeout(() => setActionFeedback(null), 3500);
        if (onRefreshCandidates) onRefreshCandidates();
      } else {
        const errData = await res.json().catch(() => ({}));
        showAlert(errData.message || errData.error || 'স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।');
      }
    } catch {
      showAlert('অ্যাকশন ব্যর্থ হয়েছে।');
    }
  };

  // Generate Temporary Password
  const handleGenerateTempPassword = async (candidate: any) => {
    const tempPass = 'CS' + Math.floor(100000 + Math.random() * 900000);
    if (!await showConfirm(`${candidate.name} এর জন্য একটি নতুন অস্থায়ী পাসওয়ার্ড (${tempPass}) সেট করতে চান?`)) return;

    setIsResettingPass(true);
    try {
      const res = await fetchAdmin(`/api/admin/candidates/${candidate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ newPassword: tempPass, reason: 'অ্যাডমিন পাসওয়ার্ড রিসেট' })
      });
      if (res.ok) {
        setResetSuccessModal({ candidateName: candidate.name, tempPass });
      }
    } catch {
      showAlert('পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।');
    } finally {
      setIsResettingPass(false);
    }
  };

  // Send Direct SMS / Notice
  const handleSendDirectSms = async () => {
    if (!smsCandidate || !smsMessage.trim()) return;
    setIsSendingSms(true);
    try {
      const res = await fetchAdmin('/api/admin/notifications/send', {
        method: 'POST',
        body: JSON.stringify({
          title: 'অ্যাডমিন জরুরি নোটিশ',
          message: smsMessage.trim(),
          channel: smsCandidate.phone ? 'sms' : 'in_app',
          candidateId: smsCandidate.id
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'বার্তা পাঠানো যায়নি');
      }
      setSmsSuccessToast(`সফলভাবে ${smsCandidate.phone || smsCandidate.name} বরাবর বার্তা প্রেরিত হয়েছে!`);
      setTimeout(() => {
        setSmsSuccessToast(null);
        setSmsCandidate(null);
        setSmsMessage('');
      }, 2200);
    } catch (err: any) {
      showAlert(err.message || 'বার্তা পাঠাতে সমস্যা হয়েছে');
    } finally {
      setIsSendingSms(false);
    }
  };

  // Candidate applications for the 360 inspector
  const candidateApps: any[] = useMemo(() => {
    if (!currentCandidate) return [];
    const detailedApps = Array.isArray((currentCandidate as any).applications)
      ? (currentCandidate as any).applications
      : [];
    const filteredGlobal = applications.filter(
      (a) => a.candidateId === currentCandidate.id || (currentCandidate.phone && a.candidatePhone === currentCandidate.phone)
    );
    return detailedApps.length > filteredGlobal.length ? detailedApps : filteredGlobal;
  }, [applications, currentCandidate]);

  const fetchCandidateDetail = async (candId: string, force = false) => {
    if (!candId) return;
    if (!force && loadedCandidateDetails[candId]) return;
    try {
      const res = await fetchAdmin(`/api/admin/candidates/${candId}`);
      if (!res.ok) return;
      const d = await res.json();
      const cand = d?.candidate || d?.data;
      if (cand) {
        setLoadedCandidateDetails(prev => ({ ...prev, [candId]: cand }));
        const docs = Array.isArray(cand.documents) ? cand.documents : Array.isArray(d?.documents) ? d.documents : [];
        setLoadedCandidateDocs(prev => ({ ...prev, [candId]: docs }));
      } else if (Array.isArray(d?.documents)) {
        setLoadedCandidateDocs(prev => ({ ...prev, [candId]: d.documents }));
      }
    } catch {
      // Ignore transient network errors
    }
  };

  useEffect(() => {
    if (baseCandidate?.id) {
      fetchCandidateDetail(baseCandidate.id);
    }
  }, [baseCandidate?.id]);

  // Candidate documents for the 360 inspector
  const candidateDocs: CandidateDocument[] = useMemo(() => {
    if (!currentCandidate) return [];
    return loadedCandidateDocs[currentCandidate.id] || currentCandidate.documents || [];
  }, [currentCandidate, loadedCandidateDocs]);

  const handleVerifyCandidateDocument = async (
    docId: string,
    targetStatus: 'verified' | 'rejected'
  ) => {
    if (!currentCandidate || !docId) return;
    setVerifyingDocId(docId);
    try {
      const remarks =
        targetStatus === 'verified'
          ? 'অ্যাডমিন কর্তৃক যাচাই ও অনুমোদন সম্পন্ন হয়েছে।'
          : 'ডকুমেন্ট/ছবিটি অস্পষ্ট বা নীতিমালার সাথে সামঞ্জস্যপূর্ণ নয়। অনুগ্রহ করে পুনরায় আপলোড করুন।';
      const res = await fetchAdmin('/api/admin/certificates/verify', {
        method: 'POST',
        body: JSON.stringify({
          id: docId,
          recordId: docId,
          itemType: 'document',
          status: targetStatus,
          remarks
        })
      });
      if (res.ok) {
        setLoadedCandidateDocs(prev => ({
          ...prev,
          [currentCandidate.id]: (prev[currentCandidate.id] || candidateDocs).map((doc: any) =>
            doc.id === docId
              ? {
                  ...doc,
                  isVerified: targetStatus === 'verified',
                  verificationStatus: targetStatus,
                  verificationRemarks: remarks
                }
              : doc
          )
        }));
      } else {
        const errData = await res.json().catch(() => ({}));
        showAlert(errData?.message || errData?.error || 'ডকুমেন্ট ভেরিফিকেশন আপডেট করা যায়নি।');
      }
    } catch (err: any) {
      showAlert(err?.message || 'নেটওয়ার্ক ত্রুটি');
    } finally {
      setVerifyingDocId(null);
    }
  };

  // Handle 1-Click Candidate Impersonation
  const handleImpersonateCandidate = async (candidateId: string) => {
    try {
      const res = await fetch('/api/admin/impersonate', {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({ candidateId })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'ইমপারসোনেশন ব্যর্থ হয়েছে');
      }
      window.location.href = data.redirectUrl || '/dashboard';
    } catch (err: any) {
      showAlert(err.message || 'ইমপারসোনেশন ব্যর্থ হয়েছে');
    }
  };

  return (
    <div className="w-full space-y-6">
      {actionFeedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 1: CANDIDATE DIRECTORY (With Full Search & 4-Tier Filters)
         ========================================================================= */}
      {currentSubTab === 'candidate-directory' && (
        <div className="space-y-6 animate-fluid-tab">
          {/* Top 4 KPI Metrics (Unified Executive Style) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {/* Card 1: Total */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">মোট নিবন্ধিত প্রার্থী</span>
                <span className="text-slate-400">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {toBanglaNumber(candidates.length)} জন
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">ডাটাবেজে সংরক্ষিত</span>
            </div>

            {/* Card 2: Verified */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">যাচাইকৃত চাকরিপ্রার্থী</span>
                <span className="text-slate-400">
                  <UserCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {toBanglaNumber(candidates.filter(c => c.isVerified).length)} জন
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">এনআইডি ও সনদ যাচাইকৃত</span>
            </div>

            {/* Card 3: Quota */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">কোটা সুবিধাভোগী</span>
                <span className="text-slate-400">
                  <Award className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {toBanglaNumber(candidates.filter(c => c.quota && c.quota !== 'none').length)} জন
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">মুক্তিযোদ্ধা ও বিশেষ কোটা</span>
            </div>

            {/* Card 4: Active Accounts */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">সক্রিয় অ্যাকাউন্ট</span>
                <span className="text-slate-400">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {toBanglaNumber(candidates.filter(c => c.accountStatus !== 'suspended' && c.accountStatus !== 'banned').length)} জন
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">চলমান ও কার্যকর প্রোফাইল</span>
            </div>
          </div>

          {/* Search, Filters & Action Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex-1 max-w-md relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="নাম, মোবাইল, ইউজারনেম, এনআইডি বা জেলা..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>এক্সপোর্ট (CSV)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCreateCandidateError(null);
                    setCreateForm({
                      name: '',
                      nameBn: '',
                      phone: '',
                      email: '',
                      password: '',
                      gender: 'male',
                      dateOfBirth: '2000-01-01',
                      nid: '',
                      district: 'ঢাকা',
                      division: 'Dhaka',
                      educationLevel: 'স্নাতক / ডিগ্রি',
                      quota: 'none',
                      walletBalance: 0,
                      accountStatus: 'active'
                    });
                    setIsCreateModalOpen(true);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন প্রার্থী তৈরি করুন</span>
                </button>
              </div>
            </div>

            {/* 4 Dropdown Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">জেলা ফিল্টার</label>
                <CustomSelect
                  value={districtFilter}
                  onChange={(val: string) => setDistrictFilter(val)}
                  options={[
                    { value: 'all', label: 'সকল জেলা' },
                    { value: 'ঢাকা', label: 'ঢাকা' },
                    { value: 'চট্টগ্রাম', label: 'চট্টগ্রাম' },
                    { value: 'সিলেট', label: 'সিলেট' },
                    { value: 'রাজশাহী', label: 'রাজশাহী' },
                    { value: 'খুলনা', label: 'খুলনা' },
                    { value: 'বরিশাল', label: 'বরিশাল' },
                    { value: 'রংপুর', label: 'রংপুর' },
                    { value: 'ময়মনসিংহ', label: 'ময়মনসিংহ' },
                    { value: 'কুমিল্লা', label: 'কুমিল্লা' }
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">কোটা ফিল্টার</label>
                <CustomSelect
                  value={quotaFilter}
                  onChange={(val: string) => setQuotaFilter(val)}
                  options={[
                    { value: 'all', label: 'সকল কোটা' },
                    { value: 'none', label: 'সাধারণ (কোটা নেই)' },
                    { value: 'freedom_fighter', label: 'মুক্তিযোদ্ধা কোটা' },
                    { value: 'disabled', label: 'প্রতিবন্ধী কোটা' },
                    { value: 'tribal', label: 'ক্ষুদ্র নৃগোষ্ঠী কোটা' },
                    { value: 'ansar', label: 'আনসার ও ভিডিপি কোটা' },
                    { value: 'orphan', label: 'এতিম / নিবাসী কোটা' },
                    { value: 'departmental', label: 'বিভাগীয় প্রার্থী (৩৫ বছর)' }
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">শিক্ষাগত ডিগ্রি</label>
                <CustomSelect
                  value={educationFilter}
                  onChange={(val: string) => setEducationFilter(val)}
                  options={[
                    { value: 'all', label: 'সকল ডিগ্রি' },
                    { value: 'মাস্টার্স', label: 'মাস্টার্স / স্নাতকোত্তর' },
                    { value: 'স্নাতক', label: 'স্নাতক / অনার্স / ডিগ্রি' },
                    { value: 'HSC', label: 'এইচএসসি / আলিম' },
                    { value: 'SSC', label: 'এসএসসি / দাখিল' }
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">ভেরিফিকেশন অবস্থা</label>
                <CustomSelect
                  value={statusFilter}
                  onChange={(val: string) => setStatusFilter(val)}
                  options={[
                    { value: 'all', label: 'সকল প্রার্থী' },
                    { value: 'verified', label: 'ভেরিফাইড ব্যাজপ্রাপ্ত' },
                    { value: 'active', label: 'সক্রিয় অ্যাকাউন্ট' },
                    { value: 'suspended', label: 'সাময়িক স্থগিত (Suspended)' }
                  ]}
                />
              </div>
            </div>

            {/* Mobile & Tablet Card View (< lg) */}
            <div className="lg:hidden space-y-3 pt-2">
              {filteredCandidates.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs font-medium bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  নির্বাচিত ফিল্টারে কোনো প্রার্থী পাওয়া যায়নি।
                </div>
              ) : (
                filteredCandidates.map((c: any) => {
                  const isSuspended = c.accountStatus === 'suspended';
                  const isVerified = c.isVerified;
                  const quotaLabel =
                    c.quota === 'freedom_fighter' ? 'মুক্তিযোদ্ধা কোটা' :
                    c.quota === 'disabled' ? 'প্রতিবন্ধী কোটা' :
                    (c.quota === 'tribal' || c.quota === 'ethnic_minority') ? 'ক্ষুদ্র নৃগোষ্ঠী কোটা' :
                    c.quota === 'ansar' ? 'আনসার ও ভিডিপি কোটা' :
                    c.quota === 'orphan' ? 'এতিম / নিবাসী কোটা' :
                    c.quota === 'departmental' ? 'বিভাগীয় প্রার্থী কোটা' : 'সাধারণ';
                  return (
                    <div key={c.id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center shrink-0">
                            {c.name?.charAt(0) || 'C'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 flex items-center gap-1 truncate">
                              <span className="truncate">{c.name}</span>
                              {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{c.email}</div>
                            <div className="text-[10px] text-slate-400 font-mono truncate">@{c.username || c.id}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isSuspended ? (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800">স্থগিত</span>
                          ) : isVerified ? (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-800">ভেরিফাইড</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700">সক্রিয়</span>
                          )}
                          <Link
                            href={`/admin/candidates/${c.id}`}
                            className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-2xs"
                            title="প্রার্থী সম্পাদনা (Edit Page)"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                        <div>
                          <span className="text-slate-400 block">মোবাইল</span>
                          <span className="font-mono font-bold text-slate-800">{c.phone || 'যুক্ত নেই'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">জেলা</span>
                          <span className="font-bold text-slate-800">{c.district || 'ঢাকা'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">কোটা / ডিগ্রি</span>
                          <span className="font-semibold text-slate-700">{quotaLabel}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">ওয়ালেট</span>
                          <span className="font-mono font-bold text-emerald-700">৳{toBanglaNumber(c.walletBalance || 0)}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                        <Link
                          href={`/admin/candidates/${c.id}`}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>এডিট</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCandidateId(c.id);
                            handleSubTabSwitch('candidate-details');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-colors inline-flex items-center gap-1 border border-emerald-200/60"
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>৩৬০° ভিউ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleImpersonateCandidate(c.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition-colors inline-flex items-center gap-1"
                        >
                          <LogIn className="w-3 h-3" />
                          <span>পোর্টাল</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickCopierCandidate(c)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                          title="টেলিটক ফর্ম-ফিল কুইক কপি"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSmsCandidate(c);
                            setSmsMessage(`চাকরি সেবা: জনাব ${c.name}, আপনার প্রোফাইল সংক্রান্ত জরুরি নোটিশ...`);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                          title="এসএমএস পাঠান"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCandidate(c)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors ml-auto"
                          title="প্রার্থী অ্যাকাউন্ট ডিলিট করুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Candidates Master Table (Desktop >= lg) */}
            <div className="hidden lg:block overflow-x-auto pt-2">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-600 uppercase font-black text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">প্রার্থীর নাম ও যোগাযোগ</th>
                    <th className="py-2.5 px-3">মোবাইল ও ইউজারনেম</th>
                    <th className="py-2.5 px-3">জেলা ও বিভাগ</th>
                    <th className="py-2.5 px-3">জাতীয় পরিচয়পত্র (NID)</th>
                    <th className="py-2.5 px-3">কোটা ও ডিগ্রি</th>
                    <th className="py-2.5 px-3">ওয়ালেট ও মোট ব্যয়</th>
                    <th className="py-2.5 px-3">স্ট্যাটাস</th>
                    <th className="py-2.5 px-3 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400 font-medium">
                        নির্বাচিত ফিল্টারে কোনো প্রার্থী পাওয়া যায়নি।
                      </td>
                    </tr>
                  ) : (
                    filteredCandidates.map((c) => {
                    const isVerified = !!c.isVerified;
                    const isSuspended = c.accountStatus === 'suspended';

                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-emerald-700 text-white font-black flex items-center justify-center text-xs shrink-0 shadow-2xs">
                              {c.name?.slice(0, 2) || 'CS'}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{c.name}</span>
                                {isVerified && (
                                  <span className="text-emerald-700 inline-flex items-center" title="ভেরিফাইড চাকরিপ্রার্থী">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">{c.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-slate-900">
                            {c.phone || <span className="text-slate-400 font-sans font-normal">ফোন যুক্ত নেই</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">@{c.username || c.id}</div>
                        </td>

                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-800">{c.district || 'ঢাকা'}</span>
                          <span className="block text-[10px] text-slate-400">{c.division || 'ঢাকা বিভাগ'}</span>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1 font-mono text-slate-800">
                            <span>{c.nid || 'সংযুক্ত নেই'}</span>
                            {c.nid && (
                              <button
                                type="button"
                                onClick={() => copyToClipboard(c.nid, 'NID')}
                                className="p-0.5 text-slate-400 hover:text-emerald-700"
                                title="NID কপি করুন"
                              >
                                {copiedField === 'NID' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 w-fit">
                              {c.quota === 'freedom_fighter' ? 'মুক্তিযোদ্ধা কোটা' :
                               c.quota === 'disabled' ? 'প্রতিবন্ধী কোটা' :
                               (c.quota === 'tribal' || c.quota === 'ethnic_minority') ? 'ক্ষুদ্র নৃগোষ্ঠী কোটা' :
                               c.quota === 'ansar' ? 'আনসার ও ভিডিপি কোটা' :
                               c.quota === 'orphan' ? 'এতিম / নিবাসী কোটা' :
                               c.quota === 'departmental' ? 'বিভাগীয় প্রার্থী কোটা' : 'সাধারণ'}
                            </span>
                            <span className="text-[10px] text-slate-500 line-clamp-1">
                              {c.education?.[0]?.degree || 'স্নাতক'}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-emerald-700">৳{toBanglaNumber(c.walletBalance || 0)}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            মোট ব্যয়: ৳{toBanglaNumber(c.totalSpent || 0)}
                          </div>
                        </td>

                        <td className="py-2.5 px-3">
                          {isSuspended ? (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800">
                              স্থগিত
                            </span>
                          ) : isVerified ? (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                              <Check className="w-3 h-3" /> ভেরিফাইড
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700">
                              সক্রিয়
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleImpersonateCandidate(c.id)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition-colors flex items-center gap-1"
                              title="প্রার্থী পোর্টালে সরাসরি লগইন করুন"
                            >
                              <LogIn className="w-3 h-3 text-slate-500" />
                              <span>পোর্টাল</span>
                            </button>

                            <Link
                              href={`/admin/candidates/${c.id}`}
                              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white transition-colors inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold"
                              title="প্রার্থী সম্পাদনা পেজে যান"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>এডিট</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCandidateId(c.id);
                                handleSubTabSwitch('candidate-details');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-colors flex items-center gap-1 border border-emerald-200/60"
                              title="৩৬০° প্রোফাইল ও ভল্ট ইন্সপেক্টর"
                            >
                              <UserCheck className="w-3 h-3" />
                              <span>৩৬০° ভিউ</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setQuickCopierCandidate(c)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                              title="টেলিটক ফর্ম-ফিল কুইক কপি"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSmsCandidate(c);
                                setSmsMessage(`চাকরি সেবা: জনাব ${c.name}, আপনার প্রোফাইল সংক্রান্ত জরুরি নোটিশ...`);
                              }}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                              title="এসএমএস পাঠান"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteCandidate(c)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                              title="প্রার্থী অ্যাকাউন্ট ডিলিট করুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 2: CANDIDATE 360° MASTER PROFILE & VAULT INSPECTOR
         ========================================================================= */}
      {currentSubTab === 'candidate-details' && !currentCandidate && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-700 rounded-2xl mx-auto flex items-center justify-center">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">কোনো প্রার্থী নিবন্ধিত নেই</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            বর্তমানে ডাটাবেজে কোনো প্রার্থীর অ্যাকাউন্ট নেই। নতুন প্রার্থী নিবন্ধন করলে এখানে তাদের পূর্ণাঙ্গ ৩৬০° প্রোফাইল ও ডকুমেন্টস প্রদর্শিত হবে।
          </p>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন প্রার্থী তৈরি করুন</span>
          </button>
        </div>
      )}

      {currentSubTab === 'candidate-details' && currentCandidate && (
        <div className="space-y-6 animate-fluid-tab">
          {/* Candidate Selector Switcher Header */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700">নির্বাচিত প্রার্থী পরিবর্তন করুন:</span>
              <div className="w-72">
                <CustomSelect
                  value={selectedCandidateId}
                  onChange={(val: string) => setSelectedCandidateId(val)}
                  options={candidates.map(c => ({
                    value: c.id,
                    label: `${c.name}${c.phone ? ` (${c.phone})` : ''} - ${c.district || 'ঢাকা'}`
                  }))}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/admin/candidates/${currentCandidate.id}`}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors"
                title="প্রার্থীর সমস্ত তথ্য, শিক্ষা, অভিজ্ঞতা, সিকিউরিটি ও স্ট্যাটাস সম্পূর্ণ এডিট করুন"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>সম্পূর্ণ প্রোফাইল সম্পাদনা (Workspace)</span>
              </Link>
              <button
                type="button"
                onClick={() => setQuickCopierCandidate(currentCandidate)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-2xs transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>টেলিটক ফর্ম কপি কনসোল</span>
              </button>

              <button
                type="button"
                onClick={() => handleSubTabSwitch('account-status')}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>মডারেশন কনসোল</span>
              </button>
            </div>
          </div>

          {/* Top Profile Summary Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              {currentCandidate.photoUrl ? (
                <img
                  src={currentCandidate.photoUrl}
                  alt={currentCandidate.name || 'Candidate'}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-md shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-emerald-700 text-white font-black flex items-center justify-center text-xl shadow-md shrink-0">
                  {currentCandidate.name?.slice(0, 2) || 'CS'}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-black text-slate-900">{currentCandidate.name}</h2>
                  <span className="text-xs text-slate-500 font-bold">({currentCandidate.nameBn || currentCandidate.name})</span>
                  {currentCandidate.isVerified ? (
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> ভেরিফাইড চাকরিপ্রার্থী
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600">
                      অযাচাইকৃত
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1 font-mono text-emerald-800 font-bold">
                    <Phone className="w-3 h-3" /> {currentCandidate.phone || 'ফোন যুক্ত নেই'}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {currentCandidate.email}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {currentCandidate.district || 'ঢাকা'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6 shrink-0">
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase">ওয়ালেট ব্যালেন্স</span>
                <div className="text-xl font-black text-emerald-700">৳{toBanglaNumber(currentCandidate.walletBalance || 0)}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase">মোট ব্যয়</span>
                <div className="text-xl font-black text-purple-700">৳{toBanglaNumber(currentCandidate.totalSpent || 0)}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase">দাখিলকৃত আবেদন</span>
                <div className="text-xl font-black text-slate-900">{toBanglaNumber(candidateApps.length)} টি</div>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteCandidate(currentCandidate)}
                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title="প্রার্থী অ্যাকাউন্ট ডিলিট করুন"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ডিলিট</span>
              </button>
            </div>
          </div>

          {/* 4 Deep Master Sections Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section 1: Personal & Structured Address */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <FileText className="w-4 h-4 text-emerald-700" />
                <h3 className="font-black text-xs uppercase tracking-wider text-slate-700">ব্যক্তিগত ও পূর্ণাঙ্গ ঠিকানা বিবরণ</h3>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] block">পিতার নাম</span>
                  <span className="font-bold text-slate-900">{currentCandidate.fatherName || currentCandidate.biodata?.fatherName || '—'}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] block">মাতার নাম</span>
                  <span className="font-bold text-slate-900">{currentCandidate.motherName || currentCandidate.biodata?.motherName || '—'}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] block">জন্মতারিখ ও লিঙ্গ</span>
                  <span className="font-bold text-slate-900">{currentCandidate.dob || (currentCandidate as any).dateOfBirth || currentCandidate.biodata?.dob || '—'} • {currentCandidate.gender === 'female' ? 'নারী' : currentCandidate.gender === 'male' ? 'পুরুষ' : 'অন্যান্য'}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] block">জাতীয় পরিচয়পত্র (NID)</span>
                  <span className="font-mono font-bold text-slate-900">{currentCandidate.nid || currentCandidate.biodata?.nid || '—'}</span>
                </div>
              </div>

              {/* Present & Permanent Address Details */}
              <div className="space-y-2 pt-1 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <span className="font-bold text-emerald-800 text-[11px] block">বর্তমান ঠিকানা (Present Address):</span>
                  <p className="text-slate-700 leading-relaxed font-mono text-[11px]">
                    {currentCandidate.address || (currentCandidate as any).presentAddress || currentCandidate.presentAddressDetails?.villageRoad || '—'}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <span className="font-bold text-slate-800 text-[11px] block">স্থায়ী ঠিকানা (Permanent Address):</span>
                  <p className="text-slate-700 leading-relaxed font-mono text-[11px]">
                    {currentCandidate.permanentAddress || currentCandidate.permanentAddressDetails?.villageRoad || currentCandidate.address || (currentCandidate as any).presentAddress || '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2: Education Records Timeline */}
            {(() => {
              const eduList =
                (Array.isArray(currentCandidate.education) && currentCandidate.education.length > 0
                  ? currentCandidate.education
                  : Array.isArray((currentCandidate as any).educations)
                  ? (currentCandidate as any).educations
                  : []);
              return (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-emerald-700" />
                  <h3 className="font-black text-xs uppercase tracking-wider text-slate-700">শিক্ষাগত যোগ্যতা ও ফলাফল</h3>
                </div>
                <span className="text-[11px] font-bold text-slate-400">{toBanglaNumber(eduList.length)}টি ডিগ্রি</span>
              </div>

              <div className="space-y-2.5">
                {eduList.map((edu: any, idx: number) => {
                  const eduResult = edu.result || edu.resultValue;
                  const eduYear = edu.year || edu.passingYear;
                  return (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <span className="font-black text-slate-900 text-xs block">{edu.degree || edu.examTitle || edu.examLevel || edu.level}</span>
                      <span className="text-slate-500 text-[11px] block">{edu.boardOrUni || edu.boardOrUniversity || edu.boardUniversity || edu.institute || '—'} • পাসের সন: {eduYear ? toBanglaNumber(eduYear) : '—'}</span>
                      {(edu.roll || edu.rollNumber || edu.reg || edu.regNumber) && (
                        <span className="font-mono text-[10px] text-slate-400">রোল: {edu.roll || edu.rollNumber || 'N/A'} | রেজি: {edu.reg || edu.regNumber || 'N/A'}</span>
                      )}
                    </div>
                    {eduResult && (
                      <div className="text-right">
                        <span className="font-mono font-black text-emerald-700 text-sm bg-white px-2 py-0.5 rounded-lg border border-emerald-200 shadow-2xs">
                          {eduResult}
                        </span>
                      </div>
                    )}
                  </div>
                  );
                })}
                {eduList.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400">
                    কোনো শিক্ষাগত যোগ্যতা যোগ করা হয়নি।
                  </div>
                )}
              </div>
            </div>
              );
            })()}
          </div>

          {/* Section 3: Document Vault Inspector */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileBox className="w-4 h-4 text-emerald-700" />
                <h3 className="font-black text-xs uppercase tracking-wider text-slate-700">ডিজিটাল ভল্ট ও সনদপত্র ইন্সপেক্টর</h3>
              </div>
              <span className="text-xs font-bold text-slate-400">মোট ডকুমেন্ট: {toBanglaNumber(candidateDocs.length)}টি</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {/* Photo */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                <div className="w-20 h-20 bg-slate-200 rounded-xl mx-auto flex items-center justify-center overflow-hidden border border-slate-300">
                  {currentCandidate.photoUrl ? (
                    <img src={currentCandidate.photoUrl} alt="Photo" className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-mono text-[10px] text-slate-500 font-bold">ছবি নেই</span>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-900">পাসপোর্ট ছবি</div>
                <span className="text-[10px] text-emerald-700 font-bold inline-flex items-center justify-center gap-0.5">
                  {currentCandidate.photoUrl ? <><Check className="w-3 h-3" /> আপলোডকৃত</> : 'প্রয়োজন'}
                </span>
              </div>

              {/* Signature */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                <div className="w-20 h-10 bg-slate-200 rounded-xl mx-auto flex items-center justify-center overflow-hidden border border-slate-300 mt-5">
                  {currentCandidate.signatureUrl ? (
                    <img src={currentCandidate.signatureUrl} alt="Sig" className="w-full h-full object-contain bg-white" />
                  ) : (
                    <span className="font-mono text-[9px] text-slate-500 font-bold">স্বাক্ষর নেই</span>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-900">ডিজিটাল স্বাক্ষর</div>
                <span className="text-[10px] text-emerald-700 font-bold inline-flex items-center justify-center gap-0.5">
                  {currentCandidate.signatureUrl ? <><Check className="w-3 h-3" /> আপলোডকৃত</> : 'প্রয়োজন'}
                </span>
              </div>

              {/* NID Card */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                <div className="w-20 h-20 bg-slate-100 text-slate-600 rounded-xl mx-auto flex items-center justify-center border border-slate-200 overflow-hidden">
                  {currentCandidate.nidFrontUrl ? (
                    <img src={currentCandidate.nidFrontUrl} alt="NID" className="w-full h-full object-cover" />
                  ) : (
                    <FileText className="w-8 h-8 text-slate-400" />
                  )}
                </div>
                <div className="text-xs font-bold text-slate-900">জাতীয় পরিচয়পত্র</div>
                <span className="text-[10px] text-slate-600 font-medium inline-flex items-center justify-center gap-0.5">
                  {currentCandidate.nidFrontUrl ? <><Check className="w-3 h-3 text-emerald-600" /> সংরক্ষিত</> : 'অপেক্ষমাণ'}
                </span>
              </div>

              {/* Vault Documents Count */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                <div className="w-20 h-20 bg-slate-100 text-slate-600 rounded-xl mx-auto flex items-center justify-center border border-slate-200">
                  <Award className="w-8 h-8 text-slate-400" />
                </div>
                <div className="text-xs font-bold text-slate-900">অন্যান্য সনদপত্র</div>
                <span className="text-[10px] text-slate-600 font-medium block">{toBanglaNumber(candidateDocs.length)}টি ফাইল সংরক্ষিত</span>
              </div>
            </div>

            {candidateDocs.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-600 block mb-2.5">সংরক্ষিত ডকুমেন্টস ও ভেরিফিকেশন তালিকা:</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {candidateDocs.map((doc: any, idx: number) => {
                    const docUrl = doc.dataUrl || doc.fileUrl;
                    const docSlot = doc.slotType || doc.type || '';
                    const isImageDoc =
                      docSlot === 'photo' ||
                      docSlot === 'signature' ||
                      docSlot === 'PHOTO_300x300' ||
                      docSlot === 'SIGNATURE_300x80' ||
                      /\.(png|jpe?g|webp|gif)(\?|$)/i.test(String(docUrl || ''));
                    const vStatus = String(doc.verificationStatus || (doc.isVerified ? 'verified' : 'pending')).toLowerCase();
                    const isVerified = vStatus === 'verified' || vStatus === 'approved' || doc.isVerified;
                    const isRejected = vStatus === 'rejected';
                    const isBusy = verifyingDocId === doc.id;

                    return (
                      <div key={doc.id || idx} className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          {isImageDoc && docUrl ? (
                            <img
                              src={docUrl}
                              alt={doc.title || 'Document'}
                              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 text-emerald-600" />
                            </div>
                          )}
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-bold text-slate-800 truncate">{doc.title || doc.fileName}</div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isVerified
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : isRejected
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {isVerified ? 'ভেরিফাইড (অনুমোদিত)' : isRejected ? 'বাতিলকৃত' : 'অপেক্ষমাণ'}
                              </span>
                              {doc.fileSize && (
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {typeof doc.fileSize === 'number' ? `${Math.max(1, Math.round(doc.fileSize / 1024))} KB` : doc.fileSize}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {docUrl && (
                            <a
                              href={docUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold"
                            >
                              দেখুন
                            </a>
                          )}
                          {doc.id && !isVerified && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleVerifyCandidateDocument(doc.id, 'verified')}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>অনুমোদন</span>
                            </button>
                          )}
                          {doc.id && !isRejected && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleVerifyCandidateDocument(doc.id, 'rejected')}
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                              <span>বাতিল</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Lifetime Applications History */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-700" />
                <h3 className="font-black text-xs uppercase tracking-wider text-slate-700">লাইফটাইম আবেদন খতিয়ান (Lifetime Applications)</h3>
              </div>
              <span className="text-xs font-bold text-slate-500">মোট আবেদন: {candidateApps.length}টি</span>
            </div>

            {candidateApps.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-600 uppercase font-black text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">আবেদন আইডি</th>
                      <th className="py-2.5 px-3">পদের নাম ও প্রতিষ্ঠান</th>
                      <th className="py-2.5 px-3">টেলিটক ট্র্যাকিং আইডি</th>
                      <th className="py-2.5 px-3">পরিশোধিত ফি</th>
                      <th className="py-2.5 px-3">বর্তমান অবস্থা</th>
                      <th className="py-2.5 px-3 text-right">আবেদন কপি PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {candidateApps.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{app.id}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900">{app.postName || app.jobTitle}</div>
                          <div className="text-[10px] text-slate-400">{app.organization}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-emerald-800 font-bold">
                          {app.teleTalkTrackingId || 'পেন্ডিং প্রসেসিং'}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          ৳{app.totalPaid || (app.applicationFee + (app.serviceCharge || 80))}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                            app.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                            app.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                            'bg-amber-100 text-amber-800'
                          }`}>
                            {app.status === 'completed' ? <><Check className="w-3 h-3" /> সম্পন্ন</> : app.status === 'processing' ? 'প্রসেসিং' : 'পেমেন্ট পেন্ডিং'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {app.applicantCopyPdfUrl ? (
                            <Link
                              href={app.applicantCopyPdfUrl}
                              target="_blank"
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs"
                            >
                              <Printer className="w-3 h-3" />
                              <span>কপি দেখুন</span>
                            </Link>
                          ) : (
                            <span className="text-[10px] text-slate-400">পিডিএফ নেই</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-400 text-xs">
                এই প্রার্থীর কোনো আবেদন রেকর্ড পাওয়া যায়নি।
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 3: ACCOUNT STATUS & MODERATION CONSOLE
         ========================================================================= */}
      {currentSubTab === 'account-status' && !currentCandidate && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 bg-blue-50 text-blue-700 rounded-2xl mx-auto flex items-center justify-center">
            <Shield className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">মডারেশনের জন্য কোনো প্রার্থী নেই</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            প্রার্থী নিবন্ধিত হলে এখান থেকে তাদের অ্যাকাউন্ট অ্যাক্টিভেশন, স্থগিতকরণ ও পাসওয়ার্ড রিসেট পরিচালনা করা যাবে।
          </p>
        </div>
      )}

      {currentSubTab === 'account-status' && currentCandidate && (
        <div className="space-y-6 animate-fluid-tab">
          {/* Candidate Selector */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700">মডারেশনের জন্য প্রার্থী সিলেক্ট করুন:</span>
              <div className="w-72">
                <CustomSelect
                  value={selectedCandidateId}
                  onChange={(val: string) => setSelectedCandidateId(val)}
                  options={candidates.map(c => ({
                    value: c.id,
                    label: `${c.name}${c.phone ? ` (${c.phone})` : ''} - ${c.accountStatus === 'suspended' ? 'স্থগিত' : 'সক্রিয়'}`
                  }))}
                />
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-slate-400">আইডি: {currentCandidate.id}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Account Activation & Suspension */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <h3 className="font-black text-sm text-slate-900">অ্যাকাউন্ট অ্যাক্টিভেশন ও সাময়িক স্থগিতকরণ</h3>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">বর্তমান অ্যাকাউন্ট স্ট্যাটাস:</h4>
                    <p className="text-[11px] text-slate-500">
                      {currentCandidate.accountStatus === 'suspended' ? 'অ্যাকাউন্টটি বর্তমানে সাময়িক স্থগিত রয়েছে।' : 'অ্যাকাউন্টটি সক্রিয় রয়েছে।'}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    currentCandidate.accountStatus === 'suspended' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {currentCandidate.accountStatus === 'suspended' ? 'স্থগিত (Suspended)' : 'সক্রিয় (Active)'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleToggleSuspension(currentCandidate)}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs ${
                  currentCandidate.accountStatus === 'suspended'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                {currentCandidate.accountStatus === 'suspended' ? 'অ্যাকাউন্ট পুনরায় সক্রিয় করুন' : 'অ্যাকাউন্ট সাময়িক স্থগিত (Suspend) করুন'}
              </button>
            </div>

            {/* Card 2: Verification Badge Control */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <CheckCircle2 className="w-4 h-4 text-slate-700" />
                <h3 className="font-black text-sm text-slate-900">ভেরিফাইড ব্যাজ (Verification Badge) কন্ট্রোল</h3>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">ভেরিফিকেশন চেক:</h4>
                    <p className="text-[11px] text-slate-500">
                      এনআইডি ও অ্যাকাডেমিক সার্টিফিকেট সঠিক থাকলে ব্লু ব্যাজ প্রদান করুন।
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                    currentCandidate.isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {currentCandidate.isVerified ? <><Check className="w-3 h-3" /> ভেরিফাইড</> : 'আনভেরিফাইড'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleToggleVerification(currentCandidate)}
                className={`w-full py-2.5 text-white rounded-xl text-xs font-semibold transition-all shadow-2xs flex items-center justify-center gap-1.5 ${
                  currentCandidate.isVerified ? 'bg-slate-900 hover:bg-slate-800' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {currentCandidate.isVerified ? 'ভেরিফাইড স্ট্যাটাস প্রত্যাহার করুন' : <><Check className="w-3.5 h-3.5" /> ভেরিফাইড চাকরিপ্রার্থী অনুমোদন দিন</>}
              </button>
            </div>

            {/* Card 3: Password Reset Tool */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <KeyRound className="w-4 h-4 text-slate-700" />
                <h3 className="font-black text-sm text-slate-900">অ্যাডমিন পাসওয়ার্ড রিসেট জেনারেটর</h3>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                প্রার্থী পাসওয়ার্ড ভুলে গেলে অ্যাডমিন কর্তৃক একটি সিকিউর অস্থায়ী পাসওয়ার্ড জেনারেট করে ডাটাবেসে হালনাগাদ করা যাবে।
              </p>

              <button
                type="button"
                onClick={() => handleGenerateTempPassword(currentCandidate)}
                disabled={isResettingPass}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all shadow-2xs flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4" />
                <span>নতুন অস্থায়ী পাসওয়ার্ড সেট করুন</span>
              </button>
            </div>

            {/* Card 4: Send Notice SMS */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Send className="w-4 h-4 text-slate-700" />
                <h3 className="font-black text-sm text-slate-900">সরাসরি প্রার্থীকে এসএমএস নোটিশ পাঠান</h3>
              </div>

              <p className="text-xs text-slate-600">
                প্রাপক নম্বর: <strong className="font-mono text-emerald-800">{currentCandidate.phone || currentCandidate.email || 'নম্বর যুক্ত নেই'}</strong>
              </p>

              <button
                type="button"
                onClick={() => {
                  setSmsCandidate(currentCandidate);
                  setSmsMessage(`চাকরি সেবা নোটিশ: জনাব ${currentCandidate.name}, আপনার প্রোফাইল ভেরিফিকেশন সফলভাবে সম্পন্ন হয়েছে।`);
                }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-2xs flex items-center justify-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                <span>এসএমএস বার্তা কম্পোজ করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

            {/* =========================================================================
          SUBTAB 4: ELIGIBILITY RULES & INTERACTIVE SIMULATOR (SMART ENGINE)
         ========================================================================= */}
      {currentSubTab === 'eligibility-rules' && (
        <div className="space-y-6 animate-fluid-tab">
          {/* Top 4 KPI Metrics (Unified Executive Style) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {/* Card 1: Core Rules */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">সক্রিয় ফিল্টার নিয়মাবলী</span>
                <span className="text-slate-400">
                  <Sliders className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  ৪টি রুলস
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">বয়স, শিক্ষা, জেলা ও কোটা</span>
            </div>

            {/* Card 2: Active Circulars */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">সক্রিয় সার্কুলার</span>
                <span className="text-slate-400">
                  <Building className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {toBanglaNumber(jobs.length)}টি
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">যাচাইয়ের আওতাধীন সার্কুলার</span>
            </div>

            {/* Card 3: District Quota */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">জেলা কোটা ডাটাবেজ</span>
                <span className="text-slate-400">
                  <MapPin className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  ৬৪ জেলা
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">৮টি প্রশাসনিক বিভাগ</span>
            </div>

            {/* Card 4: Eligible Candidates */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">যাচাইযোগ্য প্রার্থী</span>
                <span className="text-slate-400">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {toBanglaNumber(candidates.length)} জন
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">নিবন্ধিত চাকরিপ্রার্থী প্রোফাইল</span>
            </div>
          </div>

          {/* SECTION 1: Interactive Live Candidate Eligibility Simulator */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">স্মার্ট প্রার্থী ও সার্কুলার যোগ্যতা সিমুলেটর</h2>
                  <p className="text-xs text-slate-500">
                    যেকোনো প্রার্থীর প্রোফাইল ও চলমান সার্কুলারের মধ্যে রিয়েল-টাইম বয়স, জেলা, কোটা ও সনদ মেলানো
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const targetCandId = simCandidateId || (candidates[0]?.id || '');
                  const targetJobId = simJobId || (jobs[0]?.id || '');
                  if (!targetCandId) {
                    showAlert('দয়া করে একজন প্রার্থী নির্বাচন করুন।');
                    return;
                  }
                  setIsSimulating(true);
                  try {
                    let cand = candidates.find(c => c.id === targetCandId) || candidates[0];
                    if (loadedCandidateDetails[targetCandId]) {
                      cand = { ...cand, ...loadedCandidateDetails[targetCandId] };
                    } else {
                      const dRes = await fetchAdmin(`/api/admin/candidates/${targetCandId}`).catch(() => null);
                      if (dRes && dRes.ok) {
                        const dJson = await dRes.json().catch(() => ({}));
                        const fullCand = dJson?.candidate || dJson?.data;
                        if (fullCand) {
                          cand = { ...cand, ...fullCand };
                          setLoadedCandidateDetails(prev => ({ ...prev, [targetCandId]: fullCand }));
                        }
                      }
                    }

                    const job = jobs.find(j => j.id === targetJobId) || jobs[0] || {
                      title: 'সক্রিয় সার্কুলার নেই',
                      organization: '—',
                      minEducation: 'স্নাতক',
                      minAge: 18,
                      maxAge: 32,
                      districts: 'সকল জেলা'
                    };

                    // 1. District check
                    const candDistrict = String(cand?.district || '').trim();
                    const jobDistricts = String((job as any).districts || 'সকল জেলা').trim();
                    const isAllDistricts = !jobDistricts || /সকল|সব|all/i.test(jobDistricts);
                    const distAliases: Record<string, string[]> = {
                      dhaka: ['dhaka', 'ঢাকা'],
                      chattogram: ['chattogram', 'chittagong', 'চট্টগ্রাম'],
                      sylhet: ['sylhet', 'সিলেট'],
                      rajshahi: ['rajshahi', 'রাজশাহী'],
                      khulna: ['khulna', 'খুলনা'],
                      barishal: ['barishal', 'barisal', 'বরিশাল'],
                      rangpur: ['rangpur', 'রংপুর'],
                      mymensingh: ['mymensingh', 'ময়মনসিংহ', 'ময়মনসিংহ'],
                      cumilla: ['cumilla', 'comilla', 'কুমিল্লা']
                    };
                    const candDistLower = candDistrict.toLowerCase();
                    const jobDistLower = jobDistricts.toLowerCase();
                    const matchedDistAlias = Object.values(distAliases).some(
                      (aliases) => aliases.some((a) => candDistLower.includes(a)) && aliases.some((a) => jobDistLower.includes(a))
                    );
                    const districtEligible = isAllDistricts || (Boolean(candDistrict) && (jobDistLower.includes(candDistLower) || matchedDistAlias));
                    const districtNote = !candDistrict
                      ? 'প্রার্থীর প্রোফাইলে স্থায়ী জেলা উল্লেখ নেই।'
                      : isAllDistricts
                      ? `সকল জেলার জন্য উন্মুক্ত — প্রার্থীর জেলা "${candDistrict}" আবেদনযোগ্য।`
                      : districtEligible
                      ? `প্রার্থীর স্থায়ী জেলা "${candDistrict}" অনুমোদিত জেলার তালিকায় রয়েছে।`
                      : `প্রার্থীর জেলা "${candDistrict}" এই বিজ্ঞপ্তির জেলা তালিকায় (${jobDistricts}) নেই।`;

                    // 2. Age & Quota check
                    const quotaType = (cand?.quota === 'ethnic_minority' ? 'tribal' : cand?.quota) || 'none';
                    const hasAgeQuota = quotaType === 'freedom_fighter' || quotaType === 'disabled' || quotaType === 'departmental';
                    const minAge = Number((job as any).minAge) || 18;
                    const baseMaxAge = Number((job as any).maxAge) || 30;
                    const effectiveMaxAge = hasAgeQuota ? Math.max(baseMaxAge, 32) : baseMaxAge;
                    const dobRaw = cand?.dob || (cand as any).dateOfBirth;
                    let ageEligible = false;
                    let ageNote = 'প্রার্থীর প্রোফাইলে জন্মতারিখ (DOB) যুক্ত নেই।';
                    if (dobRaw) {
                      const dobDate = new Date(dobRaw);
                      const refDate = (job as any).ageCutOffDate ? new Date((job as any).ageCutOffDate) : new Date();
                      if (!isNaN(dobDate.getTime()) && !isNaN(refDate.getTime())) {
                        let years = refDate.getFullYear() - dobDate.getFullYear();
                        let months = refDate.getMonth() - dobDate.getMonth();
                        if (refDate.getDate() < dobDate.getDate()) months -= 1;
                        if (months < 0) { years -= 1; months += 12; }
                        ageEligible = years >= minAge && years <= effectiveMaxAge;
                        ageNote = ageEligible
                          ? `প্রার্থীর বয়স ${toBanglaNumber(years)} বছর ${toBanglaNumber(months)} মাস (অনুমোদিত ${toBanglaNumber(minAge)}–${toBanglaNumber(effectiveMaxAge)} বছরের মধ্যে)।`
                          : `প্রার্থীর বয়স ${toBanglaNumber(years)} বছর ${toBanglaNumber(months)} মাস — অনুমোদিত সীমা (${toBanglaNumber(minAge)}–${toBanglaNumber(effectiveMaxAge)} বছর) অতিক্রম বা পূরণ হয়নি।`;
                      }
                    }

                    // 3. Education check
                    const eduList = Array.isArray(cand?.education) && cand.education.length > 0
                      ? cand.education
                      : Array.isArray((cand as any)?.educations)
                      ? (cand as any).educations
                      : [];
                    const requiredEdu = (job as any).minEducation || (job as any).requiredEducation || 'বিজ্ঞপ্তি অনুসারে';
                    const educationEligible = eduList.length > 0;
                    const highestDegree = eduList[0]?.degree || eduList[0]?.examTitle || eduList[0]?.level || '';
                    const educationNote = educationEligible
                      ? `প্রার্থীর সর্বোচ্চ ডিগ্রি "${highestDegree}" রয়েছে (চাহিদা: ${requiredEdu})।`
                      : `প্রোফাইলে এখনো কোনো শিক্ষাগত যোগ্যতা যুক্ত করা হয়নি (চাহিদা: ${requiredEdu})।`;

                    // 4. Quota note
                    const quotaLabelMap: Record<string, string> = {
                      freedom_fighter: 'মুক্তিযোদ্ধা কোটা (বয়সসীমা ৩২ বছর পর্যন্ত)',
                      disabled: 'প্রতিবন্ধী কোটা (বয়সসীমা ৩২ বছর পর্যন্ত)',
                      tribal: 'ক্ষুদ্র নৃগোষ্ঠী কোটা',
                      ethnic_minority: 'ক্ষুদ্র নৃগোষ্ঠী কোটা',
                      ansar: 'আনসার ও ভিডিপি কোটা',
                      orphan: 'এতিম / নিবাসী কোটা',
                      departmental: 'বিভাগীয় প্রার্থী কোটা (বয়সসীমা ৩৫ বছর পর্যন্ত)',
                      none: 'সাধারণ কোটা'
                    };
                    const quotaNote = quotaLabelMap[quotaType] || 'সাধারণ কোটা';

                    // 5. Docs & NID check
                    const docsCount = Array.isArray(cand?.documents) ? cand.documents.length : Number((cand as any)?._count?.documents || 0);
                    const hasNid = Boolean(cand?.nid);
                    const hasPhoto = Boolean(cand?.photoUrl || cand?.avatarUrl);
                    const docsEligible = hasNid && (hasPhoto || docsCount > 0);
                    const docsNote = docsEligible
                      ? `এনআইডি (${cand.nid}) এবং ${toBanglaNumber(docsCount)}টি ডকুমেন্ট ভল্টে সংরক্ষিত রয়েছে।`
                      : !hasNid && docsCount === 0
                      ? 'এনআইডি নম্বর ও প্রয়োজনীয় ডকুমেন্ট প্রোফাইলে যুক্ত নেই।'
                      : !hasNid
                      ? `ভল্টে ${toBanglaNumber(docsCount)}টি ডকুমেন্ট থাকলেও এনআইডি নম্বর দেওয়া নেই।`
                      : `এনআইডি যুক্ত আছে, তবে ছবি বা সনদপত্র আপলোড করা হয়নি।`;

                    const score =
                      (districtEligible ? 25 : 0) +
                      (ageEligible ? 25 : 0) +
                      (educationEligible ? 25 : 0) +
                      (docsEligible ? 25 : (hasNid || docsCount > 0 ? 15 : 0));

                    const isEligible = districtEligible && ageEligible && educationEligible;

                    setSimResult({
                      candidate: cand,
                      job,
                      score,
                      isEligible,
                      districtStatus: { eligible: districtEligible, note: districtNote },
                      ageStatus: { eligible: ageEligible, note: ageNote },
                      educationStatus: { eligible: educationEligible, note: educationNote },
                      quotaStatus: { eligible: true, note: quotaNote },
                      docsStatus: { eligible: docsEligible, note: docsNote }
                    });
                  } finally {
                    setIsSimulating(false);
                  }
                }}
                disabled={isSimulating}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSimulating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>যোগ্যতা যাচাই করুন</span>
              </button>
            </div>

            {/* Selector Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">১. প্রার্থী নির্বাচন করুন:</label>
                <CustomSelect
                  value={simCandidateId || (candidates[0]?.id || '')}
                  onChange={(val: string) => setSimCandidateId(val)}
                  options={
                    candidates.length > 0
                      ? candidates.map(c => ({
                          value: c.id,
                          label: `${c.name}${c.phone ? ` (${c.phone})` : ''} — জেলা: ${c.district || 'অনির্ধারিত'}`
                        }))
                      : [{ value: '', label: 'কোনো নিবন্ধিত প্রার্থী নেই' }]
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">২. সার্কুলার ও পদ নির্বাচন করুন:</label>
                <CustomSelect
                  value={simJobId || (jobs[0]?.id || '')}
                  onChange={(val: string) => setSimJobId(val)}
                  options={
                    jobs.length > 0
                      ? jobs.map(j => ({
                          value: j.id,
                          label: `${j.title} (${j.organization})`
                        }))
                      : [{ value: '', label: 'কোনো সক্রিয় সার্কুলার নেই' }]
                  }
                />
              </div>
            </div>

            {/* Simulation Result Presentation */}
            {simResult && (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <span className={`w-11 h-11 rounded-xl font-black text-sm flex items-center justify-center ${
                      simResult.isEligible ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {toBanglaNumber(simResult.score)}%
                    </span>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <span>সিমুলেশন মূল্যায়ন:</span>
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                          simResult.isEligible ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                        }`}>
                          {simResult.isEligible ? 'যোগ্য প্রার্থী (Eligible)' : 'শর্ত অপূর্ণ (Not Eligible)'}
                        </span>
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        প্রার্থী <strong>{simResult.candidate?.name}</strong> — {simResult.isEligible ? 'এই পদের মূল শর্তাবলী পূরণ করেন।' : 'নিচের অপূর্ণ শর্তগুলো যাচাই করুন।'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCandidateId(simResult.candidate?.id);
                        handleSubTabSwitch('candidate-details');
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>প্রোফাইল ৩৬০ দেখুন</span>
                    </button>
                  </div>
                </div>

                {/* 5-Point Verification Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      {simResult.districtStatus.eligible
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      <span>১. জেলা অনুমতি (District Eligibility)</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed pl-5.5">
                      {simResult.districtStatus.note}
                    </p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      {simResult.ageStatus.eligible
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      <span>২. বয়সসীমা (Age Verification)</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed pl-5.5">
                      {simResult.ageStatus.note}
                    </p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      {simResult.educationStatus.eligible
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      <span>৩. শিক্ষাগত যোগ্যতা (Degree Match)</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed pl-5.5">
                      {simResult.educationStatus.note}
                    </p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>৪. কোটা সুবিধা (Quota Breakdown)</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed pl-5.5">
                      {simResult.quotaStatus.note}
                    </p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      {simResult.docsStatus.eligible
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        : <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />}
                      <span>৫. সনদ ও ভল্ট প্রস্তুতকরণ (Vault Status)</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed pl-5.5">
                      {simResult.docsStatus.note}
                    </p>
                  </div>

                  <div className={`p-3 rounded-xl border space-y-1 ${
                    simResult.isEligible ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
                  }`}>
                    <div className={`flex items-center gap-1.5 font-bold ${
                      simResult.isEligible ? 'text-emerald-900' : 'text-amber-900'
                    }`}>
                      {simResult.isEligible
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        : <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />}
                      <span>টেলিটক ১-ক্লিক আবেদন প্রস্তুতি</span>
                    </div>
                    <p className={`text-[11px] leading-relaxed pl-5.5 ${
                      simResult.isEligible ? 'text-emerald-800' : 'text-amber-800'
                    }`}>
                      {simResult.isEligible
                        ? 'মূল যোগ্যতা পূরণ হয়েছে। প্রোফাইল ও ডকুমেন্ট যাচাই সাপেক্ষে আবেদন করা যাবে।'
                        : 'আবেদনের পূর্বে প্রার্থীর প্রোফাইলের অপূর্ণ/অযোগ্য শর্তগুলো হালনাগাদ করা প্রয়োজন।'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: Bangladesh Official Quota & District Policy Reference */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-700" />
              <span>বাংলাদেশ সরকার সরকারি নিয়োগ কোটা ও জেলা নীতিমালা রেফারেন্স</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">১. মেধা ও সাধারণ কোটা</span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  সকল প্রার্থীর জন্য উন্মুক্ত। বয়সসীমা ১৮ থেকে ৩০ বছর পর্যন্ত।
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">২. বীর মুক্তিযোদ্ধা সন্তান কোটা</span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  বয়সসীমা ৩২ বছর পর্যন্ত শিথিলযোগ্য। মন্ত্রণালয় সনদ বাধ্যতামূলক।
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">৩. শারীরিক প্রতিবন্ধী ও এতিম</span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  বয়সসীমা ৩২ বছর এবং সকল জেলায় আবেদনের সুযোগ বহাল থাকে।
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">৪. ক্ষুদ্র নৃ-গোষ্ঠী ও আনসার-ভিডিপি</span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  সংশ্লিষ্ট সনদ সাপেক্ষে সংরক্ষিত কোটা পদে অগ্রাধিকার প্রযোজ্য।
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

{/* =========================================================================
          MODAL 1: TELETALK 1-CLICK FORM-FILL CONSOLE
         ========================================================================= */}
      {quickCopierCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                  <Copy className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-black text-sm text-slate-900">টেলিটক ১-ক্লিক ফর্ম-ফিল কনসোল</h3>
                  <p className="text-[11px] text-slate-500">প্রার্থী: {quickCopierCandidate.name} ({quickCopierCandidate.phone})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickCopierCandidate(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span><span className="font-bold text-emerald-900">টিপস:</span> টেলিটক সরকারি পোর্টালে ফর্ম পূরণের সময় নিচের যেকোনো বাটনে ক্লিক করলেই সেই মানটি ক্লিপবোর্ডে কপি হয়ে যাবে।</span>
            </p>

            <div className="space-y-4 text-xs">
              {/* Personal Fields */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block">ব্যক্তিগত তথ্য (English Standard):</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { label: 'APPLICANT NAME', val: (quickCopierCandidate.name || quickCopierCandidate.nameBn || '').toUpperCase() },
                    { label: 'FATHER NAME', val: (quickCopierCandidate.fatherName || quickCopierCandidate.biodata?.fatherName || '').toUpperCase() },
                    { label: 'MOTHER NAME', val: (quickCopierCandidate.motherName || quickCopierCandidate.biodata?.motherName || '').toUpperCase() },
                    { label: 'DATE OF BIRTH', val: quickCopierCandidate.dob || quickCopierCandidate.biodata?.dob || '' },
                    { label: 'GENDER', val: quickCopierCandidate.gender?.toUpperCase() || 'MALE' },
                    { label: 'NATIONALITY', val: 'BANGLADESHI' },
                    { label: 'RELIGION', val: (quickCopierCandidate.religion || 'ISLAM').toUpperCase() },
                    { label: 'NID NUMBER', val: quickCopierCandidate.nid || quickCopierCandidate.biodata?.nid || '' },
                    { label: 'MOBILE NUMBER', val: quickCopierCandidate.phone }
                  ].map((f, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => copyToClipboard(f.val || '', f.label)}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition-all"
                    >
                      <span className="text-[10px] text-slate-400 block font-mono">{f.label}</span>
                      <span className="font-bold text-slate-900 font-mono text-[11px] truncate block">{f.val || 'N/A'}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Address Fields */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block">ঠিকানা সংক্রান্ত (Address Fields):</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { label: 'CARE OF', val: (quickCopierCandidate.presentAddressDetails?.careOf || quickCopierCandidate.fatherName || quickCopierCandidate.name || '').toUpperCase() },
                    { label: 'VILLAGE / ROAD', val: (quickCopierCandidate.presentAddressDetails?.villageRoad || quickCopierCandidate.address || '').toUpperCase() },
                    { label: 'DISTRICT', val: (quickCopierCandidate.presentAddressDetails?.district || quickCopierCandidate.district || 'DHAKA').toUpperCase() },
                    { label: 'THANA / UPAZILA', val: (quickCopierCandidate.presentAddressDetails?.upazilaThana || '').toUpperCase() },
                    { label: 'POST CODE', val: quickCopierCandidate.presentAddressDetails?.postCode || '' },
                    { label: 'PERMANENT ADDR', val: (quickCopierCandidate.permanentAddress || quickCopierCandidate.permanentAddressDetails?.villageRoad || quickCopierCandidate.address || '').toUpperCase() }
                  ].map((f, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => copyToClipboard(f.val || '', f.label)}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition-all"
                    >
                      <span className="text-[10px] text-slate-400 block font-mono">{f.label}</span>
                      <span className="font-bold text-slate-900 font-mono text-[11px] truncate block">{f.val}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Education Fields - 100% REAL CANDIDATE DATA */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block">শিক্ষাগত রোল ও রেজাল্ট:</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(() => {
                    const edus = currentCandidate?.education || [];
                    const ssc = edus.find((e: any) => (e.level || e.exam || e.degree || '').toLowerCase().includes('ssc'));
                    const hsc = edus.find((e: any) => (e.level || e.exam || e.degree || '').toLowerCase().includes('hsc'));
                    const grad = edus.find((e: any) => (e.level || e.exam || e.degree || '').toLowerCase().includes('honour') || (e.level || '').toLowerCase().includes('degree') || (e.level || '').toLowerCase().includes('bachelor'));

                    const eduFields = [
                      { label: 'SSC ROLL', val: ssc?.roll || (currentCandidate as any)?.sscRoll || 'উপলব্ধ নয়' },
                      { label: 'SSC REG', val: ssc?.registration || (currentCandidate as any)?.regNo || 'উপলব্ধ নয়' },
                      { label: 'SSC GPA', val: ssc?.result || ssc?.gpa || 'উপলব্ধ নয়' },
                      { label: 'HSC ROLL', val: hsc?.roll || (currentCandidate as any)?.hscRoll || 'উপলব্ধ নয়' },
                      { label: 'HSC REG', val: hsc?.registration || (currentCandidate as any)?.regNo || 'উপলব্ধ নয়' },
                      { label: 'HSC GPA', val: hsc?.result || hsc?.gpa || 'উপলব্ধ নয়' },
                      { label: 'HONOURS CGPA', val: grad?.result || grad?.cgpa || 'উপলব্ধ নয়' },
                      { label: 'PASSING YEAR', val: grad?.passingYear || hsc?.passingYear || ssc?.passingYear || 'উপলব্ধ নয়' }
                    ];

                    return eduFields.map((f, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => f.val !== 'উপলব্ধ নয়' && copyToClipboard(f.val, f.label)}
                        className={`p-2 rounded-xl text-left transition-all ${
                          f.val !== 'উপলব্ধ নয়'
                            ? 'bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 cursor-pointer'
                            : 'bg-slate-50/50 border border-dashed border-slate-200 cursor-default opacity-60'
                        }`}
                      >
                        <span className="text-[10px] text-slate-400 block font-mono">{f.label}</span>
                        <span className="font-bold text-slate-900 font-mono text-[11px] block">{f.val}</span>
                      </button>
                    ));
                  })()}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-between items-center border-t border-slate-100">
              {copiedField && (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {copiedField} ক্লিপবোর্ডে কপি করা হয়েছে!
                </span>
              )}
              <button
                type="button"
                onClick={() => setQuickCopierCandidate(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold ml-auto"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: DIRECT SMS SENDER MODAL
         ========================================================================= */}
      {smsCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-black text-sm text-slate-900">প্রার্থীকে এসএমএস প্রেরণ</h3>
              <button type="button" onClick={() => setSmsCandidate(null)} className="text-slate-400 hover:text-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            {smsSuccessToast && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{smsSuccessToast}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">প্রাপক</label>
              <div className="p-2.5 bg-slate-50 rounded-xl text-xs font-bold text-slate-900 flex justify-between">
                <span>{smsCandidate.name}</span>
                <span className="font-mono text-emerald-800">{smsCandidate.phone}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">এসএমএস বার্তা</label>
              <textarea
                rows={4}
                value={smsMessage}
                onChange={(e) => setSmsMessage(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSmsCandidate(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleSendDirectSms}
                disabled={isSendingSms}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
              >
                {isSendingSms ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>এসএমএস পাঠান</span>
              </button>
            </div>
          </div>
        </div>
      )}

            {/* =========================================================================
          MODAL 0: CREATE CANDIDATE MODAL
         ========================================================================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">নতুন চাকরিপ্রার্থী নিবন্ধন করুন</h3>
                  <p className="text-xs text-slate-500">অ্যাডমিন কনসোল থেকে সরাসরি ভল্ট প্রোফাইল তৈরি</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createCandidateError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{createCandidateError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCandidate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">পূর্ণ নাম (ইংরেজি) *</label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="MD. RAHIM MIA"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">পূর্ণ নাম (বাংলা)</label>
                  <input
                    type="text"
                    value={createForm.nameBn}
                    onChange={(e) => setCreateForm({ ...createForm, nameBn: e.target.value })}
                    placeholder="মোঃ রহিম মিয়া"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">মোবাইল নম্বর (১১ ডিজিট) *</label>
                  <input
                    type="tel"
                    required
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    placeholder="01700000000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ইমেইল অ্যাড্রেস</label>
                  <input
                    type="email"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    placeholder="rahim@gmail.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">পাসওয়ার্ড (ডিফল্ট: 123456)</label>
                  <input
                    type="text"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    placeholder="123456"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">জাতীয় পরিচয়পত্র (NID)</label>
                  <input
                    type="text"
                    value={createForm.nid}
                    onChange={(e) => setCreateForm({ ...createForm, nid: e.target.value })}
                    placeholder="১০ বা ১৭ ডিজিটের NID"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">নিজ জেলা</label>
                  <input
                    type="text"
                    value={createForm.district}
                    onChange={(e) => setCreateForm({ ...createForm, district: e.target.value })}
                    placeholder="ঢাকা"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">বিভাগ</label>
                  <CustomSelect
                    value={createForm.division}
                    onChange={(val) => setCreateForm({ ...createForm, division: val })}
                    options={[
                      { value: 'Dhaka', label: 'ঢাকা (Dhaka)' },
                      { value: 'Chittagong', label: 'চট্টগ্রাম (Chattogram)' },
                      { value: 'Rajshahi', label: 'রাজশাহী (Rajshahi)' },
                      { value: 'Khulna', label: 'খুলনা (Khulna)' },
                      { value: 'Barisal', label: 'বরিশাল (Barishal)' },
                      { value: 'Sylhet', label: 'সিলেট (Sylhet)' },
                      { value: 'Rangpur', label: 'রংপুর (Rangpur)' },
                      { value: 'Mymensingh', label: 'ময়মনসিংহ (Mymensingh)' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">শিক্ষাগত ডিগ্রি</label>
                  <CustomSelect
                    value={createForm.educationLevel}
                    onChange={(val) => setCreateForm({ ...createForm, educationLevel: val })}
                    options={[
                      { value: 'স্নাতক / ডিগ্রি', label: 'স্নাতক / অনার্স / ডিগ্রি' },
                      { value: 'মাস্টার্স', label: 'মাস্টার্স / স্নাতকোত্তর' },
                      { value: 'HSC', label: 'এইচএসসি / আলিম / ডিপ্লোমা' },
                      { value: 'SSC', label: 'এসএসসি / দাখিল' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">বিশেষ কোটা</label>
                  <CustomSelect
                    value={createForm.quota}
                    onChange={(val) => setCreateForm({ ...createForm, quota: val })}
                    options={[
                      { value: 'none', label: 'সাধারণ (কোনো কোটা নেই)' },
                      { value: 'freedom_fighter', label: 'বীর মুক্তিযোদ্ধা কোটা' },
                      { value: 'disabled', label: 'প্রতিবন্ধী কোটা' },
                      { value: 'tribal', label: 'ক্ষুদ্র নৃগোষ্ঠী কোটা' },
                      { value: 'ansar', label: 'আনসার ও ভিডিপি কোটা' },
                      { value: 'orphan', label: 'এতিম / নিবাসী কোটা' },
                      { value: 'departmental', label: 'বিভাগীয় প্রার্থী কোটা (৩৫ বছর)' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">প্রাথমিক ওয়ালেট ব্যালেন্স (৳)</label>
                  <input
                    type="number"
                    value={createForm.walletBalance}
                    onChange={(e) => setCreateForm({ ...createForm, walletBalance: Number(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">অ্যাকাউন্ট স্ট্যাটাস</label>
                  <CustomSelect
                    value={createForm.accountStatus}
                    onChange={(val) => setCreateForm({ ...createForm, accountStatus: val })}
                    options={[
                      { value: 'active', label: 'সক্রিয় (Active)' },
                      { value: 'suspended', label: 'স্থগিত (Suspended)' },
                    ]}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCandidate}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {isCreatingCandidate ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>তৈরি হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>প্রার্থী সংরক্ষণ করুন</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: PASSWORD RESET SUCCESS MODAL
         ========================================================================= */}
      {resetSuccessModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-slate-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <h3 className="font-black text-sm text-slate-900">অস্থায়ী পাসওয়ার্ড সফলভাবে তৈরি হয়েছে!</h3>
            <p className="text-xs text-slate-600">
              <strong>{resetSuccessModal.candidateName}</strong> এর অ্যাকাউন্টে নিচের পাসওয়ার্ডটি সেট করা হয়েছে:
            </p>
            <div className="p-3 bg-slate-100 rounded-xl font-mono text-base font-black text-emerald-800 tracking-wider">
              {resetSuccessModal.tempPass}
            </div>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => copyToClipboard(resetSuccessModal.tempPass, 'পাসওয়ার্ড')}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>পাসওয়ার্ড কপি করুন</span>
              </button>
              <button
                type="button"
                onClick={() => setResetSuccessModal(null)}
                className="px-4 py-2 bg-slate-100 text-slate-800 rounded-xl text-xs font-bold"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
