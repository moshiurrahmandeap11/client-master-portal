'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Image as ImageIcon,
  Upload,
  Download,
  CheckCircle2,
  Sliders,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Info,
} from 'lucide-react';

type PresetKey = 'teletalk-photo' | 'teletalk-signature' | 'nid-front' | 'custom';

interface PresetConfig {
  id: PresetKey;
  label: string;
  desc: string;
  width: number;
  height: number;
  maxKb: number;
}

const PRESETS: PresetConfig[] = [
  {
    id: 'teletalk-photo',
    label: 'টেলিটক ছবি (৩০০×৩০০)',
    desc: 'সর্বোচ্চ ১০০ KB • JPG ফরম্যাট',
    width: 300,
    height: 300,
    maxKb: 100,
  },
  {
    id: 'teletalk-signature',
    label: 'টেলিটক স্বাক্ষর (৩০০×৮০)',
    desc: 'সর্বোচ্চ ৬০ KB • JPG ফরম্যাট',
    width: 300,
    height: 80,
    maxKb: 60,
  },
  {
    id: 'nid-front',
    label: 'জাতীয় পরিচয়পত্র / ডকুমেন্ট (৮০০×৫০০)',
    desc: 'সর্বোচ্চ ২০০ KB • JPG ফরম্যাট',
    width: 800,
    height: 500,
    maxKb: 200,
  },
  {
    id: 'custom',
    label: 'কাস্টম সাইজ',
    desc: 'পছন্দমতো Width × Height',
    width: 300,
    height: 300,
    maxKb: 150,
  },
];

