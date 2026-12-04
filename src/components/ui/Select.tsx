'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);

Select.displayName = 'Select';

export interface CustomSelectOption {
  value: string;
  label: string;
}

export interface CustomSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  disabled?: boolean;
}

export function CustomSelect({
  id,
  value,
  onChange,
  options,
  placeholder = 'নির্বাচন করুন',
  icon: Icon,
  className,
  buttonClassName,
  menuClassName,
  disabled = false,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const currentOption = options.find((o) => o.value === value);
  const displayLabel = currentOption ? currentOption.label : placeholder;

  return (
    <div className={cn('relative', className)} ref={ref}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={cn(
          'w-full pr-8 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-normal text-slate-800 bg-white hover:border-slate-300 focus:outline-none focus:ring-0 transition-all flex items-center justify-between text-left cursor-pointer shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed',
          Icon ? 'pl-9' : 'pl-3.5',
          isOpen && 'border-slate-300',
          buttonClassName
        )}
      >
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-700 pointer-events-none" />
        )}
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-slate-500 transition-transform duration-200 pointer-events-none shrink-0',
            isOpen && 'rotate-180 text-emerald-700'
          )}
        />
      </button>

      <div
        role="listbox"
        className={cn(
          'absolute top-full left-0 right-0 mt-1.5 max-h-64 bg-white rounded-xl border border-slate-200 shadow-xl z-[70] overflow-y-auto text-xs sm:text-sm py-1 origin-top transition-all duration-200 ease-out',
          isOpen
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-[0.98] -translate-y-1 pointer-events-none',
          menuClassName
        )}
      >
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="option"
            aria-selected={opt.value === value}
            onClick={() => {
              onChange(opt.value);
              setIsOpen(false);
            }}
            className={cn(
              'w-full px-3.5 py-2 text-left transition-colors flex items-center justify-between cursor-pointer',
              opt.value === value
                ? 'bg-emerald-50 text-emerald-800 font-medium'
                : 'text-slate-700 hover:bg-slate-50 hover:text-slate-950 font-normal'
            )}
          >
            <span className="truncate">{opt.label}</span>
            {opt.value === value && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0 ml-2" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
