import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ResilientImage } from '../components/ResilientImage';
import { ButtonLink } from '../components/ui/Button';
import { SurfaceCard } from '../components/ui/Card';
import { SectionReveal } from '../components/ui/FeedbackStates';
import { AmbientGridBackdrop } from '../components/visuals/AmbientGridBackdrop';
import { NexusEcosystemGraph } from '../components/visuals/NexusEcosystemGraph';
import { CourseProgressBar } from '../components/ui/CourseProgressBar';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { usePublicCatalog } from '../hooks/usePublicCatalog';
import { useCourseProgress } from '../hooks/useCourseProgress';
import { computeCourseProgressSummary } from '../utils/courseProgress';
import {
  SAMPLE_ANNOUNCEMENTS,
  SAMPLE_COURSES,
  SAMPLE_EVENTS,
  SAMPLE_KITS,
  SAMPLE_PROJECTS,
  VISUAL_ASSETS,
} from '../data/sampleCatalog';
import type {
  Announcement,
  Course,
  EventListing,
  ProductKit,
  ProjectGuide,
} from '../types/models';

const LEARNING_PILLARS = [
  {
    index: '01',
    title: 'Structured Hands-On Courses',
    body: 'Curriculum centered on packet captures, RTOS firmware, Linux hardening, and real engineering deliverables rather than passive slide decks.',
    to: '/courses',
    cta: 'Explore Courses',
    spanClass: 'lg:col-span-7',
  },
  {
    index: '02',
    title: 'Step-by-Step Project Guides',
    body: 'Reproducible builds with schematics, tool lists, and verification steps so learners ship verifiable portfolio artifacts.',
    to: '/projects',
    cta: 'Browse Projects',
    spanClass: 'lg:col-span-5',
  },
  {
    index: '03',
    title: 'Hardware & Developer Kits',
    body: 'Curated electronics, robotics, and bus-debugging toolkits matched directly to lab exercises and documentation.',
    to: '/kits',
    cta: 'Inspect Kits',
    spanClass: 'lg:col-span-5',
  },
  {
    index: '04',
    title: 'Workshops & Build Sprints',
    body: 'Instructor-led bench workshops, technical webinars, and 24-hour hardware and cybersecurity hackathons built around live debugging.',
    to: '/events',
    cta: 'View Schedule',
    spanClass: 'lg:col-span-7',
  },
] as const;

