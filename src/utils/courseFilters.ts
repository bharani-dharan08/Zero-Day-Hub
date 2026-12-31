import type { Course, DifficultyLevel, TechCategory } from '../types/models';

export const ALL_TECH_DOMAINS: readonly TechCategory[] = [
  'Cybersecurity',
  'Embedded & IoT',
  'Robotics',
  'Cloud & DevOps',
  'Software Engineering',
  'Applied AI',
] as const;

export const ALL_DIFFICULTY_LEVELS: readonly DifficultyLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
] as const;

export type CourseSearchScope = 'all' | 'title' | 'instructor' | 'description';

export const COURSE_SEARCH_SCOPES: readonly { value: CourseSearchScope; label: string }[] = [
  { value: 'all', label: 'All fields' },
  { value: 'title', label: 'Title' },
  { value: 'instructor', label: 'Instructor' },
  { value: 'description', label: 'Description' },
] as const;

export type CourseSortOption =
  | 'featured'
  | 'level-asc'
  | 'level-desc'
  | 'duration-asc'
  | 'title-asc';

export const COURSE_SORT_OPTIONS: readonly { value: CourseSortOption; label: string }[] = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'level-asc', label: 'Difficulty: Beginner → Advanced' },
  { value: 'level-desc', label: 'Difficulty: Advanced → Beginner' },
  { value: 'duration-asc', label: 'Duration: Shortest First' },
  { value: 'title-asc', label: 'Title: A → Z' },
] as const;

export interface CourseFilterState {
  search: string;
  searchScope: CourseSearchScope;
  domains: TechCategory[];
  levels: DifficultyLevel[];
  sort: CourseSortOption;
}

export interface CourseFacetCounts {
  byDomain: Record<TechCategory, number>;
  byLevel: Record<DifficultyLevel, number>;
}

export type MatchedCourseField = 'title' | 'instructor' | 'description' | 'details';

export interface CourseSearchMatch {
  matched: boolean;
  matchedFields: MatchedCourseField[];
  score: number;
}

export interface HighlightSegment {
  text: string;
  highlight: boolean;
}

export const DEFAULT_COURSE_FILTER_STATE: CourseFilterState = {
  search: '',
  searchScope: 'all',
  domains: [],
  levels: [],
  sort: 'featured',
};

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

const DOMAIN_SET = new Set<string>(ALL_TECH_DOMAINS);
const LEVEL_SET = new Set<string>(ALL_DIFFICULTY_LEVELS);
const SORT_SET = new Set<string>(COURSE_SORT_OPTIONS.map((opt) => opt.value));
const SCOPE_SET = new Set<string>(COURSE_SEARCH_SCOPES.map((opt) => opt.value));

export function parseDurationHours(duration: string): number {
  const normalized = duration.trim().toLowerCase();
  const match = normalized.match(/(\d+(?:\.\d+)?)/);
  if (!match) return Number.POSITIVE_INFINITY;
  const amount = Number.parseFloat(match[1]);
  if (!Number.isFinite(amount)) return Number.POSITIVE_INFINITY;

  if (normalized.includes('month')) return amount * 4 * 168;
  if (normalized.includes('week')) return amount * 168;
  if (normalized.includes('day')) return amount * 24;
  return amount;
}

export function tokenizeSearchQuery(rawQuery: string): string[] {
  return Array.from(
    new Set(
      rawQuery
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
    )
  );
}

