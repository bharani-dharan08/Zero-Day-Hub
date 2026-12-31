import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bot,
  Check,
  Cloud,
  Code2,
  Cpu,
  Loader2,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ResilientImage } from '../components/ResilientImage';
import { CatalogBanner } from '../components/CatalogBanner';
import { PageHeader } from '../components/ui/PageHeader';
import { SurfaceCard } from '../components/ui/Card';
import { Button, ButtonLink } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { SearchInput, SelectField } from '../components/ui/FormField';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { CourseProgressBar } from '../components/ui/CourseProgressBar';
import { EmptyState, SkeletonGrid, StatusAlert } from '../components/ui/FeedbackStates';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { usePublicCatalog } from '../hooks/usePublicCatalog';
import { useCourseProgress } from '../hooks/useCourseProgress';
import { SAMPLE_COURSES } from '../data/sampleCatalog';
import type { Course, DifficultyLevel, TechCategory } from '../types/models';
import {
  computeCourseProgressSummary,
  getCourseLessons,
} from '../utils/courseProgress';
import {
  ALL_DIFFICULTY_LEVELS,
  ALL_TECH_DOMAINS,
  COURSE_SEARCH_SCOPES,
  COURSE_SORT_OPTIONS,
  DEFAULT_COURSE_FILTER_STATE,
  computeCourseFacetCounts,
  countActiveCourseFilters,
  filterAndSortCourses,
  getCourseSearchMatch,
  getTextHighlightSegments,
  parseCourseFilterParams,
  serializeCourseFilterParams,
  toggleCanonicalSelection,
  type CourseFilterState,
  type CourseSearchScope,
  type CourseSortOption,
} from '../utils/courseFilters';

