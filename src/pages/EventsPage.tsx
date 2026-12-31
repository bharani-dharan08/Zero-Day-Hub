import { useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { ResilientImage } from '../components/ResilientImage';
import { CatalogBanner } from '../components/CatalogBanner';
import { PageHeader } from '../components/ui/PageHeader';
import { SurfaceCard } from '../components/ui/Card';
import { Button, ButtonLink } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { EmptyState, StatusAlert } from '../components/ui/FeedbackStates';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { usePublicCatalog } from '../hooks/usePublicCatalog';
import { SAMPLE_EVENTS } from '../data/sampleCatalog';
import type { EventListing, EventType } from '../types/models';

const EVENT_TYPE_OPTIONS: readonly { value: 'All' | EventType; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Webinar', label: 'Webinar' },
  { value: 'Workshop', label: 'Workshop' },
  { value: 'Bootcamp', label: 'Bootcamp' },
  { value: 'Masterclass', label: 'Masterclass' },
  { value: 'Hackathon', label: 'Hackathon' },
];

function formatDateRange(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime())) return start;
  const datePart = s.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const startTime = s.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const endTime = Number.isNaN(e.getTime())
    ? ''
    : ` – ${e.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
  return `${datePart} · ${startTime}${endTime}`;
}

export function EventsPage() {
  useDocumentMeta(
    'Workshops, Webinars & Hackathons – Zero Day Hub',
    'Discover upcoming Zero Day Hub workshops, technical webinars, bootcamps, masterclasses, and hardware hackathons.'
  );

  const catalog = usePublicCatalog<EventListing>('events', SAMPLE_EVENTS, 36);
  const [selectedType, setSelectedType] = useState<'All' | EventType>('All');

  const filtered = useMemo(() => {
    return catalog.items.filter((ev) =>
      selectedType === 'All' ? true : ev.eventType === selectedType
    );
  }, [catalog.items, selectedType]);

  return (
    <Layout>
      <PageHeader
        kicker="Events & Live Sessions"
        title="Workshops, bootcamps & hackathons"
        description="Schedule of live instructor sessions and hands-on sprints. Automated email confirmations and seat tracking will be integrated in Phase 4—submit an inquiry for early cohort seats."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <CatalogBanner
          collectionLabel="Events"
          liveCount={catalog.liveItems.length}
          showingSample={catalog.showingSample}
          onToggleSample={catalog.setUseSamplePreview}
        />

        <SegmentedControl<'All' | EventType>
          ariaLabel="Filter events by session format"
          layoutGroupId="events-type-filter"
          value={selectedType}
          onChange={setSelectedType}
          options={EVENT_TYPE_OPTIONS}
        />

        {catalog.error && <StatusAlert tone="error">{catalog.error}</StatusAlert>}

        {catalog.loading ? (
          <div className="space-y-4" aria-busy="true">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-44 rounded-xl border border-white/[0.06] bg-[#0C1017] animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No events listed"
            description={`No ${selectedType === 'All' ? '' : selectedType.toLowerCase()} sessions match this filter yet.`}
            action={
              selectedType !== 'All' ? (
                <Button variant="secondary" size="sm" onClick={() => setSelectedType('All')}>
                  Show All Formats
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-6">
            {filtered.map((event) => (
              <SurfaceCard
                key={event.id}
                as="article"
                interactive
                className="group grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
              >
                <div className="lg:col-span-4">
                  <ResilientImage
                    src={event.imageUrl}
                    alt={event.title}
                    aspectClass="aspect-[16/9] lg:h-full"
                  />
                </div>
                <div className="lg:col-span-8 p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="text-violet-300 font-medium">{event.eventType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {formatDateRange(event.startTime, event.endTime)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{event.timeZone}</span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-white">
                      {event.title}
                    </h2>
                    <p className="text-sm text-slate-400 leading-relaxed">{event.description}</p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-slate-400 space-x-2">
                      <span>{event.location || 'Online'}</span>
                      {event.capacity ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Capacity: {event.capacity} seats
                          </span>
                        </>
                      ) : null}
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-200 capitalize">
                        Registration: {event.registrationStatus.replace('_', ' ')}
                      </span>
                    </div>

                    <ButtonLink
                      size="sm"
                      to={`/contact?topic=${encodeURIComponent('Workshops & Hackathons')}&item=${encodeURIComponent(event.title)}`}
                    >
                      Inquire for Seat
                    </ButtonLink>
                  </div>
                </div>
              </SurfaceCard>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
