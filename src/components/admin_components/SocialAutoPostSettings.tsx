'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Send,
  Share2,
  CheckCircle2,
  AlertCircle,
  Save,
  RefreshCw,
  MessageSquare,
  Globe,
  Sparkles,
} from 'lucide-react';
import { getAdminHeaders } from '@/lib/axios';
import { showAlert } from '@/lib/sweetalert';

export default function SocialAutoPostSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingTarget, setTestingTarget] = useState<'telegram' | 'facebook' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Telegram Auto-Post State
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');

  // Facebook Auto-Post State
  const [facebookEnabled, setFacebookEnabled] = useState(false);
  const [facebookPageId, setFacebookPageId] = useState('');
  const [facebookAccessToken, setFacebookAccessToken] = useState('');

  // Shared Auto-Post Options
  const [autoPostOnPublish, setAutoPostOnPublish] = useState(true);
  const [postTemplate, setPostTemplate] = useState(
    '📢 নতুন নিয়োগ বিজ্ঞপ্তি!\n\n🏢 প্রতিষ্ঠান: {{organization}}\n📌 পদ: {{title}}\n👥 শূন্যপদ: {{totalPosts}}\n📅 আবেদনের শেষ তারিখ: {{deadline}}\n\n🔗 বিস্তারিত ও আবেদন: {{url}}'
  );

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/social-autopost', {
        headers: getAdminHeaders(),
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        const social = data.settings || data.data || {};
        if (social.telegramEnabled !== undefined) setTelegramEnabled(Boolean(social.telegramEnabled));
        if (social.telegramBotToken) setTelegramBotToken(social.telegramBotToken);
        if (social.telegramChatId || social.telegramChannelId) {
          setTelegramChatId(social.telegramChatId || social.telegramChannelId);
        }
        if (social.facebookEnabled !== undefined) setFacebookEnabled(Boolean(social.facebookEnabled));
        if (social.facebookPageId) setFacebookPageId(social.facebookPageId);
        if (social.facebookAccessToken) setFacebookAccessToken(social.facebookAccessToken);
        if (social.autoPostOnPublish !== undefined) setAutoPostOnPublish(Boolean(social.autoPostOnPublish));
        if (social.postTemplate) setPostTemplate(social.postTemplate);
      }
    } catch (err) {
      console.error('Failed to load social auto-post settings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        telegramEnabled,
        telegramBotToken: telegramBotToken.trim(),
        telegramChatId: telegramChatId.trim(),
        facebookEnabled,
        facebookPageId: facebookPageId.trim(),
        facebookAccessToken: facebookAccessToken.trim(),
        autoPostOnPublish,
        postTemplate,
      };

      const res = await fetch('/api/admin/social-autopost', {
        method: 'PUT',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || 'সেটিংস সংরক্ষণ করা যায়নি');
      }
      setFeedback({ type: 'success', text: 'Telegram ও Facebook অটো-পোস্ট সেটিংস সফলভাবে সংরক্ষিত হয়েছে!' });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'সেটিংস সংরক্ষণে ত্রুটি হয়েছে' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestPost = async (channel: 'telegram' | 'facebook') => {
    setTestingTarget(channel);
    try {
      const res = await fetch('/api/admin/social-autopost/test', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          channels: [channel],
        }),
      });
      const data = await res.json().catch(() => ({}));
      const chResult = data?.result?.[channel];
      if (res.ok && (data.success || chResult?.sent)) {
        showAlert(`${channel === 'telegram' ? 'Telegram' : 'Facebook'} টেস্ট পোস্ট সফলভাবে পাঠানো হয়েছে!`, 'success');
      } else {
        showAlert(chResult?.error || data.error || data.message || `${channel} টেস্ট পোস্ট পাঠানো যায়নি`, 'warning');
      }
    } catch {
      showAlert('সার্ভারে যোগাযোগ করা যায়নি', 'error');
    } finally {
      setTestingTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs font-bold text-slate-500">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-600" />
        অটো-পোস্ট সেটিংস লোড হচ্ছে...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-700 border border-sky-200 flex items-center justify-center shrink-0">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">Telegram ও Facebook অটো-পোস্ট সেটিংস</h2>
            <p className="text-xs text-slate-500">
              নতুন চাকরির সার্কুলার পাবলিশ হওয়ার সাথে সাথে স্বয়ংক্রিয়ভাবে Telegram চ্যানেল ও Facebook পেজে শেয়ার করুন।
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={autoPostOnPublish}
            onChange={(e) => setAutoPostOnPublish(e.target.checked)}
            className="rounded text-emerald-600 focus:ring-emerald-500"
          />
          <span>সার্কুলার পাবলিশে অটো-পোস্ট</span>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Telegram Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-sky-600" />
              <h3 className="font-black text-sm text-slate-900">Telegram Bot ও Channel</h3>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={telegramEnabled}
                onChange={(e) => setTelegramEnabled(e.target.checked)}
                className="rounded text-sky-600"
              />
              <span className={telegramEnabled ? 'text-emerald-700' : 'text-slate-500'}>
                {telegramEnabled ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
              </span>
            </label>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Telegram Bot Token</label>
              <input
                type="password"
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Channel Username বা Chat ID</label>
              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="@chakrisheba_bd অথবা -1001234567890"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <button
              type="button"
              disabled={!telegramBotToken || !telegramChatId || testingTarget === 'telegram'}
              onClick={() => handleTestPost('telegram')}
              className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testingTarget === 'telegram' ? 'পাঠানো হচ্ছে...' : 'Telegram টেস্ট মেসেজ পাঠান'}</span>
            </button>
          </div>
        </div>

        {/* Facebook Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <h3 className="font-black text-sm text-slate-900">Facebook Page Graph API</h3>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={facebookEnabled}
                onChange={(e) => setFacebookEnabled(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span className={facebookEnabled ? 'text-emerald-700' : 'text-slate-500'}>
                {facebookEnabled ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
              </span>
            </label>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Facebook Page ID</label>
              <input
                type="text"
                value={facebookPageId}
                onChange={(e) => setFacebookPageId(e.target.value)}
                placeholder="102938475610293"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Page Access Token (Long-Lived)</label>
              <input
                type="password"
                value={facebookAccessToken}
                onChange={(e) => setFacebookAccessToken(e.target.value)}
                placeholder="EAAGm0PX4ZCpsBA..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="button"
              disabled={!facebookPageId || !facebookAccessToken || testingTarget === 'facebook'}
              onClick={() => handleTestPost('facebook')}
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{testingTarget === 'facebook' ? 'পাঠানো হচ্ছে...' : 'Facebook টেস্ট পোস্ট পাঠান'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Post Template Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>অটো-পোস্ট মেসেজ টেমপ্লেট</span>
          </h3>
          <span className="text-[11px] text-slate-500 font-mono">
            ভ্যারিয়েবল: {'{{title}}'}, {'{{organization}}'}, {'{{totalPosts}}'}, {'{{deadline}}'}, {'{{url}}'}
          </span>
        </div>

        <textarea
          rows={6}
          value={postTemplate}
          onChange={(e) => setPostTemplate(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'অটো-পোস্ট সেটিংস সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
