"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  FileText,
  Layers,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Monitor,
  RefreshCw,
  Search,
  SearchCheck,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import type {
  DuplicateCluster,
  LostFoundMatch,
  TriageItem,
} from "@/lib/ai";
import type { FormKind } from "@/lib/campus-config";
import type { CampusTicket } from "@/lib/ezyform";
import { DEMO_TICKETS } from "@/lib/ezyform";

type TabId = "tickets" | "duplicates" | "lost-found" | "weekly-report";

const PRIORITY_RANK: Record<string, number> = {
  Urgent: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export default function StaffCommandCenter({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authed, setAuthed] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tickets, setTickets] = useState<CampusTicket[]>([]);
  const [demoTickets, setDemoTickets] = useState<CampusTicket[]>(DEMO_TICKETS);
  const [useDemo, setUseDemo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<TabId>("tickets");

  // Filters
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | FormKind>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">(
    "all"
  );
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  // AI State
  const [triageMap, setTriageMap] = useState<Record<string, TriageItem>>({});
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageModel, setTriageModel] = useState("");

  const [clusters, setClusters] = useState<DuplicateCluster[] | null>(null);
  const [dupLoading, setDupLoading] = useState(false);
  const [dupModel, setDupModel] = useState("");

  const [lfMatches, setLfMatches] = useState<LostFoundMatch[] | null>(null);
  const [lfLoading, setLfLoading] = useState(false);
  const [lfModel, setLfModel] = useState("");

  const [weeklyReport, setWeeklyReport] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportModel, setReportModel] = useState("");

  // Smart Reply Modal State
  const [replyTicket, setReplyTicket] = useState<CampusTicket | null>(null);
  const [replyMode, setReplyMode] = useState<"resolution" | "followup">(
    "resolution"
  );
  const [includeRefill, setIncludeRefill] = useState(true);
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyDraft, setReplyDraft] = useState<{
    subject: string;
    body: string;
    refillUrl?: string;
    model?: string;
  } | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/tickets", { cache: "no-store" });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = await res.json();
      if (Array.isArray(data.tickets)) {
        setTickets(data.tickets);
      }
    } catch {
      showToast("Could not load live tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authed) fetchTickets();
  }, [authed, fetchTickets]);

  const activeTickets = useDemo ? demoTickets : tickets;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setAuthError(d.error || "Invalid credentials");
        return;
      }
      setPassword("");
      setAuthed(true);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthed(false);
  };

  // 1. AI Auto-Triage
  const handleRunTriage = async () => {
    if (activeTickets.length === 0) {
      showToast("No tickets to triage — submit a ticket or enable Demo Mode.");
      return;
    }
    setTriageLoading(true);
    try {
      const res = await fetch("/api/ai/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickets: activeTickets }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Triage failed");
      const next: Record<string, TriageItem> = {};
      for (const item of data.results || []) {
        next[item.ticketId] = item;
      }
      setTriageMap(next);
      setTriageModel(data.model || "");
      showToast(
        `AI triaged ${Object.keys(next).length} tickets — Urgent issues moved to top!`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "AI triage failed");
    } finally {
      setTriageLoading(false);
    }
  };

  // 2. AI Duplicate Detection
  const handleRunDuplicates = async () => {
    if (activeTickets.length < 2) {
      showToast("Need at least 2 tickets to detect duplicates.");
      return;
    }
    setDupLoading(true);
    try {
      const res = await fetch("/api/ai/duplicates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickets: activeTickets }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Duplicate scan failed");
      setClusters(data.clusters || []);
      setDupModel(data.model || "");
      showToast(`Found ${(data.clusters || []).length} duplicate incident cluster(s).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Duplicate scan failed");
    } finally {
      setDupLoading(false);
    }
  };

  // 3. AI Lost & Found Auto-Matcher
  const handleRunLostFoundMatch = async () => {
    setLfLoading(true);
    try {
      const res = await fetch("/api/ai/lost-found-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickets: activeTickets }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Match scan failed");
      setLfMatches(data.matches || []);
      setLfModel(data.model || "");
      showToast(`Found ${(data.matches || []).length} potential Lost ↔ Found match(es).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lost & Found match failed");
    } finally {
      setLfLoading(false);
    }
  };

  // 4. AI Weekly Executive Report
  const handleRunWeeklyReport = async () => {
    if (activeTickets.length === 0) {
      showToast("No tickets available to generate report.");
      return;
    }
    setReportLoading(true);
    try {
      const res = await fetch("/api/ai/weekly-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickets: activeTickets }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Report generation failed");
      setWeeklyReport(data.report || "");
      setReportModel(data.model || "");
      showToast("Weekly executive report generated!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Report failed");
    } finally {
      setReportLoading(false);
    }
  };

  // 5. AI Smart Reply + Refill Link Drafter
  const handleGenerateReply = async (
    ticket: CampusTicket,
    mode: "resolution" | "followup",
    withRefill: boolean
  ) => {
    setReplyLoading(true);
    setReplyDraft(null);
    try {
      const res = await fetch("/api/ai/draft-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket,
          mode,
          includeRefill: withRefill,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Draft failed");
      setReplyDraft(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not draft reply");
    } finally {
      setReplyLoading(false);
    }
  };

  const openReplyModal = (ticket: CampusTicket) => {
    const initialMode = ticket.resolved ? "resolution" : "followup";
    setReplyTicket(ticket);
    setReplyMode(initialMode);
    setIncludeRefill(!ticket.resolved);
    setEmailSentTo(null);
    handleGenerateReply(ticket, initialMode, !ticket.resolved);
  };

  const handleSendDirectEmail = async () => {
    if (!replyTicket || !replyDraft) return;
    if (replyTicket.isDemo) {
      showToast("Direct EzyForm email works on real submitted tickets.");
      return;
    }
    if (!replyTicket.email) {
      showToast("This ticket has no reporter email address.");
      return;
    }
    setSendingEmail(true);
    try {
      const res = await fetch(
        `/api/admin/tickets/${encodeURIComponent(replyTicket.id)}/send-email`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            formId: replyTicket.formId,
            recipientEmail: replyTicket.email,
            message: `${replyDraft.subject}\n\n${replyDraft.body}`,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Email send failed");
      setEmailSentTo(replyTicket.email);
      showToast(`Email sent directly to ${replyTicket.email} via EzyForm!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to send email");
    } finally {
      setSendingEmail(false);
    }
  };

  // Ticket Actions
  const handleToggleResolve = async (t: CampusTicket) => {
    if (t.isDemo) {
      setDemoTickets((prev) =>
        prev.map((x) => (x.id === t.id ? { ...x, resolved: !x.resolved } : x))
      );
      showToast(
        `${t.title} marked ${!t.resolved ? "Resolved" : "Reopened"} (Demo)`
      );
      return;
    }
    setBusyId(t.id);
    try {
      const res = await fetch(
        `/api/admin/tickets/${encodeURIComponent(t.id)}/resolve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ formId: t.formId }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Status update failed");
      setTickets((prev) =>
        prev.map((x) =>
          x.id === t.id ? { ...x, resolved: data.resolved } : x
        )
      );
      showToast(data.resolved ? "Ticket marked Resolved!" : "Ticket reopened.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyRefill = async (t: CampusTicket) => {
    if (t.isDemo) {
      showToast("Refill links generate live URLs on real EzyForm tickets.");
      return;
    }
    setBusyId(t.id);
    try {
      const res = await fetch(
        `/api/admin/tickets/${encodeURIComponent(t.id)}/refill`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ formId: t.formId }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Refill failed");
      await navigator.clipboard.writeText(data.url).catch(() => {});
      showToast(`Refill link copied: ${data.url}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Refill failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (t: CampusTicket) => {
    if (!confirm(`Delete ticket "${t.title}"?`)) return;
    if (t.isDemo) {
      setDemoTickets((prev) => prev.filter((x) => x.id !== t.id));
      showToast("Removed demo ticket.");
      return;
    }
    setBusyId(t.id);
    try {
      const res = await fetch(
        `/api/admin/tickets/${encodeURIComponent(t.id)}?formId=${encodeURIComponent(t.formId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Delete failed");
      setTickets((prev) => prev.filter((x) => x.id !== t.id));
      showToast("Ticket deleted.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "ID",
      "Channel",
      "Status",
      "AI Priority",
      "AI Team",
      "Title",
      "Location",
      "Category",
      "Reporter",
      "Email",
      "Phone",
      "Submitted At",
    ];
    const esc = (v: string) => `"${String(v || "").replace(/"/g, '""')}"`;
    const rows = filteredTickets.map((t) => {
      const tr = triageMap[t.id];
      return [
        t.id,
        t.formKind,
        t.resolved ? "Resolved" : "Open",
        tr?.priority || "Unscored",
        tr?.assignedTeam || "",
        t.title,
        t.location,
        t.category,
        t.reporterName,
        t.email,
        t.phone,
        t.submittedAt,
      ]
        .map(esc)
        .join(",");
    });
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campuscare-ai-tickets.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activeTickets.filter((t) => {
      if (kindFilter !== "all" && t.formKind !== kindFilter) return false;
      if (statusFilter === "open" && t.resolved) return false;
      if (statusFilter === "resolved" && !t.resolved) return false;
      const tr = triageMap[t.id];
      if (priorityFilter !== "all" && tr?.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.reporterName.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q)
      );
    });

    // Sort: Open before Resolved, then Urgent -> High -> Medium -> Low
    return [...list].sort((a, b) => {
      if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
      const pa = triageMap[a.id]?.priority
        ? PRIORITY_RANK[triageMap[a.id].priority]
        : 99;
      const pb = triageMap[b.id]?.priority
        ? PRIORITY_RANK[triageMap[b.id].priority]
        : 99;
      if (pa !== pb) return pa - pb;
      return (
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
    });
  }, [activeTickets, search, kindFilter, statusFilter, priorityFilter, triageMap]);

  const urgentCount = activeTickets.filter(
    (t) => !t.resolved && triageMap[t.id]?.priority === "Urgent"
  ).length;
  const openCount = activeTickets.filter((t) => !t.resolved).length;
  const resolvedCount = activeTickets.filter((t) => t.resolved).length;
  const resRate =
    activeTickets.length > 0
      ? Math.round((resolvedCount / activeTickets.length) * 100)
      : 100;

  const priorityBadge = (p?: TriageItem["priority"]) => {
    if (p === "Urgent")
      return "border-rose-500/50 bg-rose-500/20 text-rose-200 animate-pulse";
    if (p === "High")
      return "border-orange-500/40 bg-orange-500/15 text-orange-200";
    if (p === "Medium")
      return "border-cyan-500/40 bg-cyan-500/15 text-cyan-200";
    if (p === "Low")
      return "border-slate-600 bg-slate-800/80 text-slate-300";
    return "border-slate-800 bg-slate-900 text-slate-500";
  };

  if (!authed) {
    return (
      <div className="bg-telemetry-grid flex min-h-screen items-center justify-center px-4">
        <div className="glass-panel w-full max-w-md rounded-3xl p-8 shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 text-emerald-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 text-center text-2xl font-extrabold text-white">
            Staff Command Center
          </h1>
          <p className="mt-2 text-center text-sm text-slate-400">
            Restricted access for CampusCare IT, Facilities & Security staff.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400">
                Staff Access Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
                required
                className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950/90 px-4 py-3 text-sm text-white placeholder-slate-600 outline-none focus:border-emerald-500"
              />
            </div>

            {authError && (
              <p className="text-xs font-semibold text-rose-400">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-sm font-extrabold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
            >
              {authLoading ? "Authenticating..." : "Enter Operations Center"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05080d] pb-20">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-[#0b131e] px-4 py-3 text-sm font-medium text-white shadow-2xl">
          <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          <span className="max-w-md truncate">{toast}</span>
        </div>
      )}

      {/* Isolated Staff Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#05080d]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
              <Shield className="h-5 w-5 stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-white">
                  CampusCare AI Ops
                </span>
                {useDemo ? (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    DEMO DATA
                  </span>
                ) : (
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    LIVE EZYFORM
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Private Staff Command Center
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setUseDemo((v) => !v);
                setTriageMap({});
                setClusters(null);
                setLfMatches(null);
                setWeeklyReport("");
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                useDemo
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                  : "border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500/40"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {useDemo ? "Switch to Live Tickets" : "Load Demo Showcase"}
            </button>

            <button
              type="button"
              onClick={fetchTickets}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Sync
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-800 px-3 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              Public Site
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="glass-panel rounded-2xl p-5">
            <span className="text-xs text-slate-400">Total Tickets</span>
            <p className="mt-1.5 font-mono text-3xl font-extrabold text-white">
              {activeTickets.length}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Across Lab PC, Maintenance & Lost/Found
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <span className="text-xs text-slate-400">Open Queue</span>
            <p className="mt-1.5 font-mono text-3xl font-extrabold text-amber-300">
              {openCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Awaiting field resolution
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <span className="text-xs text-slate-400">AI Urgent Alerts</span>
            <p className="mt-1.5 font-mono text-3xl font-extrabold text-rose-400">
              {urgentCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {Object.keys(triageMap).length > 0
                ? "Scored by OpenRouter AI"
                : "Click Run AI Triage to score"}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <span className="text-xs text-slate-400">Resolution Rate</span>
            <p className="mt-1.5 font-mono text-3xl font-extrabold text-emerald-400">
              {resRate}%
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {resolvedCount} tickets closed
            </p>
          </div>
        </div>

        {/* AI Command Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-800 pb-4">
          {[
            { id: "tickets" as const, label: "Tickets & AI Auto-Triage", Icon: Bot },
            { id: "duplicates" as const, label: "AI Duplicate Clusters", Icon: Layers },
            { id: "lost-found" as const, label: "AI Lost & Found Matcher", Icon: SearchCheck },
            { id: "weekly-report" as const, label: "AI Weekly Report", Icon: FileText },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                tab === item.id
                  ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20"
                  : "border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              <item.Icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        {/* TAB 1: TICKETS & AI AUTO-TRIAGE */}
        {tab === "tickets" && (
          <div className="mt-6 space-y-5">
            {/* AI Triage Banner */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/50 via-slate-950 to-cyan-950/40 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  AI Auto-Triage & Priority Scoring
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  Scores every ticket as Urgent / High / Medium / Low, assigns IT,
                  Maintenance, Electrical, or Security, and moves hazards straight to
                  the top.
                  {triageModel && (
                    <span className="ml-2 font-mono text-emerald-300">
                      ({triageModel})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunTriage}
                disabled={triageLoading}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {triageLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
                {triageLoading ? "Scoring Tickets..." : "Run AI Auto-Triage"}
              </button>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, room, reporter, email..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value as "all" | FormKind)}
                  className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200"
                >
                  <option value="all">All 3 Channels</option>
                  <option value="lab-pc">Lab PC / IT</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="lost-found">Lost & Found</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | "open" | "resolved")
                  }
                  className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200"
                >
                  <option value="all">All Status</option>
                  <option value="open">Open</option>
                  <option value="resolved">Resolved</option>
                </select>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200"
                >
                  <option value="all">All AI Priorities</option>
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Ticket Cards */}
            {filteredTickets.length === 0 ? (
              <div className="glass-panel rounded-3xl px-6 py-16 text-center">
                <Bot className="mx-auto h-10 w-10 text-slate-600" />
                <h3 className="mt-4 text-base font-bold text-white">
                  {activeTickets.length === 0
                    ? "No live EzyForm tickets yet"
                    : "No tickets match your filters"}
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-400">
                  Submit a ticket on one of the 3 public forms, or click{" "}
                  <strong>Load Demo Showcase</strong> above to test all 6 AI
                  engines immediately.
                </p>
                {activeTickets.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setUseDemo(true)}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                  >
                    <Sparkles className="h-4 w-4" />
                    Load Demo Showcase (8 Realistic Tickets)
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTickets.map((t) => {
                  const tr = triageMap[t.id];
                  const KindIcon =
                    t.formKind === "lab-pc"
                      ? Monitor
                      : t.formKind === "maintenance"
                        ? Wrench
                        : SearchCheck;

                  return (
                    <div
                      key={t.id}
                      className={`glass-panel rounded-2xl p-5 transition ${
                        tr?.priority === "Urgent" && !t.resolved
                          ? "border-rose-500/50 shadow-lg shadow-rose-950/30"
                          : ""
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                              <KindIcon className="h-3 w-3" />
                              {t.formKind === "lab-pc"
                                ? "Lab PC / IT"
                                : t.formKind === "maintenance"
                                  ? "Maintenance"
                                  : `Lost & Found (${t.lostOrFound})`}
                            </span>

                            {tr && (
                              <>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${priorityBadge(
                                    tr.priority
                                  )}`}
                                >
                                  {tr.priority === "Urgent" && (
                                    <AlertTriangle className="h-3 w-3" />
                                  )}
                                  {tr.priority}
                                </span>
                                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                                  → {tr.assignedTeam}
                                </span>
                              </>
                            )}

                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                t.resolved
                                  ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                  : "border-amber-500/30 bg-amber-500/15 text-amber-300"
                              }`}
                            >
                              {t.resolved ? "Resolved" : "Open"}
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-white">
                            {t.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-slate-300">
                            {t.description}
                          </p>

                          {tr?.reason && (
                            <p className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1 text-[11px] text-emerald-200">
                              <Sparkles className="h-3 w-3 shrink-0 text-emerald-400" />
                              AI Triage: {tr.reason}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-slate-500" />
                              {t.location}
                              {t.deviceOrDetail ? ` (${t.deviceOrDetail})` : ""}
                            </span>
                            <span>
                              By <strong className="text-slate-200">{t.reporterName}</strong>{" "}
                              • {t.email}
                              {t.phone ? ` • ${t.phone}` : ""}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleToggleResolve(t)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                              t.resolved
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                : "border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-500/50"
                            }`}
                          >
                            {t.resolved ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Resolved
                              </>
                            ) : (
                              <>
                                <Circle className="h-3.5 w-3.5" />
                                Mark Resolved
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => openReplyModal(t)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            AI Draft Reply
                          </button>

                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleCopyRefill(t)}
                            title="Copy EzyForm Refill Link"
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-300 hover:bg-slate-800"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleDelete(t)}
                            title="Delete Ticket"
                            className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AI DUPLICATE & CLUSTER DETECTOR */}
        {tab === "duplicates" && (
          <div className="mt-6 space-y-5">
            <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Layers className="h-5 w-5 text-cyan-400" />
                  AI Duplicate & Incident Cluster Detector
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Detects when multiple students report the same campus problem in
                  different words and merges them into one high-priority incident.
                  {dupModel && (
                    <span className="ml-2 font-mono text-cyan-300">
                      ({dupModel})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunDuplicates}
                disabled={dupLoading}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-xs font-extrabold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                {dupLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Layers className="h-4 w-4" />
                )}
                {dupLoading ? "Scanning Tickets..." : "Detect Duplicate Incidents"}
              </button>
            </div>

            {clusters === null ? (
              <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-400">
                Click <strong>Detect Duplicate Incidents</strong> to analyze all{" "}
                {activeTickets.length} tickets for overlapping campus faults.
              </div>
            ) : clusters.length === 0 ? (
              <div className="glass-panel rounded-2xl p-12 text-center text-sm text-emerald-300">
                No duplicate clusters found — every active ticket is unique!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {clusters.map((c, idx) => (
                  <div
                    key={idx}
                    className="glass-panel rounded-2xl border-cyan-500/30 p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-cyan-500/40 bg-cyan-500/15 px-3 py-1 text-xs font-extrabold text-cyan-200">
                        {c.reportCount} Merged Reports
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${priorityBadge(
                          c.severity
                        )}`}
                      >
                        {c.severity}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-white">
                      {c.clusterTitle}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                      {c.location}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-slate-300">
                      {c.summary}
                    </p>
                    <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
                      {c.ticketIds.map((tid) => {
                        const match = activeTickets.find((x) => x.id === tid);
                        return (
                          <div
                            key={tid}
                            className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                          >
                            <span className="font-semibold text-white">
                              {match?.title || tid}
                            </span>
                            {match && (
                              <span className="ml-2 text-slate-400">
                                — {match.reporterName}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AI LOST & FOUND AUTO-MATCHER */}
        {tab === "lost-found" && (
          <div className="mt-6 space-y-5">
            <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <SearchCheck className="h-5 w-5 text-amber-400" />
                  AI Lost & Found Auto-Matcher
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Compares Lost reports against Found reports by brand, color,
                  unique markings, and campus location to flag high-confidence
                  matches.
                  {lfModel && (
                    <span className="ml-2 font-mono text-amber-300">
                      ({lfModel})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunLostFoundMatch}
                disabled={lfLoading}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                {lfLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <SearchCheck className="h-4 w-4" />
                )}
                {lfLoading ? "Matching Items..." : "Scan Lost ↔ Found Matches"}
              </button>
            </div>

            {lfMatches === null ? (
              <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-400">
                Click <strong>Scan Lost ↔ Found Matches</strong> to cross-check
                all lost and found campus reports.
              </div>
            ) : lfMatches.length === 0 ? (
              <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-400">
                No likely Lost ↔ Found matches found yet.
              </div>
            ) : (
              <div className="space-y-4">
                {lfMatches.map((m, idx) => {
                  const lostT = activeTickets.find(
                    (x) => x.id === m.lostTicketId
                  );
                  const foundT = activeTickets.find(
                    (x) => x.id === m.foundTicketId
                  );
                  return (
                    <div
                      key={idx}
                      className="glass-panel rounded-3xl border-amber-500/30 p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-300">
                          <Sparkles className="h-3.5 w-3.5" />
                          {m.confidence}% AI Match Confidence
                        </span>
                        <span className="text-xs text-amber-200 font-medium">
                          Next Step: {m.nextStep}
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-4">
                          <span className="text-[11px] font-bold uppercase text-rose-300">
                            Lost Report
                          </span>
                          <p className="mt-1 text-sm font-bold text-white">
                            {lostT?.title || m.lostItem}
                          </p>
                          <p className="mt-1 text-xs text-slate-300">
                            {lostT?.description}
                          </p>
                          {lostT && (
                            <p className="mt-2 text-xs text-slate-400">
                              Owner: <strong>{lostT.reporterName}</strong> •{" "}
                              {lostT.email}
                            </p>
                          )}
                        </div>
                        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                          <span className="text-[11px] font-bold uppercase text-emerald-300">
                            Found Report
                          </span>
                          <p className="mt-1 text-sm font-bold text-white">
                            {foundT?.title || m.foundItem}
                          </p>
                          <p className="mt-1 text-xs text-slate-300">
                            {foundT?.description}
                          </p>
                          {foundT && (
                            <p className="mt-2 text-xs text-slate-400">
                              Finder: <strong>{foundT.reporterName}</strong> •{" "}
                              {foundT.email}
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-300">
                        <strong className="text-amber-300">AI Reasoning:</strong>{" "}
                        {m.reason}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: AI WEEKLY EXECUTIVE REPORT */}
        {tab === "weekly-report" && (
          <div className="mt-6 space-y-5">
            <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileText className="h-5 w-5 text-emerald-400" />
                  One-Click AI Weekly Executive Report
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Summarizes all campus tickets into a copy-ready executive
                  briefing for university management (hotspots, alerts, SLA &
                  next-week actions).
                  {reportModel && (
                    <span className="ml-2 font-mono text-emerald-300">
                      ({reportModel})
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {weeklyReport && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(weeklyReport).catch(() => {});
                        showToast("Weekly report copied to clipboard!");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-3 text-xs font-bold text-slate-200 hover:bg-slate-800"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([weeklyReport], {
                          type: "text/markdown;charset=utf-8;",
                        });
                        const u = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = u;
                        a.download = "campuscare-weekly-executive-report.md";
                        a.click();
                        URL.revokeObjectURL(u);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-3 text-xs font-bold text-slate-200 hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .md
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleRunWeeklyReport}
                  disabled={reportLoading}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {reportLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  {reportLoading ? "Writing Briefing..." : "Generate Weekly Report"}
                </button>
              </div>
            </div>

            {weeklyReport ? (
              <div className="glass-panel rounded-3xl p-6 sm:p-8">
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-200">
                  {weeklyReport}
                </pre>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-400">
                Click <strong>Generate Weekly Report</strong> to compile an
                AI executive briefing from all {activeTickets.length} tickets.
              </div>
            )}
          </div>
        )}
      </div>

      {/* SMART REPLY & REFILL DRAFTER MODAL */}
      {replyTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-xl rounded-3xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Mail className="h-4 w-4 text-cyan-400" />
                  AI Smart Reply & Refill Drafter
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  To: {replyTicket.reporterName} ({replyTicket.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTicket(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setReplyMode("resolution");
                    handleGenerateReply(replyTicket, "resolution", includeRefill);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    replyMode === "resolution"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400"
                  }`}
                >
                  Resolution Update
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReplyMode("followup");
                    handleGenerateReply(replyTicket, "followup", includeRefill);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    replyMode === "followup"
                      ? "bg-cyan-500 text-slate-950"
                      : "text-slate-400"
                  }`}
                >
                  Request Details
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRefill}
                  onChange={(e) => {
                    setIncludeRefill(e.target.checked);
                    handleGenerateReply(
                      replyTicket,
                      replyMode,
                      e.target.checked
                    );
                  }}
                  className="rounded border-slate-700"
                />
                Attach EzyForm Refill Link
              </label>
            </div>

            <div className="mt-4">
              {replyLoading ? (
                <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-400">
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                  Drafting tailored response with OpenRouter AI...
                </div>
              ) : replyDraft ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-500">Subject: </span>
                    <span className="font-semibold text-white">
                      {replyDraft.subject}
                    </span>
                  </div>
                  <textarea
                    rows={8}
                    value={replyDraft.body}
                    onChange={(e) =>
                      setReplyDraft({ ...replyDraft, body: e.target.value })
                    }
                    className="w-full rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-xs leading-relaxed text-slate-200 outline-none focus:border-cyan-500"
                  />
                  {emailSentTo && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      Sent directly to {emailSentTo} via EzyForm Pro email delivery!
                    </div>
                  )}

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(
                            `Subject: ${replyDraft.subject}\n\n${replyDraft.body}`
                          )
                          .catch(() => {});
                        showToast("Draft copied to clipboard!");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </button>
                    {replyTicket.email && (
                      <a
                        href={`mailto:${encodeURIComponent(
                          replyTicket.email
                        )}?subject=${encodeURIComponent(
                          replyDraft.subject
                        )}&body=${encodeURIComponent(replyDraft.body)}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Mail App
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={sendingEmail || !replyTicket.email}
                      onClick={handleSendDirectEmail}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 disabled:opacity-50"
                    >
                      {sendingEmail ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      {sendingEmail ? "Sending..." : "Send Email Now"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
