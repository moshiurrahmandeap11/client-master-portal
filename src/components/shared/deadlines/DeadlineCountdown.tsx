'use client';


import { showAlert } from '@/lib/sweetalert';
import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Calendar, 
  Bell, 
  BellOff, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  Sparkles
} from 'lucide-react';

interface Props {
  jobId: string;
  deadlineText: string;
  initialDaysRemaining?: number;
  compact?: boolean;
  showReminderButton?: boolean;
  className?: string;
}

function toBn(n: number | string): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(n).replace(/\d/g, d => bnDigits[Number(d)]);
}

export default function DeadlineCountdown({
  jobId,
  deadlineText,
  initialDaysRemaining,
  compact = false,
  showReminderButton = true,
  className = ''
}: Props) {
  const [days, setDays] = useState<number>(initialDaysRemaining ?? 0);
  const [hours, setHours] = useState<number | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number>(0);
  const [targetMs, setTargetMs] = useState<number | null>(null);
  const [status, setStatus] = useState<string>('OPEN');
  const [labelBn, setLabelBn] = useState<string>('');
  const [badgeColor, setBadgeColor] = useState<string>('bg-emerald-50 text-emerald-800 border-emerald-200');
  const [hasExactTime, setHasExactTime] = useState<boolean>(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false);
  const [isTogglingReminder, setIsTogglingReminder] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    // Fetch authoritative deadline status from API
    fetch(`/api/jobs/${jobId}/deadline-status`)
      .then(res => res.json())
      .then(data => {
        if (!isMounted || !data.success) return;
        const ev = data.evaluation;
        setDays(ev.daysRemaining);
        setHours(ev.hoursRemaining ?? null);
        setMinutes(ev.minutesRemaining ?? null);
        const sec = ev.secondsRemaining ?? 59;
        setSeconds(sec);
        if (ev.hasExactTime && ev.hoursRemaining !== null && ev.hoursRemaining !== undefined) {
          const totalSecs =
            Math.max(0, ev.daysRemaining) * 86400 +
            Math.max(0, ev.hoursRemaining ?? 0) * 3600 +
            Math.max(0, ev.minutesRemaining ?? 0) * 60 +
            Math.max(0, sec);
          setTargetMs(Date.now() + totalSecs * 1000);
        } else {
          setTargetMs(null);
        }
        setStatus(ev.status);
        setLabelBn(ev.labelBn);
        setBadgeColor(ev.badgeColor);
        setHasExactTime(ev.hasExactTime);
        if (data.subscription) {
          setIsSubscribed(data.subscription.isSubscribed);
        }
      })
      .catch(() => {
        // Fallback to local evaluation
        if (!isMounted) return;
        if (initialDaysRemaining !== undefined) {
          setDays(initialDaysRemaining);
          if (initialDaysRemaining <= 0) {
            setStatus('CLOSED');
            setLabelBn('আবেদন শেষ হয়েছে');
            setBadgeColor('bg-slate-100 text-slate-600 border-slate-300');
          } else if (initialDaysRemaining <= 3) {
            setStatus('CLOSING_SOON');
            setLabelBn(`আবেদনের সময় বাকি ${toBn(initialDaysRemaining)} দিন`);
            setBadgeColor('bg-amber-100 text-amber-800 border-amber-300');
          } else {
            setStatus('OPEN');
            setLabelBn(`আবেদনের সময় বাকি ${toBn(initialDaysRemaining)} দিন`);
            setBadgeColor('bg-emerald-50 text-emerald-800 border-emerald-200');
          }
        }
      });

    return () => { isMounted = false; };
  }, [jobId, deadlineText, initialDaysRemaining]);

  useEffect(() => {
    if (!targetMs) return;
    const tick = () => {
      const diffSec = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setDays(Math.floor(diffSec / 86400));
      setHours(Math.floor((diffSec % 86400) / 3600));
      setMinutes(Math.floor((diffSec % 3600) / 60));
      setSeconds(diffSec % 60);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [targetMs]);

  const handleToggleReminder = async () => {
    setIsTogglingReminder(true);
    try {
      if (isSubscribed) {
        const res = await fetch(`/api/candidate/job-reminders?jobId=${jobId}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setIsSubscribed(false);
          showAlert('ডেডলাইন রিমাইন্ডার বন্ধ করা হয়েছে।');
        }
      } else {
        const res = await fetch('/api/candidate/job-reminders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId,
            leadDays: [3, 1, 0],
            channels: ['in_app']
          })
        });
        if (res.status === 401) {
          showAlert('রিমাইন্ডার সক্রিয় করতে দয়া করে লগইন করুন।');
        } else if (res.ok) {
          setIsSubscribed(true);
          showAlert('ডেডলাইন রিমাইন্ডার সফলভাবে সক্রিয় করা হয়েছে! শেষ সময়ের ৩ দিন, ১ দিন এবং শেষ দিনে নোটিফিকেশন পাবেন।');
        }
      }
    } catch {
      showAlert('সার্ভারে যোগাযোগ করতে ব্যর্থ হয়েছে।');
    } finally {
      setIsTogglingReminder(false);
    }
  };

  // Compact Pill Badge for Job Cards
  if (compact) {
    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${badgeColor} ${className}`}>
        <Clock className="w-3.5 h-3.5" />
        <span>{labelBn || deadlineText}</span>
      </div>
    );
  }

  // Simple Single-Line Countdown Strip for Job Detail Pages
  return (
    <div className={`border-t border-b border-slate-200/90 py-3 flex flex-wrap items-center justify-between gap-2.5 ${className}`}>
      <h4 className="text-xs sm:text-sm font-bold text-slate-700 flex items-center gap-2">
        {hasExactTime && status !== 'CANCELLED' && status !== 'SUSPENDED' && status !== 'CLOSED' && (
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
          </span>
        )}
        <span>আবেদনের সময়সীমা ও ডেডলাইন</span>
      </h4>

      {status !== 'CANCELLED' && status !== 'SUSPENDED' && status !== 'CLOSED' && status !== 'UNKNOWN' ? (
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold text-slate-900">
          {hasExactTime && hours !== null ? (
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 font-mono tabular-nums">
              <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs transition-transform duration-200">
                {toBn(days)} <span className="font-sans font-medium text-slate-600 text-[11px] sm:text-xs">দিন</span>
              </span>
              <span className="text-slate-400 animate-pulse">:</span>
              <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs transition-transform duration-200">
                {toBn(String(hours).padStart(2, '0'))} <span className="font-sans font-medium text-slate-600 text-[11px] sm:text-xs">ঘণ্টা</span>
              </span>
              <span className="text-slate-400 animate-pulse">:</span>
              <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs transition-transform duration-200">
                {toBn(String(minutes ?? 0).padStart(2, '0'))} <span className="font-sans font-medium text-slate-600 text-[11px] sm:text-xs">মিনিট</span>
              </span>
              <span className="text-emerald-500 animate-pulse">:</span>
              <span
                key={seconds}
                className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg shadow-2xs inline-flex items-center gap-1 animate-in fade-in duration-150"
              >
                <span>{toBn(String(seconds).padStart(2, '0'))}</span>
                <span className="font-sans font-semibold text-emerald-700 text-[11px] sm:text-xs">সেকেন্ড</span>
              </span>
            </div>
          ) : (
            <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg text-slate-800">
              {toBn(days)} দিন বাকি • শেষ তারিখ: {deadlineText}
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
          {status === 'CANCELLED' ? (
            <span className="text-rose-700">নিয়োগ কার্যক্রম বাতিল করা হয়েছে</span>
          ) : status === 'SUSPENDED' ? (
            <span className="text-amber-700">নিয়োগ কার্যক্রম সাময়িক স্থগিত</span>
          ) : (
            <span className="text-slate-500">আবেদনের সময়সীমা শেষ হয়েছে</span>
          )}
        </div>
      )}
    </div>
  );
}