export function HomePage() {
  useDocumentMeta(
    'Zero Day Hub – Practical Tech Courses, Project Kits & Hackathons',
    'Hands-on technology education platform for cybersecurity, embedded systems, IoT hardware kits, project guides, and engineering workshops.'
  );

  const courses = usePublicCatalog<Course>('courses', SAMPLE_COURSES, 4);
  const courseProgress = useCourseProgress();
  const projects = usePublicCatalog<ProjectGuide>('projects', SAMPLE_PROJECTS, 4);
  const kits = usePublicCatalog<ProductKit>('products', SAMPLE_KITS, 4);
  const events = usePublicCatalog<EventListing>('events', SAMPLE_EVENTS, 4);
  const announcements = usePublicCatalog<Announcement>(
    'announcements',
    SAMPLE_ANNOUNCEMENTS,
    3
  );

  const anySample =
    courses.showingSample ||
    projects.showingSample ||
    kits.showingSample ||
    events.showingSample;

  return (
    <Layout>
      {/* Signature Cybertech Nexus Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.075]">
        <AmbientGridBackdrop intensity="hero" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-medium tracking-wide text-cyan-400">
                Practical Engineering Education · Hardware Kits · Live Labs
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-white leading-[1.07]">
                Learn technology by building systems that actually run.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                Zero Day Hub pairs structured engineering tracks in cybersecurity, embedded
                systems, robotics, and cloud infrastructure with physical hardware kits,
                reproducible build guides, and mentor-led workshops.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <ButtonLink to="/courses" size="lg">
                  Explore Courses
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to="/register" variant="secondary" size="lg">
                  Create Student Account
                </ButtonLink>
              </div>

              <p className="text-xs text-slate-400 pt-1">
                Free student account · Real Firebase Authentication · Role-based learner &amp; mentor portal
              </p>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-xl overflow-hidden nexus-surface border border-white/[0.12]">
                <img
                  src={VISUAL_ASSETS.heroLab}
                  alt="Zero Day Hub embedded hardware workbench with microcontroller board, OLED telemetry display, and logic analyzer probes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full min-h-[280px] object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06080C]/92 via-[#06080C]/55 to-transparent p-5">
                  <p className="text-xs text-slate-300">
                    Bench-first methodology · Hardware diagnostics, firmware architecture, and defensive security labs
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Announcements Strip (only if items exist) */}
      {announcements.items.length > 0 && (
        <section
          aria-label="Platform updates"
          className="border-b border-white/[0.075] bg-[#0A0E15]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-slate-200">
              <span className="text-cyan-400 font-medium">{announcements.items[0].category}</span>
              <span className="mx-2 text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-white">{announcements.items[0].title}</span>
              <span className="hidden md:inline text-slate-400 ml-2">
                — {announcements.items[0].description}
              </span>
            </div>
            {announcements.showingSample && (
              <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                Local starter notice
              </span>
            )}
          </div>
        </section>
      )}

      {/* Interactive Ecosystem Topology */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
        <SectionReveal>
          <NexusEcosystemGraph />
        </SectionReveal>
      </section>

      {/* Asymmetric Bento Learning Pathways */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <SectionReveal>
          <div className="max-w-2xl space-y-3 mb-10">
            <p className="text-xs font-medium text-cyan-400">Platform Architecture</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Four connected layers of practical learning
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Every track combines conceptual foundations with physical implementation, reproducible
              documentation, and live engineering review.
            </p>
          </div>
        </SectionReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
          {LEARNING_PILLARS.map((pillar, idx) => (
            <SectionReveal key={pillar.index} delay={idx * 0.04} className={pillar.spanClass}>
              <SurfaceCard
                interactive
                className="h-full flex flex-col justify-between p-6 sm:p-7"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs text-cyan-400 tabular-nums">
                    {pillar.index}.
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-[58ch]">
                    {pillar.body}
                  </p>
                </div>
                <div className="pt-6">
                  <Link
                    to={pillar.to}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    {pillar.cta}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            </SectionReveal>
          ))}
        </div>
      </section>

      {/* Featured Courses, Kits, Events & Guides */}
      <section className="border-t border-white/[0.075] bg-[#090C12]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-16">
          {/* Courses */}
          <SectionReveal className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Featured courses
                </h2>
                <p className="text-sm text-slate-400">
                  {courses.liveItems.length > 0
                    ? 'Published directly from the Zero Day Hub curriculum catalog.'
                    : 'Starter preview tracks while live Firestore courses are being published.'}
                </p>
              </div>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
              >
                All courses
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {courses.items.slice(0, 2).map((course) => {
                const summary = computeCourseProgressSummary(
                  course,
                  courseProgress.completedByCourseId[course.id] ?? []
                );
                return (
                  <SurfaceCard
                    key={course.id}
                    as="article"
                    interactive
                    className="group overflow-hidden flex flex-col"
                  >
                    <ResilientImage
                      src={course.imageUrl}
                      alt={course.title}
                      aspectClass="aspect-[16/9]"
                    />
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="text-cyan-400">{course.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{course.level}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{course.duration}</span>
                          {course.isSampleFixture && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-violet-300">Starter Preview</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-xl font-semibold text-white">
                          {course.title}
                        </h3>
                        <p className="text-sm text-slate-400 leading-relaxed">
                          {course.description}
                        </p>
                      </div>

                      <div className="space-y-4">
                        <CourseProgressBar summary={summary} courseTitle={course.title} />
                        <div>
                          <Link
                            to="/courses"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-cyan-300 transition-colors"
                          >
                            Inspect syllabus details
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </SurfaceCard>
                );
              })}
            </div>
          </SectionReveal>

          {/* Kits & Events Asymmetric Highlight */}
          <SectionReveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                    Hardware &amp; project kits
                  </h2>
                  <p className="text-sm text-slate-400">
                    Curated hardware bundles matched to lab tutorials. Catalog preview only in Phase 1.
                  </p>
                </div>
                <Link
                  to="/kits"
                  className="text-sm font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
                >
                  All kits
                </Link>
              </div>

              <div className="space-y-4">
                {kits.items.slice(0, 2).map((kit) => (
                  <SurfaceCard
                    key={kit.id}
                    as="article"
                    interactive
                    className="group grid grid-cols-1 sm:grid-cols-12 overflow-hidden"
                  >
                    <div className="sm:col-span-5">
                      <ResilientImage
                        src={kit.imageUrl}
                        alt={kit.title}
                        aspectClass="aspect-[4/3] sm:h-full"
                      />
                    </div>
                    <div className="sm:col-span-7 p-5 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <p className="text-xs text-slate-400">
                          <span className="text-cyan-400">{kit.category}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{kit.difficulty}</span>
                        </p>
                        <h3 className="font-display text-base font-semibold text-white">
                          {kit.title}
                        </h3>
                        <p className="text-xs text-slate-400 line-clamp-2">{kit.description}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 text-xs">
                        <span className="font-mono text-slate-200 tabular-nums">
                          {kit.indicativePriceInr
                            ? `INR ${kit.indicativePriceInr.toLocaleString('en-IN')} (indicative)`
                            : 'Catalog spec'}
                        </span>
                        <Link
                          to="/kits"
                          className="text-cyan-400 hover:text-cyan-300 font-medium"
                        >
                          View kit
                        </Link>
                      </div>
                    </div>
                  </SurfaceCard>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                    Upcoming workshops &amp; hackathons
                  </h2>
                  <p className="text-sm text-slate-400">
                    Live engineering sessions, bench labs, and collaborative sprints.
                  </p>
                </div>
                <Link
                  to="/events"
                  className="text-sm font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
                >
                  All events
                </Link>
              </div>

              <div className="space-y-4">
                {events.items.slice(0, 2).map((event) => (
                  <SurfaceCard
                    key={event.id}
                    as="article"
                    interactive
                    className="p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <span>
                        <span className="text-violet-300 font-medium">{event.eventType}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{event.timeZone}</span>
                      </span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        {new Date(event.startTime).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {event.title}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {event.description}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-slate-400">
                        {event.location || 'Online'} · Registration:{' '}
                        <span className="text-slate-200 capitalize">
                          {event.registrationStatus.replace('_', ' ')}
                        </span>
                      </span>
                      <Link
                        to="/events"
                        className="text-cyan-400 hover:text-cyan-300 font-medium"
                      >
                        Event details
                      </Link>
                    </div>
                  </SurfaceCard>
                ))}
              </div>
            </div>
          </SectionReveal>

          {/* Project Guides Strip */}
          <SectionReveal className="space-y-6 pt-4">
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  Practical project guides
                </h2>
                <p className="text-sm text-slate-400">
                  Build documented engineering prototypes with explicit tool lists and effort estimates.
                </p>
              </div>
              <Link
                to="/projects"
                className="text-sm font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
              >
                All guides
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {projects.items.slice(0, 2).map((project) => (
                <SurfaceCard
                  key={project.id}
                  as="article"
                  interactive
                  className="p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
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
                    <h3 className="font-display text-lg font-semibold text-white">
                      {project.title}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {project.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
                    <span>
                      {(project.toolsRequired || []).slice(0, 3).join(' · ') || 'Lab guide'}
                    </span>
                    <Link
                      to="/projects"
                      className="text-cyan-400 hover:text-cyan-300 font-medium whitespace-nowrap"
                    >
                      Open guide
                    </Link>
                  </div>
                </SurfaceCard>
              ))}
            </div>
          </SectionReveal>

          {anySample && (
            <p className="text-xs text-slate-500 border-t border-white/[0.06] pt-6">
              Note: Items labeled Starter Preview are local fixtures displayed until a Founder or
              Administrator publishes live records to Cloud Firestore from the Dashboard CMS.
            </p>
          )}
        </div>
      </section>

      {/* Conversion Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <SectionReveal>
          <div className="relative overflow-hidden rounded-xl border border-white/[0.11] bg-gradient-to-br from-[#0C1017] via-[#101624] to-[#141126] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-medium text-cyan-400">Start Building</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Ready to start building with Zero Day Hub?
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Create your student account to access your personalized learner dashboard, or contact
                our team regarding college workshops, hardware kits, and mentorship.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <ButtonLink to="/register" size="lg">
                Get Started Free
              </ButtonLink>
              <ButtonLink to="/contact" variant="secondary" size="lg">
                Contact Team
              </ButtonLink>
            </div>
          </div>
        </SectionReveal>
      </section>
    </Layout>
  );
}
