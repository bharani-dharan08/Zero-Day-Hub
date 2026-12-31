import { motion, useReducedMotion } from 'motion/react';

export interface InventoryMetricItem {
  label: string;
  count: number;
  accent: 'cyan' | 'violet' | 'emerald' | 'amber' | 'slate';
}

interface InventoryDistributionChartProps {
  items: InventoryMetricItem[];
  loading?: boolean;
}

const ACCENT_BAR_CLASS: Record<InventoryMetricItem['accent'], string> = {
  cyan: 'bg-cyan-400',
  violet: 'bg-violet-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  slate: 'bg-slate-400',
};

export function InventoryDistributionChart({
  items,
  loading = false,
}: InventoryDistributionChartProps) {
  const shouldReduceMotion = useReducedMotion();
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <div className="nexus-surface rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Live Firestore Catalog Distribution
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Real document counts across published, draft, and archived collections.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-300 tabular-nums">
          {loading ? 'Loading...' : `${total} total records`}
        </span>
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {items.map((item) => (
            <div key={item.label} className="space-y-1.5 animate-pulse">
              <div className="flex justify-between text-xs">
                <span className="h-3 w-24 rounded bg-white/[0.06]" />
                <span className="h-3 w-8 rounded bg-white/[0.06]" />
              </div>
              <div className="h-2 rounded-full bg-white/[0.05]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3.5" role="list" aria-label="Firestore collection record counts">
          {items.map((item) => {
            const ratio = total === 0 ? 0 : Math.max(item.count / max, item.count > 0 ? 0.04 : 0);
            return (
              <div key={item.label} role="listitem" className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">{item.label}</span>
                  <span className="font-mono text-slate-200 tabular-nums">{item.count}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/[0.05] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: shouldReduceMotion ? ratio : 0 }}
                    animate={{ scaleX: ratio }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.35,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ transformOrigin: 'left center' }}
                    className={`h-full w-full rounded-full ${ACCENT_BAR_CLASS[item.accent]}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && total === 0 && (
        <p className="text-xs text-slate-500 pt-2 border-t border-white/[0.06]">
          0 catalog records in Firestore yet. Open Content CMS to create records or seed starter
          entries.
        </p>
      )}
    </div>
  );
}
