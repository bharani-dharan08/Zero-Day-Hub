import { motion } from 'motion/react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  layoutGroupId: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  layoutGroupId,
  size = 'sm',
  fullWidth = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`${
        fullWidth ? 'grid w-full' : 'inline-flex flex-wrap'
      } items-center gap-1 p-1 rounded-lg bg-[#080B10] border border-white/[0.08]`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 ${
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
            } font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              active ? 'text-[#05080E]' : 'text-slate-300 hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 -z-10 rounded-md bg-cyan-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
              />
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
