"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  RefreshCw,
  Search,
  SearchCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { FormKind } from "@/lib/campus-config";
import type { PublicTicketSummary } from "@/lib/ezyform";

export default function PublicStatusBoard({
  initialTickets,
  initialLiveCount,
}: {
  initialTickets: PublicTicketSummary[];
  initialLiveCount: number;
}) {
  const [tickets, setTickets] = useState<PublicTicketSummary[]>(initialTickets);
  const [useDemo, setUseDemo] = useState(initialLiveCount === 0);
  const [loading, setLoading] = useState(false);

  const [kindFilter, setKindFilter] = useState<"all" | FormKind>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">(
    "all"
  );
  const [query, setQuery] = useState("");

  // Personal "Track My Reports" by email state
  const [viewMode, setViewMode] = useState<"board" | "my-reports">("board");
  const [myEmail, setMyEmail] = useState("");
  const [myLoading, setMyLoading] = useState(false);
  const [myError, setMyError] = useState("");
  const [mySearchedEmail, setMySearchedEmail] = useState("");
  const [myTickets, setMyTickets] = useState<
    (PublicTicketSummary & { description?: string; deviceOrDetail?: string })[]
  >([]);

  const handleLookupMyReports = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = myEmail.trim();
    if (!cleaned) return;
    setMyLoading(true);
    setMyError("");
    try {
      const res = await fetch(
        `/api/public/my-tickets?email=${encodeURIComponent(cleaned)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lookup failed");
      setMySearchedEmail(data.email || cleaned);
      setMyTickets(data.tickets || []);
    } catch (err) {
      setMyError(err instanceof Error ? err.message : "Could not check tickets");
    } finally {
      setMyLoading(false);
    }
  };

  const fetchBoard = useCallback(async (demoMode: boolean) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/public/tickets${demoMode ? "?demo=1" : ""}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (Array.isArray(data.tickets)) {
        setTickets(data.tickets);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (useDemo && initialLiveCount === 0 && initialTickets.length === 0) {
      fetchBoard(true);
    }
  }, [useDemo, initialLiveCount, initialTickets.length, fetchBoard]);

  const handleToggleSource = (nextDemo: boolean) => {
    setUseDemo(nextDemo);
    fetchBoard(nextDemo);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      if (kindFilter !== "all" && t.formKind !== kindFilter) return false;
      if (statusFilter === "open" && t.resolved) return false;
      if (statusFilter === "resolved" && !t.resolved) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.shortCode.toLowerCase().includes(q)
      );
    });
  }, [tickets, kindFilter, statusFilter, query]);

  const openCount = tickets.filter((t) => !t.resolved).length;
  const resolvedCount = tickets.filter((t) => t.resolved).length;

  const badgeForKind = (kind: FormKind) => {
    if (kind === "lab-pc") {
      return {
        label: "Lab PC / IT",
        cls: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
        Icon: Monitor,
      };
    }
    if (kind === "maintenance") {
      return {
        label: "Maintenance",
        cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        Icon: Wrench,
      };
    }
    return {
      label: "Lost & Found",
      cls: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      Icon: SearchCheck,
    };
  };

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8">
      {/* Board Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-6 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Activity className="h-3.5 w-3.5" />
              Public Campus Status Board
            </span>
            {useDemo ? (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                Sample Preview Feed
              </span>
            ) : (
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                Live EzyForm Sync
              </span>
            )}
          </div>
          <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
            Real-Time Campus Issues & Resolution Tracker
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Student emails & phone numbers are automatically hidden for privacy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-xs">
            <span className="text-amber-300 font-semibold">
              {openCount} Open
            </span>
            <span className="text-slate-700">|</span>
            <span className="text-emerald-300 font-semibold">
              {resolvedCount} Resolved
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleToggleSource(!useDemo)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            {useDemo ? "Show Live Feed" : "Preview Sample Board"}
          </button>

          <button
            type="button"
            onClick={() => fetchBoard(useDemo)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Mode Switcher: All Campus Issues vs Track My Reports by Email */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setViewMode("board")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            viewMode === "board"
              ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20"
              : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white"
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          All Campus Issues
        </button>
        <button
          type="button"
          onClick={() => setViewMode("my-reports")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            viewMode === "my-reports"
              ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20"
              : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          Track My Reports (By Email)
        </button>
      </div>

      {viewMode === "my-reports" ? (
        <div className="mt-6 space-y-5">
          <form
            onSubmit={handleLookupMyReports}
            className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row"
          >
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                value={myEmail}
                onChange={(e) => setMyEmail(e.target.value)}
                placeholder="Enter the email you used when reporting (e.g. you@gmail.com)"
                required
                className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/60"
              />
            </div>
            <button
              type="submit"
              disabled={myLoading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {myLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Check My Status
            </button>
          </form>

          {myError && (
            <p className="text-xs font-semibold text-rose-400">{myError}</p>
          )}

          {mySearchedEmail && (
            <div>
              <p className="text-xs text-slate-400 mb-3">
                Showing <strong className="text-white">{myTickets.length}</strong>{" "}
                report(s) submitted from{" "}
                <span className="font-mono text-emerald-300">
                  {mySearchedEmail}
                </span>
              </p>

              {myTickets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/50 p-10 text-center text-xs text-slate-400">
                  No tickets found for that email address. Double-check the email
                  you entered on the report form.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {myTickets.map((t) => {
                    const meta = badgeForKind(t.formKind);
                    const Icon = meta.Icon;
                    return (
                      <div
                        key={t.id}
                        className={`rounded-2xl border p-5 ${
                          t.resolved
                            ? "border-emerald-500/35 bg-emerald-950/20"
                            : "border-amber-500/30 bg-slate-950/75"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${meta.cls}`}
                          >
                            <Icon className="h-3 w-3" />
                            {meta.label}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-extrabold ${
                              t.resolved
                                ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                                : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {t.resolved ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Resolved
                              </>
                            ) : (
                              <>
                                <Clock className="h-3.5 w-3.5" />
                                In Progress
                              </>
                            )}
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-bold text-white">
                          {t.title}
                        </h3>
                        {t.description && (
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                            {t.description}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-500" />
                            {t.location}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {t.shortCode}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
      <>
      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by room, lab, item, or ticket code..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "lab-pc", "maintenance", "lost-found"] as const).map(
            (k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  kindFilter === k
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                    : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
                }`}
              >
                {k === "all"
                  ? "All Categories"
                  : k === "lab-pc"
                    ? "Lab PC / IT"
                    : k === "maintenance"
                      ? "Maintenance"
                      : "Lost & Found"}
              </button>
            )
          )}

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "open" | "resolved")
            }
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 outline-none"
          >
            <option value="all">All Status</option>
            <option value="open">Open Only</option>
            <option value="resolved">Resolved Only</option>
          </select>
        </div>
      </div>

      {/* Ticket Grid */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-950/50 px-6 py-14 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500/60" />
          <h3 className="mt-3 text-base font-bold text-white">
            {tickets.length === 0
              ? "All clear — zero live tickets open right now!"
              : "No matching tickets found"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-400">
            Submit a report using any of the 3 forms above and it will appear
            here in real time.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/report/lab-pc"
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              Report an Issue
            </Link>
            {!useDemo && (
              <button
                type="button"
                onClick={() => handleToggleSource(true)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                Preview Sample Feed
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered.map((t) => {
            const meta = badgeForKind(t.formKind);
            const Icon = meta.Icon;
            return (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4 transition hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${meta.cls}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {t.shortCode}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        t.resolved
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                          : "border-amber-500/30 bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {t.resolved ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Resolved
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" />
                          In Progress
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-white leading-snug">
                    {t.title}
                  </h3>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-500" />
                    {t.location}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {t.category}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </>
      )}
    </div>
  );
}
