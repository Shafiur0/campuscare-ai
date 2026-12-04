import { NextResponse } from "next/server";
import { isStaffAuthenticated } from "@/lib/admin-auth";
import { runWeeklyExecutiveReport } from "@/lib/ai";
import type { CampusTicket } from "@/lib/ezyform";

export async function POST(request: Request) {
  if (!(await isStaffAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const tickets = Array.isArray(body.tickets)
      ? (body.tickets as CampusTicket[])
      : [];
    if (tickets.length === 0) {
      return NextResponse.json(
        { error: "No tickets available to summarize." },
        { status: 400 }
      );
    }
    const data = await runWeeklyExecutiveReport(tickets);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Weekly report failed" },
      { status: 500 }
    );
  }
}
