import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
} from 'lucide-react';

export type AlertTone = 'error' | 'warning' | 'success' | 'info';

const ALERT_STYLES: Record<AlertTone, { wrapper: string; icon: typeof Info }> = {
  error: {
    wrapper: 'border-red-500/35 bg-red-950/35 text-red-100',
    icon: AlertCircle,
  },
  warning: {
    wrapper: 'border-amber-500/35 bg-amber-950/30 text-amber-100',
    icon: AlertTriangle,
  },
  success: {
    wrapper: 'border-cyan-500/35 bg-cyan-950/30 text-cyan-100',
    icon: CheckCircle2,
  },
  info: {
    wrapper: 'border-violet-400/30 bg-violet-950/25 text-slate-200',
    icon: Info,
  },
};

export function StatusAlert({
  tone,
  children,
  className = '',
}: {
  tone: AlertTone;
  children: ReactNode;
  className?: string;
}) {
  const { wrapper, icon: Icon } = ALERT_STYLES[tone];
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';

  return (
    <div
      role={role}
      className={`flex items-start gap-2.5 p-3.5 rounded-lg border text-xs sm:text-sm leading-relaxed ${wrapper} ${className}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="py-16 px-6 text-center rounded-xl nexus-surface space-y-3">
      <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
      <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function SkeletonGrid({ count = 3, heightClass = 'h-80' }: { count?: number; heightClass?: string }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading content"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`${heightClass} rounded-xl border border-white/[0.06] bg-[#0C1017] animate-pulse`}
        />
      ))}
    </div>
  );
}

export function CopyButton({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/[0.09] bg-[#080B10] text-[11px] font-mono text-slate-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-cyan-400" aria-hidden="true" />
          <span className="text-cyan-300">Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3 h-3 text-slate-400" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export function SectionReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.28, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
