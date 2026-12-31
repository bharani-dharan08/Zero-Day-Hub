import type { Course } from '../types/models';

export interface CourseLesson {
  id: string;
  index: number;
  title: string;
}

export type CourseProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface CourseProgressSummary {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  percentage: number;
  status: CourseProgressStatus;
  completedLessonIds: string[];
}

export interface OverallLearningMetrics {
  totalCompletedLessons: number;
  totalAvailableLessons: number;
  startedCoursesCount: number;
  inProgressCoursesCount: number;
  completedCoursesCount: number;
  overallPercentage: number;
}

/**
 * Returns the ordered lessons for a course.
 * Uses explicit `course.lessons` when present; otherwise derives lessons
 * cleanly from published `course.outcomes` so existing courses without a
 * dedicated lessons array still support real lesson progress tracking.
 */
export function getCourseLessons(course: Pick<Course, 'lessons' | 'outcomes'>): CourseLesson[] {
  const source =
    course.lessons && course.lessons.length > 0
      ? course.lessons
      : course.outcomes && course.outcomes.length > 0
        ? course.outcomes
        : [];

  return source
    .map((raw) => raw.trim())
    .filter((title) => title.length > 0)
    .slice(0, 24)
    .map((title, idx) => ({
      id: `lesson-${idx + 1}`,
      index: idx + 1,
      title,
    }));
}

/**
 * Computes validated progress metrics for a single course.
 * Deduplicates and filters out stale/unknown lesson IDs so progress never exceeds 100%.
 */
export function computeCourseProgressSummary(
  course: Pick<Course, 'id' | 'lessons' | 'outcomes'>,
  completedLessonIds: readonly string[] = []
): CourseProgressSummary {
  const lessons = getCourseLessons(course);
  const validIds = new Set(lessons.map((l) => l.id));
  const completedSet = new Set(completedLessonIds.filter((id) => validIds.has(id)));
  const normalizedCompleted = lessons
    .map((l) => l.id)
    .filter((id) => completedSet.has(id));

  const totalLessons = lessons.length;
  const completedLessons = normalizedCompleted.length;
  const remainingLessons = Math.max(0, totalLessons - completedLessons);
  const percentage =
    totalLessons === 0 ? 0 : Math.min(100, Math.round((completedLessons / totalLessons) * 100));

  const status: CourseProgressStatus =
    totalLessons > 0 && completedLessons >= totalLessons
      ? 'completed'
      : completedLessons > 0
        ? 'in_progress'
        : 'not_started';

  return {
    courseId: course.id,
    totalLessons,
    completedLessons,
    remainingLessons,
    percentage,
    status,
    completedLessonIds: normalizedCompleted,
  };
}

/**
 * Toggles a single lesson ID while enforcing valid course lesson IDs and canonical order.
 */
export function toggleLessonCompletion(
  currentCompletedIds: readonly string[],
  lessonId: string,
  lessons: readonly CourseLesson[]
): string[] {
  const validOrder = lessons.map((l) => l.id);
  const validSet = new Set(validOrder);
  if (!validSet.has(lessonId)) {
    return validOrder.filter((id) => currentCompletedIds.includes(id));
  }

  const next = new Set(currentCompletedIds.filter((id) => validSet.has(id)));
  if (next.has(lessonId)) {
    next.delete(lessonId);
  } else {
    next.add(lessonId);
  }
  return validOrder.filter((id) => next.has(id));
}

/**
 * Computes aggregate learner metrics across a list of courses and their persisted completion maps.
 */
export function computeOverallLearningMetrics(
  courses: readonly Pick<Course, 'id' | 'lessons' | 'outcomes'>[],
  progressByCourseId: Readonly<Record<string, readonly string[]>>
): OverallLearningMetrics {
  let totalCompletedLessons = 0;
  let totalAvailableLessons = 0;
  let startedCoursesCount = 0;
  let inProgressCoursesCount = 0;
  let completedCoursesCount = 0;

  for (const course of courses) {
    const summary = computeCourseProgressSummary(course, progressByCourseId[course.id] ?? []);
    totalCompletedLessons += summary.completedLessons;
    totalAvailableLessons += summary.totalLessons;
    if (summary.status === 'completed') {
      startedCoursesCount += 1;
      completedCoursesCount += 1;
    } else if (summary.status === 'in_progress') {
      startedCoursesCount += 1;
      inProgressCoursesCount += 1;
    }
  }

  const overallPercentage =
    totalAvailableLessons === 0
      ? 0
      : Math.min(100, Math.round((totalCompletedLessons / totalAvailableLessons) * 100));

  return {
    totalCompletedLessons,
    totalAvailableLessons,
    startedCoursesCount,
    inProgressCoursesCount,
    completedCoursesCount,
    overallPercentage,
  };
}
