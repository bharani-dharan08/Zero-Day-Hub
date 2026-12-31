import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Shield, Bot, Cloud } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

type DomainId = 'cybersecurity' | 'embedded' | 'robotics' | 'cloud';

interface DomainNode {
  id: DomainId;
  index: string;
  shortLabel: string;
  title: string;
  summary: string;
  deliverables: string[];
  stack: string;
  svgX: number;
  svgY: number;
  pathToCore: string;
  accentHex: string;
  primaryRoute: { to: string; label: string };
  secondaryRoute: { to: string; label: string };
}

const DOMAIN_NODES: DomainNode[] = [
  {
    id: 'cybersecurity',
    index: '01',
    shortLabel: 'Cybersecurity',
    title: 'Defensive Security & Network Labs',
    summary:
      'Analyze real packet captures, harden Linux hosts, configure firewall policies, and trace intrusion paths in reproducible lab environments.',
    deliverables: [
      'Wireshark PCAP traffic forensics and anomaly write-ups',
      'Hardened Ubuntu & SSH baseline configuration scripts',
      'Incident triage playbooks and audit log rules',
    ],
    stack: 'Wireshark · tcpdump · Linux Firewall · Sysmon',
    svgX: 98,
    svgY: 74,
    pathToCore: 'M 98 74 C 156 74, 178 138, 240 150',
    accentHex: '#22D3EE',
    primaryRoute: { to: '/courses?domain=Cybersecurity', label: 'Inspect Security Courses' },
    secondaryRoute: { to: '/projects', label: 'View Lab Guides' },
  },
  {
    id: 'embedded',
    index: '02',
    shortLabel: 'Embedded & IoT',
    title: 'Microcontrollers, Buses & Telemetry',
    summary:
      'Move beyond breadboard blinking into FreeRTOS task scheduling, I2C/SPI bus decoding with logic analyzers, and encrypted MQTT telemetry.',
    deliverables: [
      'ESP32-S3 deterministic sensor pipeline firmware',
      'Logic analyzer bus captures and schematic notes',
      'TLS-authenticated MQTT broker telemetry nodes',
    ],
    stack: 'ESP32-S3 · C/C++ · FreeRTOS · Logic Analyzer',
    svgX: 382,
    svgY: 74,
    pathToCore: 'M 382 74 C 324 74, 302 138, 240 150',
    accentHex: '#22D3EE',
    primaryRoute: { to: '/kits', label: 'Inspect Hardware Kits' },
    secondaryRoute: { to: '/projects', label: 'Open Firmware Guides' },
  },
  {
    id: 'robotics',
    index: '03',
    shortLabel: 'Robotics',
    title: 'Actuation, Control & Autonomy',
    summary:
      'Build wheeled rover chassis, tune PID motor controllers, fuse IMU and ultrasonic sensor streams, and verify kinematics on physical hardware.',
    deliverables: [
      'Closed-loop PID motor driver firmware and tuning plots',
      'Obstacle-avoidance state machine on physical rover kits',
      'Power distribution and wiring safety checklists',
    ],
    stack: 'PID Control · IMU Fusion · PWM · Python/C++',
    svgX: 98,
    svgY: 226,
    pathToCore: 'M 98 226 C 156 226, 178 162, 240 150',
    accentHex: '#A78BFA',
    primaryRoute: { to: '/kits', label: 'Browse Robotics Kits' },
    secondaryRoute: { to: '/events', label: 'See Build Sprints' },
  },
  {
    id: 'cloud',
    index: '04',
    shortLabel: 'Cloud & DevOps',
    title: 'Cloud Infrastructure & Secure Delivery',
    summary:
      'Architect containerized services, enforce least-privilege IAM policies, automate CI verification, and deploy observable backend workloads.',
    deliverables: [
      'Containerized API services with hardened runtime profiles',
      'Role-based access control rules and automated tests',
      'Structured operational dashboards and audit pipelines',
    ],
    stack: 'Linux · Docker · IAM & Rules · TypeScript',
    svgX: 382,
    svgY: 226,
    pathToCore: 'M 382 226 C 324 226, 302 162, 240 150',
    accentHex: '#A78BFA',
    primaryRoute: {
      to: '/courses?domain=Cloud%20%26%20DevOps',
      label: 'Explore Cloud Tracks',
    },
    secondaryRoute: { to: '/events', label: 'Upcoming Workshops' },
  },
];

function DomainIcon({ id, className }: { id: DomainId; className?: string }) {
  switch (id) {
    case 'cybersecurity':
      return <Shield className={className} aria-hidden="true" />;
    case 'embedded':
      return <Cpu className={className} aria-hidden="true" />;
    case 'robotics':
      return <Bot className={className} aria-hidden="true" />;
    case 'cloud':
      return <Cloud className={className} aria-hidden="true" />;
  }
}

