import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { usePublicCatalog } from '../hooks/usePublicCatalog';
import { SAMPLE_COURSES, SAMPLE_EVENTS } from '../data/sampleCatalog';
import {
  PERMISSIONS_MATRIX,
  ROLE_METADATA,
  canManageGlobalContent,
  canManageUsersAndRoles,
  canViewAuditLogs,
  canViewInquiries,
  canViewTasks,
  getDashboardTabsForRole,
  type DashboardTabId,
} from '../utils/rbac';
import { subscribeManagedCollection } from '../services/firestoreService';
import type { Course, EventListing } from '../types/models';
import { SurfaceCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CopyButton, StatusAlert } from '../components/ui/FeedbackStates';
import { CourseProgressBar } from '../components/ui/CourseProgressBar';
import { InventoryDistributionChart } from '../components/visuals/InventoryDistributionChart';
import { ContentManagerPanel } from '../components/dashboard/ContentManagerPanel';
import { StudentProgressPanel } from '../components/dashboard/StudentProgressPanel';
import { UsersRolesPanel } from '../components/dashboard/UsersRolesPanel';
import {
  AuditLogsPanel,
  InquiriesPanel,
  ProfileAuthPanel,
  StaffTasksPanel,
} from '../components/dashboard/OperationsPanels';
import { useCourseProgress } from '../hooks/useCourseProgress';
import { computeCourseProgressSummary } from '../utils/courseProgress';

interface LiveInventoryCounts {
  courses: number;
  projects: number;
  products: number;
  events: number;
  announcements: number;
}

