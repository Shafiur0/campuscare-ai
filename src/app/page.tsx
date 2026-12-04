import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Layers,
  Monitor,
  SearchCheck,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import PublicStatusBoard from "@/components/PublicStatusBoard";
import StudentChatbot from "@/components/StudentChatbot";
import { CAMPUS_CONFIG } from "@/lib/campus-config";
import {
  DEMO_TICKETS,
  listAllCampusTickets,
  sanitizeForPublic,
} from "@/lib/ezyform";

export default async function HomePage() {
  const liveTickets = await listAllCampusTickets();
  const displayTickets = (
    liveTickets.length > 0 ? liveTickets : DEMO_TICKETS
  ).map(sanitizeForPublic);

  const openCount = liveTickets.filter((t) => !t.resolved).length;
  const resolvedCount = liveTickets.filter((t) => t.resolved).length;
  const resolutionRate =
    liveTickets.length > 0
      ? Math.round((resolvedCount / liveTickets.length) * 100)
      : 100;

  const PORTALS = [
    {
      ...CAMPUS_CONFIG.forms["lab-pc"],
      href: "/report/lab-pc",
      Icon: Monitor,
      ring: "hover:border-cyan-500/50",
      iconBg: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
      accentBar: "from-cyan-400 to-sky-500",
    },
    {
      ...CAMPUS_CONFIG.forms.maintenance,
      href: "/report/maintenance",
      Icon: Wrench,
      ring: "hover:border-emerald-500/50",
      iconBg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      accentBar: "from-emerald-400 to-teal-500",
    },
    {
      ...CAMPUS_CONFIG.forms["lost-found"],
      href: "/report/lost-found",
      Icon: SearchCheck,
      ring: "hover:border-amber-500/50",
      iconBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      accentBar: "from-amber-400 to-orange-500",
    },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Ambient Radial Lighting */}
      <div className="pointer-events-none absolute inset-x-0 -top-48 -z-10 flex justify-center blur-3xl">
        <div className="h-[34rem] w-[66rem] rounded-full bg-gradient-to-tr from-emerald-500/20 via-cyan-500/15 to-amber-500/10" />
      </div>

      {/* Hero Section */}
      <section className="bg-telemetry-grid relative border-b border-slate-800/80">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                {CAMPUS_CONFIG.campusName} • Live AI Operations
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]">
                Smart Campus
                <span className="block bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                  Helpdesk & AI Triage
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {CAMPUS_CONFIG.subtitle}
              </p>

              {/* Hero Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/report/lab-pc"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:brightness-110"
                >
                  Report an Issue
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/#status-board"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-3.5 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
                >
                  View Live Status Board
                </Link>
              </div>

              {/* Telemetry Strip */}
              <div className="mt-10 grid grid-cols-3 gap-3 max-w-lg">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                  <span className="text-[11px] font-medium text-slate-400">
                    Active Tickets
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-white">
                    {openCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                  <span className="text-[11px] font-medium text-slate-400">
                    Resolved
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
                    {resolvedCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                  <span className="text-[11px] font-medium text-slate-400">
                    Health Score
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-cyan-400">
                    {resolutionRate}%
                  </p>
                </div>
              </div>
            </div>

            {/* Right Inline AI Assistant */}
            <div id="ai-assistant" className="lg:col-span-5">
              <StudentChatbot mode="inline" />
            </div>
          </div>
        </div>
      </section>

      {/* 3 Quick-Report Portals */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              3 Dedicated Channels
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Choose What You Need Help With
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-400">
            Every form supports photo evidence up to 10 MB and syncs straight
            into our AI triage engine.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PORTALS.map((portal) => {
            const Icon = portal.Icon;
            return (
              <Link
                key={portal.kind}
                href={portal.href}
                className={`glass-panel group relative overflow-hidden rounded-3xl p-7 transition duration-200 hover:-translate-y-1 ${portal.ring}`}
              >
                <div
                  className={`h-1.5 w-20 rounded-full bg-gradient-to-r ${portal.accentBar}`}
                />
                <div className="mt-5 flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${portal.iconBg}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1 text-[11px] font-medium text-slate-400">
                    {portal.sla}
                  </span>
                </div>

                <h3 className="mt-5 text-xl font-bold text-white">
                  {portal.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {portal.description}
                </p>

                <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-white group-hover:text-emerald-300">
                  Open Report Form
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How CampusCare AI Works Strip */}
      <section className="border-y border-slate-800/80 bg-slate-950/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              AI-Powered Operations
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
              What Happens After You Submit
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                Icon: ShieldAlert,
                color: "text-rose-400",
                title: "Auto-Triage & Priority",
                desc: "Electrical sparks and exam-blocking outages automatically jump to URGENT.",
              },
              {
                Icon: Layers,
                color: "text-cyan-400",
                title: "Duplicate Clustering",
                desc: "Multiple reports of the same AC or Wi-Fi fault merge into one high-visibility incident.",
              },
              {
                Icon: Sparkles,
                color: "text-amber-400",
                title: "Lost & Found AI Match",
                desc: "Compares item colors, brands, and floors to reunite students with lost gear.",
              },
              {
                Icon: Bot,
                color: "text-emerald-400",
                title: "Multilingual Guidance",
                desc: "Students get instant English, বাংলা, or Banglish troubleshooting 24/7.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800/90 bg-[#080d16] p-5"
              >
                <item.Icon className={`h-6 w-6 ${item.color}`} />
                <h3 className="mt-3.5 text-sm font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Public Status Board */}
      <section
        id="status-board"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <PublicStatusBoard
          initialTickets={displayTickets}
          initialLiveCount={liveTickets.length}
        />
      </section>

      {/* Clean Public-Only Footer */}
      <footer className="border-t border-slate-800/80 bg-[#03060a] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-500" />
            <span>
              {CAMPUS_CONFIG.brand} • {CAMPUS_CONFIG.campusName} • Powered by
              EzyForm & OpenRouter AI
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/report/lab-pc" className="hover:text-slate-300">
              Lab PC / IT
            </Link>
            <Link href="/report/maintenance" className="hover:text-slate-300">
              Maintenance
            </Link>
            <Link href="/report/lost-found" className="hover:text-slate-300">
              Lost & Found
            </Link>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All Systems Operational
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
