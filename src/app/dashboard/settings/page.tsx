'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { showAlert, showConfirm, toast } from '@/lib/sweetalert';
import { 
  Settings, 
  Lock, 
  ShieldCheck, 
  Download, 
  Trash2, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  KeyRound, 
  Shield, 
  User, 
  Phone, 
  Mail, 
  Check,
  Laptop,
  Globe,
  Clock,
  LogOut,
  AlertTriangle
} from 'lucide-react';
import { storage } from '@/lib/store';
import axiosInstance from '@/lib/axios';
import { CandidateProfile } from '@/types';

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Load user profile
  useEffect(() => {
    const localUser = storage.getUser();
    if (localUser) {
      setProfile(localUser);
    }

    const fetchMe = async () => {
      try {
        const [meRes, profRes] = await Promise.allSettled([
          axiosInstance.get('/api/auth/me'),
          axiosInstance.get('/api/profile')
        ]);
        const meUser = meRes.status === 'fulfilled' && meRes.value.data?.isLoggedIn ? meRes.value.data.user : null;
        const profUser = profRes.status === 'fulfilled' ? profRes.value.data?.profile : null;
        if (meUser || profUser) {
          setProfile((prev) => ({ ...(prev || {}), ...(meUser || {}), ...(profUser || {}) } as CandidateProfile));
        }
      } catch (err) {
        console.warn('Auth fetch skipped', err);
      }
    };
    fetchMe();
  }, []);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError('বর্তমান পাসওয়ার্ড প্রদান করা আবশ্যক।');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('নতুন পাসওয়ার্ড ন্যূনতম ৬ অক্ষরের হতে হবে।');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await axiosInstance.post('/api/auth/change-password', {
        oldPassword: currentPassword,
        currentPassword,
        newPassword,
        confirmPassword
      });

      const data = res.data;
      if (data?.success) {
        setPasswordSuccess(data.message || 'পাসওয়ার্ড সফলভাবে হালনাগাদ করা হয়েছে!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordSuccess(null), 5000);
      } else {
        setPasswordError(data?.message || data?.error || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে। সঠিক তথ্য প্রদান করুন।');
      }
    } catch (err: any) {
      setPasswordError(err?.response?.data?.message || err?.response?.data?.error || err.message || 'সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    if (!(await showConfirm('আপনি কি নিশ্চিত যে আপনার অ্যাকাউন্ট থেকে লগআউট করতে চান?'))) return;
    setIsLoggingOut(true);
    try {
      await axiosInstance.post('/api/auth/logout');
    } catch {}
    await storage.logout();
    setIsLoggingOut(false);
    router.refresh();
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const [userRes, docRes, appRes, savedRes] = await Promise.all([
        axiosInstance.get('/api/profile'),
        axiosInstance.get('/api/documents'),
        axiosInstance.get('/api/applications'),
        axiosInstance.get('/api/candidate/saved-jobs')
      ]);
      const data = {
        exportTimestamp: new Date().toISOString(),
        platform: 'Chakri Sheba (চাকরি সেবা)',
        profile: userRes.data.profile,
        documents: docRes.data.documents,
        applications: appRes.data.applications,
        savedJobs: savedRes.data.savedJobs
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chakrisheba-my-data-${profile?.phone || 'profile'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.fire({ icon: 'success', title: 'আপনার ব্যক্তিগত ডেটা ব্যাকআপ ডাউনলোড হয়েছে!' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'তথ্য এক্সপোর্ট করা যায়নি');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div data-testid="settings-page" className="space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-slate-800" />
          <span>অ্যাকাউন্ট সেটিংস ও নিরাপত্তা</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          পাসওয়ার্ড পরিবর্তন, অ্যাকাউন্ট ভেরিফিকেশন স্ট্যাটাস, সেশন হিস্ট্রি এবং ব্যক্তিগত ডেটা ব্যাকআপ ও প্রাইভেসি কন্ট্রোল।
        </p>
      </div>

      {/* Account Overview Card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-800" />
          <span>অ্যাকাউন্ট প্রোফাইল ও নিরাপত্তা অবস্থা</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-slate-400 font-bold block text-[10px]">অ্যাকাউন্ট স্ট্যাটাস:</span>
            <div className="flex items-center gap-1.5 pt-0.5">
              <span className="w-2 h-2 rounded-full bg-slate-900 inline-block animate-pulse"></span>
              <span className="font-black text-slate-900 text-xs">সক্রিয় (Active)</span>
            </div>
            <span className="text-[10px] text-slate-500">সকল আবেদন সুবিধা উন্মুক্ত</span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-slate-400 font-bold block text-[10px]">এনআইডি ও পরিচয়পত্র যাচাই:</span>
            <div className="flex items-center gap-1.5 pt-0.5">
              {profile?.isVerified ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-black text-emerald-800 text-xs">যাচাইকৃত (Verified)</span>
                </>
              ) : profile?.nid ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span className="font-black text-amber-800 text-xs">এনআইডি যুক্ত · যাচাইয়ের অপেক্ষায়</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span className="font-black text-rose-700 text-xs">অযাচাইকৃত</span>
                </>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] text-slate-500">
                {profile?.isVerified
                  ? 'ভল্ট ডকুমেন্ট সুরক্ষিত'
                  : profile?.nid
                    ? 'ডকুমেন্ট ভল্ট থেকে যাচাই সম্পন্ন করুন'
                    : 'এনআইডি ও ডকুমেন্ট যোগ করুন'}
              </span>
              {!profile?.isVerified && (
                <Link href={profile?.nid ? '/dashboard/vault' : '/dashboard/profile'} className="text-[10px] font-bold text-emerald-700 hover:underline shrink-0">
                  যাচাই করুন →
                </Link>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-slate-400 font-bold block text-[10px]">নিবন্ধিত মোবাইল:</span>
            <div className="flex items-center gap-1.5 pt-0.5">
              <Phone className="w-3.5 h-3.5 text-slate-500" />
              <span className="font-black font-mono text-slate-900 text-xs">{profile?.phone || 'যুক্ত করা হয়নি'}</span>
            </div>
            <span className="text-[10px] text-slate-500">ইউজারনেম: {profile?.username ? `@${String(profile.username).replace(/^@+/, '')}` : 'প্রার্থী'}</span>
          </div>
        </div>
      </div>

      {/* Password Change Section */}
      <form onSubmit={handlePasswordSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5 text-xs">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-slate-800" />
            <span>পাসওয়ার্ড পরিবর্তন</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            অ্যাকাউন্টের সুরক্ষার জন্য নিয়মিত শক্তিশালী পাসওয়ার্ড ব্যবহার করুন (ন্যূনতম ৬ অক্ষর)।
          </p>
        </div>

        {passwordSuccess && (
          <div data-testid="password-success-badge" className="p-3.5 bg-slate-100 border border-slate-200 rounded-2xl flex items-center gap-2 text-xs text-slate-900 font-bold animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-slate-700 shrink-0" />
            <span>{passwordSuccess}</span>
          </div>
        )}

        {passwordError && (
          <div data-testid="password-error-badge" className="p-3.5 bg-rose-50 border border-rose-300 rounded-2xl flex items-center gap-2 text-xs text-rose-800 font-bold animate-fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{passwordError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">বর্তমান পাসওয়ার্ড:</label>
            <input 
              type="password"
              data-testid="current-password-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="বর্তমান পাসওয়ার্ড লিখুন" 
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-slate-400 focus:bg-white transition-all text-xs" 
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">নতুন পাসওয়ার্ড:</label>
            <input 
              type="password"
              data-testid="new-password-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="কমপক্ষে ৬ অক্ষর" 
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-slate-400 focus:bg-white transition-all text-xs" 
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">নতুন পাসওয়ার্ড নিশ্চিত করুন:</label>
            <input 
              type="password"
              data-testid="confirm-password-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="পুনরায় নতুন পাসওয়ার্ড লিখুন" 
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-slate-400 focus:bg-white transition-all text-xs" 
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            data-testid="change-password-submit-btn"
            disabled={isChangingPassword}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            {isChangingPassword ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>হালনাগাদ করা হচ্ছে...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>পাসওয়ার্ড আপডেট করুন</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Active Session & Device Information Card */}
      <div data-testid="session-info-card" className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4 text-xs">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Laptop className="w-4 h-4 text-slate-800" />
          <span>সক্রিয় সেশন ও ডিভাইস নিরাপত্তা</span>
        </h3>
        <p className="text-slate-500 leading-relaxed">
          আপনার অ্যাকাউন্টে বর্তমানে সক্রিয় লগইন সেশনের তথ্য নিচে দেওয়া হলো। কোনো অচেনা ডিভাইস বা স্থান দেখতে পেলে অবিলম্বে পাসওয়ার্ড পরিবর্তন করুন।
        </p>

        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-slate-900 text-xs">বর্তমান ডিভাইস (Current Session)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                  সক্রিয়
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {(() => {
                  if (typeof window === 'undefined') return 'সক্রিয় ওয়েব ব্রাউজার • এনক্রিপ্টেড সেশন';
                  const ua = navigator.userAgent || '';
                  const os = /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Linux/i.test(ua) ? 'Linux' : 'Web Device';
                  const browser = /Edg/i.test(ua) ? 'Edge' : /Chrome/i.test(ua) ? 'Chrome' : /Firefox/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : 'Browser';
                  return `${os} • ${browser} • এনক্রিপ্টেড সেশন কুকি`;
                })()}
              </p>
            </div>
          </div>

          <div className="text-right sm:self-center">
            <span className="text-[10px] text-slate-400 block">অথেনটিকেটেড সেশন</span>
            <span className="text-[10px] text-emerald-700 font-semibold block">
              {typeof window !== 'undefined' && window.location.protocol === 'https:'
                ? 'সুরক্ষিত কানেকশন (HTTPS)'
                : 'লোকাল সেশন (HTTP)'}
            </span>
          </div>
        </div>
      </div>

      {/* Data Export & Privacy */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4 text-xs">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-slate-800" />
          <span>ব্যক্তিগত ডেটা ব্যাকআপ ও অধিকার (GDPR Compliance)</span>
        </h3>
        <p className="text-slate-500 leading-relaxed">
          চাকরি সেবার প্রাইভেসি নীতি অনুযায়ী আপনি যেকোনো সময় আপনার অ্যাকাউন্টে সংরক্ষিত বায়োডাটা, শিক্ষাগত সনদ তথ্য, টেলিটক আবেদনের হিস্ট্রি এবং ওয়ালেট ট্রানজেকশন ডেটা এক ক্লিকে সম্পূর্ণ ব্যাকআপ হিসেবে ডাউনলোড করে নিতে পারবেন।
        </p>
        <div className="pt-2">
          <button
            type="button"
            data-testid="export-data-btn"
            onClick={handleExportData}
            disabled={isExporting}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 active:scale-[0.99] text-slate-800 rounded-xl font-bold flex items-center gap-2 transition-colors cursor-pointer"
          >
            {isExporting ? <RefreshCw className="w-4 h-4 animate-spin text-slate-700" /> : <Download className="w-4 h-4 text-slate-800" />}
            <span>{isExporting ? 'ডেটা প্রস্তুত হচ্ছে...' : 'আমার সমস্ত ডেটা ডাউনলোড করুন (JSON Format)'}</span>
          </button>
        </div>
      </div>

      {/* Danger Zone: Logout */}
      <div className="bg-rose-50/60 p-6 sm:p-8 rounded-3xl border border-rose-200 shadow-sm space-y-4 text-xs">
        <h3 className="font-bold text-sm text-rose-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600" />
          <span>অ্যাকাউন্ট নিরাপত্তা ও সাইন-আউট</span>
        </h3>
        <p className="text-rose-800 leading-relaxed">
          পাবলিক বা শেয়ার্ড কম্পিউটারে কাজ শেষ হলে সবসময় আপনার চাকরি সেবা অ্যাকাউন্ট থেকে নিরাপদভাবে লগআউট করা নিশ্চিত করুন।
        </p>
        <div className="pt-1">
          <button
            type="button"
            data-testid="logout-btn"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
          >
            <LogOut className="w-4 h-4" />
            <span>{isLoggingOut ? 'লগআউট হচ্ছে...' : 'অ্যাকাউন্ট থেকে লগআউট করুন'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}