export function getCourseSearchMatch(
  course: Course,
  rawQuery: string,
  scope: CourseSearchScope = 'all'
): CourseSearchMatch {
  const normalizedQuery = rawQuery.trim().toLowerCase();
  const tokens = tokenizeSearchQuery(rawQuery);
  if (tokens.length === 0) {
    return { matched: true, matchedFields: [], score: 0 };
  }

  const titleText = course.title.toLowerCase();
  const instructorText = [course.instructorName ?? '', ...(course.instructorIds ?? [])]
    .join(' ')
    .toLowerCase();
  const descriptionText = course.description.toLowerCase();
  const detailsText = [
    course.category,
    course.level,
    course.duration,
    course.prerequisites ?? '',
    ...(course.outcomes ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const scopedHaystack =
    scope === 'title'
      ? titleText
      : scope === 'instructor'
        ? instructorText
        : scope === 'description'
          ? descriptionText
          : `${titleText} ${instructorText} ${descriptionText} ${detailsText}`;

  const matched = tokens.every((token) => scopedHaystack.includes(token));
  if (!matched) {
    return { matched: false, matchedFields: [], score: 0 };
  }

  const matchedFields: MatchedCourseField[] = [];
  let score = 0;

  if (scope === 'all' || scope === 'title') {
    const titleHits = tokens.filter((t) => titleText.includes(t)).length;
    if (titleHits > 0) {
      matchedFields.push('title');
      score += titleHits * 30 + (titleText.includes(normalizedQuery) ? 40 : 0);
    }
  }

  if (scope === 'all' || scope === 'instructor') {
    const instructorHits = tokens.filter((t) => instructorText.includes(t)).length;
    if (instructorHits > 0) {
      matchedFields.push('instructor');
      score += instructorHits * 25 + (instructorText.includes(normalizedQuery) ? 30 : 0);
    }
  }

  if (scope === 'all' || scope === 'description') {
    const descHits = tokens.filter((t) => descriptionText.includes(t)).length;
    if (descHits > 0) {
      matchedFields.push('description');
      score += descHits * 15 + (descriptionText.includes(normalizedQuery) ? 15 : 0);
    }
  }

  if (scope === 'all') {
    const detailHits = tokens.filter((t) => detailsText.includes(t)).length;
    if (detailHits > 0) {
      matchedFields.push('details');
      score += detailHits * 8;
    }
  }

  return { matched: true, matchedFields, score };
}

export function matchesCourseSearch(
  course: Course,
  rawQuery: string,
  scope: CourseSearchScope = 'all'
): boolean {
  return getCourseSearchMatch(course, rawQuery, scope).matched;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Splits a string into safe highlight segments for matched search keywords.
 * Never produces HTML strings; safe to render directly inside React spans/marks.
 */
export function getTextHighlightSegments(text: string, rawQuery: string): HighlightSegment[] {
  const tokens = tokenizeSearchQuery(rawQuery).sort((a, b) => b.length - a.length);
  if (!text || tokens.length === 0) {
    return [{ text, highlight: false }];
  }

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  const segments: HighlightSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    const matchedText = match[0];
    if (!matchedText) continue;

    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start), highlight: false });
    }
    segments.push({ text: matchedText, highlight: true });
    lastIndex = start + matchedText.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlight: false });
  }

  return segments.length > 0 ? segments : [{ text, highlight: false }];
}

export function toggleCanonicalSelection<T extends string>(
  current: readonly T[],
  value: T,
  canonicalOrder: readonly T[]
): T[] {
  const exists = current.includes(value);
  const nextSet = new Set(current);
  if (exists) {
    nextSet.delete(value);
  } else {
    nextSet.add(value);
  }
  return canonicalOrder.filter((item) => nextSet.has(item));
}

export function filterAndSortCourses(
  courses: readonly Course[],
  state: CourseFilterState
): Course[] {
  const scored: { course: Course; score: number; index: number }[] = [];

  courses.forEach((course, index) => {
    if (state.domains.length > 0 && !state.domains.includes(course.category)) {
      return;
    }
    if (state.levels.length > 0 && !state.levels.includes(course.level)) {
      return;
    }
    const match = getCourseSearchMatch(course, state.search, state.searchScope);
    if (!match.matched) {
      return;
    }
    scored.push({ course, score: match.score, index });
  });

  if (state.sort === 'featured') {
    if (state.search.trim().length > 0) {
      scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index));
    }
    return scored.map((entry) => entry.course);
  }

  return scored
    .map((entry) => entry.course)
    .sort((a, b) => {
      switch (state.sort) {
        case 'level-asc': {
          const diff = DIFFICULTY_RANK[a.level] - DIFFICULTY_RANK[b.level];
          return diff !== 0 ? diff : a.title.localeCompare(b.title);
        }
        case 'level-desc': {
          const diff = DIFFICULTY_RANK[b.level] - DIFFICULTY_RANK[a.level];
          return diff !== 0 ? diff : a.title.localeCompare(b.title);
        }
        case 'duration-asc': {
          const diff = parseDurationHours(a.duration) - parseDurationHours(b.duration);
          return diff !== 0 ? diff : a.title.localeCompare(b.title);
        }
        case 'title-asc':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });
}

