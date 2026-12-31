import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { PageHeader } from '../components/ui/PageHeader';
import { SurfaceCard } from '../components/ui/Card';
import { SectionReveal } from '../components/ui/FeedbackStates';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { PERMISSIONS_MATRIX } from '../utils/rbac';

const ROADMAP_PHASES = [
  {
    phase: 'Phase 1 (Current MVP)',
    status: 'Implemented',
    details:
      'Public web platform, Firebase Authentication (Google, Email/Password, Password Reset, Phone OTP), Firestore data models, hardened security rules, role-based dashboards, and dynamic CMS publishing.',
  },
  {
    phase: 'Phase 2 — Learning Platform',
    status: 'Planned',
    details:
      'Multi-module lessons, enrollment tracking, project submission workflows, instructor feedback, and verified completion criteria.',
  },
  {
    phase: 'Phase 3 & 4 — Kits, Events & Community',
    status: 'Planned',
    details:
      'Kit inventory tracking, event seat reservations, hackathon team submissions, and moderated technical discussions.',
  },
  {
    phase: 'Phase 5 — Verified Commerce',
    status: 'Planned',
    details:
      'Server-verified payment processing, order lifecycle management, and invoice generation once commercial prerequisites are approved.',
  },
] as const;

export function AboutPage() {
  useDocumentMeta(
    'About Zero Day Hub – Practical Technology Education & Engineering Labs',
    'Learn about Zero Day Hub’s hands-on mission, phased roadmap, role-based security architecture, privacy standards, and terms of use.'
  );

  return (
    <Layout>
      <PageHeader
        kicker="About Zero Day Hub"
        title="Closing the gap between lectures and working hardware and code."
        description="Zero Day Hub is a practical technology education ecosystem designed to guide students through real engineering workflows—combining structured courses, physical hardware kits, step-by-step project guides, live bench workshops, and hackathons."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        <SectionReveal className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SurfaceCard className="p-6 space-y-2">
            <p className="font-mono text-xs text-cyan-400">01.</p>
            <h2 className="font-display text-lg font-semibold text-white">Implementation First</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every course and guide centers on measurable artifacts—firmware, packet captures,
              schematics, or hardened deployments—rather than passive video hours.
            </p>
          </SurfaceCard>
          <SurfaceCard className="p-6 space-y-2">
            <p className="font-mono text-xs text-cyan-400">02.</p>
            <h2 className="font-display text-lg font-semibold text-white">Security by Design</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Built with least-privilege role separation across students, instructors, staff,
              founders, and administrators, enforced directly by Firestore security rules.
            </p>
          </SurfaceCard>
          <SurfaceCard className="p-6 space-y-2">
            <p className="font-mono text-xs text-cyan-400">03.</p>
            <h2 className="font-display text-lg font-semibold text-white">Transparent Delivery</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              We ship incrementally and clearly distinguish live features from planned phases—no
              fabricated statistics, fake reviews, or placeholder checkout flows.
            </p>
          </SurfaceCard>
        </SectionReveal>

        <SectionReveal className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-white">Incremental Roadmap</h2>
            <p className="text-sm text-slate-400">
              How Zero Day Hub is being rolled out phase by phase.
            </p>
          </div>
          <SurfaceCard className="divide-y divide-white/[0.07] overflow-hidden">
            {ROADMAP_PHASES.map((item) => (
              <div
                key={item.phase}
                className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <h3 className="font-display text-base font-semibold text-white">{item.phase}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.details}</p>
                </div>
                <span
                  className={`text-xs font-mono whitespace-nowrap shrink-0 ${
                    item.status === 'Implemented' ? 'text-cyan-400' : 'text-slate-400'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </SurfaceCard>
        </SectionReveal>

        <SectionReveal className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-white">
              Role-Based Access Architecture
            </h2>
            <p className="text-sm text-slate-400">
              New public sign-ups strictly receive the Student role. Elevated access is assigned
              only through administrator-controlled rules.
            </p>
          </div>
          <SurfaceCard className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0A0E15] text-xs text-slate-400">
                <tr>
                  <th className="py-3.5 px-4 font-medium">Capability</th>
                  <th className="py-3.5 px-3 font-medium">Student</th>
                  <th className="py-3.5 px-3 font-medium">Instructor</th>
                  <th className="py-3.5 px-3 font-medium">Staff</th>
                  <th className="py-3.5 px-3 font-medium">Founder</th>
                  <th className="py-3.5 px-3 font-medium">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                {PERMISSIONS_MATRIX.map((row) => (
                  <tr key={row.capability} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 text-slate-200">{row.capability}</td>
                    {(['student', 'instructor', 'staff', 'founder', 'admin'] as const).map((r) => (
                      <td
                        key={r}
                        className={`py-3.5 px-3 font-mono text-xs ${
                          row[r] ? 'text-cyan-400' : 'text-slate-600'
                        }`}
                      >
                        {row[r] ? 'Yes' : 'No'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </SurfaceCard>
        </SectionReveal>

        <section
          id="privacy"
          className="pt-8 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-2 gap-10"
        >
          <div className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">
              Privacy &amp; Data Handling
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Zero Day Hub collects only the account attributes necessary to authenticate you and
              personalize your workspace (display name, email address or verified phone number, and
              optional learner bio/skills). Private profile fields are restricted to your own
              authenticated session and authorized administrators—never exposed in public queries.
            </p>
          </div>
          <div id="terms" className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">Terms of Use</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              All cybersecurity and hardware engineering guides on Zero Day Hub are strictly for
              authorized educational lab environments and defensive skill development. No payment
              card information is collected or processed in Phase 1.
            </p>
            <div className="pt-2">
              <Link
                to="/contact"
                className="text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Questions? Contact our support team
              </Link>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
