import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import type { Course } from '../../types/models';
import { useCourseProgress } from '../../hooks/useCourseProgress';
import {
  computeCourseProgressSummary,
  computeOverallLearningMetrics,
  getCourseLessons,
} from '../../utils/courseProgress';
import { SurfaceCard } from '../ui/Card';
import { CourseProgressBar } from '../ui/CourseProgressBar';
import { StatusAlert } from '../ui/FeedbackStates';

interface StudentProgressPanelProps {
  courses: Course[];
  loading: boolean;
}

export function StudentProgressPanel({ courses, loading }: StudentProgressPanelProps) {
  const { completedByCourseId, savingCourseId, error, toggleLesson } = useCourseProgress();
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);

  const metrics = useMemo(
    () => computeOverallLearningMetrics(courses, completedByCourseId),
    [courses, completedByCourseId]
  );

  // Order started/in-progress courses first, then completed, then unstarted
  const orderedCourses = useMemo(() => {
    const rank = { in_progress: 0, completed: 1, not_started: 2 } as const;
    return [...courses].sort((a, b) => {
      const sa = computeCourseProgressSummary(a, completedByCourseId[a.id] ?? []);
      const sb = computeCourseProgressSummary(b, completedByCourseId[b.id] ?? []);
      return rank[sa.status] - rank[sb.status];
    });
  }, [courses, completedByCourseId]);

  return (
    <section aria-label="Course learning progress" className="space-y-5">
      {/* Overall Learning Progress Summary */}
      <SurfaceCard className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-cyan-400">Learning Progress</p>
            <h2 className="font-display text-lg font-semibold text-white">
              Completed lessons &amp; active courses
            </h2>
            <p className="text-xs text-slate-400">
              Check off lessons as you finish lab milestones. Progress saves directly to your
              Firestore account.
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            Browse all courses
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Aggregate Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="rounded-lg border border-white/[0.07] bg-[#080B10] px-4 py-3.5 space-y-1">
            <p className="text-xs text-slate-400">Lessons Completed</p>
            <p className="font-mono text-xl font-semibold text-white tabular-nums">
              {metrics.totalCompletedLessons}
              <span className="text-xs font-normal text-slate-500">
                {' '}
                / {metrics.totalAvailableLessons}
              </span>
            </p>
          </div>

          <div className="rounded-lg border border-white/[0.07] bg-[#080B10] px-4 py-3.5 space-y-1">
            <p className="text-xs text-slate-400">Courses In Progress</p>
            <p className="font-mono text-xl font-semibold text-cyan-300 tabular-nums">
              {metrics.inProgressCoursesCount}
            </p>
          </div>

          <div className="rounded-lg border border-white/[0.07] bg-[#080B10] px-4 py-3.5 space-y-1">
            <p className="text-xs text-slate-400">Courses Completed</p>
            <p className="font-mono text-xl font-semibold text-emerald-300 tabular-nums">
              {metrics.completedCoursesCount}
            </p>
          </div>
        </div>

        {/* Overall Track Bar */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Overall curriculum completion</span>
            <span className="font-mono font-medium text-cyan-300 tabular-nums">
              {metrics.overallPercentage}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`Overall curriculum completion: ${metrics.totalCompletedLessons} of ${metrics.totalAvailableLessons} lessons`}
            aria-valuenow={metrics.totalCompletedLessons}
            aria-valuemin={0}
            aria-valuemax={Math.max(1, metrics.totalAvailableLessons)}
            className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ease-out ${
                metrics.overallPercentage === 100
                  ? 'bg-emerald-400'
                  : 'bg-gradient-to-r from-cyan-400 to-violet-400'
              }`}
              style={{ width: `${metrics.overallPercentage}%` }}
            />
          </div>
        </div>

        {error && <StatusAlert tone="warning">{error}</StatusAlert>}
      </SurfaceCard>

      {/* Per-Course Visual Progress Trackers & Interactive Lesson Checklists */}
      <SurfaceCard className="divide-y divide-white/[0.07]">
        {loading ? (
          <div className="p-6 text-sm text-slate-400">Loading courses and progress...</div>
        ) : orderedCourses.length === 0 ? (
          <div className="p-6 space-y-2">
            <p className="text-sm font-medium text-white">No courses available yet</p>
            <p className="text-xs text-slate-400">
              Published courses will appear here so you can track completed lessons.
            </p>
          </div>
        ) : (
          orderedCourses.map((course) => {
            const lessons = getCourseLessons(course);
            const completedIds = completedByCourseId[course.id] ?? [];
            const summary = computeCourseProgressSummary(course, completedIds);
            const isExpanded = expandedCourseId === course.id;
            const isSaving = savingCourseId === course.id;

            return (
              <div key={course.id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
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
                      {course.isSampleFixture && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-violet-300">Starter Preview</span>
                        </>
                      )}
                    </p>
                    <h3 className="font-display text-base font-semibold text-white">
                      {course.title}
                    </h3>
                  </div>

                  {lessons.length > 0 && (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedCourseId((curr) => (curr === course.id ? null : course.id))
                      }
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.1] bg-[#080B10] text-xs font-medium text-slate-200 hover:border-white/[0.2] hover:text-white transition-colors cursor-pointer self-start shrink-0"
                    >
                      {isSaving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" aria-hidden="true" />
                      ) : isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      )}
                      <span>{isExpanded ? 'Hide lessons' : 'Track lessons'}</span>
                    </button>
                  )}
                </div>

                <CourseProgressBar
                  summary={summary}
                  courseTitle={course.title}
                  variant="detailed"
                />

                {isExpanded && lessons.length > 0 && (
                  <ul
                    aria-label={`Lessons for ${course.title}`}
                    className="pt-2 space-y-2"
                  >
                    {lessons.map((lesson) => {
                      const checked = summary.completedLessonIds.includes(lesson.id);
                      return (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            disabled={isSaving}
                            onClick={() => void toggleLesson(course, lesson.id)}
                            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60 ${
                              checked
                                ? 'bg-cyan-400/8 border-cyan-400/30 text-white'
                                : 'bg-[#080B10] border-white/[0.07] text-slate-300 hover:border-white/[0.16] hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                  checked
                                    ? 'bg-cyan-400 border-cyan-400 text-[#05080E]'
                                    : 'border-white/20 bg-transparent'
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
                              className={`text-[11px] font-mono shrink-0 ${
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
                )}
              </div>
            );
          })
        )}
      </SurfaceCard>
    </section>
  );
}