export function NexusEcosystemGraph() {
  const [activeId, setActiveId] = useState<DomainId>('cybersecurity');
  const shouldReduceMotion = useReducedMotion();

  const activeNode = DOMAIN_NODES.find((node) => node.id === activeId) ?? DOMAIN_NODES[0];

  const handleSvgKeyDown = (event: KeyboardEvent<SVGGElement>, id: DomainId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActiveId(id);
    }
  };

  return (
    <div className="nexus-surface rounded-xl overflow-hidden">
      {/* Top interactive domain selector strip */}
      <div className="px-5 sm:px-7 py-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400">Interactive Ecosystem Map</p>
          <p className="text-sm text-slate-300 mt-0.5">
            Select a technical domain to inspect its hands-on deliverables, tools, and tracks.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Engineering discipline selector"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#06080C] border border-white/[0.08]"
        >
          {DOMAIN_NODES.map((node) => {
            const isActive = node.id === activeId;
            return (
              <button
                key={node.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(node.id)}
                className={`relative px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nexus-graph-tab"
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.2,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute inset-0 rounded-md bg-white/[0.09] border border-white/[0.12]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <DomainIcon
                    id={node.id}
                    className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`}
                  />
                  {node.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main split topology canvas + inspection panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Interactive SVG Architecture Topology */}
        <div className="lg:col-span-6 p-5 sm:p-8 flex items-center justify-center bg-[#080B10] border-b lg:border-b-0 lg:border-r border-white/[0.07] relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 nexus-grid-pattern opacity-45 [mask-image:radial-gradient(circle_at_center,#000_35%,transparent_90%)]"
          />

          <svg
            viewBox="0 0 480 300"
            className="relative w-full max-w-[460px] h-auto select-none"
            role="img"
            aria-label={`Zero Day Hub ecosystem topology highlighting ${activeNode.shortLabel}`}
          >
            <defs>
              <radialGradient id="nexusCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={activeNode.accentHex} stopOpacity="0.28" />
                <stop offset="100%" stopColor={activeNode.accentHex} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Subtle structural rings */}
            <circle
              cx="240"
              cy="150"
              r="76"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeDasharray="3 5"
            />
            <circle
              cx="240"
              cy="150"
              r="128"
              fill="none"
              stroke="rgba(255,255,255,0.035)"
            />

            {/* Connecting routes between domain nodes and core */}
            {DOMAIN_NODES.map((node) => {
              const isActive = node.id === activeId;
              return (
                <g key={`path-${node.id}`}>
                  <path
                    d={node.pathToCore}
                    fill="none"
                    stroke={isActive ? node.accentHex : 'rgba(148, 163, 184, 0.2)'}
                    strokeWidth={isActive ? 1.75 : 1}
                    strokeOpacity={isActive ? 0.55 : 0.45}
                    style={{ transition: 'stroke 180ms ease, stroke-opacity 180ms ease' }}
                  />
                  {isActive && (
                    <path
                      d={node.pathToCore}
                      fill="none"
                      stroke={node.accentHex}
                      strokeWidth="2.25"
                      strokeLinecap="round"
                      className="nexus-signal-path"
                    />
                  )}
                </g>
              );
            })}

            {/* Central Zero Day Lab Core */}
            <circle cx="240" cy="150" r="62" fill="url(#nexusCoreGlow)" />
            <rect
              x="182"
              y="124"
              width="116"
              height="52"
              rx="10"
              fill="#0E141E"
              stroke={activeNode.accentHex}
              strokeOpacity="0.65"
              strokeWidth="1.25"
            />
            <text
              x="240"
              y="146"
              textAnchor="middle"
              fill="#F1F5F9"
              fontSize="11"
              fontWeight="700"
              fontFamily="'Plus Jakarta Sans', sans-serif"
            >
              Zero Day Core
            </text>
            <text
              x="240"
              y="162"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="9.5"
              fontFamily="'IBM Plex Mono', monospace"
            >
              Labs · Kits · Mentors
            </text>

            {/* Interactive Domain Nodes */}
            {DOMAIN_NODES.map((node) => {
              const isActive = node.id === activeId;
              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${node.shortLabel}`}
                  aria-pressed={isActive}
                  onClick={() => setActiveId(node.id)}
                  onKeyDown={(e) => handleSvgKeyDown(e, node.id)}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect
                    x={node.svgX - 72}
                    y={node.svgY - 24}
                    width="144"
                    height="48"
                    rx="9"
                    fill={isActive ? '#141D2B' : '#0C1119'}
                    stroke={isActive ? node.accentHex : 'rgba(255,255,255,0.12)'}
                    strokeWidth={isActive ? 1.5 : 1}
                    style={{ transition: 'fill 160ms ease, stroke 160ms ease' }}
                  />
                  <text
                    x={node.svgX - 58}
                    y={node.svgY - 5}
                    fill={isActive ? node.accentHex : '#64748B'}
                    fontSize="9.5"
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {node.index}.
                  </text>
                  <text
                    x={node.svgX - 36}
                    y={node.svgY - 5}
                    fill={isActive ? '#FFFFFF' : '#CBD5E1'}
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="'Plus Jakarta Sans', sans-serif"
                  >
                    {node.shortLabel}
                  </text>
                  <text
                    x={node.svgX - 58}
                    y={node.svgY + 12}
                    fill={isActive ? '#94A3B8' : '#64748B'}
                    fontSize="9"
                    fontFamily="'DM Sans', sans-serif"
                  >
                    {isActive ? 'Selected track' : 'Click to inspect'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Structured Engineering Detail Panel */}
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between bg-[#0C1017]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNode.id}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-cyan-400 tabular-nums">{activeNode.index}.</span>
                  <span className="text-slate-400">{activeNode.shortLabel}</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {activeNode.title}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">{activeNode.summary}</p>
              </div>

              <div className="pt-2 border-t border-white/[0.07] space-y-2.5">
                <p className="text-xs font-medium text-slate-300">Practical Lab Deliverables</p>
                <ul className="space-y-2 text-sm text-slate-300">
                  {activeNode.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-cyan-400/80 shrink-0"
                      />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-white/[0.07] space-y-1">
                <p className="text-xs text-slate-500">Core Tools &amp; Protocols</p>
                <p className="font-mono text-xs text-slate-200">{activeNode.stack}</p>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                <Link
                  to={activeNode.primaryRoute.to}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-cyan-400 transition-colors whitespace-nowrap"
                >
                  {activeNode.primaryRoute.label}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to={activeNode.secondaryRoute.to}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/[0.12] bg-white/[0.02] text-slate-200 font-medium text-xs sm:text-sm hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap"
                >
                  {activeNode.secondaryRoute.label}
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
