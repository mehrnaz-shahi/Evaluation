'use client';

import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

type SelectInputProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: string;
  containerClassName?: string;
};

const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(
  ({ label, hint, className = '', containerClassName = '', id, children, disabled, ...props }, ref) => (
    <label htmlFor={id} className={`block min-w-0 ${containerClassName}`}>
      {label && (
        <span className="mb-2 block text-xs font-extrabold text-[#344054]">
          {label}
        </span>
      )}
      <span className="relative block">
        <select
          ref={ref}
          id={id}
          disabled={disabled}
          className={`h-12 w-full appearance-none rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] py-2.5 pr-4 pl-11 text-base font-bold text-[#344054] outline-none transition hover:border-[#C9CED8] hover:bg-white focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
          {...props}
        >
          {children}
        </select>
        <span className="pointer-events-none absolute top-1/2 left-4 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-lg bg-white text-[#8B93A7] shadow-sm">
          <ChevronDown size={14} strokeWidth={2.5} />
        </span>
      </span>
      {hint && <span className="mt-2 block text-[11px] leading-5 text-[#98A2B3]">{hint}</span>}
    </label>
  ),
);

SelectInput.displayName = 'SelectInput';

export default SelectInput;
