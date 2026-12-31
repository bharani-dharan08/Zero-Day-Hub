import type {
  InputHTMLAttributes,
  ReactNode,
  RefObject,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { Search, X } from 'lucide-react';

const CONTROL_BASE =
  'w-full rounded-lg bg-[#080B10] border border-white/[0.11] text-sm text-white placeholder:text-slate-500 transition-[border-color,background-color] duration-150 hover:border-white/[0.2] focus:border-cyan-400/75 focus:bg-[#0A0E15] disabled:opacity-55';

interface FieldWrapperProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  rightSlot?: ReactNode;
  children: ReactNode;
}

export function FieldWrapper({
  id,
  label,
  error,
  hint,
  rightSlot,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-medium text-slate-300">
          {label}
        </label>
        {rightSlot}
      </div>
      {children}
      {hint && !error && <p className="text-xs text-slate-500 leading-relaxed">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  rightSlot?: ReactNode;
  mono?: boolean;
}

export function TextInput({
  id,
  label,
  error,
  hint,
  rightSlot,
  mono = false,
  className = '',
  ...props
}: TextInputProps) {
  return (
    <FieldWrapper id={id} label={label} error={error} hint={hint} rightSlot={rightSlot}>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        className={`${CONTROL_BASE} px-3.5 py-2.5 ${mono ? 'font-mono' : ''} ${
          error ? 'border-red-500/60' : ''
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  rightSlot?: ReactNode;
}

export function TextAreaField({
  id,
  label,
  error,
  hint,
  rightSlot,
  className = '',
  ...props
}: TextAreaFieldProps) {
  return (
    <FieldWrapper id={id} label={label} error={error} hint={hint} rightSlot={rightSlot}>
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        className={`${CONTROL_BASE} px-3.5 py-2.5 ${
          error ? 'border-red-500/60' : ''
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  error?: string;
  srOnlyLabel?: boolean;
  children: ReactNode;
}

export function SelectField({
  id,
  label,
  error,
  srOnlyLabel = false,
  className = '',
  children,
  ...props
}: SelectFieldProps) {
  if (srOnlyLabel) {
    return (
      <div>
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <select
          id={id}
          className={`${CONTROL_BASE} px-3.5 py-2.5 cursor-pointer ${className}`}
          {...props}
        >
          {children}
        </select>
      </div>
    );
  }

  return (
    <FieldWrapper id={id} label={label} error={error}>
      <select
        id={id}
        className={`${CONTROL_BASE} px-3.5 py-2.5 cursor-pointer ${className}`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

interface SearchInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  shortcutHint?: string;
}

export function SearchInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  className = '',
  inputRef,
  shortcutHint,
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            onChange('');
          }
        }}
        placeholder={placeholder}
        className={`${CONTROL_BASE} pl-10 ${value || shortcutHint ? 'pr-10' : 'pr-4'} py-2.5 [&::-webkit-search-cancel-button]:appearance-none`}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onChange('');
            inputRef?.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      ) : shortcutHint ? (
        <kbd
          aria-hidden="true"
          className="hidden sm:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 min-w-5 h-5 px-1.5 rounded border border-white/[0.1] bg-white/[0.03] font-mono text-[11px] text-slate-500 pointer-events-none"
        >
          {shortcutHint}
        </kbd>
      ) : null}
    </div>
  );
}
