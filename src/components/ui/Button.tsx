import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'google';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-cyan-400 text-[#05080E] font-semibold hover:bg-cyan-300 active:scale-[0.985] shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] border border-cyan-300/60',
  secondary:
    'bg-[#121822] text-slate-100 font-medium border border-white/[0.12] hover:bg-[#18202E] hover:border-white/[0.22] active:scale-[0.985]',
  ghost:
    'bg-transparent text-slate-300 font-medium border border-transparent hover:bg-white/[0.05] hover:text-white active:scale-[0.985]',
  danger:
    'bg-red-500/12 text-red-200 font-medium border border-red-500/30 hover:bg-red-500/20 hover:border-red-400/50 active:scale-[0.985]',
  google:
    'bg-[#F4F7FA] text-[#07090D] font-semibold hover:bg-white active:scale-[0.985] border border-white/80',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-lg',
};

const BASE_STYLES =
  'inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out disabled:opacity-55 disabled:pointer-events-none cursor-pointer select-none';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  className = '',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`${BASE_STYLES} ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`${BASE_STYLES} ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
}
