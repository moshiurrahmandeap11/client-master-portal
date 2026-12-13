'use client';


import { showAlert, showConfirm } from '@/lib/sweetalert';
import React, { useState, useEffect } from 'react';
import { getAdminHeaders } from '@/lib/axios';
import { CustomSelect } from '@/components/ui/Select';
import { toBanglaNumber } from '@/components/admin_components/dashboard/AdminDashboardOverview';
import { 
  Settings, 
  HardDrive, 
  ShieldAlert, 
  Database, 
  Download, 
  Upload, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  Sliders, 
  Lock, 
  Phone, 
  Mail, 
  MapPin, 
  CreditCard, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Activity,
  FileText
} from 'lucide-react';

interface SystemSettingsDiagnosticsProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  candidates?: any[];
  applications?: any[];
  jobs?: any[];
  sources?: any[];
  drafts?: any[];
  stats?: any;
  onDownloadBackup?: () => void;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'সুপার অ্যাডমিন' | 'অপারেশনস মডারেটর' | 'টেলিটক অপারেটর' | 'ফাইন্যান্স অফিসার';
  status: 'active' | 'suspended';
  lastActive: string;
  permissions: string[];
}

const INITIAL_STAFF: StaffMember[] = [];

export default function SystemSettingsDiagnostics({
  activeTab = 'settings',
  onTabChange,
  candidates = [],
  applications = [],
  jobs = [],
  sources = [],
  drafts = [],
  stats = {},
  onDownloadBackup
}: SystemSettingsDiagnosticsProps) {
  // Navigation tabs
  const [currentSubTab, setCurrentSubTab] = useState<'settings' | 'backup-diagnostics' | 'staff-roles'>(
    activeTab === 'backup-diagnostics' ? 'backup-diagnostics' :
    activeTab === 'staff-roles' ? 'staff-roles' : 'settings'
  );

  React.useEffect(() => {
    if (activeTab === 'settings' || activeTab === 'backup-diagnostics' || activeTab === 'staff-roles') {
      setCurrentSubTab(activeTab);
    }
  }, [activeTab]);

  const handleSubTabSwitch = (tab: 'settings' | 'backup-diagnostics' | 'staff-roles') => {
    setCurrentSubTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  // 1. Settings State (loaded from live PlatformSettings DB)
  const [platformName, setPlatformName] = useState('চাকরি সেবা (Chakri Sheba)');
  const [supportPhone, setSupportPhone] = useState('');
  const [supportEmail, setSupportEmail] = useState('support@moshiur.pro');
  const [officeAddress, setOfficeAddress] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  
  // Fees
  const [standardFee, setStandardFee] = useState('50');
  const [expressFee, setExpressFee] = useState('100');
  const [urgentFee, setUrgentFee] = useState('150');

  // Official MFS Accounts (controlled from Admin Panel)
  const [bkashNumber, setBkashNumber] = useState('');
  const [nagadNumber, setNagadNumber] = useState('');
  const [rocketNumber, setRocketNumber] = useState('');

  // Controls
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [allowRegistration, setAllowRegistration] = useState(true);
  const [autoScraperCron, setAutoScraperCron] = useState<'6h' | '12h' | '24h'>('6h');
  const [settingsSuccess, setSettingsSuccess] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Load live settings from backend on mount, tab switch, and settings update event
  const fetchPlatformSettings = React.useCallback(async () => {
    try {
      const res = await fetch('/api/admin/settings', {
        headers: getAdminHeaders(),
        credentials: 'include',
        cache: 'no-store'
      });
      if (res.ok) {
        const d = await res.json();
        if (d.settings) {
          const s = d.settings;
          if (s.general) {
            if (s.general.siteName) setPlatformName(s.general.siteName);
            setSupportPhone(s.general.supportPhone || s.supportPhone || '');
            setSupportEmail(s.general.supportEmail || s.general.contactEmail || s.contactEmail || '');
            setOfficeAddress(s.general.officeAddress || '');
            setWhatsappNumber(s.general.whatsappNumber || '');
          }
          if (s.workflow) {
            if (s.workflow.maintenanceMode !== undefined) setMaintenanceMode(s.workflow.maintenanceMode);
            if (s.workflow.allowCandidateSelfRegistration !== undefined) setAllowRegistration(s.workflow.allowCandidateSelfRegistration);
            if (s.workflow.autoScrapeInterval) setAutoScraperCron(s.workflow.autoScrapeInterval);
          }
          if (s.operational) {
            if (s.operational.standardServiceFee !== undefined) setStandardFee(String(s.operational.standardServiceFee));
            if (s.operational.expressServiceFee !== undefined) setExpressFee(String(s.operational.expressServiceFee));
            if (s.operational.urgentServiceFee !== undefined) setUrgentFee(String(s.operational.urgentServiceFee));
            setBkashNumber(s.operational.bkashNumber || s.operational.officialBkashNumber || '');
            setNagadNumber(s.operational.nagadNumber || s.operational.officialNagadNumber || '');
            setRocketNumber(s.operational.rocketNumber || s.operational.officialRocketNumber || '');
          }
        }
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  }, []);

  useEffect(() => {
    fetchPlatformSettings();
  }, [fetchPlatformSettings, activeTab]);

  useEffect(() => {
    const onSettingsChanged = () => {
      fetchPlatformSettings();
    };
    window.addEventListener('cs_settings_changed', onSettingsChanged);
    return () => window.removeEventListener('cs_settings_changed', onSettingsChanged);
  }, [fetchPlatformSettings]);

  useEffect(() => {
    fetch('/api/admin/staff', { headers: getAdminHeaders(), credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.staff)) {
          const mapped: StaffMember[] = data.staff.map((m: any) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            phone: m.phone || 'নির্ধারিত নয়',
            role: m.role === 'ADMIN' ? 'সুপার অ্যাডমিন' : m.role === 'EDITOR' ? 'অপারেশনস মডারেটর' : 'টেলিটক অপারেটর',
            status: 'active',
            lastActive: m.updatedAt ? new Date(m.updatedAt).toLocaleDateString('bn-BD') : 'সক্রিয়',
            permissions: Array.isArray(m.permissions) ? m.permissions : ['স্টাফ এক্সেস'],
          }));
          setStaffList(mapped);
        }
      })
      .catch(() => {});
  }, []);

  // 2. Diagnostics State
  const [isRunningDiagnostics, setIsRunningDiagnostics] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState<{
    timestamp: string;
    avgLatency: number;
    passed: number;
    total: number;
    checks: { name: string; url: string; latency: number; status: 'ok' | 'error'; note: string }[];
  } | null>(null);

  // 3. Staff State
  const [staffList, setStaffList] = useState<StaffMember[]>(INITIAL_STAFF);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffMember['role']>('টেলিটক অপারেটর');

  // Run diagnostics
  const runDiagnostics = async () => {
    setIsRunningDiagnostics(true);
    const endpoints = [
      { name: 'সার্ভার এনালিটিক্স ও মেমোরি এপিআই', url: '/api/admin/stats' },
      { name: 'চাকরি আবেদন ডাটাবেজ ও কিউ', url: '/api/admin/applications' },
      { name: 'চাকরিপ্রার্থী ডিরেক্টরি ও ভল্ট', url: '/api/admin/candidates' },
      { name: 'অফিসিয়াল সার্কুলার ম্যানেজমেন্ট', url: '/api/admin/jobs' },
      { name: 'টেলিটক ও সরকারি জব স্ক্র্যাপার সোর্স', url: '/api/admin/sources' },
    ];

    let totalLatency = 0;
    let passedCount = 0;
    const checks: any[] = [];

    for (const ep of endpoints) {
      const t0 = performance.now();
      try {
        const res = await fetch(ep.url, { headers: getAdminHeaders() });
        const t1 = performance.now();
        const latency = Math.round(t1 - t0);
        totalLatency += latency;
        if (res.ok) {
          passedCount++;
          checks.push({
            name: ep.name,
            url: ep.url,
            latency,
            status: 'ok',
            note: `HTTP ${res.status} OK (সক্রিয় ও রেসপন্সিভ)`
          });
        } else {
          checks.push({
            name: ep.name,
            url: ep.url,
            latency,
            status: 'error',
            note: `HTTP ${res.status} (অনাকাঙ্ক্ষিত কোড)`
          });
        }
      } catch (err: any) {
        checks.push({
          name: ep.name,
          url: ep.url,
          latency: 0,
          status: 'error',
          note: `নেটওয়ার্ক সংযোগ ত্রুটি: ${err.message}`
        });
      }
    }

    setDiagnosticResult({
      timestamp: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      avgLatency: Math.round(totalLatency / endpoints.length),
      passed: passedCount,
      total: endpoints.length,
      checks
    });
    setIsRunningDiagnostics(false);
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    setSettingsSuccess(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          siteName: platformName,
          contactEmail: supportEmail,
          supportPhone,
          general: {
            siteName: platformName,
            supportPhone,
            supportEmail,
            contactEmail: supportEmail,
            officeAddress,
            whatsappNumber
          },
          workflow: {
            maintenanceMode,
            allowCandidateSelfRegistration: allowRegistration,
            autoScrapeInterval: autoScraperCron
          },
          operational: {
            maintenanceMode,
            allowRegistration,
            standardServiceFee: Number(standardFee) || 50,
            expressServiceFee: Number(expressFee) || 100,
            urgentServiceFee: Number(urgentFee) || 150,
            bkashNumber,
            nagadNumber,
            rocketNumber,
            officialBkashNumber: bkashNumber,
            officialNagadNumber: nagadNumber,
            officialRocketNumber: rocketNumber
          }
        })
      });

      if (res.ok) {
        await fetchPlatformSettings();
        window.dispatchEvent(new Event('cs_settings_changed'));
        fetch('/api/revalidate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paths: ['/', '/jobs', '/latest-jobs', '/todays-jobs', '/rss.xml', '/sitemap.xml'] }),
        }).catch(() => {});
        setSettingsSuccess('প্ল্যাটফর্মের সকল সেটিংস ও কনফিগারেশন সফলভাবে ডাটাবেসে সংরক্ষিত হয়েছে!');
        setTimeout(() => setSettingsSuccess(null), 4000);
      } else {
        const d = await res.json();
        showAlert(d.error || 'সেটিংস সংরক্ষণে ত্রুটি');
      }
    } catch {
      showAlert('সার্ভার এরর');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffEmail.trim()) return;

    const apiRole = newStaffRole === 'সুপার অ্যাডমিন' ? 'ADMIN' : newStaffRole === 'অপারেশনস মডারেটর' ? 'EDITOR' : 'OPERATOR';
    const permissions = newStaffRole === 'সুপার অ্যাডমিন' ? ['সকল পারমিশন'] : ['সীমিত অপারেটর এক্সেস'];

    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          name: newStaffName.trim(),
          email: newStaffEmail.trim(),
          role: apiRole,
          permissions,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.member) {
        const newMember: StaffMember = {
          id: data.member.id,
          name: data.member.name,
          email: data.member.email,
          phone: newStaffPhone || 'নির্ধারিত নয়',
          role: newStaffRole,
          status: 'active',
          lastActive: 'এইমাত্র যোগ করা হয়েছে',
          permissions,
        };
        setStaffList([...staffList, newMember]);
      } else {
        showAlert(data?.message || 'স্টাফ যোগ করতে ব্যর্থ হয়েছে');
      }
    } catch {
      showAlert('সার্ভার এরর');
    } finally {
      setShowAddStaffModal(false);
      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPhone('');
    }
  };

  const handleDeleteStaff = async (id: string, name: string) => {
    if (!await showConfirm(`আপনি কি নিশ্চিত যে "${name}" স্টাফ অ্যাকাউন্টটি মুছে ফেলতে চান?`)) return;
    try {
      const res = await fetch(`/api/admin/staff/${id}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      });
      if (res.ok) {
        setStaffList((prev) => prev.filter((s) => s.id !== id));
      } else {
        const d = await res.json().catch(() => ({}));
        showAlert(d?.message || 'স্টাফ অ্যাকাউন্ট মুছে ফেলা যায়নি');
      }
    } catch {
      showAlert('সার্ভার এরর');
    }
  };

  return (
    <div className="space-y-6">
      {/* SUBTAB 1: SYSTEM SETTINGS & PAYMENT CONFIGURATION */}
      {currentSubTab === 'settings' && (
        <div className="space-y-6">
          {settingsSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{settingsSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* General Info Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <FileText className="w-4 h-4 text-emerald-700" />
                <h3 className="font-black text-sm text-slate-900">প্ল্যাটফর্মের সাধারণ তথ্য</h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">প্ল্যাটফর্মের নাম</label>
                <input
                  type="text"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">হেল্পলাইন নম্বর</label>
                  <input
                    type="text"
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">সাপোর্ট ইমেইল</label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">অফিসিয়াল হোয়াটসঅ্যাপ লিংক নম্বর</label>
                <input
                  type="text"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="8801XXXXXXXXX"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">অফিস ঠিকানা</label>
                <textarea
                  rows={2}
                  value={officeAddress}
                  onChange={(e) => setOfficeAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Service Fees & MFS Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <CreditCard className="w-4 h-4 text-emerald-700" />
                <h3 className="font-black text-sm text-slate-900">সার্ভিস ফি ও অফিশিয়াল পেমেন্ট গেটওয়ে</h3>
              </div>

              {/* Service Fees */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">সহায়তাপ্রাপ্ত আবেদন সার্ভিস ফি (টাকায়)</label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 block">সাধারণ ফি</span>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-xs font-bold text-slate-400">৳</span>
                      <input
                        type="number"
                        value={standardFee}
                        onChange={(e) => setStandardFee(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 block">এক্সপ্রেস ফি</span>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-xs font-bold text-slate-400">৳</span>
                      <input
                        type="number"
                        value={expressFee}
                        onChange={(e) => setExpressFee(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 block">আর্জেন্ট ফি</span>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-xs font-bold text-slate-400">৳</span>
                      <input
                        type="number"
                        value={urgentFee}
                        onChange={(e) => setUrgentFee(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* MFS Payment Numbers */}
              <div className="space-y-3 pt-2">
                <label className="block text-xs font-bold text-slate-700">অফিশিয়াল এমএফএস অ্যাকাউন্ট নম্বর</label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-20 px-2 py-1.5 rounded-lg bg-pink-50 border border-pink-200 text-pink-700 font-bold text-xs text-center shrink-0">
                      bKash
                    </span>
                    <input
                      type="text"
                      value={bkashNumber}
                      onChange={(e) => setBkashNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-20 px-2 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 font-bold text-xs text-center shrink-0">
                      Nagad
                    </span>
                    <input
                      type="text"
                      value={nagadNumber}
                      onChange={(e) => setNagadNumber(e.target.value)}
                      placeholder="018XXXXXXXX"
                      className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-20 px-2 py-1.5 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 font-bold text-xs text-center shrink-0">
                      Rocket
                    </span>
                    <input
                      type="text"
                      value={rocketNumber}
                      onChange={(e) => setRocketNumber(e.target.value)}
                      placeholder="019XXXXXXXX"
                      className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Operational Controls & Toggles */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <h3 className="font-black text-sm text-slate-900 pb-3 border-b border-slate-100">
              সিস্টেম অপারেশন ও রিয়েল-টাইম সুইচ
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="font-black text-xs text-slate-900">মেইনটেন্যান্স মোড</h4>
                  <p className="text-[11px] text-slate-500">অন করলে প্ল্যাটফর্মে নোটিশ দেখাবে</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMaintenanceMode(!maintenanceMode)}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                    maintenanceMode ? 'bg-amber-500' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    maintenanceMode ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="font-black text-xs text-slate-900">নতুন প্রার্থী নিবন্ধন</h4>
                  <p className="text-[11px] text-slate-500">নতুন ইউজার একাউন্ট তৈরি সক্রিয়</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAllowRegistration(!allowRegistration)}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                    allowRegistration ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    allowRegistration ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="font-black text-xs text-slate-900">স্বয়ংক্রিয় স্ক্র্যাপার ক্রন</h4>
                  <p className="text-[11px] text-slate-500">সার্কুলার চেকের ব্যবধান</p>
                </div>
                <div className="w-40">
                  <CustomSelect
                    value={autoScraperCron}
                    onChange={(val: string) => setAutoScraperCron(val as any)}
                    options={[
                      { value: '6h', label: 'প্রতি ৬ ঘণ্টা' },
                      { value: '12h', label: 'প্রতি ১২ ঘণ্টা' },
                      { value: '24h', label: 'প্রতি ২৪ ঘণ্টা' }
                    ]}
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isSavingSettings && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'সব পরিবর্তন সংরক্ষণ করুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: DATABASE BACKUP & SYSTEM DIAGNOSTICS */}
      {currentSubTab === 'backup-diagnostics' && (
        <div className="space-y-6">
          {/* Top 4 DB Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">মোট চাকরিপ্রার্থী ভল্ট</p>
                <h3 className="text-xl font-black text-slate-900">{toBanglaNumber(candidates.length)} জন</h3>
                <p className="text-[11px] text-slate-500">লাইভ ডাটাবেস রেকর্ড</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">মোট আবেদন রেকর্ড</p>
                <h3 className="text-xl font-black text-slate-900">{toBanglaNumber(applications.length)} টি</h3>
                <p className="text-[11px] text-blue-700">প্রসেসিং ও হিস্ট্রি</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                <HardDrive className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">সক্রিয় সার্কুলার</p>
                <h3 className="text-xl font-black text-slate-900">{toBanglaNumber(jobs.length)} টি</h3>
                <p className="text-[11px] text-slate-500">পাবলিক পোর্টালে দৃশ্যমান</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Sliders className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">স্ক্র্যাপার ও ড্রাফটস</p>
                <h3 className="text-xl font-black text-slate-900">{toBanglaNumber(sources.length)} সোর্স</h3>
                <p className="text-[11px] text-amber-700">{toBanglaNumber(drafts.length)}টি পেন্ডিং ড্রাফট</p>
              </div>
            </div>
          </div>

          {/* Backup Action Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ১-ক্লিক ক্লাউড ও লোকাল ডাটা এক্সপোর্ট
              </span>
              <h3 className="text-lg font-black text-slate-900">সম্পূর্ণ ডাটাবেস ব্যাকআপ সংরক্ষণ করুন</h3>
              <p className="text-xs text-slate-500 max-w-xl">
                সকল চাকরি সার্কুলার, আবেদন ডাটা, প্রার্থী প্রোফাইল, স্ক্র্যাপার সোর্স ও সিস্টেম কনফিগারেশন এর সম্পূর্ণ JSON স্ন্যাপশট এক ক্লিকে ডাউনলোড করুন।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onDownloadBackup}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>ডাটাবেস ব্যাকআপ ডাউনলোড</span>
              </button>
            </div>
          </div>

          {/* Real-time Diagnostics Engine */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                  <Activity className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-black text-sm text-slate-900">এন্টারপ্রাইজ মাইক্রোসার্ভিস ডায়াগনস্টিক ইঞ্জিন</h3>
                  <p className="text-xs text-slate-500">কোর এপিআই এন্ডপয়েন্ট ও রেসপন্স টাইম নিরীক্ষা</p>
                </div>
              </div>

              <button
                type="button"
                onClick={runDiagnostics}
                disabled={isRunningDiagnostics}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isRunningDiagnostics ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>নিরীক্ষা চলছে...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>সম্পূর্ণ সিস্টেম ডায়াগনস্টিক চালান</span>
                  </>
                )}
              </button>
            </div>

            {/* Diagnostic Table */}
            {diagnosticResult ? (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between bg-emerald-50/60 p-3 rounded-xl border border-emerald-200 text-xs">
                  <span className="font-bold text-emerald-900">
                    ফলাফল: {toBanglaNumber(diagnosticResult.passed)}/{toBanglaNumber(diagnosticResult.total)} টি এন্ডপয়েন্ট উত্তীর্ণ (গড় লেটেন্সি: {toBanglaNumber(diagnosticResult.avgLatency)} ms)
                  </span>
                  <span className="text-[11px] text-slate-500">সময়: {diagnosticResult.timestamp}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-600 uppercase font-black text-[10px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">সার্ভিস নাম</th>
                        <th className="py-2.5 px-3 font-mono">এন্ডপয়েন্ট URL</th>
                        <th className="py-2.5 px-3">রেসপন্স টাইম</th>
                        <th className="py-2.5 px-3">স্ট্যাটাস</th>
                        <th className="py-2.5 px-3">বিবরণ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {diagnosticResult.checks.map((c, i) => (
                        <tr key={i} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-3 font-bold text-slate-900">{c.name}</td>
                          <td className="py-2.5 px-3 font-mono text-emerald-800">{c.url}</td>
                          <td className="py-2.5 px-3 font-mono font-bold">{toBanglaNumber(c.latency)} ms</td>
                          <td className="py-2.5 px-3">
                            {c.status === 'ok' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                                <Check className="w-3 h-3" /> সক্রিয়
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1 w-fit">
                                <X className="w-3 h-3" /> ত্রুটি
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">{c.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 text-xs">
                ডায়াগনস্টিক ফলাফল দেখতে উপরের &quot;সম্পূর্ণ সিস্টেম ডায়াগনস্টিক চালান&quot; বাটনে ক্লিক করুন।
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: STAFF & RBAC PERMISSIONS */}
      {currentSubTab === 'staff-roles' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-sm text-slate-900">স্টাফ ও রোল পারমিশন ম্যানেজমেন্ট</h3>
                <p className="text-xs text-slate-500">প্ল্যাটফর্ম অ্যাডমিন, অপারেটর ও মডারেটরদের তালিকা</p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddStaffModal(true)}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন স্টাফ যোগ করুন</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-600 uppercase font-black text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">স্টাফ আইডি</th>
                    <th className="py-2.5 px-3">নাম ও যোগাযোগ</th>
                    <th className="py-2.5 px-3">নিযুক্ত রোল</th>
                    <th className="py-2.5 px-3">পারমিশন স্কোপ</th>
                    <th className="py-2.5 px-3">স্ট্যাটাস</th>
                    <th className="py-2.5 px-3">শেষ সক্রিয়তা</th>
                    <th className="py-2.5 px-3 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {staffList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                        কোনো স্টাফ অ্যাকাউন্ট পাওয়া যায়নি।
                      </td>
                    </tr>
                  ) : staffList.map((stf) => (
                    <tr key={stf.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900 text-[11px]">{stf.id}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{stf.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {stf.email}{stf.phone && stf.phone !== 'নির্ধারিত নয়' ? ` • ${stf.phone}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          stf.role === 'সুপার অ্যাডমিন' ? 'bg-purple-100 text-purple-800' :
                          stf.role === 'টেলিটক অপারেটর' ? 'bg-blue-100 text-blue-800' :
                          stf.role === 'ফাইন্যান্স অফিসার' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {stf.role}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {stf.permissions.map((p, idx) => (
                            <span key={idx} className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px]">
                              {p}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                          <Check className="w-3 h-3" /> সক্রিয়
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-500 font-medium">
                        {stf.lastActive}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteStaff(stf.id, stf.name)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 transition-colors cursor-pointer"
                          title="স্টাফ মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add Staff Modal */}
          {showAddStaffModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h3 className="font-black text-sm text-slate-900">নতুন স্টাফ অ্যাকাউন্ট তৈরি</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddStaffModal(false)}
                    className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleAddStaff} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">স্টাফের পুরো নাম</label>
                    <input
                      type="text"
                      required
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      placeholder="নাম লিখুন..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ইমেইল ঠিকানা</label>
                    <input
                      type="email"
                      required
                      value={newStaffEmail}
                      onChange={(e) => setNewStaffEmail(e.target.value)}
                      placeholder="staff@job-portal.moshiur.pro"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">মোবাইল নম্বর</label>
                    <input
                      type="text"
                      value={newStaffPhone}
                      onChange={(e) => setNewStaffPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">নিযুক্ত পদ / রোল</label>
                    <CustomSelect
                      value={newStaffRole}
                      onChange={(val: string) => setNewStaffRole(val as any)}
                      options={[
                        { value: 'টেলিটক অপারেটর', label: 'টেলিটক অপারেটর' },
                        { value: 'ফাইন্যান্স অফিসার', label: 'ফাইন্যান্স অফিসার' },
                        { value: 'অপারেশনস মডারেটর', label: 'অপারেশনস মডারেটর' },
                        { value: 'সুপার অ্যাডমিন', label: 'সুপার অ্যাডমিন' }
                      ]}
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddStaffModal(false)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-sm"
                    >
                      অ্যাকাউন্ট যুক্ত করুন
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
