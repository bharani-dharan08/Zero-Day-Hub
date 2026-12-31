import type { ReactNode } from 'react';
import { AmbientGridBackdrop } from '../visuals/AmbientGridBackdrop';

interface PageHeaderProps {
  kicker: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function PageHeader({ kicker, title, description, actions }: PageHeaderProps) {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.075]">
      <AmbientGridBackdrop intensity="subtle" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-cyan-400">{kicker}</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight text-white leading-[1.12]">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-[65ch] leading-relaxed">
              {description}
            </p>
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      </div>
    </section>
  );
}
