import { Link } from 'react-router-dom';
import { SurfaceCard } from './ui/Card';
import { SegmentedControl } from './ui/SegmentedControl';

interface CatalogBannerProps {
  collectionLabel: string;
  liveCount: number;
  showingSample: boolean;
  onToggleSample: (show: boolean) => void;
}

export function CatalogBanner({
  collectionLabel,
  liveCount,
  showingSample,
  onToggleSample,
}: CatalogBannerProps) {
  if (liveCount > 0) {
    return (
      <SurfaceCard className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 text-xs text-slate-400">
        <span>
          Live Firestore catalog ·{' '}
          <span className="font-mono text-slate-100 tabular-nums">{liveCount}</span> published{' '}
          {collectionLabel.toLowerCase()}
        </span>
        <Link
          to="/dashboard"
          className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
        >
          Manage in Dashboard
        </Link>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard className="flex flex-wrap items-center justify-between gap-4 py-3.5 px-4 text-xs text-slate-300">
      <div className="space-y-0.5 max-w-2xl">
        <p className="text-slate-100 font-medium">
          {showingSample
            ? `Showing local starter preview · 0 published ${collectionLabel.toLowerCase()} in Firestore yet`
            : `Showing live Firestore records · 0 published ${collectionLabel.toLowerCase()} yet`}
        </p>
        <p className="text-slate-400 leading-relaxed">
          Starter previews are local fixtures kept separate from production data. Founders and
          admins can publish live entries from the{' '}
          <Link
            to="/dashboard"
            className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
          >
            Dashboard CMS
          </Link>
          .
        </p>
      </div>

      <SegmentedControl<'sample' | 'live'>
        ariaLabel={`Data source view for ${collectionLabel}`}
        layoutGroupId={`catalog-source-${collectionLabel.toLowerCase().replace(/\s+/g, '-')}`}
        value={showingSample ? 'sample' : 'live'}
        onChange={(next) => onToggleSample(next === 'sample')}
        options={[
          { value: 'sample', label: 'Starter Preview' },
          { value: 'live', label: 'Live Only (0)' },
        ]}
      />
    </SurfaceCard>
  );
}
