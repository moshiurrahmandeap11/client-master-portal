import { BANGLA_MONTHS } from '@/constants/dates';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function toBn(input: number | string | null | undefined): string {
  if (input === null || input === undefined) return '';
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function toEnDigits(input: number | string | null | undefined): string {
  if (input === null || input === undefined) return '';
  return String(input).replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

export function toBanglaNumber(val: number | string | null | undefined): string {
  if (val === undefined || val === null) return '০';
  const numStr = typeof val === 'number' ? val.toLocaleString('en-US') : String(val);
  return numStr.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatCurrencyBDT(amount: number): string {
  const clean = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${toBanglaNumber(clean.toLocaleString('en-US'))}`;
}

export function formatDateBn(dateInput: string | Date): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  // Normalize to Asia/Dhaka (UTC+6) so SSR (UTC) and Client (BD) render identically without Hydration #418
  const bd = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  return `${toBanglaNumber(bd.getUTCDate())} ${BANGLA_MONTHS[bd.getUTCMonth()]} ${toBanglaNumber(bd.getUTCFullYear())}`;
}

export function formatSafeDateBn(
  raw?: string | Date | null,
  withTime = false,
  fallback = 'সাম্প্রতিক'
): string {
  if (!raw) return fallback;
  const parsed = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(parsed.getTime())) return typeof raw === 'string' ? raw : fallback;
  return parsed.toLocaleDateString('bn-BD', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function normalizeBdPhone(raw: string): string {
  return toEnDigits(raw.trim())
    .replace(/\D/g, '')
    .replace(/^880/, '0')
    .replace(/^88/, '');
}

export function isValidBdPhone(raw: string): boolean {
  return /^01[3-9]\d{8}$/.test(normalizeBdPhone(raw));
}

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cs_access_token') || localStorage.getItem('accessToken');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}
