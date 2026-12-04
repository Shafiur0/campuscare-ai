import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Monitor,
  SearchCheck,
  Wrench,
} from "lucide-react";
import { CAMPUS_CONFIG, type FormKind } from "@/lib/campus-config";

const VALID_KINDS: FormKind[] = ["lab-pc", "maintenance", "lost-found"];

export default async function ReportFormPage({
  params,
}: {
  params: Promise<{ kind: string }>;
}) {
  const { kind } = await params;
  if (!VALID_KINDS.includes(kind as FormKind)) {
    notFound();
  }

  const form = CAMPUS_CONFIG.forms[kind as FormKind];
  const Icon =
    kind === "lab-pc" ? Monitor : kind === "maintenance" ? Wrench : SearchCheck;

  const badgeStyle =
    kind === "lab-pc"
      ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
      : kind === "maintenance"
        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
        : "border-amber-500/30 bg-amber-500/10 text-amber-300";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to CampusCare Overview
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              {form.title}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyle}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {form.sla}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">{form.description}</p>
        </div>

        <a
          href={form.publicUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          Open Direct Form
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Embedded Live EzyForm */}
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-3xl border border-slate-800 bg-[#070b12] shadow-2xl">
            <iframe
              src={form.publicUrl}
              title={form.title}
              className="h-[760px] w-full border-0"
              allow="clipboard-write"
            />
          </div>
        </div>

        {/* Side Pre-Check & Quick Switch */}
        <div className="space-y-5 lg:col-span-4">
          <div className="glass-panel rounded-3xl p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Lightbulb className="h-4 w-4" />
              Quick Pre-Check Tips
            </div>
            <ul className="mt-4 space-y-3">
              {form.quickTips.map((tip) => (
                <li
                  key={tip}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Wrong Category? Switch Form
            </p>
            <div className="mt-3 space-y-2">
              {VALID_KINDS.filter((k) => k !== kind).map((other) => {
                const f = CAMPUS_CONFIG.forms[other];
                return (
                  <Link
                    key={other}
                    href={`/report/${other}`}
                    className="block rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 transition hover:border-emerald-500/40"
                  >
                    <p className="text-sm font-bold text-white">{f.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {f.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
