import { useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { ResilientImage } from '../components/ResilientImage';
import { CatalogBanner } from '../components/CatalogBanner';
import { PageHeader } from '../components/ui/PageHeader';
import { SurfaceCard } from '../components/ui/Card';
import { Button, ButtonLink } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { SearchInput, SelectField } from '../components/ui/FormField';
import { EmptyState, SkeletonGrid, StatusAlert } from '../components/ui/FeedbackStates';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { usePublicCatalog } from '../hooks/usePublicCatalog';
import { SAMPLE_KITS } from '../data/sampleCatalog';
import type { KitAvailability, KitCategory, ProductKit } from '../types/models';

const KIT_CATEGORIES: ('All' | KitCategory)[] = [
  'All',
  'Electronics & IoT',
  'Robotics',
  'Cybersecurity Hardware',
  'Developer Toolkits',
];

function formatAvailability(status: KitAvailability): string {
  switch (status) {
    case 'in_stock':
      return 'Catalog Ready';
    case 'preorder_interest':
      return 'Registering Interest';
    case 'out_of_stock':
      return 'Currently Unavailable';
  }
}

export function KitsPage() {
  useDocumentMeta(
    'Hardware & Project Kits Catalog – Zero Day Hub',
    'Inspect Zero Day Hub electronics, robotics, and cybersecurity hardware development kits. Catalog preview with no live payment collection in Phase 1.'
  );

  const catalog = usePublicCatalog<ProductKit>('products', SAMPLE_KITS, 36);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | KitCategory>('All');
  const [activeKit, setActiveKit] = useState<ProductKit | null>(null);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalog.items.filter((kit) => {
      if (selectedCategory !== 'All' && kit.category !== selectedCategory) return false;
      if (
        q &&
        !kit.title.toLowerCase().includes(q) &&
        !kit.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [catalog.items, searchTerm, selectedCategory]);

  const hasFilters = Boolean(searchTerm || selectedCategory !== 'All');

  return (
    <Layout>
      <PageHeader
        kicker="Project Kits & Toolkits · Phase 1 Catalog Foundation"
        title="Hardware development kits"
        description="Inspect included components, difficulty level, and indicative pricing. Online checkout and payment gateways are intentionally disabled during Phase 1—use the inquiry option to register batch or learner interest."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <CatalogBanner
          collectionLabel="Hardware Kits"
          liveCount={catalog.liveItems.length}
          showingSample={catalog.showingSample}
          onToggleSample={catalog.setUseSamplePreview}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <SearchInput
            id="kit-search"
            label="Search hardware kits"
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search kits or included hardware..."
            className="flex-1 max-w-md"
          />

          <SelectField
            id="kit-category"
            label="Filter kit category"
            srOnlyLabel
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'All' | KitCategory)}
            className="w-56"
          >
            {KIT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="bg-[#0C1017]">
                {cat === 'All' ? 'All Kit Categories' : cat}
              </option>
            ))}
          </SelectField>
        </div>

        {catalog.error && <StatusAlert tone="error">{catalog.error}</StatusAlert>}

        {catalog.loading ? (
          <SkeletonGrid count={2} heightClass="h-96" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No kits found"
            description="Try a different category or publish kit listings from the Dashboard CMS."
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory('All');
                  }}
                >
                  Reset Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((kit) => (
              <SurfaceCard
                key={kit.id}
                as="article"
                interactive
                className="group overflow-hidden flex flex-col"
              >
                <ResilientImage src={kit.imageUrl} alt={kit.title} />
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-400">
                      <span className="text-cyan-400">{kit.category}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{kit.difficulty}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{formatAvailability(kit.availability)}</span>
                    </p>
                    <h2 className="font-display text-lg font-semibold text-white">{kit.title}</h2>
                    <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
                      {kit.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="font-mono text-sm text-slate-200 tabular-nums">
                      {kit.indicativePriceInr
                        ? `INR ${kit.indicativePriceInr.toLocaleString('en-IN')}`
                        : 'Spec Only'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveKit(kit)}
                      className="text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      Inspect Specs
                    </button>
                  </div>
                </div>
              </SurfaceCard>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(activeKit)}
        onClose={() => setActiveKit(null)}
        title={activeKit?.title ?? ''}
        kicker={
          activeKit ? (
            <>
              <span className="text-cyan-400">{activeKit.category}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>{activeKit.difficulty}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>{formatAvailability(activeKit.availability)}</span>
            </>
          ) : undefined
        }
        footer={
          activeKit ? (
            <>
              <span className="font-mono text-sm text-white tabular-nums">
                {activeKit.indicativePriceInr
                  ? `Indicative: INR ${activeKit.indicativePriceInr.toLocaleString('en-IN')}`
                  : 'Pricing pending'}
              </span>
              <ButtonLink
                size="sm"
                to={`/contact?topic=${encodeURIComponent('Hardware Kits')}&item=${encodeURIComponent(activeKit.title)}`}
              >
                Register Kit Interest
              </ButtonLink>
            </>
          ) : undefined
        }
      >
        {activeKit && (
          <>
            <p className="text-sm text-slate-300 leading-relaxed">{activeKit.description}</p>

            {activeKit.components && activeKit.components.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-200">Included Bill of Materials</h3>
                <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                  {activeKit.components.map((part) => (
                    <li key={part}>{part}</li>
                  ))}
                </ul>
              </div>
            )}

            <StatusAlert tone="info">
              Phase 1 Notice: No online payments or order charges are processed yet. Register your
              interest below and our team will notify you when Phase 5 verified checkout launches.
            </StatusAlert>
          </>
        )}
      </Dialog>
    </Layout>
  );
}
