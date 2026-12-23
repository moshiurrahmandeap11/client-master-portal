'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldAlert } from 'lucide-react';

interface AdminRouteGuardProps {
  children: React.ReactNode;
}

/**
 * Frontend route guard for /admin/* sub-pages.
 * Strictly validates the isolated admin httpOnly session cookie via /api/auth/me?scope=admin
 * (with automatic /api/auth/refresh-token?scope=admin fallback) before rendering any admin UI.
 */
export default function AdminRouteGuard({ children }: AdminRouteGuardProps) {
  const router = useRouter();
  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'unauthorized'>('checking');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const verifyAdmin = async () => {
      try {
        const meRes = await fetch('/api/auth/me?scope=admin', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          signal: controller.signal,
        });

        if (meRes.ok) {
          const meData = await meRes.json();
          const role = String(meData?.role || meData?.user?.role || '').toLowerCase();
          if (meData?.isLoggedIn && (role === 'admin' || role === 'operator')) {
            if (active) setAuthState('authorized');
            return;
          }
        } else if (meRes.status === 401) {
          const refRes = await fetch('/api/auth/refresh-token?scope=admin', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scope: 'admin' }),
            signal: controller.signal,
          });
          if (refRes.ok) {
            const refData = await refRes.json();
            const role = String(refData?.role || refData?.user?.role || '').toLowerCase();
            if (role === 'admin' || role === 'operator') {
              if (active) setAuthState('authorized');
              return;
            }
          }
        }

        if (active) {
          setAuthState('unauthorized');
          router.replace('/admin');
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        if (active) {
          setAuthState('unauthorized');
          router.replace('/admin');
        }
      }
    };

    verifyAdmin();
    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  if (authState !== 'authorized') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-2.5">
          {authState === 'unauthorized' ? (
            <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
          ) : (
            <Loader2 className="w-8 h-8 text-emerald-700 animate-spin mx-auto" />
          )}
          <p className="text-xs font-bold text-slate-600">
            {authState === 'unauthorized'
              ? 'অনুমতি নেই — অ্যাডমিন লগইনে পাঠানো হচ্ছে...'
              : 'অ্যাডমিন অ্যাক্সেস যাচাই হচ্ছে...'}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
