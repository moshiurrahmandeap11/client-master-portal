'use client';

import React from 'react';
import { Printer, Mail, RefreshCw, X, CheckCircle2 } from 'lucide-react';
import { ApplicationRequest } from '@/types';
import { toBanglaNumber } from '@/lib/utils';

export interface AdminPrintableReceiptModalProps {
  app: ApplicationRequest;
  isSendingEmail: boolean;
  onEmailCandidate: (app: ApplicationRequest) => void;
  onClose: () => void;
}

/**
 * Official printable money receipt & voucher modal for admin application management.
 */
export default function AdminPrintableReceiptModal({
  app,
  isSendingEmail,
  onEmailCandidate,
  onClose,
}: AdminPrintableReceiptModalProps) {
  return (
    <div
      id="official-printable-receipt-modal"
      className="fixed inset-0 z-[60] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="অফিসিয়াল মানি রিসিট"
      >
        {/* Top Toolbar (Non-printable, pinned) */}
        <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 no-print shrink-0">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-bold text-xs sm:text-sm">অফিসিয়াল মানি রিসিট ও ভাউচার</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSendingEmail}
              onClick={() => onEmailCandidate(app)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isSendingEmail ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Mail className="w-3.5 h-3.5" />
              )}
              <span>{isSendingEmail ? 'পাঠানো হচ্ছে...' : 'ইমেইল পাঠান'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট করুন</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> বন্ধ করুন
            </button>
          </div>
        </div>

        {/* Printable Paper Area (Scrollable inside modal) */}
        <div id="official-printable-receipt" className="p-5 sm:p-8 space-y-6 bg-white text-slate-900 font-sans overflow-y-auto flex-1">
          {/* Header with Official Logo & Contact */}
          <div className="flex items-start justify-between border-b-2 border-emerald-800 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-black text-lg">
                  চস
                </div>
                <div>
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">চাকরি সেবা (Chakri Sheba)</h1>
                  <p className="text-[11px] text-slate-500 font-medium">স্মার্ট রিক্রুটমেন্ট ও ডিজিটাল আবেদন সহায়তা প্ল্যাটফর্ম</p>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 mt-2">
                হেল্পলাইন: ০১৭০০-০০০০০০ • ওয়েবসাইট: job-portal.moshiur.pro • ইমেইল: support@moshiur.pro
              </p>
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-900 text-xs font-black rounded-lg uppercase tracking-wider mb-1">
                মানি রিসিট / পেইড ভাউচার
              </span>
              <div className="text-xs font-mono font-bold text-slate-800">
                রসিদ নং: CS-{app.id}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                তারিখ: {app.date || new Date().toLocaleDateString('bn-BD')}
              </div>
            </div>
          </div>

          {/* Candidate & Job Two-Column Summary */}
          <div className="grid grid-cols-2 gap-6 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div className="space-y-1.5 border-r border-slate-200 pr-4">
              <div className="font-black uppercase text-[10px] tracking-wider text-emerald-800 mb-1">
                প্রার্থীর তথ্য (Candidate Information)
              </div>
              <div>
                <span className="text-slate-500">নাম:</span>{' '}
                <strong className="text-slate-900 font-bold">{app.candidateName}</strong>
              </div>
              <div>
                <span className="text-slate-500">মোবাইল:</span>{' '}
                <strong className="text-slate-900 font-mono">{app.candidatePhone}</strong>
              </div>
              <div>
                <span className="text-slate-500">নিজ জেলা:</span>{' '}
                <strong className="text-slate-900">{app.candidateDistrict || 'ঢাকা'}</strong>
              </div>
              <div>
                <span className="text-slate-500">ট্র্যাকিং / ইউজার আইডি:</span>{' '}
                <strong className="text-emerald-800 font-mono font-bold">
                  {app.teleTalkTrackingId || app.corporateTrackingId || 'প্রসেসিং সম্পন্ন'}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5 pl-2">
              <div className="font-black uppercase text-[10px] tracking-wider text-emerald-800 mb-1">
                আবেদন ও সার্কুলার বিবরণ (Job Details)
              </div>
              <div>
                <span className="text-slate-500">বিজ্ঞপ্তি:</span>{' '}
                <strong className="text-slate-900 block truncate">{app.jobTitle}</strong>
              </div>
              <div>
                <span className="text-slate-500">প্রতিষ্ঠান:</span>{' '}
                <strong className="text-slate-900">{app.organization}</strong>
              </div>
              <div>
                <span className="text-slate-500">পদের নাম:</span>{' '}
                <strong className="text-slate-900">{app.postName}</strong>
              </div>
              <div>
                <span className="text-slate-500">আবেদন মাধ্যম:</span>{' '}
                <strong className="text-slate-800">
                  {app.submissionChannel === 'bank_erecruitment' ? 'বাংলাদেশ ব্যাংক ই-রিক্রুটমেন্ট' :
                   app.submissionChannel === 'corporate_portal' ? 'কর্পোরেট / Bdjobs' :
                   app.submissionChannel === 'custom_portal' ? 'বিশ্ববিদ্যালয় পোর্টাল' :
                   app.submissionChannel === 'postal_offline' ? 'ডাকযোগে ও চালান' :
                   app.submissionChannel === 'hr_email' ? 'সরাসরি এইচআর ইমেইল' :
                   'টেলিটক সরকারি পোর্টাল'}
                </strong>
              </div>
            </div>
          </div>

          {/* Itemized Fees Ledger */}
          <div className="space-y-2">
            <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-black text-[11px] uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">বিবরণ (Particulars)</th>
                  <th className="py-2.5 px-3">পদ্ধতি</th>
                  <th className="py-2.5 px-3 text-right">পরিমাণ (টাকা)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                <tr>
                  <td className="py-2 px-3">সরকারি পরীক্ষার মূল আবেদন ফি (Government Application Fee)</td>
                  <td className="py-2 px-3 text-slate-500">টেলিটক / চালানের মাধ্যমে পরিশোধিত</td>
                  <td className="py-2 px-3 text-right font-mono font-bold">৳{toBanglaNumber(app.governmentFee ?? (app.totalAmount > 80 ? app.totalAmount - 80 : 200))}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3">চাকরি সেবা আবেদন প্রসেসিং ও ভেরিফিকেশন চার্জ (Service Fee)</td>
                  <td className="py-2 px-3 text-slate-500">প্ল্যাটফর্ম অটোমেশন ও মনিটরিং</td>
                  <td className="py-2 px-3 text-right font-mono font-bold">৳{toBanglaNumber(app.serviceCharge ?? 80)}</td>
                </tr>
                {Boolean(app.couponDiscount) && (
                  <tr className="text-emerald-700 font-bold bg-emerald-50/50">
                    <td className="py-2 px-3">বিশেষ প্রমোশনাল ডিসকাউন্ট (Coupon / Offer)</td>
                    <td className="py-2 px-3">সরাসরি ছাড়</td>
                    <td className="py-2 px-3 text-right font-mono">-৳{toBanglaNumber(app.couponDiscount)}</td>
                  </tr>
                )}
              </tbody>
              <tfoot className="bg-slate-100/80 font-black border-t-2 border-slate-300">
                <tr>
                  <td colSpan={2} className="py-2.5 px-3 text-slate-900 text-right">সর্বমোট পরিশোধিত অর্থ (Net Amount Paid):</td>
                  <td className="py-2.5 px-3 text-right text-emerald-800 text-sm font-mono font-black">৳{toBanglaNumber(app.totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Payment Verification TrxID & Barcode */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 text-xs">
            <div>
              <div className="text-[11px] text-slate-500">পেমেন্ট মেথড ও লেনদেন ট্র্যাকিং:</div>
              <div className="font-bold text-slate-900 mt-0.5">
                {app.paymentMethod} (TrxID: <span className="font-mono text-emerald-800">{app.trxId || 'N/A'}</span>)
              </div>
              <div className="text-[10px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> পেমেন্ট অনুমোদিত ও লেজারে অন্তর্ভুক্ত
              </div>
            </div>

            <div className="text-center sm:text-right">
              <div className="font-mono text-[9px] tracking-widest text-slate-400 select-none">
                ||| | ||||| || |||||| | |||| ||| |||||
              </div>
              <div className="text-[10px] font-mono text-slate-500">SEC-ID: {app.id}-VERIFIED</div>
            </div>
          </div>

          {/* Official Seal and Signatures */}
          <div className="flex items-end justify-between pt-8 border-t border-slate-200 text-xs">
            <div className="space-y-1">
              <div className="w-24 h-10 border-2 border-dashed border-emerald-300 rounded-lg flex items-center justify-center text-[10px] font-bold text-emerald-700 bg-emerald-50/40">
                [ডিজিটাল সিল]
              </div>
              <p className="text-[10px] text-slate-400">সিস্টেম জেনারেটেড ডিজিটাল ডকুমেন্ট</p>
            </div>

            <div className="text-right space-y-1">
              <div className="h-6 w-32 border-b border-slate-400 ml-auto" />
              <p className="font-bold text-slate-800 text-[11px]">অনুমোদিত স্বাক্ষর</p>
              <p className="text-[10px] text-slate-400">চাকরি সেবা অ্যাডমিন কর্তৃপক্ষ</p>
            </div>
          </div>

          {/* Receipt Footer */}
          <div className="text-center text-[10px] text-slate-400 pt-2">
            এই ভাউচারটি কম্পিউটার জেনারেটেড এবং এতে কোনো ম্যানুয়াল স্বাক্ষরের প্রয়োজন নেই। আপনার ট্র্যাকিং আইডির মাধ্যমে ওয়েবসাইটে আবেদনের স্ট্যাটাস যাচাই করতে পারেন।
          </div>
        </div>

        {/* Print CSS styles to ensure pixel-perfect A4 printing */}
        <style jsx global>{`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #official-printable-receipt, #official-printable-receipt * {
              visibility: visible !important;
            }
            #official-printable-receipt {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 20mm !important;
              background: white !important;
              color: black !important;
              box-shadow: none !important;
              border: none !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
