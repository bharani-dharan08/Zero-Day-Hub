import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.075] bg-[#06080C] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3">
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-white hover:text-cyan-300 transition-colors inline-block"
            >
              Zero Day Hub
            </Link>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Practical technology education connecting learners with hands-on courses,
              engineering project guides, hardware lab kits, and live technical workshops.
            </p>
            <p className="text-xs text-slate-500 pt-1">
              Phase 1 MVP Foundation · No live payment checkout or card processing is active in this release.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-xs font-semibold text-slate-200 tracking-wide">Platform</h2>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/courses" className="hover:text-white transition-colors">
                  Courses
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-white transition-colors">
                  Project Guides
                </Link>
              </li>
              <li>
                <Link to="/kits" className="hover:text-white transition-colors">
                  Hardware Kits
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  Events &amp; Hackathons
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-xs font-semibold text-slate-200 tracking-wide">Organization</h2>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Zero Day Hub
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link to="/about#privacy" className="hover:text-white transition-colors">
                  Privacy &amp; Data Policy
                </Link>
              </li>
              <li>
                <Link to="/about#terms" className="hover:text-white transition-colors">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold text-slate-200 tracking-wide">Account &amp; Portals</h2>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-white transition-colors">
                  Password Recovery
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition-colors">
                  Role Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} Zero Day Hub. All rights reserved.</p>
          <p>Built on Firebase Authentication &amp; Cloud Firestore with least-privilege access rules.</p>
        </div>
      </div>
    </footer>
  );
}