function DomainIcon({ domain, className }: { domain: TechCategory; className?: string }) {
  switch (domain) {
    case 'Cybersecurity':
      return <Shield className={className} aria-hidden="true" />;
    case 'Embedded & IoT':
      return <Cpu className={className} aria-hidden="true" />;
    case 'Robotics':
      return <Bot className={className} aria-hidden="true" />;
    case 'Cloud & DevOps':
      return <Cloud className={className} aria-hidden="true" />;
    case 'Software Engineering':
      return <Code2 className={className} aria-hidden="true" />;
    case 'Applied AI':
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

function DifficultyBars({
  level,
  active,
  muted,
}: {
  level: DifficultyLevel;
  active: boolean;
  muted?: boolean;
}) {
  const filled = level === 'Beginner' ? 1 : level === 'Intermediate' ? 2 : 3;
  const activeColor = active
    ? 'bg-violet-300'
    : muted
      ? 'bg-slate-600'
      : 'bg-cyan-400/80';
  const idleColor = 'bg-white/15';

  return (
    <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
      <span className={`w-1 h-1.5 rounded-[1px] ${filled >= 1 ? activeColor : idleColor}`} />
      <span className={`w-1 h-2.5 rounded-[1px] ${filled >= 2 ? activeColor : idleColor}`} />
      <span className={`w-1 h-3 rounded-[1px] ${filled >= 3 ? activeColor : idleColor}`} />
    </span>
  );
}

function HighlightedText({
  text,
  query,
  enabled = true,
}: {
  text: string;
  query: string;
  enabled?: boolean;
}) {
  if (!enabled || !query.trim()) {
    return <>{text}</>;
  }
  const segments = getTextHighlightSegments(text, query);
  return (
    <>
      {segments.map((segment, index) =>
        segment.highlight ? (
          <mark
            key={`${index}-${segment.text}`}
            className="bg-cyan-400/20 text-cyan-200 rounded-[2px] px-0.5"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={`${index}-${segment.text}`}>{segment.text}</span>
        )
      )}
    </>
  );
}

const SCOPE_LABELS: Record<CourseSearchScope, string> = {
  all: 'All fields',
  title: 'Title',
  instructor: 'Instructor',
  description: 'Description',
};

export function CoursesPage() {
  useDocumentMeta(
    'Courses & Learning Paths – Zero Day Hub',
    'Browse and search structured hands-on courses by title, instructor, description, technology domain, and difficulty level.'
  );

  const catalog = usePublicCatalog<Course>('courses', SAMPLE_COURSES, 36);
  const progress = useCourseProgress();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const urlFilterState = useMemo(() => parseCourseFilterParams(searchParams), [searchParams]);
  const [searchInput, setSearchInput] = useState<string>(urlFilterState.search);

  // Keep local real-time input synced if URL changes externally (e.g., deep-link or Back/Forward)
  useEffect(() => {
    setSearchInput(urlFilterState.search);
  }, [urlFilterState.search]);

  // Press "/" anywhere outside an input to jump straight into the keyword search bar
  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const filterState: CourseFilterState = useMemo(
    () => ({
      ...urlFilterState,
      search: searchInput,
    }),
    [urlFilterState, searchInput]
  );

  const updateFilters = (next: CourseFilterState) => {
    setSearchInput(next.search);
    setSearchParams(serializeCourseFilterParams(next), { replace: true });
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setSearchParams(serializeCourseFilterParams({ ...urlFilterState, search: value }), {
      replace: true,
    });
  };

  const handleScopeChange = (searchScope: CourseSearchScope) => {
    updateFilters({ ...filterState, searchScope });
  };

  const handleToggleDomain = (domain: TechCategory) => {
    updateFilters({
      ...filterState,
      domains: toggleCanonicalSelection(filterState.domains, domain, ALL_TECH_DOMAINS),
    });
  };

  const handleClearDomains = () => {
    if (filterState.domains.length === 0) return;
    updateFilters({ ...filterState, domains: [] });
  };

  const handleToggleLevel = (level: DifficultyLevel) => {
    updateFilters({
      ...filterState,
      levels: toggleCanonicalSelection(filterState.levels, level, ALL_DIFFICULTY_LEVELS),
    });
  };

  const handleClearLevels = () => {
    if (filterState.levels.length === 0) return;
    updateFilters({ ...filterState, levels: [] });
  };

  const handleSortChange = (sort: CourseSortOption) => {
    updateFilters({ ...filterState, sort });
  };

  const handleResetAll = () => {
    updateFilters(DEFAULT_COURSE_FILTER_STATE);
  };

  const filtered = useMemo(
    () => filterAndSortCourses(catalog.items, filterState),
    [catalog.items, filterState]
  );

  const facetCounts = useMemo(
    () => computeCourseFacetCounts(catalog.items, filterState),
    [catalog.items, filterState]
  );

  const activeFilterCount = countActiveCourseFilters(filterState);
  const hasFilters = activeFilterCount > 0;
  const trimmedSearch = filterState.search.trim();

  const totalMatchingDomains = useMemo(
    () => ALL_TECH_DOMAINS.reduce((sum, domain) => sum + facetCounts.byDomain[domain], 0),
    [facetCounts.byDomain]
  );
  const totalMatchingLevels = useMemo(
    () => ALL_DIFFICULTY_LEVELS.reduce((sum, level) => sum + facetCounts.byLevel[level], 0),
    [facetCounts.byLevel]
  );

  return (
    <Layout>
      <PageHeader
        kicker="Courses & Structured Tracks"
        title="Hands-on engineering courses"
        description="Search in real time by title, instructor, or description, and filter across technology domains and difficulty tiers before enrolling."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <CatalogBanner
          collectionLabel="Courses"
          liveCount={catalog.liveItems.length}
          showingSample={catalog.showingSample}
          onToggleSample={catalog.setUseSamplePreview}
        />

        {/* Real-Time Keyword Search & Multi-Facet Filter Workbench */}
        <SurfaceCard as="section" aria-label="Course search and filters" className="p-4 sm:p-5 space-y-4">
          {/* Primary Real-Time Search Bar, Sort & Mobile Filter Trigger */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <SearchInput
              id="course-search"
              label="Search courses by title, instructor, or description"
              value={searchInput}
              onChange={handleSearchChange}
              inputRef={searchInputRef}
              shortcutHint="/"
              placeholder="Search by course title, instructor, or description..."
              className="flex-1"
            />

            <div className="flex items-center gap-2.5 shrink-0">
              <SelectField
                id="course-sort"
                label="Sort courses"
                srOnlyLabel
                value={filterState.sort}
                onChange={(e) => handleSortChange(e.target.value as CourseSortOption)}
                className="flex-1 md:w-60"
              >
                {COURSE_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-[#0C1017]">
                    {option.label}
                  </option>
                ))}
              </SelectField>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="course-facet-groups"
                className={`md:hidden inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  mobileFiltersOpen || filterState.domains.length + filterState.levels.length > 0
                    ? 'bg-cyan-400/12 border-cyan-400/50 text-cyan-200'
                    : 'bg-[#06080C] border-white/[0.1] text-slate-200 hover:border-white/[0.18]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Filters</span>
                {filterState.domains.length + filterState.levels.length > 0 && (
                  <span className="font-mono tabular-nums text-cyan-300">
                    ({filterState.domains.length + filterState.levels.length})
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Search Scope Selector Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-slate-400">Match in:</span>
              <SegmentedControl<CourseSearchScope>
                ariaLabel="Choose which course fields to search"
                layoutGroupId="courses-search-scope"
                value={filterState.searchScope}
                onChange={handleScopeChange}
                options={COURSE_SEARCH_SCOPES}
              />
            </div>

            {trimmedSearch && (
              <p className="text-xs text-slate-400">
                <span className="font-mono text-cyan-300 tabular-nums">{filtered.length}</span>{' '}
                {filtered.length === 1 ? 'instant match' : 'instant matches'} in{' '}
                <span className="text-slate-200">{SCOPE_LABELS[filterState.searchScope]}</span>
              </p>
            )}
          </div>

          {/* Technology Domain & Difficulty Level Facet Groups */}
          <div
            id="course-facet-groups"
            className={`${mobileFiltersOpen ? 'block' : 'hidden'} md:block space-y-4 pt-4 border-t border-white/[0.07]`}
          >
            {/* Technology Domain Multi-Select */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-200">Technology Domain</span>
                  <span className="text-xs text-slate-500">Select one or more</span>
                </div>
                {filterState.domains.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearDomains}
                    className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Clear domains
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Filter courses by technology domain"
                className="flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  aria-pressed={filterState.domains.length === 0}
                  onClick={handleClearDomains}
                  className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    filterState.domains.length === 0
                      ? 'bg-cyan-400/15 border-cyan-400/55 text-white'
                      : 'bg-[#06080C] border-white/[0.08] text-slate-300 hover:border-white/[0.18] hover:text-white'
                  }`}
                >
                  <span>All Domains</span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">
                    {totalMatchingDomains}
                  </span>
                </button>

                {ALL_TECH_DOMAINS.map((domain) => {
                  const isSelected = filterState.domains.includes(domain);
                  const count = facetCounts.byDomain[domain];
                  return (
                    <button
                      key={domain}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleToggleDomain(domain)}
                      className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-400/15 border-cyan-400/55 text-white'
                          : count === 0
                            ? 'bg-[#06080C] border-white/[0.06] text-slate-500 hover:border-white/[0.14] hover:text-slate-300'
                            : 'bg-[#06080C] border-white/[0.08] text-slate-300 hover:border-white/[0.18] hover:text-white'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                      ) : (
                        <DomainIcon
                          domain={domain}
                          className={`w-3.5 h-3.5 shrink-0 ${
                            count === 0 ? 'text-slate-600' : 'text-slate-400'
                          }`}
                        />
                      )}
                      <span>{domain}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          isSelected ? 'text-cyan-300' : 'text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Level Multi-Select */}
            <div className="space-y-2.5 pt-4 border-t border-white/[0.06]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-200">Difficulty Level</span>
                  <span className="text-xs text-slate-500">Combine tiers to widen results</span>
                </div>
                {filterState.levels.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearLevels}
                    className="text-xs font-medium text-violet-300 hover:text-violet-200 transition-colors cursor-pointer"
                  >
                    Clear levels
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Filter courses by difficulty level"
                className="flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  aria-pressed={filterState.levels.length === 0}
                  onClick={handleClearLevels}
                  className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    filterState.levels.length === 0
                      ? 'bg-violet-400/15 border-violet-400/55 text-white'
                      : 'bg-[#06080C] border-white/[0.08] text-slate-300 hover:border-white/[0.18] hover:text-white'
                  }`}
                >
                  <span>All Levels</span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">
                    {totalMatchingLevels}
                  </span>
                </button>

                {ALL_DIFFICULTY_LEVELS.map((level) => {
                  const isSelected = filterState.levels.includes(level);
                  const count = facetCounts.byLevel[level];
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleToggleLevel(level)}
                      className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-violet-400/15 border-violet-400/55 text-white'
                          : count === 0
                            ? 'bg-[#06080C] border-white/[0.06] text-slate-500 hover:border-white/[0.14] hover:text-slate-300'
                            : 'bg-[#06080C] border-white/[0.08] text-slate-300 hover:border-white/[0.18] hover:text-white'
                      }`}
                    >
                      <DifficultyBars
                        level={level}
                        active={isSelected}
                        muted={count === 0 && !isSelected}
                      />
                      <span>{level}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          isSelected ? 'text-violet-200' : 'text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </SurfaceCard>

        {/* Results Count & Active Filter Summary */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          aria-live="polite"
        >
          <p className="text-sm text-slate-400">
            Showing{' '}
            <span className="font-mono font-medium text-white tabular-nums">{filtered.length}</span>{' '}
            of{' '}
            <span className="font-mono font-medium text-white tabular-nums">
              {catalog.items.length}
            </span>{' '}
            {catalog.items.length === 1 ? 'course' : 'courses'}
            {trimmedSearch ? (
              <>
                {' '}
                for <span className="text-slate-200">&ldquo;{trimmedSearch}&rdquo;</span>
              </>
            ) : hasFilters ? (
              ' matching your filters'
            ) : null}
          </p>

          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {filterState.domains.map((domain) => (
                <button
                  key={`active-domain-${domain}`}
                  type="button"
                  onClick={() => handleToggleDomain(domain)}
                  aria-label={`Remove domain filter ${domain}`}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-cyan-400/35 bg-cyan-400/10 text-xs text-cyan-200 hover:bg-cyan-400/20 transition-colors cursor-pointer"
                >
                  <span>{domain}</span>
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              ))}

              {filterState.levels.map((level) => (
                <button
                  key={`active-level-${level}`}
                  type="button"
                  onClick={() => handleToggleLevel(level)}
                  aria-label={`Remove difficulty filter ${level}`}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-violet-400/35 bg-violet-400/10 text-xs text-violet-200 hover:bg-violet-400/20 transition-colors cursor-pointer"
                >
                  <span>{level}</span>
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              ))}

              {trimmedSearch && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label={`Clear search query ${trimmedSearch}`}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-white/[0.14] bg-white/[0.04] text-xs text-slate-200 hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <span>
                    {filterState.searchScope === 'all'
                      ? `"${trimmedSearch}"`
                      : `${SCOPE_LABELS[filterState.searchScope]}: "${trimmedSearch}"`}
                  </span>
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 h-7 px-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Clear all</span>
              </button>
            </div>
          )}
        </div>

        {catalog.error && <StatusAlert tone="error">{catalog.error}</StatusAlert>}

        {catalog.loading ? (
          <SkeletonGrid count={3} heightClass="h-80" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No courses match your search"
            description={
              catalog.liveItems.length === 0 && !catalog.showingSample
                ? 'No courses have been published to Firestore yet. Enable Starter Preview above or publish a course from the Dashboard.'
                : filterState.searchScope !== 'all' && trimmedSearch
                  ? `No courses matched "${trimmedSearch}" in ${SCOPE_LABELS[filterState.searchScope].toLowerCase()}. Try switching search scope to All fields or clearing filters.`
                  : 'No courses match the active keyword, technology domain, and difficulty filters. Try broadening your search or resetting filters.'
            }
            action={
              hasFilters ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {filterState.searchScope !== 'all' && trimmedSearch && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleScopeChange('all')}
                    >
                      Search All Fields
                    </Button>
                  )}
                  <Button variant="secondary" size="sm" onClick={handleResetAll}>
                    Reset Filters
                  </Button>
                </div>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course) => {
              const matchMeta = trimmedSearch
                ? getCourseSearchMatch(course, trimmedSearch, filterState.searchScope)
                : null;
              const matchedOnlyDetails =
                Boolean(matchMeta) &&
                matchMeta!.matchedFields.length === 1 &&
                matchMeta!.matchedFields[0] === 'details';

              const highlightTitle =
                Boolean(trimmedSearch) &&
                (filterState.searchScope === 'all' || filterState.searchScope === 'title');
              const highlightInstructor =
                Boolean(trimmedSearch) &&
                (filterState.searchScope === 'all' || filterState.searchScope === 'instructor');
              const highlightDescription =
                Boolean(trimmedSearch) &&
                (filterState.searchScope === 'all' || filterState.searchScope === 'description');

              const courseProgress = computeCourseProgressSummary(
                course,
                progress.completedByCourseId[course.id] ?? []
              );

              return (
                <SurfaceCard
                  key={course.id}
                  as="article"
                  interactive
                  className="group overflow-hidden flex flex-col"
                >
                  <ResilientImage src={course.imageUrl} alt={course.title} />
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-2.5">
                      <p className="text-xs text-slate-400">
                        <span className="text-cyan-400">{course.category}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{course.level}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums">{course.duration}</span>
                      </p>
                      <h2 className="font-display text-lg font-semibold text-white">
                        <HighlightedText
                          text={course.title}
                          query={trimmedSearch}
                          enabled={highlightTitle}
                        />
                      </h2>

                      {course.instructorName && (
                        <p className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                          <User className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                          <span>
                            Instructor:{' '}
                            <HighlightedText
                              text={course.instructorName}
                              query={trimmedSearch}
                              enabled={highlightInstructor}
                            />
                          </span>
                        </p>
                      )}

                      <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
                        <HighlightedText
                          text={course.description}
                          query={trimmedSearch}
                          enabled={highlightDescription}
                        />
                      </p>

                      {matchedOnlyDetails && (
                        <p className="text-xs text-cyan-300/80">
                          Matched in course syllabus details or outcomes
                        </p>
                      )}
                    </div>

                    <div className="space-y-4">
                      <CourseProgressBar
                        summary={courseProgress}
                        courseTitle={course.title}
                        caption={
                          !progress.isSignedIn && courseProgress.totalLessons > 0
                            ? 'Sign in to track completed lessons'
                            : undefined
                        }
                      />

                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                        <span className="text-xs text-slate-500">
                          {course.isSampleFixture ? 'Starter Preview' : 'Published in Firestore'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveCourse(course)}
                          className="text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                        >
                          {progress.isSignedIn && courseProgress.totalLessons > 0
                            ? 'Lessons & Details'
                            : 'View Details'}
                        </button>
                      </div>
                    </div>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(activeCourse)}
        onClose={() => setActiveCourse(null)}
        title={activeCourse?.title ?? ''}
        kicker={
          activeCourse ? (
            <>
              <span className="text-cyan-400">{activeCourse.category}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>{activeCourse.level}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums">{activeCourse.duration}</span>
            </>
          ) : undefined
        }
        footer={
          activeCourse ? (
            <>
              <p className="text-xs text-slate-400 max-w-sm">
                {progress.isSignedIn
                  ? 'Lesson completions sync automatically with your Student Dashboard.'
                  : 'Sign in to save completed lessons, or request upcoming cohort dates.'}
              </p>
              <div className="flex items-center gap-2">
                {!progress.isSignedIn && (
                  <ButtonLink size="sm" variant="secondary" to="/login">
                    Sign In
                  </ButtonLink>
                )}
                <ButtonLink
                  size="sm"
                  to={`/contact?topic=${encodeURIComponent('Courses & Curriculum')}&item=${encodeURIComponent(activeCourse.title)}`}
                >
                  Request Cohort Info
                </ButtonLink>
              </div>
            </>
          ) : undefined
        }
      >
        {activeCourse && (() => {
          const activeLessons = getCourseLessons(activeCourse);
          const activeSummary = computeCourseProgressSummary(
            activeCourse,
            progress.completedByCourseId[activeCourse.id] ?? []
          );
          const isSavingActive = progress.savingCourseId === activeCourse.id;

          return (
            <>
              {activeCourse.instructorName && (
                <div className="inline-flex items-center gap-2 text-xs text-slate-300">
                  <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>Lead Instructor: {activeCourse.instructorName}</span>
                </div>
              )}

              <p className="text-sm text-slate-300 leading-relaxed">{activeCourse.description}</p>

              {/* Visual Course Progress & Interactive Lesson Checklist */}
              {activeLessons.length > 0 && (
                <div className="rounded-lg border border-white/[0.08] bg-[#080B10] p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-slate-200">
                      Lesson Progress Tracker
                    </h3>
                    {isSavingActive && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-cyan-300">
                        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        Saving
                      </span>
                    )}
                  </div>

                  <CourseProgressBar
                    summary={activeSummary}
                    courseTitle={activeCourse.title}
                    variant="detailed"
                  />

                  {progress.error && <StatusAlert tone="warning">{progress.error}</StatusAlert>}

                  <ul className="space-y-1.5" aria-label={`Lesson checklist for ${activeCourse.title}`}>
                    {activeLessons.map((lesson) => {
                      const checked = activeSummary.completedLessonIds.includes(lesson.id);
                      if (!progress.isSignedIn) {
                        return (
                          <li
                            key={lesson.id}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-md border border-white/[0.06] bg-[#0C1017] text-xs text-slate-300"
                          >
                            <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                              {String(lesson.index).padStart(2, '0')}.
                            </span>
                            <span>{lesson.title}</span>
                          </li>
                        );
                      }

                      return (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            disabled={isSavingActive}
                            onClick={() => void progress.toggleLesson(activeCourse, lesson.id)}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md border text-left text-xs transition-colors cursor-pointer disabled:opacity-60 ${
                              checked
                                ? 'bg-cyan-400/10 border-cyan-400/35 text-white'
                                : 'bg-[#0C1017] border-white/[0.07] text-slate-300 hover:border-white/[0.16] hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                  checked
                                    ? 'bg-cyan-400 border-cyan-400 text-[#05080E]'
                                    : 'border-white/20'
                                }`}
                                aria-hidden="true"
                              >
                                {checked && <Check className="w-3 h-3 stroke-[3]" />}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                                {String(lesson.index).padStart(2, '0')}.
                              </span>
                              <span className={checked ? 'line-through text-slate-400' : ''}>
                                {lesson.title}
                              </span>
                            </span>
                            <span
                              className={`font-mono text-[11px] shrink-0 ${
                                checked ? 'text-cyan-300' : 'text-slate-500'
                              }`}
                            >
                              {checked ? 'Done' : 'Mark'}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {!progress.isSignedIn && (
                    <p className="text-xs text-slate-400">
                      <Link
                        to="/login"
                        className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
                      >
                        Sign in to your student account
                      </Link>{' '}
                      to check off completed lessons and sync progress to your dashboard.
                    </p>
                  )}
                </div>
              )}

              {activeCourse.prerequisites && (
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold text-slate-200">Prerequisites</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {activeCourse.prerequisites}
                  </p>
                </div>
              )}

              {activeCourse.lessons &&
                activeCourse.lessons.length > 0 &&
                activeCourse.outcomes &&
                activeCourse.outcomes.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-200">Practical Outcomes</h3>
                  <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                    {activeCourse.outcomes.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          );
        })()}
      </Dialog>
    </Layout>
  );
}
