'use client';

import React, { useEffect, useState } from 'react';

interface SeamlessPdfAsImagesProps {
  src: string;
  alt?: string;
}

export default function SeamlessPdfAsImages({ src, alt = 'নিয়োগ বিজ্ঞপ্তি' }: SeamlessPdfAsImagesProps) {
  const [pageImages, setPageImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [canIframeFallback, setCanIframeFallback] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!src) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    const renderPdfToImages = async () => {
      setLoading(true);
      setFailed(false);
      setPageImages([]);
      setCanIframeFallback(false);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        // Fetch via neutral binary stream endpoint so browser download managers (IDM) never hijack inline PDF rendering
        const encoded = btoa(unescape(encodeURIComponent(src)));
        let streamRes = await fetch(`/api/jobs/media-stream?b=${encodeURIComponent(encoded)}`, {
          credentials: 'include',
          signal: controller.signal,
        });
        if (!streamRes.ok && src.startsWith('/')) {
          streamRes = await fetch(src, { credentials: 'include', signal: controller.signal });
        }
        clearTimeout(timeout);
        if (!streamRes.ok) {
          console.warn('SeamlessPdfAsImages: PDF stream unavailable', streamRes.status);
          if (!cancelled) {
            setCanIframeFallback(false);
            setFailed(true);
          }
          return;
        }
        const ct = (streamRes.headers.get('content-type') || '').toLowerCase();
        if (!cancelled && (ct.includes('pdf') || ct.includes('octet-stream'))) {
          setCanIframeFallback(true);
        }
        const pdfBytes = await streamRes.arrayBuffer();

        const loadingTask = pdfjsLib.getDocument({
          data: pdfBytes,
        });
        const pdf = await loadingTask.promise;

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          // Render progressively so Page 1 appears immediately while remaining pages finish
          const viewport = page.getViewport({ scale: 1.8 });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) continue;

          canvas.width = viewport.width;
          canvas.height = viewport.height;

          await page.render({
            canvasContext: context,
            viewport,
            canvas,
          } as any).promise;

          const dataUrl = canvas.toDataURL('image/webp', 0.9);
          if (cancelled) return;
          setPageImages((prev) => [...prev, dataUrl]);
          if (pageNum === 1) {
            setLoading(false);
          }
        }
      } catch (err) {
        clearTimeout(timeout);
        console.warn('SeamlessPdfAsImages render fallback:', err);
        if (!cancelled) {
          setFailed(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    renderPdfToImages();
    return () => {
      cancelled = true;
    };
  }, [src, retryCount]);

  if (loading) {
    return (
      <div className="my-3 w-full rounded-xl border border-slate-200 bg-slate-50 animate-pulse min-h-[360px] flex items-center justify-center">
        <span className="text-xs font-medium text-slate-400">বিজ্ঞপ্তি লোড হচ্ছে...</span>
      </div>
    );
  }

  if (failed || pageImages.length === 0) {
    if (!src) return null;
    const sameOriginStreamUrl = src.startsWith('/api/') || src.startsWith('/uploads/')
      ? src
      : `/api/jobs/media-stream?b=${encodeURIComponent(typeof window !== 'undefined' ? btoa(unescape(encodeURIComponent(src))) : '')}`;
    return (
      <div className="my-3 space-y-3">
        {canIframeFallback ? (
          <div className="w-full rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
            <iframe
              src={sameOriginStreamUrl}
              title={alt || 'সার্কুলার PDF ডকুমেন্ট'}
              className="w-full h-[520px] sm:h-[680px] border-0 bg-white"
            />
          </div>
        ) : (
          <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
            <p className="text-xs sm:text-sm font-bold text-slate-700">
              {alt || 'সার্কুলার PDF ডকুমেন্ট'} সরাসরি প্রিভিউ করা যায়নি।
            </p>
            <p className="text-xs text-slate-500">
              নিচের বাটন থেকে মূল সার্কুলার PDF-টি সরাসরি দেখুন বা ডাউনলোড করুন।
            </p>
          </div>
        )}
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-700">{alt || 'সার্কুলার PDF ডকুমেন্ট'}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              পুনরায় লোড করুন
            </button>
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
            >
              PDF দেখুন / ডাউনলোড
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="my-4 space-y-3">
      {pageImages.map((imgSrc, idx) => (
        <img
          key={idx}
          src={imgSrc}
          alt={pageImages.length > 1 ? `${alt} - পৃষ্ঠা ${idx + 1}` : alt}
          className="w-full h-auto rounded-xl border border-slate-200 bg-white shadow-2xs block"
          loading="lazy"
        />
      ))}
    </div>
  );
}
