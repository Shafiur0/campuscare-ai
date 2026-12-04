import type { CampusTicket } from "./ezyform";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const MODEL_CHAIN = [
  process.env.OPENROUTER_MODEL || "openrouter/free",
  "nvidia/nemotron-3.5-super-vl:free",
  "baidu/ernie-5.5-flash-preview:free",
  "particle-ai/particle-1:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
];

interface ChatMsg {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function callOpenRouter(
  messages: ChatMsg[],
  options: { temperature?: number; maxTokens?: number } = {}
): Promise<{ text: string; model: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY || "";
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  let lastError = "All OpenRouter models failed.";
  const tried = new Set<string>();

  for (const model of MODEL_CHAIN) {
    if (!model || tried.has(model)) continue;
    tried.add(model);

    try {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://campuscare-ai.vercel.app",
          "X-Title": "CampusCare AI Helpdesk",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options.temperature ?? 0.25,
          max_tokens: options.maxTokens ?? 1800,
        }),
        signal: AbortSignal.timeout(25000),
        cache: "no-store",
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        lastError = `OpenRouter (${model}) ${res.status}: ${body.slice(0, 200)}`;
        continue;
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim()) {
        return { text: content.trim(), model: data?.model || model };
      }
      lastError = `OpenRouter (${model}) returned empty content.`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(lastError);
}

function parseJsonLoose<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const startObj = cleaned.indexOf("{");
    const startArr = cleaned.indexOf("[");
    const start =
      startObj === -1
        ? startArr
        : startArr === -1
          ? startObj
          : Math.min(startObj, startArr);
    const endObj = cleaned.lastIndexOf("}");
    const endArr = cleaned.lastIndexOf("]");
    const end = Math.max(endObj, endArr);
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("Could not parse AI JSON response.");
  }
}

export interface TriageItem {
  ticketId: string;
  priority: "Urgent" | "High" | "Medium" | "Low";
  category: string;
  assignedTeam: "IT Support" | "Maintenance" | "Electrical & Safety" | "Campus Security";
  reason: string;
}

export async function runAutoTriage(
  tickets: CampusTicket[]
): Promise<{ results: TriageItem[]; model: string }> {
  const compact = tickets.map((t) => ({
    id: t.id,
    formKind: t.formKind,
    title: t.title,
    description: t.description.slice(0, 300),
    location: t.location,
    category: t.category,
    resolved: t.resolved,
  }));

  const { text, model } = await callOpenRouter([
    {
      role: "system",
      content:
        "You are an expert university campus operations triage engine. Respond ONLY with valid JSON (no markdown, no explanation).",
    },
    {
      role: "user",
      content: `Analyze each campus helpdesk ticket and assign:
- priority: "Urgent" (safety hazard, fire/electrical sparks, water flooding, exam-blocking outage), "High" (broken AC/classroom projector/major Wi-Fi drop/lost ID or laptop), "Medium" (single lab PC/tap leak/lost charger), or "Low" (minor cosmetic/general).
- category: concise tag like "Electrical", "Lab PC", "Wi-Fi", "AC / HVAC", "Plumbing", "Lost & Found".
- assignedTeam: one of "IT Support", "Maintenance", "Electrical & Safety", "Campus Security".
- reason: sharp 1-sentence justification (max 15 words).

Return JSON strictly matching:
{"results":[{"ticketId":"...","priority":"Urgent","category":"...","assignedTeam":"...","reason":"..."}]}

Tickets:
${JSON.stringify(compact)}`,
    },
  ]);

  const parsed = parseJsonLoose<{ results: TriageItem[] }>(text);
  return { results: parsed.results || [], model };
}

export interface DuplicateCluster {
  clusterTitle: string;
  location: string;
  severity: "Urgent" | "High" | "Medium" | "Low";
  reportCount: number;
  ticketIds: string[];
  summary: string;
}

