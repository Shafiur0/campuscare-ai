import { NextResponse } from "next/server";
import { isStaffAuthenticated } from "@/lib/admin-auth";
import { runSmartReplyDraft } from "@/lib/ai";
import { createTicketRefillLink, type CampusTicket } from "@/lib/ezyform";

export async function POST(request: Request) {
  if (!(await isStaffAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const ticket = body.ticket as CampusTicket | undefined;
    const mode = body.mode === "followup" ? "followup" : "resolution";
    const includeRefill = Boolean(body.includeRefill);

    if (!ticket) {
      return NextResponse.json({ error: "Missing ticket" }, { status: 400 });
    }

    let refillUrl = "";
    if (includeRefill && !ticket.isDemo && ticket.formId && ticket.id) {
      try {
        const res = await createTicketRefillLink(ticket.formId, ticket.id);
        refillUrl = res.url;
      } catch {
        refillUrl = "";
      }
    } else if (includeRefill && ticket.isDemo) {
      refillUrl = `https://ezyform.app/${ticket.formId}?refill=demo-preview`;
    }

    const data = await runSmartReplyDraft(ticket, mode, refillUrl || undefined);
    return NextResponse.json({ ...data, refillUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reply draft failed" },
      { status: 500 }
    );
  }
}
