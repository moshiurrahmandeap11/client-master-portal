'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ZoomOut, RotateCcw, Check } from 'lucide-react';

interface ImageCropperModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  targetWidth: number;
  targetHeight: number;
  title?: string;
  onClose: () => void;
  onCropComplete: (croppedDataUrl: string) => void;
}

export default function ImageCropperModal({
  isOpen,
  imageSrc,
  targetWidth,
  targetHeight,
  title = 'ছবি ক্রপ করুন',
  onClose,
  onCropComplete,
}: ImageCropperModalProps) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  const [imgSize, setImgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number }>({
    x: 0,
    y: 0,
    origX: 0,
    origY: 0,
  });

  // Compute responsive frame dimensions matching targetWidth : targetHeight
  const isSignature = targetWidth / targetHeight > 2;
  const frameW = isSignature ? 330 : 260;
  const frameH = Math.round((frameW * targetHeight) / targetWidth);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!shouldRender) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [shouldRender]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  if (!shouldRender || !imageSrc || typeof document === 'undefined') return null;

  // Base scale so image covers the crop frame at zoom = 1
  const baseScale =
    imgSize.w > 0 && imgSize.h > 0
      ? Math.max(frameW / imgSize.w, frameH / imgSize.h)
      : 1;
  const effectiveScale = baseScale * zoom;
  const renderedW = imgSize.w * effectiveScale;
  const renderedH = imgSize.h * effectiveScale;

  const clampOffset = (nx: number, ny: number, scale = effectiveScale) => {
    const rw = imgSize.w * scale;
    const rh = imgSize.h * scale;
    const maxX = Math.max(0, (rw - frameW) / 2);
    const maxY = Math.max(0, (rh - frameH) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nx)),
      y: Math.min(maxY, Math.max(-maxY, ny)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleZoomChange = (nextZoom: number) => {
    const clamped = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    const nextScale = baseScale * clamped;
    setZoom(clamped);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextScale));
  };

  const handleConfirmCrop = () => {
    if (!imgSize.w || !imgSize.h) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // White background for JPEG transparency safety (especially signatures)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Top-left of rendered image relative to crop frame top-left:
      const imgLeftInFrame = (frameW - renderedW) / 2 + offset.x;
      const imgTopInFrame = (frameH - renderedH) / 2 + offset.y;

      // Convert crop frame box [0..frameW, 0..frameH] back to source image coordinates
      const sx = Math.max(0, -imgLeftInFrame / effectiveScale);
      const sy = Math.max(0, -imgTopInFrame / effectiveScale);
      const sw = Math.min(imgSize.w - sx, frameW / effectiveScale);
      const sh = Math.min(imgSize.h - sy, frameH / effectiveScale);

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
      const croppedUrl = canvas.toDataURL('image/jpeg', 0.95);
      onCropComplete(croppedUrl);
    };
    img.src = imageSrc;
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 transition-opacity duration-200 ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl overflow-hidden transition-all duration-200 ease-out ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
        }`}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">{title}</h3>
            <p className="text-[11px] text-slate-500">
              ড্র্যাগ করে পজিশন ঠিক করুন এবং স্লাইডার দিয়ে জুম করুন ({targetWidth} × {targetHeight} px)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crop Viewport */}
        <div className="p-4 sm:p-6 bg-slate-900 flex flex-col items-center justify-center select-none">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: frameW, height: frameH }}
            className={`relative overflow-hidden rounded-lg border-2 border-white shadow-[0_0_0_9999px_rgba(2,6,23,0.45)] touch-none bg-white ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {imgSize.w > 0 && (
              <img
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                style={{
                  width: renderedW,
                  height: renderedH,
                  maxWidth: 'none',
                  left: (frameW - renderedW) / 2 + offset.x,
                  top: (frameH - renderedH) / 2 + offset.y,
                }}
                className="absolute pointer-events-none select-none"
              />
            )}

            {/* Rule-of-thirds grid overlay */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/25" />
              ))}
            </div>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-white space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.15)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
              title="জুম আউট"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              className="flex-1 accent-emerald-700 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.15)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
              title="জুম ইন"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-medium flex items-center gap-1 cursor-pointer"
              title="রিসেট করুন"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিসেট</span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handleConfirmCrop}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Check className="w-4 h-4" />
              <span>ক্রপ ও রিসাইজ করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