export default function PhotoResizerClient() {
  const [preset, setPreset] = useState<PresetKey>('teletalk-photo');
  const [width, setWidth] = useState(300);
  const [height, setHeight] = useState(300);
  const [maxKb, setMaxKb] = useState(100);
  const [quality, setQuality] = useState(90);

  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState<string>('photo.jpg');
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputKb, setOutputKb] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectPreset = (p: PresetConfig) => {
    setPreset(p.id);
    if (p.id !== 'custom') {
      setWidth(p.width);
      setHeight(p.height);
      setMaxKb(p.maxKb);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSourceName(file.name.replace(/\.[^.]+$/, '') || 'chakrisheba-resized');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    setIsProcessing(true);

    const img = new window.Image();
    img.onload = () => {
      if (cancelled) return;
      const targetW = Math.max(20, Math.min(2400, Number(width) || 300));
      const targetH = Math.max(20, Math.min(2400, Number(height) || 300));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsProcessing(false);
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);

      // Cover crop to fill target dimensions cleanly without distortion
      const srcRatio = img.width / img.height;
      const dstRatio = targetW / targetH;
      let drawW = targetW;
      let drawH = targetH;
      let offsetX = 0;
      let offsetY = 0;

      if (srcRatio > dstRatio) {
        drawW = targetH * srcRatio;
        offsetX = (targetW - drawW) / 2;
      } else {
        drawH = targetW / srcRatio;
        offsetY = (targetH - drawH) / 2;
      }

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Iteratively compress to stay under maxKb
      let q = Math.max(0.2, Math.min(1, quality / 100));
      let dataUrl = canvas.toDataURL('image/jpeg', q);
      let byteLength = Math.round((dataUrl.length * 3) / 4);

      while (byteLength > maxKb * 1024 && q > 0.2) {
        q = Math.max(0.2, q - 0.08);
        dataUrl = canvas.toDataURL('image/jpeg', q);
        byteLength = Math.round((dataUrl.length * 3) / 4);
      }

      if (!cancelled) {
        setOutputUrl(dataUrl);
        setOutputKb(Math.max(1, Math.round(byteLength / 1024)));
        setIsProcessing(false);
      }
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, width, height, maxKb, quality]);

  const handleReset = () => {
    setSourceUrl(null);
    setOutputUrl(null);
    setOutputKb(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-800 overflow-x-hidden">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-emerald-700 transition-colors">হোম</Link>
        <span>/</span>
        <span className="text-slate-900 font-bold">টেলিটক ছবি ও স্বাক্ষর রিসাইজার</span>
      </div>

      {/* Hero */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 border border-slate-800 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 border border-emerald-400/30 rounded-full text-xs font-bold text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>১০০% ফ্রি • অফলাইন ব্রাউজার প্রসেসিং (কোনো ছবি সার্ভারে আপলোড হয় না)</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black leading-tight">
            সরকারি চাকরি ও টেলিটক ফটো ও সিগনেচার রিসাইজার (300×300 ও 300×80)
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            বিসিএস, প্রাথমিক শিক্ষক, ব্যাংক এবং সকল টেলিটক (Teletalk) অনলাইন চাকরির আবেদনের জন্য নিখুঁত ৩০০×৩০০ পিক্সেল ছবি (সর্বোচ্চ ১০০ KB) এবং ৩০০×৮০ পিক্সেল স্বাক্ষর (সর্বোচ্চ ৬০ KB) তৈরি করুন মাত্র ১ ক্লিকে।
          </p>
        </div>
      </div>

      {/* Presets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {PRESETS.map((p) => {
          const active = preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                  : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-200'
              }`}
            >
              <div className="font-black text-sm">{p.label}</div>
              <div className={`text-xs mt-1 ${active ? 'text-emerald-100' : 'text-slate-500'}`}>
                {p.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Tool Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Upload & Settings */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-emerald-700" />
              <span>ছবি আপলোড ও সাইজ সেটিংস</span>
            </h2>
            {sourceUrl && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>রিসেট</span>
              </button>
            )}
          </div>

          <label className="block border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 rounded-2xl p-6 text-center cursor-pointer transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
            <div className="text-sm font-bold text-slate-800">
              আপনার ছবি বা স্বাক্ষর নির্বাচন করুন
            </div>
            <div className="text-xs text-slate-500 mt-1">
              JPG, PNG বা WebP ফরম্যাট সাপোর্টেড
            </div>
          </label>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Width (px)</label>
              <input
                type="number"
                value={width}
                onChange={(e) => {
                  setPreset('custom');
                  setWidth(Number(e.target.value));
                }}
                min={20}
                max={2400}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Height (px)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => {
                  setPreset('custom');
                  setHeight(Number(e.target.value));
                }}
                min={20}
                max={2400}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">সর্বোচ্চ KB</label>
              <input
                type="number"
                value={maxKb}
                onChange={(e) => setMaxKb(Number(e.target.value))}
                min={10}
                max={2000}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1">
              <span>ইমেজ কোয়ালিটি</span>
              <span>{quality}%</span>
            </div>
            <input
              type="range"
              min={30}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-emerald-700"
            />
          </div>
        </div>

        {/* Right: Preview & Download */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-4">
              <ImageIcon className="w-5 h-5 text-emerald-700" />
              <span>লাইভ প্রিভিউ ও ডাউনলোড</span>
            </h2>

            {outputUrl ? (
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-center min-h-[220px]">
                  <img
                    src={outputUrl}
                    alt="Resized preview"
                    className="max-w-full max-h-[260px] rounded-lg border border-slate-300 shadow-xs object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 text-xs font-bold text-emerald-900">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>সাইজ: {width}×{height} px</span>
                  </span>
                  <span>ফাইল সাইজ: {outputKb} KB (সর্বোচ্চ {maxKb} KB)</span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center text-slate-500 min-h-[240px] flex flex-col items-center justify-center space-y-2">
                <ImageIcon className="w-10 h-10 text-slate-300" />
                <p className="text-sm font-bold text-slate-600">
                  {isProcessing ? 'রিসাইজ হচ্ছে...' : 'প্রিভিউ দেখতে বাম পাশ থেকে ছবি নির্বাচন করুন'}
                </p>
              </div>
            )}
          </div>

          {outputUrl && (
            <a
              href={outputUrl}
              download={`${sourceName}-${width}x${height}.jpg`}
              className="w-full py-3.5 px-6 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>রিসাইজকৃত ছবি ডাউনলোড করুন (JPG)</span>
            </a>
          )}
        </div>
      </div>

      {/* Guide & CTA */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
        <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-700" />
          <span>টেলিটক ও সরকারি চাকরির ছবির নিয়মাবলী</span>
        </h2>
        <ul className="text-xs sm:text-sm text-slate-600 space-y-1.5 list-disc pl-5">
          <li>প্রার্থীর রঙিন ছবির মাপ অবশ্যই ৩০০×৩০০ পিক্সেল এবং ফাইল সাইজ ১০০ KB-এর মধ্যে হতে হবে।</li>
          <li>স্বাক্ষরের মাপ ৩০০×৮০ পিক্সেল এবং ফাইল সাইজ ৬০ KB-এর মধ্যে হতে হবে।</li>
          <li>ছবির ব্যাকগ্রাউন্ড সাদা বা হালকা একরঙা হওয়া উত্তম।</li>
        </ul>
        <div className="pt-2">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
          >
            <span>সকল চলমান সরকারি চাকরির বিজ্ঞপ্তি দেখুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
