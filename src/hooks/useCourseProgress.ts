import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  saveUserCourseProgress,
  subscribeUserCourseProgress,
} from '../services/firestoreService';
import type { Course, CourseProgressRecord } from '../types/models';
import {
  getCourseLessons,
  toggleLessonCompletion,
} from '../utils/courseProgress';

export function useCourseProgress() {
  const { user, authReady } = useAuth();
  const [records, setRecords] = useState<Record<string, CourseProgressRecord>>({});
  const [loading, setLoading] = useState(false);
  const [savingCourseId, setSavingCourseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setRecords({});
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    const unsub = subscribeUserCourseProgress(
      user.uid,
      (nextRecords) => {
        setRecords(nextRecords);
        setLoading(false);
      },
      () => {
        setError('Unable to sync your lesson progress from Firestore.');
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user, authReady]);

  const completedByCourseId = useMemo<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    for (const [courseId, record] of Object.entries(records)) {
      map[courseId] = Array.isArray(record.completedLessonIds) ? record.completedLessonIds : [];
    }
    return map;
  }, [records]);

  const toggleLesson = useCallback(
    async (course: Pick<Course, 'id' | 'lessons' | 'outcomes'>, lessonId: string) => {
      if (!user) return;
      const lessons = getCourseLessons(course);
      if (lessons.length === 0) return;

      const previousIds = records[course.id]?.completedLessonIds ?? [];
      const nextIds = toggleLessonCompletion(previousIds, lessonId, lessons);

      setError(null);
      setSavingCourseId(course.id);

      // Optimistic update for crisp immediate feedback
      setRecords((prev) => ({
        ...prev,
        [course.id]: {
          courseId: course.id,
          userId: user.uid,
          completedLessonIds: nextIds,
          totalLessons: lessons.length,
          updatedAt: prev[course.id]?.updatedAt ?? new Date().toISOString(),
        },
      }));

      try {
        await saveUserCourseProgress({
          userId: user.uid,
          courseId: course.id,
          completedLessonIds: nextIds,
          totalLessons: lessons.length,
        });
      } catch (err) {
        // Revert optimistic update on write rejection
        setRecords((prev) => {
          const copy = { ...prev };
          if (previousIds.length === 0 && !prev[course.id]) {
            delete copy[course.id];
          } else {
            copy[course.id] = {
              courseId: course.id,
              userId: user.uid,
              completedLessonIds: previousIds,
              totalLessons: lessons.length,
              updatedAt: prev[course.id]?.updatedAt ?? null,
            };
          }
          return copy;
        });

        const message =
          err instanceof Error && err.message.toLowerCase().includes('permission')
            ? 'Verify your account email or phone before saving lesson progress to Firestore.'
            : 'Could not save lesson progress. Please try again.';
        setError(message);
      } finally {
        setSavingCourseId((curr) => (curr === course.id ? null : curr));
      }
    },
    [user, records]
  );

  return {
    records,
    completedByCourseId,
    loading,
    savingCourseId,
    error,
    clearError: () => setError(null),
    toggleLesson,
    isSignedIn: Boolean(user),
  };
}
