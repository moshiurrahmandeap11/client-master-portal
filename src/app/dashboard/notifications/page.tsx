'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  Check, 
  Clock, 
  Calendar, 
  FileText, 
  ChevronRight, 
  Trash2, 
  CheckCheck, 
  Filter, 
  RefreshCw,
  AlertTriangle,
  Info
} from 'lucide-react';
import { NotificationItem } from '@/types';
import { storage } from '@/lib/store';
import { axiosInstance, fetchWithAuth } from '@/lib/axios';
import { showError } from '@/lib/sweetalert';
import { formatSafeDateBn, toBanglaNumber } from '@/lib/utils';
import { useUrlTab } from '@/hooks/useUrlTab';

const formatNotifDateBn = (raw?: string): string => formatSafeDateBn(raw, true);

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useUrlTab<'all' | 'deadline' | 'application' | 'system'>('all', {
    validTabs: ['all', 'deadline', 'application', 'system'],
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await axiosInstance.get('/api/candidate/notifications');
      const data = res.data;
      const rawList = Array.isArray(data?.notifications)
        ? data.notifications
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
        ? data
        : null;

      if (rawList !== null) {
        const normalized = rawList.map((n: any) => ({
          ...n,
          read: Boolean(n.read ?? n.isRead ?? false),
          date: n.date || n.createdAt || new Date().toISOString(),
          link: n.link || n.actionUrl,
        }));
        setNotifications(normalized);
        setUnreadCount(
          typeof data?.unreadCount === 'number'
            ? data.unreadCount
            : normalized.filter((n: any) => !n.read).length
        );
        setIsLoading(false);
        return;
      }
    } catch {
      // Fallback to local storage if offline
    }

    // Local storage fallback
    const local = storage.getNotifications();
    setNotifications(local);
    setUnreadCount(local.filter(n => !n.read).length);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    const prevNotifications = notifications;
    const prevUnread = unreadCount;
    // 1. Optimistic local update
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
    storage.markNotificationRead(id);
    window.dispatchEvent(new Event('cs_notifications_changed'));

    // 2. Server API update
    try {
      const token = storage.getToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetchWithAuth('/api/candidate/notifications', {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: JSON.stringify({ id })
      });
      if (!res.ok) {
        setNotifications(prevNotifications);
        setUnreadCount(prevUnread);
        showError('নোটিফিকেশন স্ট্যাটাস আপডেট করা যায়নি।');
      }
    } catch {
      setNotifications(prevNotifications);
      setUnreadCount(prevUnread);
      showError('নেটওয়ার্ক ত্রুটির কারণে নোটিফিকেশন আপডেট ব্যর্থ হয়েছে।');
    }
  };

  const handleMarkAllRead = async () => {
    const prevNotifications = notifications;
    const prevUnread = unreadCount;
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
    storage.getNotifications().forEach(n => storage.markNotificationRead(n.id));
    window.dispatchEvent(new Event('cs_notifications_changed'));

    try {
      const token = storage.getToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetchWithAuth('/api/candidate/notifications', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ all: true })
      });
      if (!res.ok) {
        setNotifications(prevNotifications);
        setUnreadCount(prevUnread);
        showError('সবগুলো পড়া হিসেবে চিহ্নিত করা যায়নি।');
      }
    } catch {
      setNotifications(prevNotifications);
      setUnreadCount(prevUnread);
      showError('নেটওয়ার্ক ত্রুটির কারণে আপডেট ব্যর্থ হয়েছে।');
    }
  };

  const handleDelete = async (id: string) => {
    const prevNotifications = notifications;
    const prevUnread = unreadCount;
    const deleted = notifications.find(n => n.id === id);
    setNotifications(prev => prev.filter(n => n.id !== id));
    if (deleted && !deleted.read) {
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    window.dispatchEvent(new Event('cs_notifications_changed'));

    try {
      const token = storage.getToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetchWithAuth(`/api/candidate/notifications?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers
      });
      if (!res.ok) {
        setNotifications(prevNotifications);
        setUnreadCount(prevUnread);
        showError('নোটিফিকেশন মুছে ফেলা যায়নি।');
      }
    } catch {
      setNotifications(prevNotifications);
      setUnreadCount(prevUnread);
      showError('নেটওয়ার্ক ত্রুটির কারণে নোটিফিকেশন মোছা যায়নি।');
    }
  };

  const getNotifCategory = (n: NotificationItem): 'deadline' | 'application' | 'system' => {
    const t = String(n.type || '').toLowerCase();
    const text = `${n.title || ''} ${n.message || ''}`;
    if (t === 'wallet' || t === 'recharge' || /(রিচার্জ|ওয়ালেট|ব্যালেন্স|recharge|wallet)/i.test(text)) {
      return 'system';
    }
    if (t === 'deadline' || t === 'warning' || /(ডেডলাইন|শেষ\s*সময়|শেষ\s*দিন|জরুরি\s*অ্যালার্ট|মেয়াদ|expired)/i.test(text)) {
      return 'deadline';
    }
    if (t === 'application' || t === 'admit' || t === 'exam' || /(আবেদন|প্রবেশপত্র|পরীক্ষা|টেলিটক|admit)/i.test(text)) {
      return 'application';
    }
    return 'system';
  };

  const handleOpenNotificationLink = async (e: React.MouseEvent, link: string) => {
    if (!link.startsWith('/jobs/')) return;
    e.preventDefault();
    const slugOrId = decodeURIComponent(link.replace('/jobs/', '').split('?')[0]);
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(slugOrId)}`, { cache: 'no-store' });
      if (res.status === 404) {
        showError('এই সার্কুলারটি মুছে ফেলা হয়েছে বা মেয়াদ শেষ হয়েছে।');
        router.push('/jobs');
        return;
      }
    } catch {
      // Proceed to route on network error
    }
    router.push(link);
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'all') return true;
    return getNotifCategory(n) === activeTab;
  });

  return (
    <div data-testid="notifications-page" className="space-y-4 sm:space-y-6 w-full max-w-full overflow-x-hidden pb-6 sm:pb-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 flex flex-wrap items-center gap-2 leading-tight">
            <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-slate-800 shrink-0" />
            <span>নোটিফিকেশন ও অ্যালার্ট সেন্টার</span>
            {unreadCount > 0 && (
              <span data-testid="unread-badge-counter" className="px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-bold bg-rose-600 text-white shrink-0">
                {toBanglaNumber(unreadCount)}টি নতুন
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
            আপনার সংরক্ষিত চাকরির ডেডলাইন, সার্কুলার পরিবর্তন, আবেদন ও পরীক্ষার সার্বক্ষণিক আপডেট।
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0 self-end sm:self-center">
          {unreadCount > 0 && (
            <button
              data-testid="mark-all-read-btn"
              onClick={handleMarkAllRead}
              className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-100 text-slate-800 hover:bg-slate-200/80 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4 shrink-0" />
              <span>সব পড়া হয়েছে</span>
            </button>
          )}
          <button
            onClick={fetchNotifications}
            className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 sm:bg-transparent hover:bg-slate-100 border border-slate-200 sm:border-transparent rounded-xl transition-colors cursor-pointer shrink-0"
            title="রিফ্রেশ"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 sm:gap-2 border-b border-slate-200 pb-2.5 overflow-x-auto sm:flex-wrap sm:overflow-visible -mx-1 px-1 sm:mx-0 sm:px-0">
        <button
          data-testid="tab-all"
          onClick={() => setActiveTab('all')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
          }`}
        >
          সব নোটিফিকেশন ({toBanglaNumber(notifications.length)})
        </button>
        <button
          data-testid="tab-deadline"
          onClick={() => setActiveTab('deadline')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'deadline'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
          }`}
        >
          ডেডলাইন ও জরুরি অ্যালার্ট ({toBanglaNumber(notifications.filter(n => getNotifCategory(n) === 'deadline').length)})
        </button>
        <button
          data-testid="tab-application"
          onClick={() => setActiveTab('application')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'application'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
          }`}
        >
          আবেদন ও পরীক্ষা ({toBanglaNumber(notifications.filter(n => getNotifCategory(n) === 'application').length)})
        </button>
        <button
          data-testid="tab-system"
          onClick={() => setActiveTab('system')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'system'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
          }`}
        >
          সিস্টেম নোটিশ ({toBanglaNumber(notifications.filter(n => getNotifCategory(n) === 'system').length)})
        </button>
      </div>

      {/* Notification List */}
      {filteredNotifications.length > 0 ? (
        <div className="space-y-3">
          {filteredNotifications.map((n) => (
            <div
              key={n.id}
              data-testid="notification-card"
              className={`p-3.5 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${
                n.read 
                  ? 'bg-white border-slate-200 shadow-xs' 
                  : 'bg-emerald-50/40 border-emerald-200 shadow-sm'
              }`}
            >
              <div className="space-y-1.5 min-w-0 flex-1 max-w-2xl">
                <div className="flex items-start sm:items-center gap-2">
                  {!n.read && (
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-900 animate-pulse shrink-0 mt-1 sm:mt-0" />
                  )}
                  {n.type === 'deadline' ? (
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                  ) : n.type === 'application' || n.type === 'admit' || n.type === 'exam' ? (
                    <FileText className="w-4 h-4 text-blue-600 shrink-0 mt-0.5 sm:mt-0" />
                  ) : (
                    <Info className="w-4 h-4 text-slate-700 shrink-0 mt-0.5 sm:mt-0" />
                  )}
                  <h3 className="font-bold text-sm text-slate-900 break-words leading-snug">{n.title}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed break-words">{n.message}</p>
                <div className="text-[11px] text-slate-400 flex items-center gap-2">
                  <span>{formatNotifDateBn(n.date)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-slate-100 sm:border-t-0">
                {!n.read && (
                  <button
                    data-testid="mark-read-btn"
                    onClick={() => handleMarkRead(n.id)}
                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    পড়া হয়েছে
                  </button>
                )}
                {n.link && (
                  <Link
                    href={n.link}
                    onClick={(e) => handleOpenNotificationLink(e, n.link!)}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>দেখুন</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                <button
                  data-testid="delete-notif-btn"
                  onClick={() => handleDelete(n.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  title="মুছুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length > 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-6 sm:p-10 text-center space-y-3">
          <Bell className="w-9 h-9 text-slate-300 mx-auto" />
          <h3 className="font-bold text-sm sm:text-base text-slate-800">এই ক্যাটাগরিতে কোনো নোটিফিকেশন নেই</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            অন্যান্য নোটিফিকেশন দেখতে উপরের &quot;সব নোটিফিকেশন&quot; ট্যাব নির্বাচন করুন।
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="inline-block px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold mt-2 cursor-pointer"
          >
            সব নোটিফিকেশন দেখুন
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-6 sm:p-12 text-center space-y-3">
          <Bell className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-sm sm:text-base text-slate-800">কোনো নোটিফিকেশন নেই</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            আপনার পছন্দের চাকরি সেভ করে রাখুন এবং ডেডলাইন রিমাইন্ডার অন করলে সময়মতো গুরুত্বপূর্ণ নোটিফিকেশন পাবেন।
          </p>
          <Link
            href="/jobs"
            className="inline-block px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold mt-2 cursor-pointer"
          >
            সার্কুলার ব্রাউজ করুন
          </Link>
        </div>
      )}
    </div>
  );
}
