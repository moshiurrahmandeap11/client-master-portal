'use client';

import React, { useEffect, useState } from 'react';
import { Download, MoreVertical, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INSTALLED_KEY = 'cs_pwa_installed';
const DISMISSED_UNTIL_KEY = 'cs_pwa_dismissed_until';
const DISMISS_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function isRunningAsInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMedia = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = Boolean((window.navigator as any).standalone);
  const androidAppRef = document.referrer?.startsWith('android-app://');
  return Boolean(standaloneMedia || iosStandalone || androidAppRef);
}

function isMobileViewportOrAgent(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const narrowScreen = window.innerWidth < 768;
  return mobileUa || narrowScreen;
}

function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIos && isSafari;
}

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register minimal service worker for Android/Chrome PWA installability
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }

    // Never show if already running as installed app
    if (isRunningAsInstalledApp()) {
      try {
        localStorage.setItem(INSTALLED_KEY, '1');
      } catch {}
      return;
    }

    try {
      if (localStorage.getItem(INSTALLED_KEY) === '1') return;
      const dismissedUntil = Number(localStorage.getItem(DISMISSED_UNTIL_KEY) || '0');
      if (dismissedUntil > Date.now()) return;
    } catch {}

    // Only show on mobile devices / narrow mobile viewports
    if (!isMobileViewportOrAgent()) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (isRunningAsInstalledApp()) return;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowIosGuide(false);
      setShowManualGuide(false);
      setShowBanner(true);
    };

    const handleAppInstalled = () => {
      try {
        localStorage.setItem(INSTALLED_KEY, '1');
        localStorage.removeItem(DISMISSED_UNTIL_KEY);
      } catch {}
      setDeferredPrompt(null);
      setShowBanner(false);
      setShowIosGuide(false);
      setShowManualGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Fallback: Chrome doesn't always fire beforeinstallprompt immediately on first load
    const fallbackTimer = window.setTimeout(() => {
      if (isRunningAsInstalledApp()) return;
      if (isIosSafari()) {
        setShowIosGuide(true);
      }
      setShowBanner(true);
    }, 1200);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      setShowManualGuide(true);
      return;
    }
    if (isInstalling) return;
    setIsInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        try {
          localStorage.setItem(INSTALLED_KEY, '1');
        } catch {}
        setShowBanner(false);
      } else {
        handleDismiss();
      }
    } catch {
      setShowManualGuide(true);
    } finally {
      setDeferredPrompt(null);
      setIsInstalling(false);
    }
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISSED_UNTIL_KEY, String(Date.now() + DISMISS_DAYS_MS));
    } catch {}
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div
      role="dialog"
      aria-label="অ্যাপ ইনস্টল করুন"
      className="fixed top-2 left-3 right-3 z-50 md:hidden animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <div className="bg-white/95 backdrop-blur-md border border-emerald-200 shadow-lg rounded-2xl p-3 flex items-center gap-3">
        <img
          src="/icons/icon-192x192.png"
          alt="চাকরি সেবা"
          width={40}
          height={40}
          className="w-10 h-10 rounded-xl shrink-0 border border-emerald-100"
        />

        <div className="min-w-0 flex-1">
          <p className="text-xs font-black text-slate-900 truncate">
            চাকরি সেবা অ্যাপ ইনস্টল করুন
          </p>
          {showIosGuide ? (
            <p className="text-[11px] text-slate-600 leading-snug flex items-center gap-1 flex-wrap mt-0.5">
              <Share className="w-3 h-3 text-emerald-700 inline shrink-0" />
              <span>Share চেপে <strong>Add to Home Screen</strong> নির্বাচন করুন।</span>
            </p>
          ) : showManualGuide ? (
            <p className="text-[11px] text-slate-600 leading-snug flex items-center gap-1 flex-wrap mt-0.5">
              <MoreVertical className="w-3 h-3 text-emerald-700 inline shrink-0" />
              <span>ব্রাউজার মেনু (⋮) থেকে <strong>Install app / Add to Home screen</strong> চাপুন।</span>
            </p>
          ) : (
            <p className="text-[11px] text-slate-600 truncate">
              দ্রুত চাকরির খবর ও ১-ক্লিকে আবেদনের জন্য ইনস্টল করুন
            </p>
          )}
        </div>

        {!showIosGuide && !showManualGuide && (
          <button
            type="button"
            onClick={handleInstallClick}
            disabled={isInstalling}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold rounded-xl shrink-0 inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isInstalling ? 'হচ্ছে...' : 'ইনস্টল'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="বন্ধ করুন"
          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
