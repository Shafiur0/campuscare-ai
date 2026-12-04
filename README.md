<div align="center">

# CampusCare AI

### Intelligent Campus Helpdesk, Issue Tracker & AI Operations Platform

[![Live Site](https://img.shields.io/badge/Live%20Platform-campuscare--ai--three.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://campuscare-ai-three.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![OpenRouter AI](https://img.shields.io/badge/AI%20Engine-OpenRouter%20Multi--Model-06B6D4?style=for-the-badge)](https://openrouter.ai)
[![EzyForm](https://img.shields.io/badge/Cloud%20Backend-EzyForm%20API%20%2B%20MCP-F59E0B?style=for-the-badge)](https://ezyform.app)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

**Zero-database, serverless Smart Campus Helpdesk** unifying **3 live intake channels** (Lab PC & IT, Hostel & Campus Maintenance, Lost & Found) with **6 production AI engines** — Auto-Triage, Duplicate Clustering, Lost & Found Auto-Matcher, One-Click Weekly Executive Reports, AI Smart Reply + Direct Email Delivery, and a Multilingual (English / বাংলা / Banglish) Student Chatbot.

[Live Portal](https://campuscare-ai-three.vercel.app) · [Report Lab PC Issue](https://campuscare-ai-three.vercel.app/report/lab-pc) · [Report Maintenance](https://campuscare-ai-three.vercel.app/report/maintenance) · [Lost & Found](https://campuscare-ai-three.vercel.app/report/lost-found)

</div>

---

## Live Screenshots

### 1. Public Campus Portal & Multilingual AI Helpdesk Chatbot (EN / বাংলা / Banglish)
![CampusCare AI Homepage & Chatbot](./docs/screenshots/home.png)

### 2. Public Status Board & Personal "Track My Reports (By Email)"
![Public Status Board & Email Tracker](./docs/screenshots/status-board.png)

### 3. Embedded Photo-Enabled EzyForm Report Channel (`/report/lab-pc`)
![Embedded Report Form](./docs/screenshots/report-form.png)

### 4. Private Staff Command Center — AI Auto-Triage & Priority Scoring
![AI Auto-Triage Dashboard](./docs/screenshots/admin-triage.png)

### 5. AI Duplicate & Incident Cluster Detector
![AI Duplicate Clusters](./docs/screenshots/admin-duplicates.png)

### 6. AI Lost & Found Auto-Matcher (Confidence Scoring)
![AI Lost & Found Auto-Matcher](./docs/screenshots/admin-lost-found.png)

### 7. One-Click AI Weekly Executive Report (University Administration Briefing)
![AI Weekly Executive Report](./docs/screenshots/admin-report.png)

---

## System Architecture

CampusCare AI cleanly separates the **Public Student Portal** from the **Private Staff AI Command Center** (`/admin` is never linked in the public UI) and uses **EzyForm Pro** as a zero-maintenance cloud backend + email engine, paired with a resilient **OpenRouter Multi-Model AI Fallback Chain**.

```mermaid
flowchart TB
    subgraph PublicUI["Public Student Experience (Zero /admin Links)"]
        Home["Public Portal (/)\n• Live Campus Telemetry\n• 3 Intake Channels\n• Sanitized Status Board\n• Track My Reports by Email"]
        Chat["Multilingual AI Chatbot\n(English • বাংলা • Banglish)\nQuick Fixes + Form Routing"]
        Forms["Embedded Report Pages\n• /report/lab-pc\n• /report/maintenance\n• /report/lost-found"]
    end

    subgraph StaffUI["Isolated Staff AI Command Center (/admin)"]
        AuthGate["HMAC-SHA256 Cookie Gate\n(HttpOnly Staff Session)"]
        Ops["4 AI Operations Workspaces\n• Tickets & AI Auto-Triage\n• AI Duplicate Clusters\n• AI Lost & Found Auto-Matcher\n• AI Weekly Executive Report\n• AI Smart Reply + Direct Email"]
    end

    subgraph NextAPI["Next.js 16 Serverless Layer (Vercel)"]
        PublicAPI["Public APIs\n• GET /api/public/tickets (PII stripped)\n• GET /api/public/my-tickets?email=...\n• POST /api/ai/chat"]
        StaffAPI["Protected Staff APIs\n• GET /api/admin/tickets\n• POST .../resolve & .../send-email\n• POST /api/ai/triage | duplicates\n• POST /api/ai/lost-found-match\n• POST /api/ai/weekly-report | draft-reply"]
        Normalizer["Multi-Form EzyForm Normalizer\n(src/lib/ezyform.ts)"]
        AIEngine["OpenRouter Resilient AI Engine\n(src/lib/ai.ts)\nopenrouter/free → Nemotron → Ernie → Particle → Gemma"]
    end

    subgraph Cloud["External Cloud Services"]
        EzyForm[("EzyForm Pro Cloud\n• 3 Live Forms + Photo Uploads\n• Persistent Resolve State (list-toggle)\n• Refill Links + Built-in Email Delivery")]
        OpenRouter["OpenRouter API\nFree & Paid LLM Routing"]
    end

    Home --> PublicAPI
    Chat --> PublicAPI
    Forms -->|"Direct Submission"| EzyForm

    StaffUI --> AuthGate
    AuthGate -.->|"Signed Cookie"| StaffAPI
    Ops --> StaffAPI

    PublicAPI --> Normalizer
    PublicAPI --> AIEngine
    StaffAPI --> Normalizer
    StaffAPI --> AIEngine

    Normalizer <-->|"Bearer ezyform_live_..."| EzyForm
    AIEngine <-->|"Bearer sk-or-v1-..."| OpenRouter
```

---

## End-to-End Ticket & AI Resolution Lifecycle

```mermaid
sequenceDiagram
    actor Student
    participant Portal as CampusCare AI (Vercel)
    participant AI as OpenRouter AI Engine
    participant EzyForm as EzyForm Pro Cloud
    actor Staff as Campus Staff (/admin)

    Student->>Portal: Types "amar ID card harai gese library te"
    Portal->>AI: POST /api/ai/chat
    AI-->>Portal: Banglish tips + route "/report/lost-found"
    Portal-->>Student: Renders quick fixes + 1-click form button

    Student->>EzyForm: Submits Lost & Found report (with optional photo)
    EzyForm-->>Student: Ticket logged

    Staff->>Portal: Opens /admin & runs AI Auto-Triage + Matcher
    Portal->>EzyForm: Fetches all 3 forms in parallel
    Portal->>AI: Scores urgency, clusters duplicates, matches Lost ↔ Found
    AI-->>Staff: Urgent hazards floated to top + 96% Lost↔Found match

    Staff->>Portal: Clicks "Mark Resolved" + "AI Draft Reply → Send Email Now"
    Portal->>EzyForm: POST list-toggle (persist Resolved) + POST refill (send email)
    EzyForm-->>Student: Sends real email update directly to reporter inbox
    Student->>Portal: Checks "Track My Reports (By Email)" → sees green Resolved badge
```

---

## All 6 Production AI Capabilities

| # | AI Feature | Route | What It Does |
| :--- | :--- | :--- | :--- |
| **1** | **AI Auto-Triage & Priority Scoring** | `POST /api/ai/triage` | Classifies tickets into `Urgent / High / Medium / Low`, assigns the right team (`Electrical & Safety`, `IT Support`, `Maintenance`, `Campus Security`), and automatically floats life-safety hazards to the top. |
| **2** | **AI Duplicate & Cluster Detector** | `POST /api/ai/duplicates` | Groups differently worded reports about the same room/equipment fault into merged incident clusters with report counts. |
| **3** | **One-Click AI Weekly Executive Report** | `POST /api/ai/weekly-report` | Compiles all campus tickets into a university-administration-ready Markdown briefing (KPIs, Urgent Alerts, Campus Hotspots, Team Performance, Next-Week Action Plan) with Copy & `.md` export. |
| **4** | **AI Lost & Found Auto-Matcher** | `POST /api/ai/lost-found-match` | Cross-references Lost reports against Found reports by brand, color, markings, and floor proximity, outputting match confidence (`0–100%`) and verification next steps. |
| **5** | **AI Smart Reply & Direct Email Drafter** | `POST /api/ai/draft-reply` & `.../send-email` | Drafts tailored resolution updates or follow-up requests with an attached EzyForm Refill Link — and sends directly to the student's inbox via EzyForm Pro in one click. |
| **6** | **Multilingual Student Helpdesk Chatbot** | `POST /api/ai/chat` | Understands English, বাংলা, and Banglish; gives immediate safe troubleshooting steps before routing students to the exact form. |

---

## Live EzyForm Channels

| Channel | Live EzyForm URL | Features |
| :--- | :--- | :--- |
| **Lab PC & IT Support** | [ezyform.app/87997ee1...](https://ezyform.app/87997ee1-e51b-495f-bb30-907a8844e456) | Lab room, PC/device number, IT category, photo upload (up to 10 MB) |
| **Hostel & Campus Maintenance** | [ezyform.app/942095e5...](https://ezyform.app/942095e5-9055-493b-87b8-27a02c02210e) | Building/hostel selector, room/spot, electrical/AC/plumbing/safety, photo upload |
| **Campus Lost & Found** | [ezyform.app/04c27d70...](https://ezyform.app/04c27d70-8adf-4490-ab93-7c0aa92d3580) | Lost vs Found selector, item marks, floor/location, date, photo upload |

---

## API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/public/tickets` | Public | Live sanitized campus ticket board & health metrics (zero PII). |
| `GET` | `/api/public/my-tickets?email=...` | Public | Personal student report tracker filtered strictly by submitted email. |
| `POST` | `/api/ai/chat` | Public | Multilingual (EN / বাংলা / Banglish) student helpdesk AI assistant. |
| `POST / DELETE` | `/api/admin/auth` | Staff | Password verification & HMAC-SHA256 `HttpOnly` cookie session. |
| `GET` | `/api/admin/tickets` | Staff | Unified live inbox merged across all 3 EzyForm forms. |
| `POST` | `/api/admin/tickets/[id]/resolve` | Staff | Persistently toggles Resolved / Reopen via EzyForm `list-toggle`. |
| `POST` | `/api/admin/tickets/[id]/refill` | Staff | Generates a 1-click EzyForm Refill Link for a submission. |
| `POST` | `/api/admin/tickets/[id]/send-email` | Staff | Sends an update email + refill link directly to the reporter via EzyForm Pro. |
| `DELETE` | `/api/admin/tickets/[id]` | Staff | Deletes a ticket from EzyForm. |
| `POST` | `/api/ai/triage` | Staff | Runs AI Auto-Triage & Priority Scoring across tickets. |
| `POST` | `/api/ai/duplicates` | Staff | Detects duplicate/overlapping campus incident clusters. |
| `POST` | `/api/ai/lost-found-match` | Staff | Scores Lost ↔ Found item pairs for likely matches. |
| `POST` | `/api/ai/weekly-report` | Staff | Generates a Markdown Weekly Executive Briefing. |
| `POST` | `/api/ai/draft-reply` | Staff | Drafts a personalized student resolution or follow-up email. |

---

## Local Setup & Deployment

### 1. Clone & Install

```bash
git clone https://github.com/Shafiur0/campuscare-ai.git
cd campuscare-ai
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and supply your EzyForm and OpenRouter keys:

```env
EZYFORM_API_URL=https://ezyform.app
EZYFORM_API_KEY=ezyform_live_YOUR_KEY_HERE

EZYFORM_FORM_LAB_ID=87997ee1-e51b-495f-bb30-907a8844e456
EZYFORM_FORM_MAINT_ID=942095e5-9055-493b-87b8-27a02c02210e
EZYFORM_FORM_LOST_ID=04c27d70-8adf-4490-ab93-7c0aa92d3580

NEXT_PUBLIC_FORM_LAB_URL=https://ezyform.app/87997ee1-e51b-495f-bb30-907a8844e456
NEXT_PUBLIC_FORM_MAINT_URL=https://ezyform.app/942095e5-9055-493b-87b8-27a02c02210e
NEXT_PUBLIC_FORM_LOST_URL=https://ezyform.app/04c27d70-8adf-4490-ab93-7c0aa92d3580

OPENROUTER_API_KEY=sk-or-v1-YOUR_OPENROUTER_KEY
OPENROUTER_MODEL=openrouter/free

ADMIN_PASSWORD=your_strong_staff_password
```

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the public student portal, or `/admin` for the isolated Staff Command Center.

### 4. Deploy to Vercel

```bash
vercel link
# Add all environment variables from .env.example to Production
vercel deploy --prod
```

---

## License

MIT — built for smart university campuses, student IT helpdesks, and AI-assisted facilities operations.
