'use client';

import React from 'react';
import {
  LayoutGrid,
  Settings,
  Sliders,
  Plus,
  Trash2,
  Monitor,
  Tablet,
  Smartphone,
  Eye,
  Globe,
  CheckSquare,
  Square,
  ExternalLink,
  RotateCcw,
  RotateCw,
  History,
  Save,
  Send,
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/Select';
import { PageRecord } from '@/types';

export interface BuilderToolbarProps {
  viewMode: 'editor' | 'preview' | 'live';
  setViewMode: (v: 'editor' | 'preview' | 'live') => void;
  setPreviewMode: (v: boolean) => void;
  showLeftSidebar: boolean;
  setShowLeftSidebar: (v: boolean) => void;
  onNavigateToPages?: () => void;
  selectedPageId: string;
  setSelectedPageId: (id: string) => void;
  setActiveSectionId: (id: string | null) => void;
  pages: PageRecord[];
  currentPage?: PageRecord;
  setShowPageSettingsModal: (v: boolean) => void;
  setShowChromeSettingsModal: (v: boolean) => void;
  setShowNewPageModal: (v: boolean) => void;
  onDeletePage: () => void;
  viewport: 'desktop' | 'tablet' | 'mobile';
  setViewport: (v: 'desktop' | 'tablet' | 'mobile') => void;
  showChrome: boolean;
  setShowChrome: (v: boolean) => void;
  historyCount: number;
  redoCount: number;
  onUndo: () => void;
  onRedo: () => void;
  setShowHistoryModal: (v: boolean) => void;
  onSaveDraft: () => void;
  setShowPublishModal: (v: boolean) => void;
}

/**
 * Top header & action toolbar for the Website CMS Builder.
 */
export default function BuilderToolbar({
  viewMode,
  setViewMode,
  setPreviewMode,
  showLeftSidebar,
  setShowLeftSidebar,
  onNavigateToPages,
  selectedPageId,
  setSelectedPageId,
  setActiveSectionId,
  pages,
  currentPage,
  setShowPageSettingsModal,
  setShowChromeSettingsModal,
  setShowNewPageModal,
  onDeletePage,
  viewport,
  setViewport,
  showChrome,
  setShowChrome,
  historyCount,
  redoCount,
  onUndo,
  onRedo,
  setShowHistoryModal,
  onSaveDraft,
  setShowPublishModal,
}: BuilderToolbarProps) {
  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      {/* Left: Page Selector */}
      <div className="flex flex-wrap items-center gap-3">
        {viewMode === 'editor' && (
          <button
            type="button"
            onClick={() => setShowLeftSidebar(!showLeftSidebar)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer mt-4 ${
              showLeftSidebar ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
            title="উপাদান ও টেমপ্লেট সাইডবার টগল করুন"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{showLeftSidebar ? 'উপাদান লুকান' : 'উপাদান প্যানেল'}</span>
          </button>
        )}
        {onNavigateToPages && (
          <button
            type="button"
            onClick={onNavigateToPages}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer mt-4"
            title="সকল পেজের তালিকায় ফেরত যান"
          >
            <span>← সকল পেজ তালিকা</span>
          </button>
        )}
        <div className="space-y-1 min-w-[220px]">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">সম্পাদনার জন্য পৃষ্ঠা নির্বাচন</span>
          <CustomSelect
            value={selectedPageId}
            onChange={(val) => {
              setSelectedPageId(val);
              setActiveSectionId(null);
            }}
            options={pages.map((p) => ({
              value: p.id,
              label: `${p.title} (${p.slug}) - ${p.status === 'published' ? 'লাইভ' : 'ড্রাফট'}`,
            }))}
          />
        </div>

        <div className="flex items-center gap-1.5 mt-4">
          <button
            onClick={() => setShowPageSettingsModal(true)}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
            title="পৃষ্ঠা সেটিংস ও এসইও (Meta Title, Description, Slug)"
          >
            <Settings className="w-3.5 h-3.5 text-slate-700" />
            <span>পৃষ্ঠা এসইও ও সেটিংস</span>
          </button>

          <button
            onClick={() => setShowChromeSettingsModal(true)}
            className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
            title="হেডার, ফুটার, লোগো ও নোটিশ বার কাস্টমাইজ করুন"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-700" />
            <span>হেডার ও ফুটার সেটিংস</span>
          </button>

          <button
            onClick={() => setShowNewPageModal(true)}
            className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>নতুন পৃষ্ঠা</span>
          </button>

          {!currentPage?.isSystemPage && (
            <button
              onClick={onDeletePage}
              className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
              title="পৃষ্ঠাটি মুছে ফেলুন"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>পৃষ্ঠা মুছুন</span>
            </button>
          )}
        </div>
      </div>

      {/* Center: Viewport Switcher */}
      <div className="flex items-center justify-center bg-slate-100 p-1 rounded-2xl border border-slate-200 self-center">
        <button
          onClick={() => setViewport('desktop')}
          className={'px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ' + (
            viewport === 'desktop' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <Monitor className="w-4 h-4" />
          <span className="hidden sm:inline">ডেস্কটপ</span>
        </button>
        <button
          onClick={() => setViewport('tablet')}
          className={'px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ' + (
            viewport === 'tablet' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <Tablet className="w-4 h-4" />
          <span className="hidden sm:inline">ট্যাবলেট</span>
        </button>
        <button
          onClick={() => setViewport('mobile')}
          className={'px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ' + (
            viewport === 'mobile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <Smartphone className="w-4 h-4" />
          <span className="hidden sm:inline">মোবাইল</span>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {/* View Mode Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => { setViewMode('editor'); setPreviewMode(false); }}
            className={'px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ' + (
              viewMode === 'editor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Sliders className="w-3.5 h-3.5 text-slate-700" />
            <span>এডিটর</span>
          </button>
          <button
            type="button"
            onClick={() => { setViewMode('preview'); setPreviewMode(true); }}
            className={'px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ' + (
              viewMode === 'preview' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            <span>প্রিভিউ</span>
          </button>
          <button
            type="button"
            onClick={() => { setViewMode('live'); setPreviewMode(true); }}
            className={'px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ' + (
              viewMode === 'live' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>রিয়েল লাইভ ভিউ</span>
          </button>
        </div>

        {viewMode !== 'live' && (
          <button
            type="button"
            onClick={() => setShowChrome(!showChrome)}
            className={'px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ' + (
              showChrome ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            )}
            title="ক্যানভাসে ওয়েবসাইট হেডার ও ফুটার প্রদর্শন করুন বা লুকান"
          >
            {showChrome ? <CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> : <Square className="w-3.5 h-3.5 text-slate-400" />}
            <span>হেডার ও ফুটার</span>
          </button>
        )}

        <a
          href={currentPage?.slug === '/home-cms-draft' ? '/' : (currentPage?.slug || '/')}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          title="নতুন ট্যাবে এই লাইভ পেজটি খুলুন"
        >
          <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
          <span>লাইভ পেজ দেখুন</span>
        </a>

        {/* Undo / Redo Toolbar Controls */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={onUndo}
            disabled={historyCount === 0}
            className="p-1.5 rounded-xl text-slate-700 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer"
            title="পূর্বাবস্থায় ফেরান (Ctrl + Z)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={redoCount === 0}
            className="p-1.5 rounded-xl text-slate-700 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer"
            title="পুনরায় করুন (Ctrl + Y)"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={() => setShowHistoryModal(true)}
          className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
        >
          <History className="w-3.5 h-3.5 text-slate-500" />
          <span>সংস্করণ v{currentPage?.version || 1}</span>
        </button>

        <button
          onClick={onSaveDraft}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
        >
          <Save className="w-3.5 h-3.5" />
          <span>ড্রাফট সেভ</span>
        </button>

        <button
          onClick={() => setShowPublishModal(true)}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>পাবলিশ</span>
        </button>
      </div>
    </div>
  );
}
