'use client';

import React, { useState, useEffect } from 'react';
import { Briefcase, Bell, Check, Save, MessageSquare, Mail, Phone, MapPin, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { storage } from '@/lib/store';
import { fetchWithAuth } from '@/lib/axios';
import { CustomSelect } from '@/components/ui/Select';
import { toBanglaNumber } from '@/lib/utils';

export default function JobAlertsPage() {
  const [categories, setCategories] = useState<string[]>([
    'বিসিএস ও সরকারি চাকরি',
    'ব্যাংক ও আর্থিক প্রতিষ্ঠান'
  ]);
  const [district, setDistrict] = useState('ঢাকা');
  const [whatsappAlert, setWhatsappAlert] = useState(true);
  const [smsAlert, setSmsAlert] = useState(true);
  const [emailAlert, setEmailAlert] = useState(true);
  const [frequency, setFrequency] = useState('daily');
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isTestingAlert, setIsTestingAlert] = useState(false);
  const [testSuccess, setTestSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [liveCategories, setLiveCategories] = useState<Array<{ id?: string; slug?: string; label: string }>>([]);

  const defaultCategories: Array<{ id?: string; slug?: string; label: string }> = [
    { slug: 'govt', label: 'সরকারি চাকরি' },
    { slug: 'bank', label: 'ব্যাংক ও আর্থিক প্রতিষ্ঠান' },
    { slug: 'teacher', label: 'শিক্ষক নিয়োগ (NTRCA ও প্রাইমারি)' },
    { slug: 'ngo', label: 'এনজিও (NGO) চাকরি' },
    { slug: 'it', label: 'আইটি ও সফটওয়্যার জবস' },
    { slug: 'engineer', label: 'প্রকৌশল ও ইঞ্জিনিয়ারিং' },
    { slug: 'defense', label: 'প্রতিরক্ষা ও পুলিশ বাহিনী' },
    { slug: 'railway', label: 'রেলওয়ে ও যোগাযোগ সেক্টর' }
  ];

  const categoryOptions = liveCategories.length > 0 ? liveCategories : defaultCategories;

  const popularDistricts = ['ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'খুলনা', 'সিলেট', 'বরিশাল', 'রংপুর', 'ময়মনসিংহ', 'কুমিল্লা'];

  // Load preferences and live categories from API on mount
  useEffect(() => {
    let isMounted = true;
    fetchWithAuth('/api/jobs/categories', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!isMounted) return;
        const list = Array.isArray(data?.categories) ? data.categories : Array.isArray(data?.data) ? data.data : [];
        if (list.length > 0) {
          const mapped = list
            .map((c: any) => ({
              id: c.id ? String(c.id) : undefined,
              slug: c.slug ? String(c.slug) : undefined,
              label: String(c.titleBn || c.nameBn || c.name || c.title || '').trim(),
            }))
            .filter((c: any) => Boolean(c.label));
          if (mapped.length > 0) setLiveCategories(mapped);
        }
      })
      .catch(() => {});

    const fetchPrefs = async () => {
      setIsLoading(true);
      try {
        const res = await fetchWithAuth('/api/candidate/alerts', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.alertPreferences && isMounted) {
            const prefs = data.alertPreferences;
            if (Array.isArray(prefs.categories)) {
              setCategories(prefs.categories);
            }
            if (Array.isArray(prefs.districts) && prefs.districts.length > 0) {
              setDistrict(prefs.districts.join(', '));
            }
            if (typeof prefs.whatsappAlert === 'boolean') setWhatsappAlert(prefs.whatsappAlert);
            if (typeof prefs.smsAlert === 'boolean') setSmsAlert(prefs.smsAlert);
            if (typeof prefs.emailAlert === 'boolean') setEmailAlert(prefs.emailAlert);
            if (prefs.frequency) setFrequency(prefs.frequency);
          }
        }
      } catch (err) {
        console.warn('Failed to load alert preferences from API', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPrefs();
    return () => { isMounted = false; };
  }, []);

  const isCategorySelected = (opt: { id?: string; slug?: string; label: string }) => {
    const candidates = [opt.label, opt.slug, opt.id].filter(Boolean).map((s) => String(s).toLowerCase());
    return categories.some((selected) => {
      const s = String(selected).toLowerCase();
      return candidates.some((c) => c === s || s.includes(c) || c.includes(s));
    });
  };

  const toggleCategory = (opt: { id?: string; slug?: string; label: string }) => {
    setCategories(prev => {
      const matched = isCategorySelected(opt);
      if (matched) {
        const candidates = [opt.label, opt.slug, opt.id].filter(Boolean).map((s) => String(s).toLowerCase());
        return prev.filter((item) => {
          const s = String(item).toLowerCase();
          return !candidates.some((c) => c === s || s.includes(c) || c.includes(s));
        });
      }
      return [...prev, opt.label];
    });
  };

  const parsedDistricts = district
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean);

  const toggleDistrictPill = (d: string) => {
    const exists = parsedDistricts.includes(d);
    const next = exists ? parsedDistricts.filter((x) => x !== d) : [...parsedDistricts, d];
    setDistrict(next.join(', '));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      const districtsList = parsedDistricts.length > 0 ? parsedDistricts : ['ঢাকা'];
      const payload = {
        categories,
        districts: districtsList,
        district: districtsList.join(', '),
        whatsappAlert,
        smsAlert,
        emailAlert,
        frequency
      };

      const res = await fetchWithAuth('/api/candidate/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        setErrorMessage(data.error || 'অ্যালার্ট পছন্দ সংরক্ষণ করতে সমস্যা হয়েছে।');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'নেটওয়ার্ক সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTestAlert = async () => {
    setIsTestingAlert(true);
    setTestSuccess(false);
    setErrorMessage(null);

    try {
      const districtsList = parsedDistricts.length > 0 ? parsedDistricts : ['ঢাকা'];
      const payload = {
        categories,
        districts: districtsList,
        district: districtsList.join(', '),
        whatsappAlert,
        smsAlert,
        emailAlert,
        frequency,
        sendTestAlert: true
      };

      const res = await fetchWithAuth('/api/candidate/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setTestSuccess(true);
        window.dispatchEvent(new Event('cs_notifications_changed'));
        setTimeout(() => setTestSuccess(false), 5000);
      } else {
        setErrorMessage(data.error || 'টেস্ট অ্যালার্ট পাঠানো যায়নি।');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'টেস্ট অ্যালার্টে সমস্যা হয়েছে।');
    } finally {
      setIsTestingAlert(false);
    }
  };

  return (
    <div data-testid="job-alerts-page" className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-slate-800" />
            <span>ব্যক্তিগত জব অ্যালার্ট পছন্দসমূহ</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            আপনার পছন্দের ক্যাটাগরি ও জেলা অনুযায়ী নতুন সার্কুলার প্রকাশিত হওয়ামাত্রই এসএমএস, হোয়াটসঅ্যাপ ও ইমেইলে নোটিফিকেশন পান।
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {saveSuccess && (
            <span data-testid="alert-success-badge" className="px-3.5 py-1.5 bg-slate-100 text-slate-800 text-xs font-bold rounded-full flex items-center gap-1.5 border border-slate-200 animate-fade-in self-start">
              <Check className="w-4 h-4 text-slate-700" />
              <span>অ্যালার্ট সংরক্ষিত হয়েছে!</span>
            </span>
          )}

          {testSuccess && (
            <span data-testid="test-alert-success-badge" className="px-3.5 py-1.5 bg-blue-100 text-blue-800 text-xs font-bold rounded-full flex items-center gap-1.5 border border-blue-200 animate-fade-in self-start">
              <Bell className="w-4 h-4 text-blue-600" />
              <span>টেস্ট অ্যালার্ট পাঠানো হয়েছে! নোটিফিকেশন চেক করুন।</span>
            </span>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-xs text-rose-800">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form data-testid="job-alerts-form" onSubmit={handleSave} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        {/* Categories */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-2">
              <span>যেসব ক্যাটাগরির চাকরির অ্যালার্ট চান:</span>
              {isLoading && <RefreshCw className="w-3.5 h-3.5 text-slate-400 animate-spin" />}
            </label>
            <span className="text-[11px] font-bold text-emerald-700">নির্বাচিত: {toBanglaNumber(categories.length)} টি</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {categoryOptions.map((opt, idx) => {
              const isChecked = isCategorySelected(opt);
              return (
                <button
                  type="button"
                  key={opt.id || opt.slug || idx}
                  data-testid={`category-btn-${idx}`}
                  onClick={() => toggleCategory(opt)}
                  className={`p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all flex items-center justify-between text-left ${
                    isChecked ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-2xs' : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isChecked && <Check className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* District & Frequency */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-4 border-t border-slate-100">
          <div className="space-y-2">
            <label className="font-bold text-slate-800 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-800" />
              <span>পছন্দের জেলা (হোম বা কাজের এলাকা):</span>
            </label>
            <input
              type="text"
              data-testid="district-input"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="যেমন: ঢাকা, চট্টগ্রাম, রাজশাহী..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-slate-400 focus:bg-white transition-all text-xs font-medium text-slate-800"
            />
            {/* Quick District Pills */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {popularDistricts.map(d => (
                <button
                  key={d}
                  type="button"
                  data-testid={`district-pill-${d}`}
                  onClick={() => toggleDistrictPill(d)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                    parsedDistricts.includes(d) ? 'bg-slate-900 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="font-bold text-slate-800 flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-slate-800" />
              <span>অ্যালার্ট পাঠানোর ফ্রিকোয়েন্সি:</span>
            </label>
            <CustomSelect
              value={frequency}
              onChange={(val) => setFrequency(val)}
              buttonClassName="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
              options={[
                { value: 'instant', label: 'সার্কুলার প্রকাশের সাথে সাথে সরাসরি ইনস্ট্যান্ট অ্যালার্ট (Instant)' },
                { value: 'daily', label: 'প্রতিদিন রাত ৮টায় সমন্বিত সার্কুলার ডাইজেস্ট (Daily)' },
                { value: 'weekly', label: 'সাপ্তাহিক চাকরির খবর ও ডেডলাইন রিমাইন্ডার (Weekly)' },
              ]}
            />
            <p className="text-[11px] text-slate-400">
              {frequency === 'instant' ? 'নতুন সার্কুলার অনুমোদিত হওয়ামাত্রই তাৎক্ষণিক নোটিফিকেশন যাবে।' :
               frequency === 'daily' ? 'সারাদিনের সেরা সার্কুলারগুলো নিয়ে প্রতিদিন ১টি কনসোলিডেটেড মেসেজ যাবে।' :
               'প্রতি শুক্রবার সপ্তাহের সকল শীর্ষ চাকরির তালিকা পাঠানো হবে।'}
            </p>
          </div>
        </div>

        {/* Notification Channels */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <label className="text-xs font-bold text-slate-800 block">নোটিফিকেশন চ্যানেল নির্বাচন:</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* WhatsApp */}
            <label className={`p-3 rounded-2xl border flex items-start gap-3 cursor-pointer transition-all ${
              whatsappAlert ? 'bg-emerald-50/50 border-emerald-400 text-slate-900' : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}>
              <input
                type="checkbox"
                data-testid="whatsapp-checkbox"
                checked={whatsappAlert}
                onChange={(e) => setWhatsappAlert(e.target.checked)}
                className="mt-0.5 rounded text-slate-800 focus:ring-slate-400/20"
              />
              <div className="space-y-0.5">
                <span className="font-bold text-xs flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-700" />
                  <span>হোয়াটসঅ্যাপ (WhatsApp)</span>
                </span>
                <p className="text-[10px] text-slate-500">জরুরি সার্কুলার ও অ্যাডমিট নোটিশ সরাসরি হোয়াটসঅ্যাপে</p>
              </div>
            </label>

            {/* SMS */}
            <label className={`p-3 rounded-2xl border flex items-start gap-3 cursor-pointer transition-all ${
              smsAlert ? 'bg-emerald-50/50 border-emerald-400 text-slate-900' : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}>
              <input
                type="checkbox"
                data-testid="sms-checkbox"
                checked={smsAlert}
                onChange={(e) => setSmsAlert(e.target.checked)}
                className="mt-0.5 rounded text-slate-800 focus:ring-slate-400/20"
              />
              <div className="space-y-0.5">
                <span className="font-bold text-xs flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-700" />
                  <span>মোবাইল এসএমএস (SMS)</span>
                </span>
                <p className="text-[10px] text-slate-500">আবেদনের পিন ও ভেরিফিকেশন এসএমএস অ্যালার্ট</p>
              </div>
            </label>

            {/* Email */}
            <label className={`p-3 rounded-2xl border flex items-start gap-3 cursor-pointer transition-all ${
              emailAlert ? 'bg-emerald-50/50 border-emerald-400 text-slate-900' : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}>
              <input
                type="checkbox"
                data-testid="email-checkbox"
                checked={emailAlert}
                onChange={(e) => setEmailAlert(e.target.checked)}
                className="mt-0.5 rounded text-slate-800 focus:ring-slate-400/20"
              />
              <div className="space-y-0.5">
                <span className="font-bold text-xs flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-700" />
                  <span>ইমেইল বুলেটিন (Email)</span>
                </span>
                <p className="text-[10px] text-slate-500">ইনবক্সে বিস্তারিত পিডিএফ লিংকসহ চাকরির তালিকা</p>
              </div>
            </label>
          </div>
        </div>

        {/* Footer / Save Action & Test Alert Button */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-slate-700" />
            <span>প্রার্থীরা যেকোনো সময় তাদের অ্যালার্ট পছন্দ পরিবর্তন বা বন্ধ করতে পারেন।</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              data-testid="send-test-alert-btn"
              onClick={handleSendTestAlert}
              disabled={isTestingAlert || isSaving}
              className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {isTestingAlert ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                  <span>পাঠানো হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4 text-slate-800 shrink-0" />
                  <span>টেস্ট অ্যালার্ট পাঠান</span>
                </>
              )}
            </button>

            <button
              type="submit"
              data-testid="save-alerts-btn"
              disabled={isSaving}
              className="w-full sm:w-auto px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>সংরক্ষণ করা হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>সেটিংস সেভ করুন</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}