/**
 * Computes cross-faceted counts:
 * - Domain counts respect active search + difficulty selections (ignoring domain selection)
 *   so users can see how many courses exist in each domain before toggling it.
 * - Difficulty counts respect active search + domain selections (ignoring difficulty selection).
 */
export function computeCourseFacetCounts(
  courses: readonly Course[],
  state: CourseFilterState
): CourseFacetCounts {
  const byDomain: Record<TechCategory, number> = {
    Cybersecurity: 0,
    'Embedded & IoT': 0,
    Robotics: 0,
    'Cloud & DevOps': 0,
    'Software Engineering': 0,
    'Applied AI': 0,
  };

  const byLevel: Record<DifficultyLevel, number> = {
    Beginner: 0,
    Intermediate: 0,
    Advanced: 0,
  };

  for (const course of courses) {
    if (!matchesCourseSearch(course, state.search, state.searchScope)) continue;

    const matchesLevel = state.levels.length === 0 || state.levels.includes(course.level);
    if (matchesLevel && course.category in byDomain) {
      byDomain[course.category] += 1;
    }

    const matchesDomain = state.domains.length === 0 || state.domains.includes(course.category);
    if (matchesDomain && course.level in byLevel) {
      byLevel[course.level] += 1;
    }
  }

  return { byDomain, byLevel };
}

export function countActiveCourseFilters(state: CourseFilterState): number {
  return state.domains.length + state.levels.length + (state.search.trim().length > 0 ? 1 : 0);
}

function parseListParam<T extends string>(
  params: URLSearchParams,
  key: string,
  validSet: Set<string>,
  canonicalOrder: readonly T[]
): T[] {
  const rawValues = params.getAll(key);
  const picked = new Set<string>();
  for (const raw of rawValues) {
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (validSet.has(trimmed)) {
        picked.add(trimmed);
      }
    }
  }
  return canonicalOrder.filter((item) => picked.has(item));
}

export function parseCourseFilterParams(params: URLSearchParams): CourseFilterState {
  const search = params.get('q') ?? '';
  const rawScope = params.get('in') ?? 'all';
  const searchScope: CourseSearchScope = SCOPE_SET.has(rawScope)
    ? (rawScope as CourseSearchScope)
    : 'all';
  const domains = parseListParam<TechCategory>(params, 'domain', DOMAIN_SET, ALL_TECH_DOMAINS);
  const levels = parseListParam<DifficultyLevel>(params, 'level', LEVEL_SET, ALL_DIFFICULTY_LEVELS);
  const rawSort = params.get('sort') ?? 'featured';
  const sort: CourseSortOption = SORT_SET.has(rawSort) ? (rawSort as CourseSortOption) : 'featured';

  return { search, searchScope, domains, levels, sort };
}

export function serializeCourseFilterParams(state: CourseFilterState): URLSearchParams {
  const params = new URLSearchParams();
  const trimmedSearch = state.search.trim();
  if (trimmedSearch) {
    params.set('q', trimmedSearch);
  }
  if (state.searchScope !== 'all') {
    params.set('in', state.searchScope);
  }
  if (state.domains.length > 0) {
    params.set('domain', state.domains.join(','));
  }
  if (state.levels.length > 0) {
    params.set('level', state.levels.join(','));
  }
  if (state.sort !== 'featured') {
    params.set('sort', state.sort);
  }
  return params;
}
