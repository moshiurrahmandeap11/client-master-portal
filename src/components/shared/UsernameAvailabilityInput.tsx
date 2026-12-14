'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

interface UsernameAvailabilityInputProps {
  value: string;
  initialUsername?: string;
  excludeId?: string;
  onChange: (nextUsername: string) => void;
  onValidityChange?: (isValid: boolean) => void;
  label?: string;
  required?: boolean;
  inputClassName?: string;
}

type CheckStatus = 'idle' | 'checking' | 'current' | 'available' | 'unavailable';

export default function UsernameAvailabilityInput({
  value,
  initialUsername = '',
  excludeId,
  onChange,
  onValidityChange,
  label = 'ইউজারনেম (Username)',
  required = false,
  inputClassName = '',
}: UsernameAvailabilityInputProps) {
  const [status, setStatus] = useState<CheckStatus>('idle');
  const [message, setMessage] = useState<string>('');
  const onValidityRef = useRef(onValidityChange);
  onValidityRef.current = onValidityChange;

  const cleanValue = String(value || '').trim().replace(/^@+/, '').toLowerCase();
  const cleanInitial = String(initialUsername || '').trim().replace(/^@+/, '').toLowerCase();

  useEffect(() => {
    if (!cleanValue) {
      setStatus(required ? 'unavailable' : 'idle');
      setMessage(required ? 'ইউজারনেম দিন।' : '');
      onValidityRef.current?.(!required);
      return;
    }

    if (cleanInitial && cleanValue === cleanInitial) {
      setStatus('current');
      setMessage('বর্তমান ইউজারনেম');
      onValidityRef.current?.(true);
      return;
    }

    if (cleanValue.length < 3) {
      setStatus('unavailable');
      setMessage('ইউজারনেম কমপক্ষে ৩ অক্ষরের হতে হবে।');
      onValidityRef.current?.(false);
      return;
    }

    if (!/^[a-z0-9][a-z0-9._]*[a-z0-9]$/.test(cleanValue) || cleanValue.includes('..')) {
      setStatus('unavailable');
      setMessage('শুধু ইংরেজি ছোট হাতের অক্ষর (a-z), সংখ্যা (0-9), ডট (.) ও আন্ডারস্কোর (_) ব্যবহার করুন।');
      onValidityRef.current?.(false);
      return;
    }

    const controller = new AbortController();
    setStatus('checking');
    setMessage('যাচাই করা হচ্ছে...');

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ username: cleanValue });
        if (excludeId) params.set('excludeId', excludeId);

        const res = await fetch(`/api/auth/check-username?${params.toString()}`, {
          credentials: 'include',
          cache: 'no-store',
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (controller.signal.aborted) return;

        if (res.ok && data?.success) {
          if (data.isCurrent) {
            setStatus('current');
            setMessage(data.message || 'বর্তমান ইউজারনেম');
            onValidityRef.current?.(true);
          } else if (data.available) {
            setStatus('available');
            setMessage(data.message || 'ইউজারনেমটি ব্যবহারযোগ্য!');
            onValidityRef.current?.(true);
          } else {
            setStatus('unavailable');
            setMessage(data.message || 'এই ইউজারনেমটি ইতিমধ্যে ব্যবহৃত হয়েছে।');
            onValidityRef.current?.(false);
          }
        } else {
          setStatus('idle');
          setMessage('');
          onValidityRef.current?.(true);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setStatus('idle');
        setMessage('');
        onValidityRef.current?.(true);
      }
    }, 380);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cleanValue, cleanInitial, excludeId, required]);

  const borderTone =
    status === 'available'
      ? 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/20'
      : status === 'unavailable'
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-slate-200 focus:border-slate-400 focus:ring-slate-400/15';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="font-bold text-slate-700 text-xs">
          {label}
          {required && <span className="text-rose-600 ml-0.5 font-bold" aria-hidden="true">*</span>}
        </label>
        {status === 'checking' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>যাচাই হচ্ছে...</span>
          </span>
        )}
        {status === 'available' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>ব্যবহারযোগ্য</span>
          </span>
        )}
        {status === 'unavailable' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
            <XCircle className="w-3.5 h-3.5" />
            <span>গ্রহণযোগ্য নয়</span>
          </span>
        )}
      </div>

      <div className="relative flex items-center">
        <span className="absolute left-3.5 text-slate-400 font-mono font-bold text-xs select-none">@</span>
        <input
          type="text"
          value={cleanValue}
          onChange={(e) => {
            const sanitized = e.target.value.replace(/^@+/, '').replace(/\s+/g, '').toLowerCase();
            onChange(sanitized);
          }}
          placeholder="username"
          autoComplete="off"
          spellCheck={false}
          className={`w-full pl-7 pr-9 py-2.5 bg-slate-50 border rounded-xl font-mono text-xs text-slate-900 focus:bg-white focus:ring-2 outline-none transition-colors ${borderTone} ${inputClassName}`}
        />
        <div className="absolute right-3 flex items-center pointer-events-none">
          {status === 'checking' && <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />}
          {status === 'available' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
          {status === 'unavailable' && <XCircle className="w-4 h-4 text-rose-500" />}
        </div>
      </div>

      {message && status !== 'checking' && (
        <p
          className={`text-[11px] font-medium ${
            status === 'available'
              ? 'text-emerald-700'
              : status === 'unavailable'
              ? 'text-rose-600'
              : 'text-slate-500'
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
