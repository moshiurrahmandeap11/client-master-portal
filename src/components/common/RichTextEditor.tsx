'use client';

import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Table, ImagePlus, Upload, Loader2, Link2, X, FileText } from 'lucide-react';
import { axiosInstance } from '@/lib/axios';
import 'react-quill-new/dist/quill.snow.css';

// Load react-quill-new only on client to avoid SSR window/document errors
const ReactQuillBase = dynamic(
  async () => {
    const mod = await import('react-quill-new');
    const RQ = mod.default;
    const Quill = mod.Quill || (RQ as any).Quill;

    // Register custom PDF embed blot once on the client
    if (Quill && !Quill.imports?.['formats/pdfEmbed']) {
      const BlockEmbed = Quill.import('blots/block/embed') as any;
      class PdfEmbedBlot extends BlockEmbed {
        static blotName = 'pdfEmbed';
        static tagName = 'div';
        static className = 'chakri-pdf-embed';

        static create(value: { url: string; name?: string } | string) {
          const escapeHtml = (s: string) =>
            s
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#39;');
          const node = super.create() as HTMLElement;
          const url = typeof value === 'string' ? value : value?.url || '';
          const name = typeof value === 'string' ? 'সার্কুলার PDF ডকুমেন্ট' : value?.name || 'সার্কুলার PDF ডকুমেন্ট';
          const safeUrl = /^https?:\/\/|^\//i.test(url.trim()) ? escapeHtml(url.trim()) : '#';
          const safeName = escapeHtml(name);
          node.setAttribute('contenteditable', 'false');
          node.setAttribute('data-pdf-url', url);
          node.setAttribute('data-pdf-name', name);
          node.innerHTML = `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="chakri-pdf-link">📄 <strong>${safeName}</strong> <span>(PDF দেখুন / ডাউনলোড)</span></a>`;
          return node;
        }

        static value(node: HTMLElement) {
          return {
            url: node.getAttribute('data-pdf-url') || node.querySelector('a')?.getAttribute('href') || '',
            name: node.getAttribute('data-pdf-name') || node.querySelector('strong')?.textContent || 'সার্কুলার PDF ডকুমেন্ট',
          };
        }
      }
      Quill.register(PdfEmbedBlot);
    }

    return function ForwardedQuill({ forwardedRef, ...props }: any) {
      return <RQ ref={forwardedRef} {...props} />;
    };
  },
  {
    ssr: false,
    loading: () => (
      <div className="h-72 w-full rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-500">
        রিচ টেক্সট এডিটর লোড হচ্ছে...
      </div>
    ),
  }
);

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'সার্কুলারের বিস্তারিত বিবরণ লিখুন, প্রয়োজনে ছবি ও টেবিল যুক্ত করুন...',
  minHeight = 320,
}: RichTextEditorProps) {
  const quillRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [showTableMenu, setShowTableMenu] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [showImageUrlPrompt, setShowImageUrlPrompt] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showPdfUrlPrompt, setShowPdfUrlPrompt] = useState(false);
  const [pdfUrlInput, setPdfUrlInput] = useState('');
  const [pdfNameInput, setPdfNameInput] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Close popovers on outside click
  useEffect(() => {
    if (!showTableMenu && !showImageUrlPrompt) return;
    const close = () => {
      setShowTableMenu(false);
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [showTableMenu, showImageUrlPrompt]);

  const getEditor = useCallback(() => {
    return quillRef.current?.getEditor?.() || null;
  }, []);

  const insertImageAtCursor = useCallback(
    (url: string) => {
      const editor = getEditor();
      if (!editor) return;
      const range = editor.getSelection(true);
      const index = range ? range.index : editor.getLength();
      editor.insertEmbed(index, 'image', url, 'user');
      editor.setSelection(index + 1, 0, 'user');
    },
    [getEditor]
  );

  const insertPdfAtCursor = useCallback(
    (url: string, name?: string) => {
      const editor = getEditor();
      if (!editor) return;
      const range = editor.getSelection(true);
      const index = range ? range.index : editor.getLength();
      editor.insertEmbed(
        index,
        'pdfEmbed',
        { url, name: name?.trim() || 'সার্কুলার PDF ডকুমেন্ট' },
        'user'
      );
      editor.insertText(index + 1, '\n', 'user');
      editor.setSelection(index + 2, 0, 'user');
    },
    [getEditor]
  );

  const handlePdfFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsUploadingPdf(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', 'job-description-pdf');
      formData.append('altText', file.name);

      const res = await axiosInstance.post('/api/admin/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = res.data?.item?.fileUrl || res.data?.data?.fileUrl;
      if (!uploadedUrl) {
        throw new Error('আপলোডকৃত PDF-এর লিংক পাওয়া যায়নি।');
      }
      insertPdfAtCursor(uploadedUrl, file.name);
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || err?.message || 'PDF আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setIsUploadingPdf(false);
    }
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', 'job-description');
      formData.append('altText', file.name);

      const res = await axiosInstance.post('/api/admin/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = res.data?.item?.fileUrl || res.data?.data?.fileUrl;
      if (!uploadedUrl) {
        throw new Error('ছবির লিংক পাওয়া যায়নি।');
      }
      insertImageAtCursor(uploadedUrl);
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || err?.message || 'ছবি আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleInsertTable = (rows: number, cols: number) => {
    const editor = getEditor();
    if (!editor) return;
    const tableModule = editor.getModule('table');
    if (tableModule && typeof tableModule.insertTable === 'function') {
      editor.focus();
      tableModule.insertTable(rows, cols);
    } else {
      // Fallback clean HTML table insertion
      const headerCells = Array.from({ length: cols }, (_, i) => `<th>কলাম ${i + 1}</th>`).join('');
      const bodyRows = Array.from(
        { length: Math.max(1, rows - 1) },
        () => `<tr>${Array.from({ length: cols }, () => '<td>তথ্য</td>').join('')}</tr>`
      ).join('');
      const html = `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table><p><br></p>`;
      const range = editor.getSelection(true);
      const index = range ? range.index : editor.getLength();
      editor.clipboard.dangerouslyPasteHTML(index, html, 'user');
    }
    setShowTableMenu(false);
  };

  const handleTableAction = (action: 'insertRowBelow' | 'insertColumnRight' | 'deleteRow' | 'deleteColumn' | 'deleteTable') => {
    const editor = getEditor();
    if (!editor) return;
    const tableModule = editor.getModule('table');
    if (tableModule && typeof tableModule[action] === 'function') {
      tableModule[action]();
    }
    setShowTableMenu(false);
  };

  const modules = useMemo(
    () => ({
      toolbar: {
        container: [
          [{ header: [1, 2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          [{ align: [] }],
          ['blockquote', 'link', 'image'],
          ['clean'],
        ],
        handlers: {
          image: () => {
            fileInputRef.current?.click();
          },
        },
      },
      table: true,
      clipboard: {
        matchVisual: false,
      },
    }),
    []
  );

  const formats = useMemo(
    () => [
      'header',
      'bold',
      'italic',
      'underline',
      'strike',
      'color',
      'background',
      'list',
      'align',
      'blockquote',
      'link',
      'image',
      'table',
      'pdfEmbed',
    ],
    []
  );

  return (
    <div className="space-y-2">
      {/* Custom Helper Bar for Image Upload, Image URL & Table Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleImageFileSelect}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingImage}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 hover:text-emerald-700 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isUploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-emerald-600" />}
            <span>{isUploadingImage ? 'ছবি আপলোড হচ্ছে...' : 'ছবি আপলোড (Insert Image)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowImageUrlPrompt((prev) => !prev);
              setShowPdfUrlPrompt(false);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 hover:text-emerald-700 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-slate-500" />
            <span>ছবির URL</span>
          </button>

          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={handlePdfFileSelect}
          />
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            disabled={isUploadingPdf}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 hover:text-emerald-700 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isUploadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5 text-rose-600" />}
            <span>{isUploadingPdf ? 'PDF আপলোড হচ্ছে...' : 'PDF আপলোড (Insert PDF)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowPdfUrlPrompt((prev) => !prev);
              setShowImageUrlPrompt(false);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 hover:text-emerald-700 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-rose-500" />
            <span>PDF URL</span>
          </button>

          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowTableMenu((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 hover:text-emerald-700 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
            >
              <Table className="w-3.5 h-3.5 text-emerald-600" />
              <span>টেবিল যুক্ত / এডিট</span>
            </button>

            {showTableMenu && (
              <div className="absolute left-0 top-full mt-1.5 z-30 w-64 p-3 bg-white rounded-xl border border-slate-200 shadow-xl space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-xs font-bold text-slate-800">নতুন টেবিল যোগ করুন</span>
                  <button
                    type="button"
                    onClick={() => setShowTableMenu(false)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">সারি (Rows)</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={tableRows}
                      onChange={(e) => setTableRows(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                      className="w-full mt-0.5 px-2 py-1 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">কলাম (Cols)</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={tableCols}
                      onChange={(e) => setTableCols(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                      className="w-full mt-0.5 px-2 py-1 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleInsertTable(tableRows, tableCols)}
                  className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  {tableRows}×{tableCols} টেবিল বসান
                </button>
                <div className="pt-1.5 border-t border-slate-100 grid grid-cols-2 gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleTableAction('insertRowBelow')}
                    className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    + নিচে সারি
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTableAction('insertColumnRight')}
                    className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    + ডানে কলাম
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTableAction('deleteRow')}
                    className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                  >
                    সারি মুছুন
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTableAction('deleteColumn')}
                    className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                  >
                    কলাম মুছুন
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
          Quill Rich Editor (ছবি ও টেবিল সমর্থিত)
        </span>
      </div>

      {showImageUrlPrompt && (
        <div className="flex items-center gap-2 p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl">
          <ImagePlus className="w-4 h-4 text-emerald-700 shrink-0" />
          <input
            type="url"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            placeholder="https://example.com/circular-table.jpg"
            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="button"
            onClick={() => {
              if (imageUrlInput.trim()) {
                insertImageAtCursor(imageUrlInput.trim());
                setImageUrlInput('');
                setShowImageUrlPrompt(false);
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            বসান
          </button>
          <button
            type="button"
            onClick={() => setShowImageUrlPrompt(false)}
            className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {showPdfUrlPrompt && (
        <div className="flex flex-wrap items-center gap-2 p-2.5 bg-rose-50/70 border border-rose-200 rounded-xl">
          <FileText className="w-4 h-4 text-rose-700 shrink-0" />
          <input
            type="text"
            value={pdfNameInput}
            onChange={(e) => setPdfNameInput(e.target.value)}
            placeholder="PDF শিরোনাম (যেমন: মূল সার্কুলার PDF)"
            className="w-48 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <input
            type="url"
            value={pdfUrlInput}
            onChange={(e) => setPdfUrlInput(e.target.value)}
            placeholder="https://example.com/circular.pdf"
            className="flex-1 min-w-[200px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <button
            type="button"
            onClick={() => {
              if (pdfUrlInput.trim()) {
                insertPdfAtCursor(pdfUrlInput.trim(), pdfNameInput.trim() || undefined);
                setPdfUrlInput('');
                setPdfNameInput('');
                setShowPdfUrlPrompt(false);
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            PDF বসান
          </button>
          <button
            type="button"
            onClick={() => setShowPdfUrlPrompt(false)}
            className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {uploadError && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {uploadError}
        </div>
      )}

      <div className="chakri-quill-wrapper rounded-2xl overflow-hidden border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-emerald-600">
        <ReactQuillBase
          forwardedRef={quillRef}
          theme="snow"
          value={value}
          onChange={onChange}
          modules={modules}
          formats={formats}
          placeholder={placeholder}
        />
      </div>

      <style jsx global>{`
        .chakri-quill-wrapper .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e2e8f0;
          background: #f8fafc;
          padding: 8px 10px;
          flex-wrap: wrap;
        }
        .chakri-quill-wrapper .ql-container.ql-snow {
          border: none;
          font-family: inherit;
          font-size: 14px;
          min-height: ${minHeight}px;
        }
        .chakri-quill-wrapper .ql-editor {
          min-height: ${minHeight}px;
          line-height: 1.7;
          color: #1e293b;
        }
        .chakri-quill-wrapper .ql-editor table {
          width: 100%;
          border-collapse: collapse;
          margin: 12px 0;
        }
        .chakri-quill-wrapper .ql-editor table td,
        .chakri-quill-wrapper .ql-editor table th {
          border: 1px solid #cbd5e1;
          padding: 6px 10px;
          min-width: 60px;
        }
        .chakri-quill-wrapper .ql-editor table th {
          background-color: #f1f5f9;
          font-weight: 700;
        }
        .chakri-quill-wrapper .ql-editor img {
          max-width: 100%;
          height: auto;
          border-radius: 10px;
          margin: 10px 0;
        }
        .chakri-quill-wrapper .ql-editor .chakri-pdf-embed {
          margin: 12px 0;
          padding: 12px 14px;
          border-radius: 12px;
          border: 1px solid #fecdd3;
          background: #fff1f2;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .chakri-quill-wrapper .ql-editor .chakri-pdf-embed .chakri-pdf-link {
          color: #9f1239;
          font-size: 13px;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
      `}</style>
    </div>
  );
}
