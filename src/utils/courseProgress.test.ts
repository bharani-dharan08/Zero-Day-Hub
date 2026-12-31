import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCourseProgressSummary,
  computeOverallLearningMetrics,
  getCourseLessons,
  toggleLessonCompletion,
} from './courseProgress';

describe('courseProgress pure engine', () => {
  it('uses explicit lessons when available and falls back cleanly to outcomes otherwise', () => {
    const withLessons = getCourseLessons({
      lessons: ['Intro to Packets', 'Wireshark Filters', 'Suricata Rules'],
      outcomes: ['Outcome A'],
    });
    assert.deepEqual(
      withLessons.map((l) => ({ id: l.id, title: l.title })),
      [
        { id: 'lesson-1', title: 'Intro to Packets' },
        { id: 'lesson-2', title: 'Wireshark Filters' },
        { id: 'lesson-3', title: 'Suricata Rules' },
      ]
    );

    const fromOutcomes = getCourseLessons({
      outcomes: ['Inspect traffic', 'Deploy nftables'],
    });
    assert.deepEqual(
      fromOutcomes.map((l) => l.id),
      ['lesson-1', 'lesson-2']
    );

    const empty = getCourseLessons({});
    assert.equal(empty.length, 0);
  });

  it('computes accurate percentages, statuses, and ignores stale or duplicate lesson IDs', () => {
    const course = {
      id: 'c1',
      lessons: ['L1', 'L2', 'L3', 'L4'],
    };

    const notStarted = computeCourseProgressSummary(course, []);
    assert.equal(notStarted.completedLessons, 0);
    assert.equal(notStarted.remainingLessons, 4);
    assert.equal(notStarted.percentage, 0);
    assert.equal(notStarted.status, 'not_started');

    const inProgress = computeCourseProgressSummary(course, [
      'lesson-1',
      'lesson-1',
      'lesson-99',
      'lesson-3',
    ]);
    assert.equal(inProgress.completedLessons, 2);
    assert.equal(inProgress.remainingLessons, 2);
    assert.equal(inProgress.percentage, 50);
    assert.equal(inProgress.status, 'in_progress');
    assert.deepEqual(inProgress.completedLessonIds, ['lesson-1', 'lesson-3']);

    const completed = computeCourseProgressSummary(course, [
      'lesson-4',
      'lesson-2',
      'lesson-1',
      'lesson-3',
    ]);
    assert.equal(completed.completedLessons, 4);
    assert.equal(completed.remainingLessons, 0);
    assert.equal(completed.percentage, 100);
    assert.equal(completed.status, 'completed');
  });

  it('toggles lesson completion idempotently while keeping canonical order', () => {
    const lessons = getCourseLessons({ lessons: ['A', 'B', 'C'] });
    const afterAdd = toggleLessonCompletion(['lesson-3'], 'lesson-1', lessons);
    assert.deepEqual(afterAdd, ['lesson-1', 'lesson-3']);

    const afterRemove = toggleLessonCompletion(afterAdd, 'lesson-1', lessons);
    assert.deepEqual(afterRemove, ['lesson-3']);

    const ignoreInvalid = toggleLessonCompletion(afterRemove, 'lesson-999', lessons);
    assert.deepEqual(ignoreInvalid, ['lesson-3']);
  });

  it('computes overall learning metrics across multiple courses accurately', () => {
    const courses = [
      { id: 'c1', lessons: ['L1', 'L2', 'L3', 'L4'] },
      { id: 'c2', lessons: ['L1', 'L2'] },
      { id: 'c3', lessons: ['L1', 'L2', 'L3', 'L4'] },
    ];
    const progress = {
      c1: ['lesson-1', 'lesson-2', 'lesson-3', 'lesson-4'],
      c2: ['lesson-1'],
    };

    const metrics = computeOverallLearningMetrics(courses, progress);
    assert.equal(metrics.totalCompletedLessons, 5);
    assert.equal(metrics.totalAvailableLessons, 10);
    assert.equal(metrics.startedCoursesCount, 2);
    assert.equal(metrics.inProgressCoursesCount, 1);
    assert.equal(metrics.completedCoursesCount, 1);
    assert.equal(metrics.overallPercentage, 50);

    const emptyMetrics = computeOverallLearningMetrics([], {});
    assert.equal(emptyMetrics.overallPercentage, 0);
    assert.equal(emptyMetrics.totalCompletedLessons, 0);
  });
});
