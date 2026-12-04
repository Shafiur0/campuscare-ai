"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
  X,
} from "lucide-react";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  quickFixes?: string[];
  recommendedForm?: "lab-pc" | "maintenance" | "lost-found" | "none";
  recommendedLabel?: string;
  urgencyHint?: "Urgent" | "Normal";
}

const QUICK_PROMPTS = [
  "Lab 401 PC 12 monitor black screen",
  "amar ID card harai gese library te",
  "Room 402 AC theke pani porche",
  "Spark coming from Lab 304 socket!",
];

export default function StudentChatbot({
  mode = "inline",
}: {
  mode?: "inline" | "floating";
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(mode === "inline");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm CampusCare AI. Tell me your campus issue in English, বাংলা, or Banglish — I'll suggest instant quick fixes or route you straight to the right report form.",
    },
  ]);

  // Keep floating assistant hidden on /admin
  if (mode === "floating" && pathname.startsWith("/admin")) {
    return null;
  }

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const nextHistory: ChatTurn[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI unavailable");

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "Here is how I can help.",
          quickFixes: data.quickFixes || [],
          recommendedForm: data.recommendedForm || "none",
          recommendedLabel: data.recommendedLabel || "Open Report Form",
          urgencyHint: data.urgencyHint || "Normal",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I had trouble reaching the AI engine right now, but you can log your issue directly using one of the 3 report forms.",
          recommendedForm: "lab-pc",
          recommendedLabel: "Open Lab PC & IT Form",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formRoute = (form?: string) => {
    if (form === "lab-pc") return "/report/lab-pc";
    if (form === "maintenance") return "/report/maintenance";
    if (form === "lost-found") return "/report/lost-found";
    return "/";
  };

  const chatBody = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              CampusCare AI Assistant
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                EN • বাংলা • Banglish
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Instant troubleshooting + smart form routing
            </p>
          </div>
        </div>
        {mode === "floating" && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close assistant"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800/70 bg-slate-950/40 px-4 py-2.5">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={loading}
            className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-200"
          >
            &ldquo;{q}&rdquo;
          </button>
        ))}
      </div>

      {/* Messages */}
      <div
        className={`flex-1 space-y-4 overflow-y-auto p-4 ${
          mode === "inline" ? "max-h-[420px] min-h-[290px]" : "max-h-[380px] min-h-[280px]"
        }`}
      >
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${
              m.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-emerald-500 text-slate-950 font-medium"
                  : "border border-slate-800 bg-slate-900/80 text-slate-200"
              }`}
            >
              {m.urgencyHint === "Urgent" && (
                <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs font-bold text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  SAFETY ALERT — Flagged Urgent
                </div>
              )}

              <p className="whitespace-pre-wrap">{m.content}</p>

              {m.quickFixes && m.quickFixes.length > 0 && (
                <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                    Try These Quick Fixes First
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {m.quickFixes.map((step, sIdx) => (
                      <li
                        key={sIdx}
                        className="flex items-start gap-2 text-xs text-slate-300"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {m.recommendedForm && m.recommendedForm !== "none" && (
                <Link
                  href={formRoute(m.recommendedForm)}
                  onClick={() => mode === "floating" && setOpen(false)}
                  className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    {m.recommendedLabel || "Submit Official Ticket"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            CampusCare AI is analyzing your issue...
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-2 border-t border-slate-800 bg-slate-950/60 p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your issue in English, বাংলা, or Banglish..."
          className="flex-1 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/60"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );

  if (mode === "inline") {
    return (
      <div className="glass-panel overflow-hidden rounded-3xl shadow-2xl shadow-emerald-950/30">
        {chatBody}
      </div>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="glass-panel w-[calc(100vw-2.5rem)] max-w-md overflow-hidden rounded-3xl shadow-2xl shadow-black/70">
          {chatBody}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-2xl shadow-emerald-500/30 transition hover:scale-[1.03]"
        >
          <MessageSquareText className="h-5 w-5" />
          <span>AI Helpdesk</span>
        </button>
      )}
    </div>
  );
}
