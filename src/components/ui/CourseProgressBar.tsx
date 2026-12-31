import { CheckCircle2 } from 'lucide-react';
import type { CourseProgressSummary } from '../../utils/courseProgress';

interface CourseProgressBarProps {
  summary: CourseProgressSummary;
  courseTitle: string;
  /** Compact mode fits cleanly inside course cards; detailed mode shows discrete lesson ticks. */
  variant?: 'compact' | 'detailed';
  /** Optional subtle caption shown below the bar (e.g., sign-in hint when unauthenticated). */
  caption?: string;
}

export function CourseProgressBar({
  summary,
  courseTitle,
  variant = 'compact',
  caption,
}: CourseProgressBarProps) {
  const { completedLessons, totalLessons, percentage, status } = summary;

  if (totalLessons === 0) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Syllabus lessons</span>
          <span className="font-mono tabular-nums">Not published yet</span>
        </div>
        <div
          role="progressbar"
          aria-label={`${courseTitle} lesson progress`}
          aria-valuenow={0}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 w-full rounded-full bg-white/[0.06]"
        />
      </div>
    );
  }

  const isCompleted = status === 'completed';
  const isInProgress = status === 'in_progress';

  const fillClass = isCompleted
    ? 'bg-emerald-400'
    : 'bg-gradient-to-r from-cyan-400 to-violet-400';

  const pctColorClass = isCompleted
    ? 'text-emerald-300'
    : isInProgress
      ? 'text-cyan-300'
      : 'text-slate-500';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
          {isCompleted && (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          )}
          <span className="font-mono tabular-nums text-white">{completedLessons}</span>
          <span className="text-slate-500">/</span>
          <span className="font-mono tabular-nums text-slate-300">{totalLessons}</span>
          <span className="text-slate-400 font-normal">
            {totalLessons === 1 ? 'lesson completed' : 'lessons completed'}
          </span>
        </span>
        <span className={`font-mono font-medium tabular-nums ${pctColorClass}`}>
          {percentage}%
        </span>
      </div>

      {/* Continuous Accessible Progress Track */}
      <div
        role="progressbar"
        aria-label={`${courseTitle} progress: ${completedLessons} of ${totalLessons} lessons completed`}
        aria-valuenow={completedLessons}
        aria-valuemin={0}
        aria-valuemax={totalLessons}
        className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${fillClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Optional Discrete Lesson Step Indicator for Detailed Views */}
      {variant === 'detailed' && totalLessons <= 12 && (
        <div
          aria-hidden="true"
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${totalLessons}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: totalLessons }, (_, idx) => {
            const lessonId = `lesson-${idx + 1}`;
            const done = summary.completedLessonIds.includes(lessonId);
            return (
              <span
                key={lessonId}
                className={`h-1 rounded-full transition-colors duration-200 ${
                  done
                    ? isCompleted
                      ? 'bg-emerald-400/80'
                      : 'bg-cyan-400/80'
                    : 'bg-white/[0.07]'
                }`}
              />
            );
          })}
        </div>
      )}

      {caption && <p className="text-[11px] text-slate-500">{caption}</p>}
    </div>
  );
}