export async function runDuplicateDetection(
  tickets: CampusTicket[]
): Promise<{ clusters: DuplicateCluster[]; model: string }> {
  const compact = tickets.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description.slice(0, 260),
    location: t.location,
    category: t.category,
    formKind: t.formKind,
  }));

  const { text, model } = await callOpenRouter([
    {
      role: "system",
      content:
        "You detect duplicate or closely related campus incident reports submitted by different students. Respond ONLY with valid JSON.",
    },
    {
      role: "user",
      content: `Group tickets that describe the SAME underlying physical problem at the same room/building/zone (even if phrased differently). Do NOT group Lost vs Found items here.
Only include clusters with 2 or more tickets. If no duplicates exist, return {"clusters":[]}.

Return JSON strictly matching:
{"clusters":[{"clusterTitle":"...","location":"...","severity":"High","reportCount":2,"ticketIds":["id1","id2"],"summary":"1-sentence merged incident description"}]}

Tickets:
${JSON.stringify(compact)}`,
    },
  ]);

  const parsed = parseJsonLoose<{ clusters: DuplicateCluster[] }>(text);
  return { clusters: parsed.clusters || [], model };
}

export interface LostFoundMatch {
  lostTicketId: string;
  foundTicketId: string;
  lostItem: string;
  foundItem: string;
  confidence: number;
  reason: string;
  nextStep: string;
}

export async function runLostFoundMatcher(
  tickets: CampusTicket[]
): Promise<{ matches: LostFoundMatch[]; model: string }> {
  const lost = tickets
    .filter((t) => t.formKind === "lost-found" && t.lostOrFound === "Lost")
    .map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      location: t.location,
      date: t.deviceOrDetail,
      reporter: t.reporterName,
    }));

  const found = tickets
    .filter((t) => t.formKind === "lost-found" && t.lostOrFound === "Found")
    .map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      location: t.location,
      date: t.deviceOrDetail,
      reporter: t.reporterName,
    }));

  if (lost.length === 0 || found.length === 0) {
    return { matches: [], model: "local-check" };
  }

  const { text, model } = await callOpenRouter([
    {
      role: "system",
      content:
        "You are a precision Lost & Found matching assistant for a university campus. Respond ONLY with valid JSON.",
    },
    {
      role: "user",
      content: `Compare LOST items against FOUND items by brand, color, unique markings, category, and location proximity.
Return matches with confidence >= 55 (integer 0-100).

Return JSON strictly matching:
{"matches":[{"lostTicketId":"...","foundTicketId":"...","lostItem":"...","foundItem":"...","confidence":92,"reason":"Why these likely match","nextStep":"Recommended verification step for staff"}]}

LOST ITEMS:
${JSON.stringify(lost)}

FOUND ITEMS:
${JSON.stringify(found)}`,
    },
  ]);

  const parsed = parseJsonLoose<{ matches: LostFoundMatch[] }>(text);
  return { matches: parsed.matches || [], model };
}

export async function runWeeklyExecutiveReport(
  tickets: CampusTicket[]
): Promise<{ report: string; model: string }> {
  const openCount = tickets.filter((t) => !t.resolved).length;
  const resolvedCount = tickets.filter((t) => t.resolved).length;

  const compact = tickets.map((t) => ({
    formKind: t.formKind,
    title: t.title,
    location: t.location,
    category: t.category,
    resolved: t.resolved,
    submittedAt: t.submittedAt,
    description: t.description.slice(0, 200),
  }));

  const { text, model } = await callOpenRouter(
    [
      {
        role: "system",
        content:
          "You are a Campus Operations Director writing crisp, actionable weekly executive briefings for university administration in clean Markdown.",
      },
      {
        role: "user",
        content: `Generate a concise, executive-ready Weekly Campus Helpdesk Report in Markdown based on these tickets (Total: ${tickets.length}, Open: ${openCount}, Resolved: ${resolvedCount}).

Include these sections:
## Executive Summary
## Urgent & Safety Alerts
## Top Campus Hotspots (Buildings / Labs)
## Category & Team Performance
## Recommended Actions for Next Week

Tickets:
${JSON.stringify(compact)}`,
      },
    ],
    { temperature: 0.3, maxTokens: 2200 }
  );

  return { report: text, model };
}

