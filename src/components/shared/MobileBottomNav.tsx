'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, Bell, FileText, User } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '@/lib/axios';
import { storage, AuthState } from '@/lib/store';
import { useAuthSession } from '@/hooks/useAuthSession';

/**
 * Fixed mobile bottom navigation bar with 5 core tabs matching the mobile app layout.
 */
export default function MobileBottomNav() {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);
  const [auth, setAuth] = useState<AuthState>({ isLoggedIn: false, role: null, name: '' });
  const [unreadCount, setUnreadCount] = useState(0);
  const { session } = useAuthSession();

  useEffect(() => {
    setIsMounted(true);

    const syncLocal = () => {
      try {
        setAuth(storage.getAuth());
        const localUnread = storage.getNotifications().filter((n: any) => !n.read).length;
        setUnreadCount(localUnread);
      } catch {
        // Ignore storage errors on restricted environments
      }
    };

    syncLocal();
    window.addEventListener('cs_auth_changed', syncLocal);
    window.addEventListener('cs_notifications_changed', syncLocal);
    return () => {
      window.removeEventListener('cs_auth_changed', syncLocal);
      window.removeEventListener('cs_notifications_changed', syncLocal);
    };
  }, []);

  useEffect(() => {
    if (session?.isLoggedIn) {
      setAuth({
        isLoggedIn: true,
        role: session.role || 'candidate',
        name: session.user?.name || '',
        phone: session.user?.phone,
        userId: session.user?.id,
      });
    }
  }, [session]);

  const isCandidate = Boolean(isMounted && auth.isLoggedIn && auth.role === 'candidate');

  const { data: notificationsData } = useQuery({
    queryKey: ['candidate', 'notifications'],
    queryFn: async () => {
      try {
        const res = await axiosInstance.get('/api/candidate/notifications');
        return res.data?.notifications || [];
      } catch {
        return [];
      }
    },
    enabled: isCandidate,
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  useEffect(() => {
    if (Array.isArray(notificationsData)) {
      setUnreadCount(notificationsData.filter((n: any) => !(n.isRead ?? n.read)).length);
    }
  }, [notificationsData]);

  const items = [
    {
      label: 'হোম',
      href: '/',
      icon: Home,
      isActive: pathname === '/',
    },
    {
      label: 'ক্যাটাগরি',
      href: '/categories',
      icon: LayoutGrid,
      isActive: pathname?.startsWith('/categories') || pathname === '/job-categories',
    },
    {
      label: 'নোটিফিকেশন',
      href: isCandidate ? '/dashboard/notifications' : '/notifications',
      icon: Bell,
      isActive: pathname?.startsWith('/dashboard/notifications') || pathname === '/notifications',
      badge: unreadCount,
    },
    {
      label: 'আমার আবেদন',
      href: isCandidate ? '/dashboard/applications' : '/applications',
      icon: FileText,
      isActive: pathname?.startsWith('/dashboard/applications') || pathname === '/applications',
    },
    {
      label: 'প্রোফাইল',
      href: auth.role === 'admin' ? '/admin' : isCandidate ? '/dashboard/profile' : '/profile',
      icon: User,
      isActive:
        pathname?.startsWith('/dashboard/profile') ||
        pathname === '/profile' ||
        pathname === '/login',
    },
  ];

  return (
    <nav
      aria-label="মোবাইল ন্যাভিগেশন"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
                item.isActive
                  ? 'text-emerald-700 font-bold'
                  : 'text-slate-700 hover:text-emerald-700 font-medium'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 ${
                    item.isActive ? 'text-emerald-700 stroke-[2.4]' : 'text-slate-800 stroke-[1.9]'
                  }`}
                />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none ring-2 ring-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className="text-[11px] leading-tight truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
