import {
  CAMPUS_CONFIG,
  type FormKind,
  LAB_FIELDS,
  LOST_FIELDS,
  MAINT_FIELDS,
} from "./campus-config";

export interface CampusTicket {
  id: string;
  formKind: FormKind;
  formId: string;
  submittedAt: string;
  title: string;
  description: string;
  category: string;
  location: string;
  deviceOrDetail: string;
  lostOrFound?: "Lost" | "Found";
  reporterName: string;
  email: string;
  phone: string;
  studentId: string;
  photoUrl: string;
  resolved: boolean;
  isDemo?: boolean;
}

export interface PublicTicketSummary {
  id: string;
  shortCode: string;
  formKind: FormKind;
  submittedAt: string;
  title: string;
  category: string;
  location: string;
  lostOrFound?: "Lost" | "Found";
  resolved: boolean;
  isDemo?: boolean;
}

function getApiConfig() {
  const apiUrl = (process.env.EZYFORM_API_URL || "https://ezyform.app").replace(
    /\/+$/,
    ""
  );
  const apiKey = process.env.EZYFORM_API_KEY || "";
  return { apiUrl, apiKey };
}

async function ezyFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const { apiUrl, apiKey } = getApiConfig();
  if (!apiKey) {
    throw new Error("EZYFORM_API_KEY is not configured.");
  }
  const res = await fetch(`${apiUrl}/api/v1/agent${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`EzyForm API ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

function stringifyVal(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (Array.isArray(val)) {
    return val.map(stringifyVal).filter(Boolean).join(", ");
  }
  if (typeof val === "object") {
    const o = val as Record<string, unknown>;
    if (typeof o.dial === "string") return o.dial;
    if (typeof o.date === "string") return o.date.slice(0, 10);
    if (typeof o.url === "string") return o.url;
    if (typeof o.title === "string") return o.title;
    if (typeof o.label === "string") return o.label;
    if (typeof o.value === "string") return o.value;
    return JSON.stringify(o);
  }
  return String(val);
}

function extractPhotoUrl(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string" && val.startsWith("http")) return val;
  if (Array.isArray(val) && val.length > 0) {
    return extractPhotoUrl(val[0]);
  }
  if (typeof val === "object") {
    const o = val as Record<string, unknown>;
    if (typeof o.url === "string") return o.url;
    if (typeof o.cdnUrl === "string") return o.cdnUrl;
    if (typeof o.src === "string") return o.src;
  }
  return "";
}

function normalizeTicket(
  raw: Record<string, unknown>,
  formKind: FormKind,
  formId: string
): CampusTicket {
  const resp =
    (raw.Response as Record<string, unknown>) ||
    (raw.response as Record<string, unknown>) ||
    (raw.data as Record<string, unknown>) ||
    {};

  const get = (fieldId: string) => stringifyVal(resp[fieldId]);
  const id = String(raw.id || "");
  const submittedAt = String(
    raw.subedAt || raw.crAt || raw.createdAt || new Date().toISOString()
  );
  // EzyForm's `unlisted` boolean serves as our zero-DB persistent "Resolved" flag!
  const resolved = Boolean(raw.unlisted === true);

  if (formKind === "lab-pc") {
    const device = get(LAB_FIELDS.device);
    return {
      id,
      formKind,
      formId,
      submittedAt,
      title: get(LAB_FIELDS.title) || "Lab PC / IT Issue",
      description: get(LAB_FIELDS.description),
      category: get(LAB_FIELDS.category) || "Lab PC / IT",
      location: get(LAB_FIELDS.location) || "Campus Lab",
      deviceOrDetail: device,
      reporterName: get(LAB_FIELDS.reporterName) || "Student",
      email: get(LAB_FIELDS.email),
      phone: "",
      studentId: get(LAB_FIELDS.studentId),
      photoUrl: extractPhotoUrl(resp[LAB_FIELDS.photo]),
      resolved,
    };
  }

  if (formKind === "maintenance") {
    const building = get(MAINT_FIELDS.building);
    const room = get(MAINT_FIELDS.room);
    return {
      id,
      formKind,
      formId,
      submittedAt,
      title: get(MAINT_FIELDS.title) || "Maintenance Request",
      description: get(MAINT_FIELDS.description),
      category: get(MAINT_FIELDS.category) || "Maintenance",
      location: [building, room].filter(Boolean).join(" — ") || "Campus",
      deviceOrDetail: room,
      reporterName: get(MAINT_FIELDS.reporterName) || "Resident / Student",
      email: get(MAINT_FIELDS.email),
      phone: get(MAINT_FIELDS.phone),
      studentId: "",
      photoUrl: extractPhotoUrl(resp[MAINT_FIELDS.photo]),
      resolved,
    };
  }

  // lost-found
  const rawType = get(LOST_FIELDS.reportType).toLowerCase();
  const lostOrFound: "Lost" | "Found" = rawType.includes("found")
    ? "Found"
    : "Lost";
  const itemName = get(LOST_FIELDS.itemName) || "Campus Item";

  return {
    id,
    formKind,
    formId,
    submittedAt,
    title: `${lostOrFound}: ${itemName}`,
    description: get(LOST_FIELDS.description),
    category: get(LOST_FIELDS.category) || "Lost & Found",
    location: get(LOST_FIELDS.location) || "Campus",
    deviceOrDetail: get(LOST_FIELDS.date),
    lostOrFound,
    reporterName: get(LOST_FIELDS.reporterName) || "Reporter",
    email: get(LOST_FIELDS.email),
    phone: get(LOST_FIELDS.phone),
    studentId: "",
    photoUrl: extractPhotoUrl(resp[LOST_FIELDS.photo]),
    resolved,
  };
}

async function listFormSubmissions(
  formKind: FormKind,
  formId: string
): Promise<CampusTicket[]> {
  try {
    const res = await ezyFetch<{
      submissions: Record<string, unknown>[];
    }>(`/forms/${formId}/submissions?filter=all&page=1&count=100`);
    const list = Array.isArray(res.submissions) ? res.submissions : [];
    return list.map((s) => normalizeTicket(s, formKind, formId));
  } catch {
    return [];
  }
}

export async function listAllCampusTickets(): Promise<CampusTicket[]> {
  const [lab, maint, lost] = await Promise.all([
    listFormSubmissions("lab-pc", CAMPUS_CONFIG.forms["lab-pc"].id),
    listFormSubmissions("maintenance", CAMPUS_CONFIG.forms.maintenance.id),
    listFormSubmissions("lost-found", CAMPUS_CONFIG.forms["lost-found"].id),
  ]);
  return [...lab, ...maint, ...lost].sort(
    (a, b) =>
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

export function sanitizeForPublic(t: CampusTicket): PublicTicketSummary {
  const prefix =
    t.formKind === "lab-pc"
      ? "IT"
      : t.formKind === "maintenance"
        ? "MT"
        : "LF";
  return {
    id: t.id,
    shortCode: `${prefix}-${t.id.slice(0, 6).toUpperCase()}`,
    formKind: t.formKind,
    submittedAt: t.submittedAt,
    title: t.title,
    category: t.category,
    location: t.location,
    lostOrFound: t.lostOrFound,
    resolved: t.resolved,
    isDemo: t.isDemo,
  };
}

export async function toggleTicketResolved(
  formId: string,
  submissionId: string
): Promise<{ resolved: boolean }> {
  const data = await ezyFetch<{ unlisted: boolean }>(
    `/forms/${encodeURIComponent(formId)}/submissions/${encodeURIComponent(submissionId)}/list-toggle`,
    { method: "POST" }
  );
  return { resolved: Boolean(data.unlisted) };
}

export async function createTicketRefillLink(
  formId: string,
  submissionId: string,
  options?: {
    recipientEmail?: string;
    message?: string;
    expiresInHours?: number;
  }
): Promise<{ url: string; emailSent: boolean; raw: Record<string, unknown> }> {
  const payload: Record<string, unknown> = {};
  if (options?.recipientEmail) payload.recipientEmail = options.recipientEmail;
  if (options?.message) payload.message = options.message;
  if (options?.expiresInHours) payload.expiresInHours = options.expiresInHours;

  const data = await ezyFetch<
    {
      url?: string;
      refillUrl?: string;
      link?: string;
      emailSent?: boolean;
      emailed?: boolean;
    } & Record<string, unknown>
  >(
    `/forms/${encodeURIComponent(formId)}/submissions/${encodeURIComponent(submissionId)}/refill`,
    { method: "POST", body: JSON.stringify(payload) }
  );
  const url = data.url || data.refillUrl || data.link || "";
  const emailSent = Boolean(
    data.emailSent ?? data.emailed ?? Boolean(options?.recipientEmail)
  );
  return { url, emailSent, raw: data };
}

export async function deleteTicket(
  formId: string,
  submissionId: string
): Promise<void> {
  await ezyFetch(
    `/forms/${encodeURIComponent(formId)}/submissions/${encodeURIComponent(submissionId)}`,
    { method: "DELETE" }
  );
}

export const DEMO_TICKETS: CampusTicket[] = [
  {
    id: "demo-it-01",
    formKind: "lab-pc",
    formId: CAMPUS_CONFIG.forms["lab-pc"].id,
    submittedAt: "2026-12-04T09:10:00.000Z",
    title: "Electrical spark coming from Lab 304 wall socket",
    description:
      "When plugging in the power strip at row 2 near PC-07 in AB4 Lab 304, bright sparks jumped out and there is a faint burning plastic smell. Needs immediate electrician shutdown.",
    category: "Power / Electrical",
    location: "AB4 - Lab 304",
    deviceOrDetail: "Row 2 Socket / PC-07",
    reporterName: "Shafiur Rahman",
    email: "rahman242-35-792@diu.edu.bd",
    phone: "+8801711001122",
    studentId: "242-35-792",
    photoUrl: "",
    resolved: false,
    isDemo: true,
  },
  {
    id: "demo-mt-01",
    formKind: "maintenance",
    formId: CAMPUS_CONFIG.forms.maintenance.id,
    submittedAt: "2026-12-04T10:15:00.000Z",
    title: "Room 402 AC not cooling and leaking water",
    description:
      "The split AC unit in Academic Building 4 Room 402 blows warm air and drips water steadily onto the front benches during lectures.",
    category: "AC / Fan / Ventilation",
    location: "Academic Building 4 — Room 402",
    deviceOrDetail: "Room 402",
    reporterName: "Nusrat Jahan",
    email: "nusrat.cse@diu.edu.bd",
    phone: "+8801811223344",
    studentId: "231-15-410",
    photoUrl: "",
    resolved: false,
    isDemo: true,
  },
  {
    id: "demo-mt-02",
    formKind: "maintenance",
    formId: CAMPUS_CONFIG.forms.maintenance.id,
    submittedAt: "2026-12-04T11:05:00.000Z",
    title: "AC broken in AB4 402 — super hot inside",
    description:
      "Class is unbearable in AB4 room 402 because the air conditioner stopped cooling completely and water is dripping down the wall.",
    category: "AC / Fan / Ventilation",
    location: "Academic Building 4 — Room 402",
    deviceOrDetail: "402",
    reporterName: "Tanvir Ahmed",
    email: "tanvir.swe@diu.edu.bd",
    phone: "+8801911556677",
    studentId: "241-35-109",
    photoUrl: "",
    resolved: false,
    isDemo: true,
  },
  {
    id: "demo-it-02",
    formKind: "lab-pc",
    formId: CAMPUS_CONFIG.forms["lab-pc"].id,
    submittedAt: "2026-12-04T11:45:00.000Z",
    title: "PC-12 monitor black screen in Lab 401",
    description:
      "CPU fan spins and keyboard NumLock lights up, but the Dell monitor stays black saying No DisplayPort Signal.",
    category: "Hardware / Monitor / Keyboard",
    location: "AB4 - Lab 401",
    deviceOrDetail: "PC-12",
    reporterName: "Mehedi Hasan",
    email: "mehedi.cse@diu.edu.bd",
    phone: "",
    studentId: "232-15-882",
    photoUrl: "",
    resolved: false,
    isDemo: true,
  },
  {
    id: "demo-lf-01",
    formKind: "lost-found",
    formId: CAMPUS_CONFIG.forms["lost-found"].id,
    submittedAt: "2026-12-04T12:20:00.000Z",
    title: "Lost: Black HP 65W Laptop Charger",
    description:
      "Black HP 65W blue-pin laptop charger with a tiny white electrical tape wrap near the adapter brick. Left it on the 3rd floor reading table near the window.",
    category: "Electronics / Charger / Phone",
    location: "Central Library 3rd Floor",
    deviceOrDetail: "2026-12-04",
    lostOrFound: "Lost",
    reporterName: "Farhana Akter",
    email: "farhana.mct@diu.edu.bd",
    phone: "+8801611998877",
    studentId: "",
    photoUrl: "",
    resolved: false,
    isDemo: true,
  },
  {
    id: "demo-lf-02",
    formKind: "lost-found",
    formId: CAMPUS_CONFIG.forms["lost-found"].id,
    submittedAt: "2026-12-04T13:05:00.000Z",
    title: "Found: HP Laptop Adapter with white tape",
    description:
      "Found a black HP power brick (blue tip) wrapped with a small piece of white tape beside the window desk on Library 3rd floor. Handed to library front counter.",
    category: "Electronics / Charger / Phone",
    location: "Central Library, 3rd floor window desk",
    deviceOrDetail: "2026-12-04",
    lostOrFound: "Found",
    reporterName: "Sadia Islam",
    email: "sadia.bba@diu.edu.bd",
    phone: "+8801722334455",
    studentId: "",
    photoUrl: "",
    resolved: false,
    isDemo: true,
  },
  {
    id: "demo-mt-03",
    formKind: "maintenance",
    formId: CAMPUS_CONFIG.forms.maintenance.id,
    submittedAt: "2026-12-03T16:30:00.000Z",
    title: "YKSG-1 5th Floor washroom tap leaking",
    description:
      "Sink tap in the left corner of YKSG-1 5th floor washroom won't close fully and wastes water all night.",
    category: "Plumbing / Water",
    location: "YKSG-1 Hostel — 5th Floor",
    deviceOrDetail: "5th Floor Washroom",
    reporterName: "Rafiqul Islam",
    email: "rafiq.eee@diu.edu.bd",
    phone: "+8801988776655",
    studentId: "",
    photoUrl: "",
    resolved: true,
    isDemo: true,
  },
  {
    id: "demo-it-03",
    formKind: "lab-pc",
    formId: CAMPUS_CONFIG.forms["lab-pc"].id,
    submittedAt: "2026-12-03T14:15:00.000Z",
    title: "Knowledge Tower 6th Floor Wi-Fi dropping every 5 minutes",
    description:
      "DIU-Student Wi-Fi disconnects repeatedly in KT-601 and KT-603 during online quizzes.",
    category: "Campus Wi-Fi / LAN",
    location: "Knowledge Tower - 6th Floor",
    deviceOrDetail: "AP-KT6",
    reporterName: "Ariful Haque",
    email: "ariful.cis@diu.edu.bd",
    phone: "",
    studentId: "242-16-019",
    photoUrl: "",
    resolved: true,
    isDemo: true,
  },
];