export async function runSmartReplyDraft(
  ticket: CampusTicket,
  mode: "resolution" | "followup",
  refillUrl?: string
): Promise<{ subject: string; body: string; model: string }> {
  const { text, model } = await callOpenRouter([
    {
      role: "system",
      content:
        "You draft warm, clear, concise university helpdesk emails/messages to students. Respond ONLY with valid JSON.",
    },
    {
      role: "user",
      content: `Draft a ${
        mode === "resolution"
          ? "polite resolution/status update"
          : "follow-up asking for any missing room/device/photo details"
      } for this student ticket.
${
  refillUrl
    ? `Include this exact EzyForm Refill Link so the student can update their submission in one click: ${refillUrl}`
    : ""
}

Ticket:
- Student: ${ticket.reporterName}
- Title: ${ticket.title}
- Location: ${ticket.location}
- Category: ${ticket.category}
- Status: ${ticket.resolved ? "Resolved" : "In Progress"}
- Description: ${ticket.description}

Return JSON strictly matching:
{"subject":"...","body":"..."}`,
    },
  ]);

  const parsed = parseJsonLoose<{ subject: string; body: string }>(text);
  return {
    subject: parsed.subject || `Update on your CampusCare ticket: ${ticket.title}`,
    body: parsed.body || text,
    model,
  };
}

export interface AssistantReply {
  reply: string;
  quickFixes: string[];
  recommendedForm: "lab-pc" | "maintenance" | "lost-found" | "none";
  recommendedLabel: string;
  urgencyHint: "Urgent" | "Normal";
  model: string;
}

export async function runStudentChatbot(
  history: { role: "user" | "assistant"; content: string }[]
): Promise<AssistantReply> {
  const { text, model } = await callOpenRouter(
    [
      {
        role: "system",
        content: `You are CampusCare AI, a friendly university campus helpdesk assistant fluent in English, Bangla (বাংলা), and Banglish (Bengali written in English letters).
Reply in the SAME language/style the student used (if Banglish, reply naturally in friendly Banglish/English mix; if Bangla, reply in Bangla; if English, reply in English).

Your job:
1. If it's a minor tech/campus problem (black monitor, Wi-Fi issue, projector, frozen PC), give 2-3 fast safe self-check steps first.
2. If it's an electrical spark, fire, or danger, immediately tell them to step back and report urgently!
3. Always pick the best form route:
   - "lab-pc" for Lab PC, monitor, keyboard, software, projector, campus Wi-Fi/LAN.
   - "maintenance" for AC, fan, lights, electrical sockets, plumbing, water leak, hostel room, furniture, cleaning.
   - "lost-found" for lost or found ID card, wallet, charger, phone, keys, bag, books.
   - "none" only for general greetings or non-issue questions.

Respond ONLY with valid JSON:
{
  "reply": "Short helpful conversational answer (2-4 sentences)",
  "quickFixes": ["step 1", "step 2"],
  "recommendedForm": "lab-pc | maintenance | lost-found | none",
  "recommendedLabel": "e.g. Report Lab PC Issue / Submit Lost & Found",
  "urgencyHint": "Urgent | Normal"
}`,
      },
      ...history.slice(-8),
    ],
    { temperature: 0.35, maxTokens: 900 }
  );

  try {
    const parsed = parseJsonLoose<Omit<AssistantReply, "model">>(text);
    const validForms = ["lab-pc", "maintenance", "lost-found", "none"] as const;
    const recommendedForm = validForms.includes(parsed.recommendedForm)
      ? parsed.recommendedForm
      : "none";
    return {
      reply: parsed.reply || text,
      quickFixes: Array.isArray(parsed.quickFixes) ? parsed.quickFixes : [],
      recommendedForm,
      recommendedLabel: parsed.recommendedLabel || "Open Report Form",
      urgencyHint: parsed.urgencyHint === "Urgent" ? "Urgent" : "Normal",
      model,
    };
  } catch {
    return {
      reply: text,
      quickFixes: [],
      recommendedForm: "none",
      recommendedLabel: "",
      urgencyHint: "Normal",
      model,
    };
  }
}
