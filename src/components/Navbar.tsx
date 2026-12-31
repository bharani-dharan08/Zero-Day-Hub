import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ButtonLink } from './ui/Button';

const PRIMARY_NAV_LINKS = [
  { to: '/courses', label: 'Courses' },
  { to: '/projects', label: 'Projects' },
  { to: '/kits', label: 'Kits' },
  { to: '/events', label: 'Events' },
  { to: '/about', label: 'About' },
] as const;

export function Navbar() {
  const { user, authReady } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.075] bg-[#06080C]/88 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="font-display text-lg font-bold tracking-tight text-[#F4F7FA] hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
        >
          Zero Day Hub
        </Link>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          {PRIMARY_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-cyan-400"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single primary action on desktop + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:block">
            {authReady && user ? (
              <ButtonLink to="/dashboard" size="sm">
                Dashboard
              </ButtonLink>
            ) : (
              <ButtonLink to="/login" size="sm">
                Sign In
              </ButtonLink>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/[0.11] bg-[#0C1017] text-slate-200 hover:bg-[#121822] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-white/[0.08] bg-[#0A0E15] px-4 py-4 space-y-1 shadow-2xl shadow-black/60"
          >
            {[...PRIMARY_NAV_LINKS, { to: '/contact', label: 'Contact' }].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-cyan-400/12 text-cyan-200 border border-cyan-400/20'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white border border-transparent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-3 mt-2 border-t border-white/[0.08] flex flex-col gap-2">
              {user ? (
                <ButtonLink
                  to="/dashboard"
                  fullWidth
                  onClick={() => setMobileOpen(false)}
                >
                  Open Dashboard
                </ButtonLink>
              ) : (
                <>
                  <ButtonLink
                    to="/login"
                    fullWidth
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign In
                  </ButtonLink>
                  <ButtonLink
                    to="/register"
                    variant="secondary"
                    fullWidth
                    onClick={() => setMobileOpen(false)}
                  >
                    Create Student Account
                  </ButtonLink>
                </>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
