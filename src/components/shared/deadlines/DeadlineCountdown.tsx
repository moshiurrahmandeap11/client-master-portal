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
      <h4 className="text-xs sm:text-sm font-bold text-slate-700">
        আবেদনের সময়সীমা ও ডেডলাইন
      </h4>

      {status !== 'CANCELLED' && status !== 'SUSPENDED' && status !== 'CLOSED' && status !== 'UNKNOWN' ? (
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold text-slate-900">
          {hasExactTime && hours !== null ? (
            <div className="flex items-center gap-1.5 font-mono">
              <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                {toBn(days)} <span className="font-sans font-normal text-slate-600">দিন</span>
              </span>
              <span className="text-slate-400">:</span>
              <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                {toBn(hours)} <span className="font-sans font-normal text-slate-600">ঘণ্টা</span>
              </span>
              <span className="text-slate-400">:</span>
              <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                {toBn(minutes ?? 0)} <span className="font-sans font-normal text-slate-600">মিনিট</span>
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
