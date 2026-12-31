import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Course } from '../types/models';
import {
  ALL_DIFFICULTY_LEVELS,
  ALL_TECH_DOMAINS,
  DEFAULT_COURSE_FILTER_STATE,
  computeCourseFacetCounts,
  countActiveCourseFilters,
  filterAndSortCourses,
  getCourseSearchMatch,
  getTextHighlightSegments,
  parseCourseFilterParams,
  serializeCourseFilterParams,
  toggleCanonicalSelection,
} from './courseFilters';

const FIXTURE_COURSES: Course[] = [
  {
    id: 'c1',
    title: 'Applied Network Defense & Packet Forensics',
    slug: 'applied-network-defense',
    description: 'Inspect packet captures and harden Linux subnets.',
    category: 'Cybersecurity',
    level: 'Intermediate',
    duration: '6 Weeks',
    prerequisites: 'TCP/IP basics',
    outcomes: ['Write Suricata signatures', 'Deploy nftables policies'],
    instructorName: 'Arjun Subramanian',
    instructorIds: ['inst_arjun'],
    status: 'published',
    createdBy: 'test',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'c2',
    title: 'Embedded Firmware Engineering with FreeRTOS',
    slug: 'embedded-firmware',
    description: 'Deterministic RTOS scheduling and SPI bus debugging.',
    category: 'Embedded & IoT',
    level: 'Beginner',
    duration: '8 Weeks',
    prerequisites: 'Introductory C',
    outcomes: ['Debug I2C with logic analyzer'],
    instructorName: 'Meera Krishnan',
    instructorIds: ['inst_meera'],
    status: 'published',
    createdBy: 'test',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'c3',
    title: 'Autonomous Mobile Robotics & PID Control',
    slug: 'autonomous-robotics',
    description: 'Closed-loop motor control and sensor fusion.',
    category: 'Robotics',
    level: 'Intermediate',
    duration: '7 Weeks',
    prerequisites: 'Microcontroller fundamentals',
    outcomes: ['Tune PID velocity loops'],
    instructorName: 'Karthik Rajendran',
    status: 'published',
    createdBy: 'test',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'c4',
    title: 'Zero-Trust Cloud Infrastructure & Kubernetes Hardening',
    slug: 'zero-trust-cloud',
    description: 'Container isolation, IAM least privilege, and runtime auditing.',
    category: 'Cloud & DevOps',
    level: 'Advanced',
    duration: '10 Weeks',
    prerequisites: 'Docker and Linux administration',
    outcomes: ['Enforce Kubernetes network policies'],
    instructorName: 'Ananya Deshmukh',
    status: 'published',
    createdBy: 'test',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'c5',
    title: 'Systems TypeScript & Secure API Architecture',
    slug: 'systems-typescript-api',
    description: 'Schema validation, RBAC middleware, and automated integration tests.',
    category: 'Software Engineering',
    level: 'Beginner',
    duration: '5 Weeks',
    prerequisites: 'JavaScript fundamentals',
    outcomes: ['Build validated Express APIs'],
    instructorName: 'Rohan Menon',
    status: 'published',
    createdBy: 'test',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'c6',
    title: 'Edge ML Inference & Embedded Computer Vision',
    slug: 'edge-ml-inference',
    description: 'Quantize vision models for low-power edge hardware.',
    category: 'Applied AI',
    level: 'Advanced',
    duration: '9 Weeks',
    prerequisites: 'Python and linear algebra',
    outcomes: ['Deploy INT8 quantized models'],
    instructorName: 'Dr. Kavya Nair',
    status: 'published',
    createdBy: 'test',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

describe('courseFilters pure engine', () => {
  it('supports multi-select domain filtering (OR within domains)', () => {
    const result = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      domains: ['Cybersecurity', 'Robotics'],
    });
    assert.deepEqual(
      result.map((c) => c.id),
      ['c1', 'c3']
    );
  });

  it('supports multi-select difficulty filtering (OR within levels)', () => {
    const result = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      levels: ['Beginner', 'Advanced'],
    });
    assert.deepEqual(
      result.map((c) => c.id),
      ['c2', 'c4', 'c5', 'c6']
    );
  });

  it('filters by title, instructor, and description with field-scoped modes and relevance ranking', () => {
    // Instructor match in default 'all' scope
    const byInstructor = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      search: 'kavya nair',
    });
    assert.deepEqual(
      byInstructor.map((c) => c.id),
      ['c6']
    );

    // Scoped to 'title' only should NOT match description-only keyword 'suricata' or 'packet' in description
    const titleOnly = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      search: 'embedded',
      searchScope: 'title',
    });
    assert.deepEqual(
      titleOnly.map((c) => c.id),
      ['c2', 'c6']
    );

    // Scoped to 'instructor' only should ignore title matches
    const instructorOnly = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      search: 'meera',
      searchScope: 'instructor',
    });
    assert.deepEqual(
      instructorOnly.map((c) => c.id),
      ['c2']
    );

    // Scoped to 'description' only matches description keywords
    const descOnly = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      search: 'sensor fusion',
      searchScope: 'description',
    });
    assert.deepEqual(
      descOnly.map((c) => c.id),
      ['c3']
    );

    // Relevance ranking: title match ranks above description-only match
    const ranked = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      search: 'linux',
    });
    // c1 has 'Linux' in description, c4 has 'Linux' in prerequisites -> c1 ranks first
    assert.equal(ranked[0].id, 'c1');

    // Field attribution accurately detects matched fields
    const matchInfo = getCourseSearchMatch(FIXTURE_COURSES[0], 'arjun packet');
    assert.equal(matchInfo.matched, true);
    assert.ok(matchInfo.matchedFields.includes('title'));
    assert.ok(matchInfo.matchedFields.includes('instructor'));
    assert.ok(matchInfo.matchedFields.includes('description'));
  });

  it('splits safe text highlight segments including regex metacharacters', () => {
    const segments = getTextHighlightSegments(
      'Embedded Firmware Engineering with FreeRTOS (C++)',
      'freertos c++'
    );
    const highlighted = segments.filter((s) => s.highlight).map((s) => s.text);
    assert.deepEqual(highlighted, ['FreeRTOS', 'C++']);
    assert.equal(
      segments.map((s) => s.text).join(''),
      'Embedded Firmware Engineering with FreeRTOS (C++)'
    );
  });

  it('combines domain, difficulty, and multi-token search across outcomes and prerequisites (AND across facets)', () => {
    const result = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      domains: ['Cybersecurity', 'Cloud & DevOps'],
      levels: ['Intermediate'],
      search: 'suricata tcp/ip',
    });
    assert.deepEqual(
      result.map((c) => c.id),
      ['c1']
    );

    const emptyIntersection = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      domains: ['Robotics'],
      levels: ['Advanced'],
    });
    assert.equal(emptyIntersection.length, 0);
  });

  it('computes cross-faceted counts accurately', () => {
    const counts = computeCourseFacetCounts(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      domains: ['Cybersecurity'],
      levels: ['Intermediate'],
    });

    assert.equal(counts.byDomain.Cybersecurity, 1);
    assert.equal(counts.byDomain.Robotics, 1);
    assert.equal(counts.byDomain['Cloud & DevOps'], 0);
    assert.equal(counts.byDomain['Embedded & IoT'], 0);

    assert.equal(counts.byLevel.Beginner, 0);
    assert.equal(counts.byLevel.Intermediate, 1);
    assert.equal(counts.byLevel.Advanced, 0);
  });

  it('sorts courses by difficulty ascending/descending, duration ascending, and title A-Z', () => {
    const levelAsc = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      sort: 'level-asc',
    });
    assert.deepEqual(
      levelAsc.map((c) => c.level),
      ['Beginner', 'Beginner', 'Intermediate', 'Intermediate', 'Advanced', 'Advanced']
    );

    const levelDesc = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      sort: 'level-desc',
    });
    assert.deepEqual(
      levelDesc.map((c) => c.level),
      ['Advanced', 'Advanced', 'Intermediate', 'Intermediate', 'Beginner', 'Beginner']
    );

    const durationAsc = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      sort: 'duration-asc',
    });
    assert.deepEqual(
      durationAsc.map((c) => c.duration),
      ['5 Weeks', '6 Weeks', '7 Weeks', '8 Weeks', '9 Weeks', '10 Weeks']
    );

    const titleAsc = filterAndSortCourses(FIXTURE_COURSES, {
      ...DEFAULT_COURSE_FILTER_STATE,
      sort: 'title-asc',
    });
    assert.equal(titleAsc[0].id, 'c1');
    assert.equal(titleAsc[titleAsc.length - 1].id, 'c4');
  });

  it('parses and serializes URL search parameters safely while ignoring invalid values', () => {
    const rawParams = new URLSearchParams(
      'domain=Robotics,InvalidDomain,Cybersecurity&level=Advanced,Beginner,Nope&q=linux&in=instructor&sort=duration-asc'
    );
    const parsed = parseCourseFilterParams(rawParams);

    assert.deepEqual(parsed.domains, ['Cybersecurity', 'Robotics']);
    assert.deepEqual(parsed.levels, ['Beginner', 'Advanced']);
    assert.equal(parsed.search, 'linux');
    assert.equal(parsed.searchScope, 'instructor');
    assert.equal(parsed.sort, 'duration-asc');
    assert.equal(countActiveCourseFilters(parsed), 5);

    const serialized = serializeCourseFilterParams(parsed);
    assert.equal(serialized.get('domain'), 'Cybersecurity,Robotics');
    assert.equal(serialized.get('level'), 'Beginner,Advanced');
    assert.equal(serialized.get('q'), 'linux');
    assert.equal(serialized.get('in'), 'instructor');
    assert.equal(serialized.get('sort'), 'duration-asc');

    const invalidScope = parseCourseFilterParams(new URLSearchParams('in=unknown'));
    assert.equal(invalidScope.searchScope, 'all');

    const defaultSerialized = serializeCourseFilterParams(DEFAULT_COURSE_FILTER_STATE);
    assert.equal(defaultSerialized.toString(), '');
  });

  it('toggles selections while maintaining canonical ordering', () => {
    const added = toggleCanonicalSelection(['Robotics'], 'Cybersecurity', ALL_TECH_DOMAINS);
    assert.deepEqual(added, ['Cybersecurity', 'Robotics']);

    const removed = toggleCanonicalSelection(added, 'Cybersecurity', ALL_TECH_DOMAINS);
    assert.deepEqual(removed, ['Robotics']);

    const levels = toggleCanonicalSelection(['Advanced'], 'Beginner', ALL_DIFFICULTY_LEVELS);
    assert.deepEqual(levels, ['Beginner', 'Advanced']);
  });
});
