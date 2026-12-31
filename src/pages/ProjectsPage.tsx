import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ResilientImage } from '../components/ResilientImage';
import { CatalogBanner } from '../components/CatalogBanner';
import { PageHeader } from '../components/ui/PageHeader';
import { SurfaceCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { SearchInput, SelectField } from '../components/ui/FormField';
import { EmptyState, SkeletonGrid, StatusAlert } from '../components/ui/FeedbackStates';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { usePublicCatalog } from '../hooks/usePublicCatalog';
import { SAMPLE_PROJECTS } from '../data/sampleCatalog';
import type { ProjectGuide, TechCategory } from '../types/models';
import { isSafeMediaOrLinkUrl } from '../utils/validation';

const CATEGORIES: ('All' | TechCategory)[] = [
  'All',
  'Cybersecurity',
  'Embedded & IoT',
  'Robotics',
  'Cloud & DevOps',
  'Software Engineering',
  'Applied AI',
];

export function ProjectsPage() {
  useDocumentMeta(
    'Practical Project Guides & Tutorials – Zero Day Hub',
    'Step-by-step engineering project guides with required tools, estimated build effort, and documentation links.'
  );

  const catalog = usePublicCatalog<ProjectGuide>('projects', SAMPLE_PROJECTS, 36);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | TechCategory>('All');
  const [activeProject, setActiveProject] = useState<ProjectGuide | null>(null);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalog.items.filter((project) => {
      if (selectedCategory !== 'All' && project.category !== selectedCategory) return false;
      if (
        q &&
        !project.title.toLowerCase().includes(q) &&
        !project.description.toLowerCase().includes(q)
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
        kicker="Project Guides & Documentation"
        title="Practical build tutorials"
        description="Reproducible lab builds designed for real portfolio deliverables, complete with tool requirements and clear difficulty scopes."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <CatalogBanner
          collectionLabel="Project Guides"
          liveCount={catalog.liveItems.length}
          showingSample={catalog.showingSample}
          onToggleSample={catalog.setUseSamplePreview}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <SearchInput
            id="project-search"
            label="Search project guides"
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search projects by hardware, stack, or title..."
            className="flex-1 max-w-md"
          />

          <SelectField
            id="project-category"
            label="Filter project category"
            srOnlyLabel
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'All' | TechCategory)}
            className="w-52"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="bg-[#0C1017]">
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </SelectField>
        </div>

        {catalog.error && <StatusAlert tone="error">{catalog.error}</StatusAlert>}

        {catalog.loading ? (
          <SkeletonGrid count={3} heightClass="h-80" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No project guides match your view"
            description="Adjust your filters or switch on Starter Preview while live Firestore guides are added."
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
            {filtered.map((project) => (
              <SurfaceCard
                key={project.id}
                as="article"
                interactive
                className="group overflow-hidden flex flex-col"
              >
                <ResilientImage src={project.imageUrl} alt={project.title} />
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-400">
                      <span className="text-cyan-400">{project.category}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{project.difficulty}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">{project.estimatedHours}</span>
                    </p>
                    <h2 className="font-display text-lg font-semibold text-white">
                      {project.title}
                    </h2>
                    <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
                      {project.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {(project.toolsRequired || []).length} tools listed
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveProject(project)}
                      className="text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      Inspect Guide
                    </button>
                  </div>
                </div>
              </SurfaceCard>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(activeProject)}
        onClose={() => setActiveProject(null)}
        title={activeProject?.title ?? ''}
        kicker={
          activeProject ? (
            <>
              <span className="text-cyan-400">{activeProject.category}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>{activeProject.difficulty}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums">{activeProject.estimatedHours}</span>
            </>
          ) : undefined
        }
        footer={
          activeProject ? (
            <>
              <span className="text-xs text-slate-500">
                {activeProject.isSampleFixture
                  ? 'Starter Preview Fixture'
                  : 'Published in Firestore'}
              </span>
              {activeProject.repoUrl && isSafeMediaOrLinkUrl(activeProject.repoUrl) && (
                <a
                  href={activeProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-cyan-400 text-[#05080E] font-semibold text-xs hover:bg-cyan-300 transition-colors whitespace-nowrap"
                >
                  Open Reference Repository
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </>
          ) : undefined
        }
      >
        {activeProject && (
          <>
            <p className="text-sm text-slate-300 leading-relaxed">{activeProject.description}</p>

            {activeProject.toolsRequired && activeProject.toolsRequired.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-200">Required Tools &amp; Parts</h3>
                <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                  {activeProject.toolsRequired.map((tool) => (
                    <li key={tool}>{tool}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </Dialog>
    </Layout>
  );
}