export function DashboardPage() {
  const { user, profile, role, profileError, logout } = useAuth();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const roleMeta = ROLE_METADATA[role];
  const tabs = getDashboardTabsForRole(role);
  const [activeTab, setActiveTab] = useState<DashboardTabId>('overview');

  useDocumentMeta(
    `${roleMeta.label} Dashboard – Zero Day Hub`,
    'Role-based Zero Day Hub portal for learners, instructors, staff, founders, and administrators.'
  );

  // Live published counts for Overview (strictly backed by real Firestore snapshots)
  const publishedCourses = usePublicCatalog<Course>('courses', SAMPLE_COURSES, 20);
  const publishedEvents = usePublicCatalog<EventListing>('events', SAMPLE_EVENTS, 20);
  const courseProgress = useCourseProgress();

  const [managedCounts, setManagedCounts] = useState<LiveInventoryCounts>({
    courses: 0,
    projects: 0,
    products: 0,
    events: 0,
    announcements: 0,
  });

  useEffect(() => {
    if (!tabs.some((t) => t.id === activeTab)) {
      setActiveTab('overview');
    }
  }, [tabs, activeTab]);

  useEffect(() => {
    if (!user || !canManageGlobalContent(role)) return;

    const unsubs = [
      subscribeManagedCollection(
        'courses',
        100,
        (docs) => setManagedCounts((c) => ({ ...c, courses: docs.length })),
        () => {}
      ),
      subscribeManagedCollection(
        'projects',
        100,
        (docs) => setManagedCounts((c) => ({ ...c, projects: docs.length })),
        () => {}
      ),
      subscribeManagedCollection(
        'products',
        100,
        (docs) => setManagedCounts((c) => ({ ...c, products: docs.length })),
        () => {}
      ),
      subscribeManagedCollection(
        'events',
        100,
        (docs) => setManagedCounts((c) => ({ ...c, events: docs.length })),
        () => {}
      ),
      subscribeManagedCollection(
        'announcements',
        100,
        (docs) => setManagedCounts((c) => ({ ...c, announcements: docs.length })),
        () => {}
      ),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [user, role]);

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  if (!user) return null;

  const inventoryItems = [
    { label: 'Courses', count: managedCounts.courses, accent: 'cyan' as const },
    { label: 'Projects', count: managedCounts.projects, accent: 'violet' as const },
    { label: 'Hardware Kits', count: managedCounts.products, accent: 'emerald' as const },
    { label: 'Events', count: managedCounts.events, accent: 'amber' as const },
    { label: 'Announcements', count: managedCounts.announcements, accent: 'slate' as const },
  ];

  return (
    <div className="min-h-screen bg-[#06080C] text-[#F1F5F9] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 shrink-0 border-r border-white/[0.075] bg-[#0A0E15] p-5 justify-between">
        <div className="space-y-8">
          <div className="space-y-1">
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-white hover:text-cyan-300 transition-colors"
            >
              Zero Day Hub
            </Link>
            <p className="text-xs text-slate-400">{roleMeta.dashboardSubtitle}</p>
          </div>

          <nav aria-label="Dashboard sections" className="space-y-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer border ${
                    active
                      ? 'bg-cyan-400/12 text-cyan-200 border-cyan-400/25'
                      : 'text-slate-300 border-transparent hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-white/[0.08] space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-white truncate">
              {profile?.displayName || user.displayName || 'Zero Day Member'}
            </p>
            <p className="text-xs font-mono text-cyan-400 capitalize">{roleMeta.label}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => void handleLogout()}
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/[0.075] bg-[#06080C]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="lg:hidden font-display text-base font-bold text-white whitespace-nowrap"
            >
              Zero Day Hub
            </Link>
            <span className="hidden lg:inline text-sm text-slate-400">
              Dashboard <span aria-hidden="true">/</span>{' '}
              <span className="text-white font-medium">
                {tabs.find((t) => t.id === activeTab)?.label || 'Overview'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="text-xs sm:text-sm text-slate-300 hover:text-white transition-colors whitespace-nowrap"
            >
              Public Site
            </Link>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="lg:hidden"
              onClick={() => void handleLogout()}
            >
              Sign Out
            </Button>
          </div>
        </header>

        {/* Mobile Tab Switcher */}
        <div className="lg:hidden border-b border-white/[0.075] bg-[#0A0E15] px-4 py-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 w-max">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'bg-cyan-400 text-[#05080E] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {profileError && <StatusAlert tone="warning">{profileError}</StatusAlert>}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  {/* Welcome Panel */}
                  <SurfaceCard className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="text-cyan-400">Role: {roleMeta.label}</span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-400 truncate max-w-[220px] sm:max-w-none">
                          UID: {user.uid}
                        </span>
                        <CopyButton value={user.uid} label="User UID" />
                      </div>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                        Welcome back, {profile?.displayName || user.displayName || 'Builder'}
                      </h1>
                      <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
                        {roleMeta.summary}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5 shrink-0">
                      {canManageGlobalContent(role) && (
                        <Button type="button" size="sm" onClick={() => setActiveTab('content')}>
                          Open Content CMS
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveTab('profile')}
                      >
                        Edit Profile
                      </Button>
                    </div>
                  </SurfaceCard>

                  {/* Founder & Admin Live Firestore Inventory + Chart */}
                  {canManageGlobalContent(role) && (
                    <section className="space-y-5">
                      <div className="space-y-1">
                        <h2 className="font-display text-lg font-semibold text-white">
                          Live Firestore Inventory (Draft + Published)
                        </h2>
                        <p className="text-xs text-slate-400">
                          Real-time snapshots directly from Cloud Firestore collections.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                        {inventoryItems.map((item) => (
                          <SurfaceCard key={item.label} className="p-5 space-y-1">
                            <p className="text-xs text-slate-400">{item.label}</p>
                            <p className="font-mono text-2xl font-semibold text-white tabular-nums">
                              {item.count}
                            </p>
                          </SurfaceCard>
                        ))}
                      </div>

                      <InventoryDistributionChart items={inventoryItems} />
                    </section>
                  )}

                  {/* Student / Learner Visual Progress Tracker */}
                  {role === 'student' && (
                    <div className="space-y-6">
                      <StudentProgressPanel
                        courses={publishedCourses.items}
                        loading={publishedCourses.loading}
                      />

                      <SurfaceCard className="p-6 space-y-3">
                        <h2 className="font-display text-base font-semibold text-white">
                          Registered Projects &amp; Kits
                        </h2>
                        <p className="text-sm text-slate-400 leading-relaxed">
                          You have 0 kit or project records yet. Hardware kit commerce is disabled
                          in Phase 1; inspect build guides and kit specs in the catalog.
                        </p>
                        <Link
                          to="/kits"
                          className="inline-block text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          Inspect hardware kits
                        </Link>
                      </SurfaceCard>
                    </div>
                  )}

                  {/* Featured Learning Content & Upcoming Events for All Roles */}
                  <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <SurfaceCard className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-base font-semibold text-white">
                          Featured Learning Tracks
                        </h2>
                        <Link
                          to="/courses"
                          className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          View all
                        </Link>
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {publishedCourses.items.slice(0, 3).map((course) => {
                          const summary = computeCourseProgressSummary(
                            course,
                            courseProgress.completedByCourseId[course.id] ?? []
                          );
                          return (
                            <div key={course.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                              <div className="space-y-0.5">
                                <p className="text-xs text-slate-400">
                                  {course.category} · {course.level}
                                  {course.isSampleFixture ? ' · Starter Preview' : ''}
                                </p>
                                <p className="text-sm font-medium text-white">{course.title}</p>
                              </div>
                              <CourseProgressBar summary={summary} courseTitle={course.title} />
                            </div>
                          );
                        })}
                      </div>
                    </SurfaceCard>

                    <SurfaceCard className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-base font-semibold text-white">
                          Upcoming Events
                        </h2>
                        <Link
                          to="/events"
                          className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          Full schedule
                        </Link>
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {publishedEvents.items.slice(0, 3).map((ev) => (
                          <div key={ev.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                            <p className="text-xs text-slate-400">
                              <span className="text-violet-300">{ev.eventType}</span> ·{' '}
                              {ev.timeZone}
                              {ev.isSampleFixture ? ' · Starter Preview' : ''}
                            </p>
                            <p className="text-sm font-medium text-white">{ev.title}</p>
                          </div>
                        ))}
                      </div>
                    </SurfaceCard>
                  </section>
                </div>
              )}

              {activeTab === 'content' && (
                <ContentManagerPanel
                  role={role}
                  actorUid={user.uid}
                  actorEmail={user.email || undefined}
                />
              )}

              {activeTab === 'tasks' && canViewTasks(role) && (
                <StaffTasksPanel
                  role={role}
                  actorUid={user.uid}
                  actorEmail={user.email || undefined}
                />
              )}

              {activeTab === 'inquiries' && canViewInquiries(role) && <InquiriesPanel />}

              {activeTab === 'users' && canManageUsersAndRoles(role) && (
                <UsersRolesPanel actorUid={user.uid} actorEmail={user.email || undefined} />
              )}

              {activeTab === 'audit' && canViewAuditLogs(role) && <AuditLogsPanel />}

              {activeTab === 'profile' && <ProfileAuthPanel user={user} profile={profile} />}

              {activeTab === 'security' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      Role Permissions Matrix
                    </h2>
                    <p className="text-xs text-slate-400">
                      Permissions are enforced by Firestore Security Rules—not merely by hiding UI
                      controls.
                    </p>
                  </div>
                  <SurfaceCard className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="border-b border-white/[0.08] bg-[#0A0E15] text-xs text-slate-400">
                        <tr>
                          <th className="py-3 px-4 font-medium">Capability</th>
                          <th className="py-3 px-3 font-medium">Student</th>
                          <th className="py-3 px-3 font-medium">Instructor</th>
                          <th className="py-3 px-3 font-medium">Staff</th>
                          <th className="py-3 px-3 font-medium">Founder</th>
                          <th className="py-3 px-3 font-medium">Admin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {PERMISSIONS_MATRIX.map((row) => (
                          <tr key={row.capability} className="hover:bg-white/[0.02]">
                            <td className="py-3 px-4 text-slate-200">{row.capability}</td>
                            {(['student', 'instructor', 'staff', 'founder', 'admin'] as const).map(
                              (col) => (
                                <td
                                  key={col}
                                  className={`py-3 px-3 font-mono text-xs ${
                                    row[col] ? 'text-cyan-400' : 'text-slate-600'
                                  }`}
                                >
                                  {row[col] ? 'Allowed' : 'Denied'}
                                </td>
                              )
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </SurfaceCard>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
